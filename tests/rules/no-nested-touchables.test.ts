import rule from '../../src/rules/no-nested-touchables';
import { jsxTester } from '../helpers/rule-tester';

jsxTester.run('no-nested-touchables', rule, {
  valid: [
    '<View accessible><OrderCard /></View>',
    {
      code: '<View accessible><MyButton /></View>',
      settings: { 'native-a11y': { touchables: 'MyButton' } },
    },
  ],
  invalid: [
    {
      code: '<View accessible><Pressable /></View>',
      settings: { 'native-a11y': { touchables: 'MyButton' } },
      errors: [{ messageId: 'nested' }],
    },
    {
      code: '<View accessible><SettingsButton /></View>',
      settings: { 'native-a11y': { touchables: ['SettingsButton'] } },
      errors: [{ messageId: 'nested' }],
    },
  ],
});
