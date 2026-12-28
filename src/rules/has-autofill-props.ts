import { createComponentNames } from '../util/component-names';
import { createRule, optionsSchema } from '../util/create-rule';
import { elementName, getProp, hasSpreadProps } from '../util/jsx';
import { attributeValue, looseBoolean } from '../util/static-value';

// `autoComplete` works on iOS and Android, `textContentType` on iOS.
const AUTOFILL_PROPS = ['autoComplete', 'textContentType'];

export default createRule('has-autofill-props', {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Enforce that a password `TextInput` says what it is for, so password managers can offer to fill it.',
    },
    schema: optionsSchema({}, { allowUnknown: false }),
    messages: {
      missingAutofill:
        'This password input does not say what it is for, so password managers may not offer to fill it. Add autoComplete (or textContentType on iOS).',
    },
  },
  createOnce(context) {
    const components = createComponentNames(() => context.sourceCode.ast);
    return {
      before() {
        components.reset();
      },
      JSXOpeningElement(node) {
        if (components.resolve(elementName(node)) !== 'TextInput') return;
        // Only a `secureTextEntry` known to be true: a variable may be false.
        if (looseBoolean(getProp(node.attributes, 'secureTextEntry')) !== true) return;
        // A spread may carry the autofill prop.
        if (hasSpreadProps(node.attributes)) return;

        const saysWhatItIsFor = AUTOFILL_PROPS.some((name) => {
          const prop = getProp(node.attributes, name);
          if (prop === undefined) return false;
          // `autoComplete={undefined}` is the same as leaving it out. A dynamic value counts.
          const value = attributeValue(prop);
          return !value.known || (value.value !== undefined && value.value !== null);
        });

        if (!saysWhatItIsFor) context.report({ node, messageId: 'missingAutofill' });
      },
    };
  },
});
