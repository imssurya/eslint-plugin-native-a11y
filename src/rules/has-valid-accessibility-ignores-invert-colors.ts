import type * as JSX from 'estree-jsx';
import { createRule, optionsSchema, STRING_LIST_SCHEMA, stringListOption } from '../util/create-rule';
import type { ParentLink, WithParent } from '../util/create-rule';
import { elementName, getProp, isJsxElement } from '../util/jsx';
import { attributeExpression, isDynamicReference, unwrap } from '../util/static-value';

const PROP = 'accessibilityIgnoresInvertColors';

/** `accessibilityIgnoresInvertColors` set to a boolean, `{expression}` or shorthand. */
function hasValidProp(opening: JSX.JSXOpeningElement): boolean {
  const prop = getProp(opening.attributes, PROP);
  return prop !== undefined && isBooleanLike(prop);
}

function isBooleanLike(prop: JSX.JSXAttribute): boolean {
  const expression = attributeExpression(prop);
  if (expression === undefined || isDynamicReference(expression)) return true;
  const inner = unwrap(expression);
  return inner.type === 'Literal' && typeof inner.value === 'boolean';
}

/** True when a JSX ancestor (reached through JSX elements only) sets the prop. */
function hasInvertSafeAncestor(parent: ParentLink | null | undefined): boolean {
  let current = parent;
  while (current !== null && current !== undefined) {
    const next = current.parent;
    if (!isJsxElement(current)) return false;
    if (hasValidProp(current.openingElement)) return true;
    current = next;
  }
  return false;
}

export default createRule('has-valid-accessibility-ignores-invert-colors', {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Enforce that images keep their colors when iOS Smart Invert is on, by setting `accessibilityIgnoresInvertColors` on the image or an ancestor.',
    },
    schema: optionsSchema({ invertableComponents: STRING_LIST_SCHEMA }, { allowUnknown: true }),
    messages: {
      notBoolean: 'accessibilityIgnoresInvertColors prop is not a boolean value',
      willInvert:
        'Found an element which will be inverted. Add the accessibilityIgnoresInvertColors prop',
    },
  },
  createOnce(context) {
    let extraComponents: string[] = [];
    let hasOptions = false;
    let hasImports = false;
    let reactNativeImage: string | undefined;
    let elements: WithParent<JSX.JSXElement>[] = [];

    return {
      before() {
        extraComponents = stringListOption(context.options, 'invertableComponents');
        hasOptions = context.options.length > 0;
        hasImports = false;
        reactNativeImage = undefined;
        elements = [];
      },
      ImportDeclaration(node) {
        hasImports = true;
        if (node.source.value !== 'react-native') return;
        for (const specifier of node.specifiers) {
          if (
            specifier.type === 'ImportSpecifier' &&
            specifier.imported.type === 'Identifier' &&
            specifier.imported.name === 'Image'
          ) {
            reactNativeImage = specifier.local.name;
          }
        }
      },
      JSXElement(node) {
        elements.push(node);
      },
      'Program:exit'() {
        // Like the old plugin: in a file with imports, only lint when `Image` comes from
        // react-native (or when the rule has options, for custom image components).
        const isEnabled = !hasImports || reactNativeImage !== undefined;
        if (!isEnabled && !hasOptions) return;
        const checked = [reactNativeImage ?? 'Image', ...extraComponents];

        for (const node of elements) {
          const opening = node.openingElement;
          const prop = getProp(opening.attributes, PROP);
          if (prop !== undefined && !isBooleanLike(prop)) {
            context.report({ node, messageId: 'notBoolean' });
            continue;
          }
          if (
            checked.includes(elementName(opening)) &&
            prop === undefined &&
            node.children.length === 0 &&
            !hasInvertSafeAncestor(node.parent)
          ) {
            context.report({ node, messageId: 'willInvert' });
          }
        }
      },
    };
  },
});
