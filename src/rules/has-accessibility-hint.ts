import { createRule, optionsSchema } from '../util/create-rule';
import { hasProp } from '../util/jsx';

export default createRule('has-accessibility-hint', {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Require an `accessibilityHint` wherever there is an `accessibilityLabel`. Off in `recommended`: Apple and Google treat hints as optional.',
    },
    schema: optionsSchema({}, { allowUnknown: true }),
    messages: {
      missingHint: 'has accessibilityLabel prop but no accessibilityHint',
    },
  },
  createOnce(context) {
    return {
      JSXOpeningElement(node) {
        if (
          hasProp(node.attributes, 'accessibilityLabel') &&
          !hasProp(node.attributes, 'accessibilityHint')
        ) {
          context.report({ node, messageId: 'missingHint' });
        }
      },
    };
  },
});
