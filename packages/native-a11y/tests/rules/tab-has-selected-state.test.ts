import rule from '../../src/rules/tab-has-selected-state';
import { pressable, testRule, text } from '../helpers';

testRule(rule, {
  valid: [
    { name: 'tab with accessibilityState', tree: pressable({ role: 'tab', accessibilityState: { selected: true } }, text('Orders')) },
    { name: 'tab with aria-selected false', tree: pressable({ role: 'tab', 'aria-selected': false }, text('Orders')) },
    { name: 'tab with accessibilityRole', tree: pressable({ accessibilityRole: 'tab', accessibilityState: { selected: false } }, text('Orders')) },
    { name: 'not a tab', tree: pressable({ role: 'button' }, text('Save')) },
  ],
  invalid: [
    { name: 'tab without selected state', tree: pressable({ role: 'tab' }, text('Orders')), messages: ['has the role "tab" but no selected state'] },
    { name: 'tab with string aria-selected', tree: pressable({ role: 'tab', 'aria-selected': 'true' }, text('Orders')), messages: ['no selected state'] },
    { name: 'tab with mixed', tree: pressable({ role: 'tab', 'aria-selected': 'mixed' }, text('Orders')), messages: ['no selected state'] },
  ],
});
