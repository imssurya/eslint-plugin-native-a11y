import rule from '../../src/rules/has-autofill-props';
import { jsxTester, tsxTester } from '../helpers/rule-tester';

jsxTester.run('has-autofill-props', rule, {
  valid: [
    '<TextInput secureTextEntry autoComplete="password" />',
    '<TextInput secureTextEntry autoComplete="new-password" />',
    '<TextInput secureTextEntry textContentType="password" />',
    // An explicit choice not to autofill.
    '<TextInput secureTextEntry autoComplete="off" />',
    // Dynamic values may name a type.
    '<TextInput secureTextEntry autoComplete={kind} />',
    '<TextInput secureTextEntry textContentType={isNew ? "newPassword" : "password"} />',
    // Only a secureTextEntry known to be true is checked.
    '<TextInput secureTextEntry={false} />',
    '<TextInput secureTextEntry={hidden} />',
    '<TextInput secureTextEntry={!visible} />',
    '<TextInput />',
    // A spread may carry the prop.
    '<TextInput secureTextEntry {...props} />',
    // Not React Native's TextInput.
    "import { TextInput } from './ui';\nconst f = () => <TextInput secureTextEntry />;",
    '<Input secureTextEntry />',
  ],
  invalid: [
    { code: '<TextInput secureTextEntry />', errors: [{ messageId: 'missingAutofill' }] },
    { code: '<TextInput secureTextEntry={true} />', errors: [{ messageId: 'missingAutofill' }] },
    {
      code: '<TextInput secureTextEntry autoComplete={undefined} />',
      errors: [{ messageId: 'missingAutofill' }],
    },
    {
      code: "import { TextInput as Field } from 'react-native';\nconst f = () => <Field secureTextEntry />;",
      errors: [{ messageId: 'missingAutofill' }],
    },
  ],
});

tsxTester.run('has-autofill-props (tsx)', rule, {
  valid: ['<TextInput secureTextEntry autoComplete={kind as AutoComplete} />'],
  invalid: [{ code: '<TextInput secureTextEntry={true as const} />', errors: [{ messageId: 'missingAutofill' }] }],
});
