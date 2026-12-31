import type * as JSX from 'estree-jsx';
import { createRule, optionsSchema, STRING_LIST_SCHEMA, stringListConfig } from '../util/create-rule';
import type { ComponentNames } from '../util/component-names';
import { createComponentNames } from '../util/component-names';
import { INTERACTIVE_ROLES, isNamelessComponent, LABEL_PROPS } from '../util/components';
import type { JsxAttributeItem } from '../util/jsx';
import { elementName, getProp, hasSpreadProps } from '../util/jsx';
import { isHiddenFromAssistiveTech } from '../util/hidden';
import { attributeValue, looseBoolean, unwrap } from '../util/static-value';

type JsxChild = JSX.JSXElement['children'][number];

interface NameOptions {
  readonly components: ComponentNames;
  readonly textComponents: readonly string[];
  readonly iconComponents: readonly string[];
}

/** React Native's own controls that need a label even without `onPress`. `Slider` moved to the community package. */
const CONTROLS: readonly string[] = ['Switch', 'Slider'];

/** Routers whose `Link` is pressable, so it needs a name like any touchable. */
const LINK_SOURCES: readonly string[] = ['expo-router', '@react-navigation/native'];

/** A label prop that is present and not a known empty string. */
function hasLabel(attributes: readonly JsxAttributeItem[]): boolean {
  return LABEL_PROPS.some((name) => {
    const prop = getProp(attributes, name);
    if (prop === undefined) return false;
    const value = attributeValue(prop);
    return !(value.known && typeof value.value === 'string' && value.value.trim() === '');
  });
}

function knownString(attributes: readonly JsxAttributeItem[], name: string): string | undefined {
  const prop = getProp(attributes, name);
  if (prop === undefined) return undefined;
  const value = attributeValue(prop);
  return value.known && typeof value.value === 'string' ? value.value : undefined;
}

/**
 * True when the children may give the element a name: text, a labelled child, or
 * anything this rule can't see into (a variable, a call, an unknown component).
 * Only images, icons and empty layout views are known to have no name.
 */
function mayProvideName(children: readonly JsxChild[], options: NameOptions): boolean {
  return children.some((child) => {
    switch (child.type) {
      case 'JSXText':
        return child.value.trim() !== '';
      case 'JSXExpressionContainer': {
        if (child.expression.type === 'JSXEmptyExpression') return false;
        const inner = unwrap(child.expression);
        if (inner.type === 'Literal') return typeof inner.value === 'string' && inner.value.trim() !== '';
        return true;
      }
      case 'JSXFragment':
        return mayProvideName(child.children, options);
      case 'JSXElement': {
        const name = elementName(child.openingElement);
        const { attributes } = child.openingElement;
        if (hasLabel(attributes) || hasSpreadProps(attributes)) return true;
        if (options.components.isTextComponent(name, options.textComponents)) {
          return mayProvideName(child.children, options);
        }
        // Icon sets come from many packages, so they go by name. A renamed Image is found by its import.
        if (isNamelessComponent(name, options.iconComponents) || isNamelessComponent(options.components.resolve(name) ?? '', [])) {
          const alt = knownString(attributes, 'alt');
          return alt !== undefined && alt.trim() !== '';
        }
        if (options.components.isContainer(name)) return mayProvideName(child.children, options);
        return true;
      }
      default:
        return true;
    }
  });
}

/** Characters used as icons in text. Anything else (`+`, emoji, letters) is read by name. */
const ICON_CHARS = new Set(['×', '✕', '✖', '☰', '⋮', '⋯', '‹', '›', '←', '→']);

/**
 * The text content of the children, or `undefined` when any part is unknown.
 * Text components and layout views are unwrapped; anything else (an icon,
 * an image, a labelled child, a variable, a call, an unknown component)
 * is not text and is not known.
 */
