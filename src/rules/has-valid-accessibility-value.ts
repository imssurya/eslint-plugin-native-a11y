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
      minAboveMax: 'accessibilityValue min value must not be greater than max',
      nowBelowMin: 'accessibilityValue now value must not be below min',
      nowAboveMax: 'accessibilityValue now value must not be above max',
    },
  },
  createOnce(context) {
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
        for (const entry of entries) {
          if (isLiteral(entry) && entry.value.known && typeof entry.value.value !== 'number') {
            context.report({ node, messageId: 'notNumber', data: { key: entry.key } });
          }
        }
        // Range values only mean something together: `now: 20` with `max: 10`
        // makes a screen reader announce a slider at 200%. Only compare values
        // that are statically known numbers, so identifiers and calls never
        // give a false positive.
        const numeric = new Map<string, number>();
        for (const entry of entries) {
          if (
            RANGE_KEYS.includes(entry.key) &&
            isLiteral(entry) &&
            entry.value.known &&
            typeof entry.value.value === 'number'
          ) {
            numeric.set(entry.key, entry.value.value);
          }
        }
        const min = numeric.get('min');
        const max = numeric.get('max');
        const now = numeric.get('now');
        if (min !== undefined && max !== undefined && min > max) {
          // A backwards range is a single configuration mistake; the `now`
          // checks mean nothing once the range is reversed, so report only
          // the range error.
          context.report({ node, messageId: 'minAboveMax' });
        } else {
          if (min !== undefined && now !== undefined && now < min) {
            context.report({ node, messageId: 'nowBelowMin' });
          }
          if (max !== undefined && now !== undefined && now > max) {
            context.report({ node, messageId: 'nowAboveMax' });
          }
        }
      },
    };
  },
});
