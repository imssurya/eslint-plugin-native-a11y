import { createRule, optionsSchema, STRING_LIST_SCHEMA, stringListConfig } from '../util/create-rule';
import { createComponentNames } from '../util/component-names';
import { elementName, getProp, hasAnyProp, hasEveryProp, hasProp } from '../util/jsx';
import { looseBoolean } from '../util/static-value';

const DEPRECATED_PROPS = ['accessibilityTraits', 'accessibilityComponentType'];

export default createRule('has-accessibility-props', {
  meta: {
    type: 'problem',
    deprecated: true,
    docs: {
      description:
        'Enforce that touchables set either `accessibilityRole` or both of the removed `accessibilityTraits` and `accessibilityComponentType` props.',
    },
    schema: optionsSchema({ touchables: STRING_LIST_SCHEMA }, { allowUnknown: true }),
    messages: {
      mixedProps:
        '<{{touchable}}> must only have either the accessibilityRole prop or both accessibilityTraits and accessibilityComponentType props set',
    },
  },
  createOnce(context) {
    let touchables: string[] = [];
    const components = createComponentNames(() => context.sourceCode.ast);
    return {
      before() {
        components.reset();
        touchables = stringListConfig(context.options, context.settings, 'touchables');
      },
      JSXOpeningElement(node) {
        const name = elementName(node);
        const { attributes } = node;
        if (
          components.isTouchable(name, touchables) &&
          hasAnyProp(attributes, DEPRECATED_PROPS) &&
          (hasProp(attributes, 'accessibilityRole') || !hasEveryProp(attributes, DEPRECATED_PROPS)) &&
          looseBoolean(getProp(attributes, 'accessible')) !== false
        ) {
          context.report({ node, messageId: 'mixedProps', data: { touchable: name } });
        }
      },
    };
  },
});