function collect(children: readonly JsxChild[], options: NameOptions): string | undefined {
  const parts: string[] = [];
  for (const child of children) {
    switch (child.type) {
      case 'JSXText': {
        const value = child.value.trim();
        if (value !== '') parts.push(value);
        break;
      }
      case 'JSXExpressionContainer': {
        if (child.expression === undefined) return undefined;
        if (child.expression.type === 'JSXEmptyExpression') continue;
        const inner = unwrap(child.expression);
        if (inner.type === 'Literal' && typeof inner.value === 'string') {
          const value = inner.value.trim();
          if (value !== '') parts.push(value);
        } else {
          return undefined;
        }
        break;
      }
      case 'JSXFragment': {
        const inner = collect(child.children, options);
        if (inner === undefined) return undefined;
        parts.push(inner);
        break;
      }
      case 'JSXElement': {
        const name = elementName(child.openingElement);
        const { attributes } = child.openingElement;
        if (hasLabel(attributes) || hasSpreadProps(attributes)) return undefined;
        if (options.components.isTextComponent(name, options.textComponents)) {
          const inner = collect(child.children, options);
          if (inner === undefined) return undefined;
          parts.push(inner);
        } else if (options.components.isContainer(name)) {
          const inner = collect(child.children, options);
          if (inner === undefined) return undefined;
          parts.push(inner);
        } else {
          // Icon, image or unknown component: not text, and not known to carry a name.
          return undefined;
        }
        break;
      }
      default:
        return undefined;
    }
  }
  return parts.join(' ');
}

function isIconOnly(text: string): boolean {
  const trimmed = text.replace(/\uFE0F/g, '').trim();
  if (trimmed.length === 0) return false;
  for (const ch of trimmed) {
    if (!ICON_CHARS.has(ch) && !/\s/.test(ch)) return false;
  }
  return true;
}

function isHidden(attributes: readonly JsxAttributeItem[]): boolean {
  return looseBoolean(getProp(attributes, 'accessible')) === false || isHiddenFromAssistiveTech(attributes);
}

export default createRule('has-accessible-name', {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Require an accessible name on switches, sliders, touchables and on elements with an interactive role, from a label prop or from text inside them (WCAG 4.1.2).',
    },
    schema: optionsSchema(
      {
        touchables: STRING_LIST_SCHEMA,
        textComponents: STRING_LIST_SCHEMA,
        iconComponents: STRING_LIST_SCHEMA,
      },
      { allowUnknown: false },
    ),
    messages: {
      missingName:
        '<{{element}}> has no accessible name, so screen readers announce it without saying what it does. Add accessibilityLabel or aria-label, or text inside it.',
      missingControlName:
        '<{{element}}> has no accessible name, so screen readers announce it without saying what it controls. Add accessibilityLabel or aria-label.',
      missingIconName:
        '<{{element}}> has no accessible name: its text is only an icon character, so screen readers announce it without saying what it does. Add accessibilityLabel or aria-label.',
    },
  },
  createOnce(context) {
    let touchables: string[] = [];
    const components = createComponentNames(() => context.sourceCode.ast);
    let options: NameOptions = { components, textComponents: [], iconComponents: [] };
    return {
      before() {
        touchables = stringListConfig(context.options, context.settings, 'touchables');
        components.reset();
        options = {
          components,
          textComponents: stringListConfig(context.options, context.settings, 'textComponents'),
          iconComponents: stringListConfig(context.options, context.settings, 'iconComponents'),
        };
      },
      JSXElement(node) {
        const opening = node.openingElement;
        const name = elementName(opening);
        const { attributes } = opening;
        const role = knownString(attributes, 'role') ?? knownString(attributes, 'accessibilityRole');
        // A custom component with a role names itself from its own props
        // (`<Chip role="checkbox" label="…" />`), so only React Native's components count.
        const control = CONTROLS.includes(components.resolve(name) ?? '');
        const link = components.isImportedFrom(name, 'Link', LINK_SOURCES);
        // `asChild` hands the press to the child, which this rule checks on its own.
        // A dynamic `asChild` might be on, so only a known `false` keeps the Link in scope.
        const asChild = getProp(attributes, 'asChild');
        if (link && asChild !== undefined && looseBoolean(asChild) !== false) return;
        const isInteractive =
          ((control || link || components.isTouchable(name, touchables)) && role !== 'none' && role !== 'presentation') ||
          (role !== undefined && INTERACTIVE_ROLES.includes(role) && components.isHostComponent(name, touchables));
        if (!isInteractive) return;
        if (hasSpreadProps(attributes) || isHidden(attributes) || hasLabel(attributes)) return;
        const text = collect(node.children, options);
        if (text !== undefined && isIconOnly(text)) {
          context.report({
            node: opening,
            messageId: 'missingIconName',
            data: { element: name },
          });
          return;
        }
        if (mayProvideName(node.children, options)) return;
        context.report({
          node: opening,
          // A switch or slider has no children to carry a name, so only a label fixes it.
          messageId: control ? 'missingControlName' : 'missingName',
          data: { element: name },
        });
      },
    };
  },
});
