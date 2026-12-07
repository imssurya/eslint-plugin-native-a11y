import { createRule, optionsSchema } from '../util/create-rule';
import { getProp } from '../util/jsx';
import { attributeExpression, objectEntries, unwrap } from '../util/static-value';

const RANGE_KEYS = ['min', 'max', 'now'];

export default createRule('has-valid-accessibility-value', {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Enforce that `accessibilityValue` is an object with either numeric `min`, `max` and `now`, or a string `text`.',
    },
    schema: optionsSchema({}, { allowUnknown: true }),
    messages: {
      notObject: 'accessibilityValue must be an object',
      textOrRange: 'accessibilityValue object must only contain either min, now, max *or* text',
      textNotString: 'accessibilityValue text value must be a string',
      missingKey: 'accessibilityValue object is missing {{key}} value',
      notNumber: 'accessibilityValue {{key}} value must be an integer',
      minGreaterThanMax: 'accessibilityValue min ({{min}}) must not be greater than max ({{max}})',
      nowOutOfRange: 'accessibilityValue now ({{now}}) must be between min ({{min}}) and max ({{max}})',
    },
  },
  create(context) {
    return {
      JSXOpeningElement(node) {
        const prop = getProp(node.attributes, 'accessibilityValue');
        if (prop === undefined) return;
        const expression = attributeExpression(prop);
        if (expression === undefined) return;
        const value = unwrap(expression);
        if (value.type === 'Literal') {
          context.report({ node, messageId: 'notObject' });
          return;
        }
        if (value.type !== 'ObjectExpression') return;

        const { entries, isComplete } = objectEntries(value);
        const keys = entries.map((entry) => entry.key);
        const isLiteral = (entry: (typeof entries)[number]): boolean =>
          unwrap(entry.valueNode).type === 'Literal' && entry.value.known;

        if (keys.includes('text')) {
          if (keys.length > 1) context.report({ node, messageId: 'textOrRange' });
          for (const entry of entries) {
            if (entry.key === 'text' && isLiteral(entry) && entry.value.known && typeof entry.value.value !== 'string') {
              context.report({ node, messageId: 'textNotString' });
            }
          }
          return;
        }

        if (isComplete) {
          for (const key of RANGE_KEYS) {
            if (!keys.includes(key)) context.report({ node, messageId: 'missingKey', data: { key } });
          }
        }
        const numbers: Partial<Record<'min' | 'max' | 'now', number>> = {};
        for (const entry of entries) {
          if (!isLiteral(entry) || !entry.value.known) continue;
          if (typeof entry.value.value !== 'number') {
            context.report({ node, messageId: 'notNumber', data: { key: entry.key } });
          } else if (entry.key === 'min' || entry.key === 'max' || entry.key === 'now') {
            numbers[entry.key] = entry.value.value;
          }
        }
        if (numbers.min !== undefined && numbers.max !== undefined) {
          if (numbers.min > numbers.max) {
            context.report({
              node,
              messageId: 'minGreaterThanMax',
              data: { min: String(numbers.min), max: String(numbers.max) },
            });
          } else if (
            numbers.now !== undefined &&
            (numbers.now < numbers.min || numbers.now > numbers.max)
          ) {
            context.report({
              node,
              messageId: 'nowOutOfRange',
              data: {
                now: String(numbers.now),
                min: String(numbers.min),
                max: String(numbers.max),
              },
            });
          }
        }
      },
    };
  },
});
