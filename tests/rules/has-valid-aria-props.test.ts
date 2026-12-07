import rule from '../../src/rules/has-valid-aria-props';
import { jsxTester } from '../helpers/rule-tester';

jsxTester.run('has-valid-aria-props', rule, {
  valid: [
    '<View aria-label="Close" aria-hidden={false} aria-live="polite" />',
    '<View aria-checked="mixed" aria-selected aria-disabled={isDisabled} />',
    '<View aria-valuemin={0} aria-valuemax={100} aria-valuenow={42} aria-valuetext="42 percent" />',
    '<View aria-labelledby="title" aria-modal={true} aria-busy={false} aria-expanded={open} />',
    '<View aria-label={t("close")} aria-valuenow={-1} />',
    // DOM elements are left to eslint-plugin-jsx-a11y.
    '<div aria-describedby="hint" />',
    { code: '<View aria-describedby="hint" />', options: [{ allow: ['aria-describedby'] }] },
    // A shared design-system component may use aria-describedby on the web.
    '<DesignButton aria-describedby="hint" />',
    { code: '<View aria-describedby="hint" />', filename: 'Button.web.tsx' },
    { code: '<Pressable aria-pressed={true} />', filename: 'Button.web.js' },
  ],
  invalid: [
    {
      code: '<View aria-describedby="hint" />',
      errors: [{ messageId: 'unsupported', data: { prop: 'aria-describedby' } }],
    },
    {
      code: '<Pressable aria-pressed={true} />',
      errors: [{ messageId: 'unsupported', data: { prop: 'aria-pressed' } }],
    },
    {
      code: '<View aria-hidden="true" />',
      errors: [{ messageId: 'notBoolean', data: { prop: 'aria-hidden' } }],
    },
    {
      code: '<DesignButton aria-hidden="true" />',
      errors: [{ messageId: 'notBoolean', data: { prop: 'aria-hidden' } }],
    },
    {
      code: '<View aria-disabled={1} />',
      errors: [{ messageId: 'notBoolean', data: { prop: 'aria-disabled' } }],
    },
    { code: '<View aria-checked="true" />', errors: [{ messageId: 'notChecked' }] },
    { code: '<View aria-live="rude" />', errors: [{ messageId: 'notLive' }] },
    {
      code: '<View aria-valuenow="42" />',
      errors: [{ messageId: 'notNumber', data: { prop: 'aria-valuenow' } }],
    },
    {
      code: '<View aria-label={42} />',
      errors: [{ messageId: 'notString', data: { prop: 'aria-label' } }],
    },
    {
      code: '<View aria-label="" />',
      errors: [{ messageId: 'emptyString', data: { prop: 'aria-label' } }],
    },
    {
      code: '<View aria-hidden="true" />',
      filename: 'Button.web.tsx',
      errors: [{ messageId: 'notBoolean', data: { prop: 'aria-hidden' } }],
    },
  ],
});
