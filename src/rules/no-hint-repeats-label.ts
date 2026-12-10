import { createRule, optionsSchema } from '../util/create-rule';
import { getProp } from '../util/jsx';
import { attributeExpression, attributeValue } from '../util/static-value';

const LABEL_PROPS = ['accessibilityLabel', 'aria-label'];

/** "Save.", " save " and "SAVE" are the same words to a listener. */
function normalize(text: string): string {
  return text
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[.!?…]+$/u, '')
    .toLowerCase();
}

export default createRule('no-hint-repeats-label', {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Disallow an `accessibilityHint` that repeats the label. The hint is read after the label, so it should say what happens.',
    },
    schema: optionsSchema({}, { allowUnknown: false }),
    messages: {
      repeatsLabel:
        'accessibilityHint repeats {{prop}}, so screen readers say it twice. Say what happens instead, for example "Saves your changes", or remove the hint.',
    },
  },
  createOnce(context) {
    return {
      JSXOpeningElement(node) {
        const hintProp = getProp(node.attributes, 'accessibilityHint');
        if (hintProp === undefined) return;
        const hintValue = attributeValue(hintProp);
        const hintExpression = attributeExpression(hintProp);

        for (const prop of LABEL_PROPS) {
          const labelProp = getProp(node.attributes, prop);
          if (labelProp === undefined) continue;
          const labelValue = attributeValue(labelProp);
          const labelExpression = attributeExpression(labelProp);

          const sameString =
            hintValue.known &&
            labelValue.known &&
            typeof hintValue.value === 'string' &&
            typeof labelValue.value === 'string' &&
            normalize(hintValue.value) !== '' &&
            normalize(hintValue.value) === normalize(labelValue.value);
          // `accessibilityLabel={title} accessibilityHint={title}`: the same expression feeds both.
          const sameExpression =
            !hintValue.known &&
            hintExpression !== undefined &&
            labelExpression !== undefined &&
            context.sourceCode.getText(hintExpression) === context.sourceCode.getText(labelExpression);

          if (sameString || sameExpression) {
            context.report({ node: hintProp, messageId: 'repeatsLabel', data: { prop } });
            return;
          }
        }
      },
    };
  },
});
