import type * as JSX from 'estree-jsx';
import { createRule, optionsSchema } from '../util/create-rule';
import { isHiddenFromAssistiveTech } from '../util/hidden';
import { elementName, getProp, hasSpreadProps } from '../util/jsx';
import type { JsxAttributeItem } from '../util/jsx';
import { createReactNativeImportTracker } from '../util/react-native-imports';
import { attributeValue, looseBoolean } from '../util/static-value';

/** The props that name an image, from its own props only. */
const NAME_PROPS: readonly string[] = ['accessibilityLabel', 'aria-label', 'alt'];

/** Roles that make an image a screen-reader stop even without `accessible`. */
const IMAGE_ROLES: readonly string[] = ['image', 'img'];

/**
 * Local names of `Image` imported from `expo-image`, e.g.
 * `import { Image as ExpoImage } from 'expo-image'`.
 */
function expoImageNames(program: JSX.Program): Set<string> {
  const names = new Set<string>();
  for (const statement of program.body) {
    if (statement.type !== 'ImportDeclaration' || String(statement.source.value) !== 'expo-image') {
      continue;
    }
    for (const specifier of statement.specifiers) {
      if (
        specifier.type === 'ImportSpecifier' &&
        specifier.imported.type === 'Identifier' &&
        specifier.imported.name === 'Image'
      ) {
        names.add(specifier.local.name);
      }
    }
  }
  return names;
}

function isHidden(attributes: readonly JsxAttributeItem[]): boolean {
  return (
    looseBoolean(getProp(attributes, 'accessible')) === false ||
    isHiddenFromAssistiveTech(attributes)
  );
}

// Screen readers only stop on an image when it is known to be
// accessible, has an `alt`, or carries an image role. A dynamic
// `accessible` cannot be resolved statically, so it is left alone.
function isStoppedOn(attributes: readonly JsxAttributeItem[]): boolean {
  if (looseBoolean(getProp(attributes, 'accessible')) === true) return true;
  if (getProp(attributes, 'alt') !== undefined) return true;
  for (const prop of ['role', 'accessibilityRole'] as const) {
    const attribute = getProp(attributes, prop);
    if (attribute === undefined) continue;
    const value = attributeValue(attribute);
    if (
      value.known &&
      typeof value.value === 'string' &&
      IMAGE_ROLES.some((role) => role === value.value)
    ) {
      return true;
    }
  }
  return false;
}

export default createRule('image-has-name', {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Require an accessible name on <Image> screen readers stop on, or mark it decorative. Screen readers announce an unnamed image as just "image", so people cannot tell what it shows.',
    },
    schema: optionsSchema({}, { allowUnknown: false }),
    messages: {
      missingName:
        'Add a name to this image. Give it accessibilityLabel, aria-label or alt describing the image, or accessible={false} if it is decorative.',
      emptyName: '{{prop}} is empty. It must name the image, or be left off.',
    },
  },
  create(context) {
    const image = createReactNativeImportTracker('Image');
    let expoNames: Set<string> | undefined;
    const isExpoImage = (name: string): boolean => {
      expoNames ??= expoImageNames(context.sourceCode.ast);
      return expoNames.has(name);
    };
    return {
      ImportDeclaration: image.visitImport,
      JSXOpeningElement(node) {
        const name = elementName(node);
        if (!image.matches(name) && !isExpoImage(name)) return;
        // A spread may carry the name; decorative images need none; and
        // screen readers skip images they do not stop on.
        if (hasSpreadProps(node.attributes) || isHidden(node.attributes)) return;
        if (!isStoppedOn(node.attributes)) return;

        let named = false;
        for (const prop of NAME_PROPS) {
          const attribute = getProp(node.attributes, prop);
          if (attribute === undefined) continue;
          const value = attributeValue(attribute);
          // Only a name known to be empty is reported: a variable or call may hold text.
          if (value.known && typeof value.value === 'string' && value.value.trim() === '') {
            context.report({ node: attribute, messageId: 'emptyName', data: { prop } });
            return;
          }
          named = true;
        }
        if (named) return;

        context.report({ node, messageId: 'missingName' });
      },
    };
  },
});
