import { createRule, optionsSchema, STRING_LIST_SCHEMA, stringListConfig } from '../util/create-rule';
import { isTouchable } from '../util/components';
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
    schema: optionsSchema({ touchables: STRING_LIST_SCHEMA }, { allowUnknown: true }),
    messages: {
      missingTouchableDescriptors:
        'Touchables need a role or label for screen readers. Add one of: accessibilityRole, role, accessibilityLabel, aria-label, aria-labelledby, accessibilityLabelledBy, accessibilityActions, or accessible.',
      missingInputDescriptors:
        'TextInput needs a label or role for screen readers. Add one of: accessibilityLabel, aria-label, aria-labelledby, accessibilityLabelledBy, accessibilityRole, role, accessibilityActions, or accessible.',
      addButtonRole: 'Add accessibilityRole="button".',
      addInputLabel: 'Add an accessibilityLabel (then replace the placeholder text).',
    },
  },
  create(context) {
    const touchables = stringListConfig(context.options, context.settings, 'touchables');
    return {
      JSXOpeningElement(node) {
        const name = elementName(node);
        const touchable = isTouchable(name, touchables);
        if (!touchable && name !== 'TextInput') return;
        if (hasAnyProp(node.attributes, DESCRIPTOR_PROPS) || hasSpreadProps(node.attributes)) return;
        // Hidden from screen readers on both platforms: nothing to describe.
        if (isHiddenFromAssistiveTech(node.attributes)) return;
        const tagEnd = node.name.range?.[1];
        context.report({
          node,
          messageId: touchable ? 'missingTouchableDescriptors' : 'missingInputDescriptors',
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
