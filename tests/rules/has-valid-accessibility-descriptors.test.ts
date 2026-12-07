import rule from '../../src/rules/has-valid-accessibility-descriptors';
import { jsxTester } from '../helpers/rule-tester';

jsxTester.run('has-valid-accessibility-descriptors', rule, {
  valid: [
    '<TouchableOpacity accessibilityLabel="Save" />',
    '<TouchableOpacity accessibilityRole="button" />',
    '<TouchableOpacity aria-label="Save" />',
    '<TouchableOpacity aria-labelledby="save-heading" />',
    '<TouchableOpacity accessible />',
    '<TextInput accessibilityLabel="Email" />',
    '<TextInput aria-label="Email" />',
  ],
  invalid: [
    {
      code: '<TouchableOpacity onPress={save} />',
      errors: [
        {
          messageId: 'missingTouchableDescriptors',
          suggestions: [
            {
              messageId: 'addButtonRole',
              output: '<TouchableOpacity accessibilityRole="button" onPress={save} />',
            },
          ],
        },
      ],
    },
    {
      code: '<TextInput />',
      errors: [
        {
          messageId: 'missingInputDescriptors',
          suggestions: [
            {
              messageId: 'addInputLabel',
              output: '<TextInput accessibilityLabel="Text input field" />',
            },
          ],
        },
      ],
    },
  ],
});
