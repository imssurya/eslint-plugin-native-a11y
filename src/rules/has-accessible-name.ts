import type * as JSX from 'estree-jsx';
import { createRule, optionsSchema, STRING_LIST_SCHEMA, stringListConfig } from '../util/create-rule';
import {
  DEFAULT_CONTAINER_COMPONENTS,
  DEFAULT_TEXT_COMPONENTS,
  INTERACTIVE_ROLES,
  isHostComponent,
  isNamelessComponent,
  isTouchable,
  LABEL_PROPS,
} from '../util/components';
import type { JsxAttributeItem } from '../util/jsx';
import { elementName, getProp, hasSpreadProps } from '../util/jsx';
import { isHiddenFromAssistiveTech } from '../util/hidden';
import { attributeValue, looseBoolean, unwrap } from '../util/static-value';

type JsxChild = JSX.JSXElement['children'][number];

interface NameOptions {
  readonly textComponents: readonly string[];
  readonly iconComponents: readonly string[];
}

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
        if (DEFAULT_TEXT_COMPONENTS.includes(name) || options.textComponents.includes(name)) {
          return mayProvideName(child.children, options);
        }
        if (isNamelessComponent(name, options.iconComponents)) {
          const alt = knownString(attributes, 'alt');
          return alt !== undefined && alt.trim() !== '';
        }
        if (DEFAULT_CONTAINER_COMPONENTS.includes(name)) return mayProvideName(child.children, options);
        return true;
      }
      default:
        return true;
    }
  });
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
    },
  },
  create(context) {
    const touchables = stringListConfig(context.options, context.settings, 'touchables');
    const options: NameOptions = {
      textComponents: stringListConfig(context.options, context.settings, 'textComponents'),
      iconComponents: stringListConfig(context.options, context.settings, 'iconComponents'),
    };
    return {
      JSXElement(node) {
        const opening = node.openingElement;
        const name = elementName(opening);
        const { attributes } = opening;
        const role = knownString(attributes, 'role') ?? knownString(attributes, 'accessibilityRole');
        // A custom component with a role names itself from its own props
        // (`<Chip role="checkbox" label="…" />`), so only React Native's components count.
        const isControl = name === 'Switch' || name === 'Slider';
        const isInteractive =
          ((isControl || isTouchable(name, touchables)) && role !== 'none' && role !== 'presentation') ||
          (role !== undefined && INTERACTIVE_ROLES.includes(role) && isHostComponent(name, touchables));
        if (!isInteractive) return;
        if (hasSpreadProps(attributes) || isHidden(attributes) || hasLabel(attributes)) return;
        if (mayProvideName(node.children, options)) return;
        context.report({
          node: opening,
          // A switch or slider has no children to carry a name, so only a label fixes it.
          messageId: isControl ? 'missingControlName' : 'missingName',
          data: { element: name },
        });
      },
    };
  },
});
