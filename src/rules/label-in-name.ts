import type * as JSX from 'estree-jsx';
import { createRule, optionsSchema, STRING_LIST_SCHEMA, stringListConfig } from '../util/create-rule';
import { isTouchable } from '../util/components';
import { elementName, getProp, hasSpreadProps } from '../util/jsx';
import { attributeValue, staticValue } from '../util/static-value';

const LABEL_PROPS = ['accessibilityLabel', 'aria-label'] as const;

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function collectText(children: JSX.JSXElement['children'], insideText: boolean): string | null {
  let out = '';
  for (const child of children) {
    if (child.type === 'JSXText') {
      if (insideText) out += child.value;
    } else if (child.type === 'JSXExpressionContainer') {
      if (child.expression.type === 'JSXEmptyExpression') continue;
      if (insideText) {
        const val = staticValue(child.expression);
        if (!val.known) return null;
        if (typeof val.value === 'string' || typeof val.value === 'number') {
          out += String(val.value);
        }
      } else {
        return null;
      }
    } else if (child.type === 'JSXElement') {
      const name = elementName(child.openingElement);
      if (name === 'Text' || insideText) {
        if (hasSpreadProps(child.openingElement.attributes)) return null;
        const inner = collectText(child.children, true);
        if (inner === null) return null;
        out += (out && inner ? ' ' : '') + inner;
      } else {
        const inner = collectText(child.children, false);
        if (inner === null) return null;
        out += (out && inner ? ' ' : '') + inner;
      }
    } else if (child.type === 'JSXFragment') {
      const inner = collectText(child.children, insideText);
      if (inner === null) return null;
      out += (out && inner ? ' ' : '') + inner;
    }
  }
  return out;
}

export default createRule('label-in-name', {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Enforce that a touchable’s `accessibilityLabel` or `aria-label` contains its visible `Text` (WCAG 2.5.3 Label in Name).',
    },
    schema: optionsSchema({ touchables: STRING_LIST_SCHEMA }, { allowUnknown: false }),
    messages: {
      mismatch:
        '{{prop}} ("{{label}}") does not contain the visible text ("{{text}}"). Voice-control users who say "{{text}}" will not activate this control.',
    },
  },
  create(context) {
    const touchables = stringListConfig(context.options, context.settings, 'touchables');
    return {
      JSXElement(node) {
        const opening = node.openingElement;
        if (!isTouchable(elementName(opening), touchables)) return;
        if (hasSpreadProps(opening.attributes)) return;

        const visible = collectText(node.children, false);
        if (visible === null) return;
        const normVisible = normalize(visible);
        if (normVisible === '') return;

        for (const prop of LABEL_PROPS) {
          const labelProp = getProp(opening.attributes, prop);
          if (labelProp === undefined) continue;
          const labelVal = attributeValue(labelProp);
          if (!labelVal.known || typeof labelVal.value !== 'string') continue;
          const normLabel = normalize(labelVal.value);
          if (normLabel === '') continue;
          if (!normLabel.includes(normVisible)) {
            context.report({
              node: labelProp,
              messageId: 'mismatch',
              data: { prop, label: labelVal.value.trim(), text: visible.trim() },
            });
          }
        }
      },
    };
  },
});
