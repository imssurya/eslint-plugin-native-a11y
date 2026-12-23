import { booleanOption, createRule, optionsSchema, STRING_LIST_SCHEMA, stringListConfig } from '../util/create-rule';
import { createComponentNames } from '../util/component-names';
import { isHiddenFromAssistiveTech } from '../util/hidden';
import { elementName, hasAnyProp, hasSpreadProps } from '../util/jsx';

const DESCRIPTOR_PROPS = [
  'role',
  'accessibilityRole',
  'accessibilityLabel',
  'aria-label',
  'aria-labelledby',
  'accessibilityLabelledBy',
  'accessibilityActions',
  'accessible',
];

export default createRule('has-valid-accessibility-descriptors', {
  meta: {
    type: 'problem',
    hasSuggestions: true,
    docs: {
      description:
        'Enforce that touchables and `TextInput` tell assistive technology what they are: a role, a label, accessibility actions, or an explicit `accessible` prop.',
    },
    schema: optionsSchema(
      { touchables: STRING_LIST_SCHEMA, textInputs: { type: 'boolean' } },
      { allowUnknown: true },
    ),
    messages: {
      missingDescriptors:
        'Missing a11y props. Expected one of: accessibilityRole OR role OR BOTH accessibilityLabel + accessibilityHint OR BOTH accessibilityActions + onAccessibilityAction',
      addButtonRole: 'Add accessibilityRole="button".',
      addInputLabel: 'Add an accessibilityLabel (then replace the placeholder text).',
    },
  },
  createOnce(context) {
    let touchables: string[] = [];
    let textInputs = true;
    const components = createComponentNames(() => context.sourceCode.ast);
    return {
      before() {
        touchables = stringListConfig(context.options, context.settings, 'touchables');
        textInputs = booleanOption(context.options, 'textInputs', true);
        components.reset();
      },
      JSXOpeningElement(node) {
        const name = elementName(node);
        const touchable = components.isTouchable(name, touchables);
        if (!touchable && !(textInputs && components.resolve(name) === 'TextInput')) return;
        if (hasAnyProp(node.attributes, DESCRIPTOR_PROPS) || hasSpreadProps(node.attributes)) return;
        // Hidden from screen readers on both platforms: nothing to describe.
        if (isHiddenFromAssistiveTech(node.attributes)) return;
        const tagEnd = node.name.range?.[1];
        context.report({
          node,
          messageId: 'missingDescriptors',
          // A suggestion, not an autofix: a role or label added blindly by `--fix`
          // would silence this rule without making the element accessible.
          suggest:
            tagEnd === undefined
              ? []
              : [
                  touchable
                    ? {
                        messageId: 'addButtonRole',
                        fix: (fixer) =>
                          fixer.insertTextAfterRange([tagEnd, tagEnd], ' accessibilityRole="button"'),
                      }
                    : {
                        messageId: 'addInputLabel',
                        fix: (fixer) =>
                          fixer.insertTextAfterRange(
                            [tagEnd, tagEnd],
                            ' accessibilityLabel="Text input field"',
                          ),
                      },
                ],
        });
      },
    };
  },
});
