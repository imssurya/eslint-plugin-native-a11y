import { createRule, numberOption, optionsSchema } from '../util/create-rule';
import { getProp } from '../util/jsx';
import { attributeValue, looseBoolean } from '../util/static-value';

/** WCAG 1.4.4 asks that text can grow to 200% without assistive technology. */
const DEFAULT_MINIMUM_MULTIPLIER = 2;

export default createRule('no-disabled-font-scaling', {
  meta: {
    type: 'problem',
    docs: {
      description:
        "Disallow turning off the system text size (`allowFontScaling={false}`) or capping it below 200% with `maxFontSizeMultiplier` (WCAG 1.4.4).",
    },
    schema: optionsSchema(
      { minimumMultiplier: { type: 'number', minimum: 1 } },
      { allowUnknown: false },
    ),
    messages: {
      disabled:
        'allowFontScaling={false} ignores the text size people chose in system settings. Let text scale, and fix the layout so it survives large sizes.',
      capped:
        'A maxFontSizeMultiplier of {{value}} stops text from growing past {{percent}}%. Use at least {{minimum}}, or 0 for no limit.',
    },
  },
  createOnce(context) {
    let minimum = DEFAULT_MINIMUM_MULTIPLIER;
    return {
      before() {
        minimum = numberOption(context.options, 'minimumMultiplier', DEFAULT_MINIMUM_MULTIPLIER);
      },
      JSXOpeningElement(node) {
        const allowProp = getProp(node.attributes, 'allowFontScaling');
        if (allowProp !== undefined && looseBoolean(allowProp) === false) {
          context.report({ node: allowProp, messageId: 'disabled' });
        }
        const maxProp = getProp(node.attributes, 'maxFontSizeMultiplier');
        if (maxProp === undefined) return;
        const value = attributeValue(maxProp);
        // 0 and null mean "no limit" in React Native.
        if (value.known && typeof value.value === 'number' && value.value > 0 && value.value < minimum) {
          context.report({
            node: maxProp,
            messageId: 'capped',
            data: {
              value: String(value.value),
              percent: String(Math.round(value.value * 100)),
              minimum: String(minimum),
            },
          });
        }
      },
    };
  },
});
