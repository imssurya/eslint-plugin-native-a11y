import rule from '../../src/rules/has-valid-accessibility-value';
import { jsxTester } from '../helpers/rule-tester';

jsxTester.run('has-valid-accessibility-value', rule, {
  valid: [
    '<Slider accessibilityValue={{ min: 0, max: 100, now: 50 }} />',
    '<Slider accessibilityValue={{ text: "Half volume" }} />',
    '<Slider accessibilityValue={{ min: 0, max: 100, now: 0 }} />',
    '<Slider accessibilityValue={{ min: 0, max: 100, now: 100 }} />',
    // Dynamic values are not statically known, so no relationship is checked.
    '<Slider accessibilityValue={{ min: 0, max: 100, now }} />',
    '<Slider accessibilityValue={{ min, max, now: current }} />',
    '<Slider accessibilityValue={{ ...range, now: 50 }} />',
    // Negative values are valid: now sits exactly on the min boundary.
    '<Slider accessibilityValue={{ min: -10, max: 10, now: -10 }} />',
  ],
  invalid: [
    {
      code: '<Slider accessibilityValue={{ min: 0, max: 10, now: 20 }} />',
      errors: [{ messageId: 'nowAboveMax' }],
    },
    {
      code: '<Slider accessibilityValue={{ min: 5, max: 10, now: 2 }} />',
      errors: [{ messageId: 'nowBelowMin' }],
    },
    {
      code: '<Slider accessibilityValue={{ min: -10, max: 10, now: -20 }} />',
      errors: [{ messageId: 'nowBelowMin' }],
    },
    {
      code: '<Slider accessibilityValue={{ min: 20, max: 10, now: 15 }} />',
      errors: [{ messageId: 'minAboveMax' }],
    },
    {
      code: '<Slider accessibilityValue={{ min: 20, max: 10, now: 5 }} />',
      errors: [{ messageId: 'minAboveMax' }],
    },
  ],
});
