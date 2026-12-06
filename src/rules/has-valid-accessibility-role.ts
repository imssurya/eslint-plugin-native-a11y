import { ACCESSIBILITY_ROLES, isHostComponent, LEGACY_ACCESSIBILITY_ROLES, ROLES } from '../util/components';
import { stringListConfig } from '../util/create-rule';
import { createValidPropRule } from '../util/valid-prop-rule';

export default createValidPropRule({
  name: 'has-valid-accessibility-role',
  description:
    'Enforce that `accessibilityRole` and `role` have values React Native knows. An unknown role is ignored, so the element loses its role for screen readers.',
  props: [
    {
      prop: 'accessibilityRole',
      values: [...ACCESSIBILITY_ROLES, ...LEGACY_ACCESSIBILITY_ROLES],
      message: 'accessibilityRole must be one of defined values',
    },
    {
      prop: 'role',
      values: ROLES,
      message: 'role must be one of defined values',
      // A custom component's `role` may mean something else (`<OrderBadge role="buyer" />`).
      appliesTo: (name, options, settings) =>
        isHostComponent(name, stringListConfig(options, settings, 'touchables')),
    },
  ],
});
