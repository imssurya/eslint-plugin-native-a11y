import rule from '../../src/rules/has-valid-accessibility-value';
import { jsxTester } from '../helpers/rule-tester';

jsxTester.run('has-valid-accessibility-value', rule, {
  valid: [
    '<Slider accessibilityValue={{ min: 0, max: 100, now: 50 }} />',
    '<Slider accessibilityValue={{ min: 0, max: 10, now: 0 }} />',
    '<Slider accessibilityValue={{ min: 0, max: 10, now: 10 }} />',
    '<Slider accessibilityValue={{ text: "Half volume" }} />',
    '<Slider accessibilityValue={{ min: 0, max: 10, now: current }} />',
  ],
  invalid: [
    {
      code: '<Slider accessibilityValue="50%" />',
      errors: [{ messageId: 'notObject' }],
    },
    {
      code: '<Slider accessibilityValue={{ min: 0, max: 100 }} />',
      errors: [{ messageId: 'missingKey', data: { key: 'now' } }],
    },
    {
      code: '<Slider accessibilityValue={{ min: 0, max: 10, now: "5" }} />',
      errors: [{ messageId: 'notNumber', data: { key: 'now' } }],
    },
    {
      code: '<Slider accessibilityValue={{ min: 0, max: 10, now: 20 }} />',
      errors: [{ messageId: 'nowOutOfRange', data: { now: '20', min: '0', max: '10' } }],
    },
    {
      code: '<Slider accessibilityValue={{ min: 10, max: 100, now: 5 }} />',
      errors: [{ messageId: 'nowOutOfRange', data: { now: '5', min: '10', max: '100' } }],
    },
    {
      code: '<Slider accessibilityValue={{ min: 100, max: 10, now: 50 }} />',
      errors: [{ messageId: 'minGreaterThanMax', data: { min: '100', max: '10' } }],
    },
  ],
});
