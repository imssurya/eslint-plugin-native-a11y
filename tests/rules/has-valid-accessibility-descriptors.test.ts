import rule from '../../src/rules/has-valid-accessibility-descriptors';
import { jsxTester } from '../helpers/rule-tester';

jsxTester.run('has-valid-accessibility-descriptors', rule, {
  valid: [
    '<TextInput accessibilityLabel="Email" />',
    "import { TextInput } from 'react-native-paper';\nconst f = () => <TextInput label=\"Email\" />;",
    // text-input-has-label covers inputs in `recommended` and `strict`
    { code: '<TextInput placeholder="Email" />', options: [{ textInputs: false }] },
  ],
  invalid: [
    // touchables are checked either way
    { code: '<Pressable onPress={open} />', options: [{ textInputs: false }], errors: [{ messageId: 'missingDescriptors', suggestions: [{ messageId: 'addButtonRole', output: '<Pressable accessibilityRole="button" onPress={open} />' }] }] },
    { code: '<MyInput />', options: [{ textInputs: false, touchables: ['MyInput'] }], errors: [{ messageId: 'missingDescriptors', suggestions: [{ messageId: 'addButtonRole', output: '<MyInput accessibilityRole="button" />' }] }] },
    { code: '<TextInput placeholder="Email" />', options: [{ textInputs: true }], errors: [{ messageId: 'missingDescriptors', suggestions: [{ messageId: 'addInputLabel', output: '<TextInput accessibilityLabel="Text input field" placeholder="Email" />' }] }] },
    {
      code: "import { TextInput as Input } from 'react-native';\nconst f = () => <Input placeholder=\"Email\" />;",
      errors: [
        {
          messageId: 'missingDescriptors',
          suggestions: [
            {
              messageId: 'addInputLabel',
              output:
                "import { TextInput as Input } from 'react-native';\nconst f = () => <Input accessibilityLabel=\"Text input field\" placeholder=\"Email\" />;",
            },
          ],
        },
      ],
    },
  ],
});
