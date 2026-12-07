import rule from '../../src/rules/has-valid-accessibility-state';
import { jsxTester } from '../helpers/rule-tester';

jsxTester.run('has-valid-accessibility-state', rule, {
  valid: [
    '<View accessibilityState={{ disabled: true, checked: "mixed" }} />',
    '<View accessibilityState={{ selected: isSelected }} />',
    '<View accessibilityState={{ busy: false, expanded: true }} />',
  ],
  invalid: [
    {
      code: '<View accessibilityState="disabled" />',
      errors: [{ messageId: 'notObject' }],
    },
    {
      code: '<View accessibilityState={{ pressed: true }} />',
      errors: [{ messageId: 'invalidKey', data: { key: 'pressed' } }],
    },
    {
      code: '<View accessibilityState={{ disabled: "yes" }} />',
      errors: [{ messageId: 'notBoolean', data: { key: 'disabled' } }],
    },
    {
      code: '<View accessibilityState={{ disabled: "true" }} />',
      errors: [
        {
          messageId: 'notBoolean',
          data: { key: 'disabled' },
          suggestions: [
            {
              messageId: 'replaceWithBoolean',
              data: { value: 'true', replacement: 'true' },
              output: '<View accessibilityState={{ disabled: true }} />',
            },
          ],
        },
      ],
    },
    {
      code: '<View accessibilityState={{ checked: "false" }} />',
      errors: [
        {
          messageId: 'checkedValue',
          suggestions: [
            {
              messageId: 'replaceWithBoolean',
              data: { value: 'false', replacement: 'false' },
              output: '<View accessibilityState={{ checked: false }} />',
            },
          ],
        },
      ],
    },
  ],
});
