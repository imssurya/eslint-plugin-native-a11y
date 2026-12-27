import rule from '../../src/rules/label-in-name';
import { jsxTester, tsxTester } from '../helpers/rule-tester';

jsxTester.run('label-in-name', rule, {
  valid: [
    '<Pressable accessibilityLabel="Save draft" onPress={save}><Text>Save</Text></Pressable>',
    '<Pressable aria-label="Save!" onPress={save}><Text>save</Text></Pressable>',
    '<Pressable accessibilityLabel="Submit form" onPress={save}><Text>{label}</Text></Pressable>',
    '<Pressable accessibilityLabel={label} onPress={save}><Text>Save</Text></Pressable>',
    '<Pressable {...props} accessibilityLabel="Submit form"><Text>Save</Text></Pressable>',
    '<CustomCard accessibilityLabel="Submit form"><Text>Save</Text></CustomCard>',
  ],
  invalid: [
    {
      code: '<Pressable accessibilityLabel="Submit form" onPress={save}><Text>Save</Text></Pressable>',
      errors: [{ messageId: 'mismatch', data: { prop: 'accessibilityLabel', label: 'Submit form', text: 'Save' } }],
    },
    {
      code: '<TouchableOpacity aria-label="Close modal"><Text>Dismiss</Text></TouchableOpacity>',
      errors: [{ messageId: 'mismatch', data: { prop: 'aria-label', label: 'Close modal', text: 'Dismiss' } }],
    },
  ],
});

tsxTester.run('label-in-name (TSX)', rule, {
  valid: [
    'const Btn = () => <Pressable accessibilityLabel="Save changes"><Text>Save</Text></Pressable>;',
  ],
  invalid: [
    {
      code: 'const Btn = () => <Pressable accessibilityLabel="Send"><Text>Save</Text></Pressable>;',
      errors: [{ messageId: 'mismatch', data: { prop: 'accessibilityLabel', label: 'Send', text: 'Save' } }],
    },
  ],
});
