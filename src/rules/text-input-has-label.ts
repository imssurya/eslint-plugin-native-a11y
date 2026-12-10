import { createRule, optionsSchema } from '../util/create-rule';
import { isHiddenFromAssistiveTech } from '../util/hidden';
import { elementName, getProp, hasSpreadProps } from '../util/jsx';
import { createReactNativeImportTracker } from '../util/react-native-imports';
import { attributeValue } from '../util/static-value';

const LABEL_PROPS = ['accessibilityLabel', 'aria-label', 'aria-labelledby', 'accessibilityLabelledBy'];

/** The placeholder when it is a known, non-empty string. */
function knownPlaceholder(attributes: Parameters<typeof getProp>[0]): string | undefined {
  const prop = getProp(attributes, 'placeholder');
  if (prop === undefined) return undefined;
  const value = attributeValue(prop);
  if (!value.known || typeof value.value !== 'string') return undefined;
  const text = value.value.trim();
  return text === '' ? undefined : text;
}

export default createRule('text-input-has-label', {
  meta: {
    type: 'problem',
    hasSuggestions: true,
    docs: {
      description:
        'Enforce that `TextInput` has a label. A placeholder is not a label: it disappears once people type.',
    },
    schema: optionsSchema({}, { allowUnknown: false }),
    messages: {
      placeholderOnly:
        'This TextInput is named only by its placeholder, which disappears once people type. Add accessibilityLabel or aria-labelledby.',
      missingLabel:
        'This TextInput has no label, so screen readers announce only "text field". Add accessibilityLabel or aria-labelledby.',
      emptyLabel:
        '{{prop}} is empty, so screen readers announce only "text field". Write a label that says what to type.',
      useLabel: 'Use the placeholder as accessibilityLabel (then check the wording).',
    },
  },
  createOnce(context) {
    const textInput = createReactNativeImportTracker('TextInput');
    return {
      before() {
        textInput.reset();
      },
      ImportDeclaration: textInput.visitImport,
      JSXOpeningElement(node) {
        if (!textInput.matches(elementName(node))) return;
        // A spread may carry the label; hidden inputs need none.
        if (hasSpreadProps(node.attributes) || isHiddenFromAssistiveTech(node.attributes)) return;

        let labelled = false;
        for (const name of LABEL_PROPS) {
          const prop = getProp(node.attributes, name);
          if (prop === undefined) continue;
          const value = attributeValue(prop);
          // Only a label known to be empty is reported: a variable or call may hold text.
          if (value.known && typeof value.value === 'string' && value.value.trim() === '') {
            context.report({ node: prop, messageId: 'emptyLabel', data: { prop: name } });
            return;
          }
          labelled = true;
        }
        if (labelled) return;

        const placeholder = knownPlaceholder(node.attributes);
        const tagEnd = node.name.range?.[1];
        if (placeholder === undefined && getProp(node.attributes, 'placeholder') === undefined) {
          context.report({ node, messageId: 'missingLabel' });
          return;
        }
        context.report({
          node,
          messageId: 'placeholderOnly',
          // A suggestion, not an autofix: placeholder copy ("e.g. jane@example.com")
          // is not always a good label.
          suggest:
            placeholder === undefined || tagEnd === undefined
              ? []
              : [
                  {
                    messageId: 'useLabel',
                    fix: (fixer) =>
                      fixer.insertTextAfterRange(
                        [tagEnd, tagEnd],
                        // A JSX string can't escape `"` or `\`, so those go in braces.
                        /["\\]/.test(placeholder)
                          ? ` accessibilityLabel={${JSON.stringify(placeholder)}}`
                          : ` accessibilityLabel="${placeholder}"`,
                      ),
                  },
                ],
        });
      },
    };
  },
});
