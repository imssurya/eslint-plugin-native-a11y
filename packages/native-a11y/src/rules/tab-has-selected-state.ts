import { selectedState, roleOf } from '../element';
import type { AuditRule } from '../rule';
import { describeElement } from '../rule';

const rule: AuditRule = {
  id: 'tab-has-selected-state',
  wcag: ['4.1.2'],
  description: 'Tabs say whether they are selected.',
  fix: 'Set accessibilityState={{ selected }} or aria-selected (true or false).',
  check(element) {
    const role = roleOf(element);
    if (role !== 'tab') return null;
    const selected = selectedState(element);
    if (typeof selected === 'boolean') return null;
    return `${describeElement(element)} has the role "tab" but no selected state, so screen readers can't say which tab is selected.`;
  },
};

export default rule;
