import rule from '../../src/rules/has-valid-accessibility-descriptors';
import { jsxTester } from '../helpers/rule-tester';

jsxTester.run('has-valid-accessibility-descriptors', rule, {
  valid: [
    '<TextInput accessibilityLabel="Email" />',
    "import { TextInput } from 'react-native-paper';\nconst f = () => <TextInput label=\"Email\" />;",
  ],
  invalid: [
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
