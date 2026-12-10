import { createRule, optionsSchema } from '../util/create-rule';
import { getProp } from '../util/jsx';
import { attributeExpression, attributeValue } from '../util/static-value';

const LABEL_PROPS = ['accessibilityLabel', 'aria-label'];

export default createRule('no-test-id-as-label', {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow reusing `testID` as the accessibility label. `testID` is for tests; the label is read aloud to people.',
    },
    schema: optionsSchema({}, { allowUnknown: false }),
    messages: {
      sameAsTestId:
        '{{prop}} repeats testID. testID is for tests; {{prop}} is read aloud to people, so write it for them.',
    },
  },
  createOnce(context) {
    return {
      JSXOpeningElement(node) {
        const testIdProp = getProp(node.attributes, 'testID');
        if (testIdProp === undefined) return;
        const testIdValue = attributeValue(testIdProp);
        const testIdExpression = attributeExpression(testIdProp);

        for (const prop of LABEL_PROPS) {
          const labelProp = getProp(node.attributes, prop);
          if (labelProp === undefined) continue;
          const labelValue = attributeValue(labelProp);
          const labelExpression = attributeExpression(labelProp);

          const sameString =
            testIdValue.known &&
            labelValue.known &&
            typeof testIdValue.value === 'string' &&
            typeof labelValue.value === 'string' &&
            testIdValue.value.trim() !== '' &&
            testIdValue.value.trim() === labelValue.value.trim();
          // `testID={id} accessibilityLabel={id}`: the same expression feeds both.
          const sameExpression =
            !testIdValue.known &&
            testIdExpression !== undefined &&
            labelExpression !== undefined &&
            context.sourceCode.getText(testIdExpression) === context.sourceCode.getText(labelExpression);

          if (sameString || sameExpression) {
            context.report({ node: labelProp, messageId: 'sameAsTestId', data: { prop } });
          }
        }
      },
    };
  },
});
