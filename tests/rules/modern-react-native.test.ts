// Behaviour this plugin adds to the rules it took over from eslint-plugin-react-native-a11y:
// React Native 0.71+ `role` / `aria-*` props, crash fixes and TSX support.

import actions from '../../src/rules/has-valid-accessibility-actions';
import descriptors from '../../src/rules/has-valid-accessibility-descriptors';
import invertColors from '../../src/rules/has-valid-accessibility-ignores-invert-colors';
import role from '../../src/rules/has-valid-accessibility-role';
import state from '../../src/rules/has-valid-accessibility-state';
import { jsxTester, tsxTester } from '../helpers/rule-tester';

jsxTester.run('has-valid-accessibility-role: role prop and RN 0.88 roles', role, {
  valid: [
    '<View role="button" />',
    '<View role="heading" />',
    '<View role="slider" />',
    '<View accessibilityRole="dropdownlist" />',
    '<View accessibilityRole="grid" />',
    '<View accessibilityRole="pager" />',
    '<View role={dynamicRole} />',
    // A custom component's own `role` prop (found in a real app: buyer or seller).
    '<OrderStatusBadge status={status} role="buyer" />',
    {
      code: '<SettingsBadge role="buyer" />',
      settings: { 'native-a11y': { touchables: ['SettingsButton'] } },
    },
  ],
  invalid: [
    { code: '<View role="clickable" />', errors: [{ messageId: 'invalid1' }] },
    { code: '<View role="header" />', errors: [{ messageId: 'invalid1' }] },
    { code: '<View accessibilityRole="heading" />', errors: [{ messageId: 'invalid0' }] },
    { code: '<Pressable role="buyer" />', errors: [{ messageId: 'invalid1' }] },
    {
      code: '<MyButton role="clickable" />',
      options: [{ touchables: ['MyButton'] }],
      errors: [{ messageId: 'invalid1' }],
    },
    {
      code: '<SettingsButton role="clickable" />',
      settings: { 'native-a11y': { touchables: ['SettingsButton'] } },
      errors: [{ messageId: 'invalid1' }],
    },
    {
      code: '<><View role="clickable" /><SettingsBadge role="buyer" /></>',
      settings: { 'native-a11y': { touchables: 'MyButton' } },
      errors: [{ messageId: 'invalid1' }],
    },
  ],
});

jsxTester.run('has-valid-accessibility-descriptors: aria labels count', descriptors, {
  valid: [
    '<Pressable aria-label="Close"><CloseIcon /></Pressable>',
    '<Pressable aria-labelledby="close-label"><CloseIcon /></Pressable>',
    '<TextInput accessibilityLabelledBy="email-label" />',
    // Hidden from screen readers on both platforms (a duplicate of another control).
    '<Pressable accessibilityElementsHidden importantForAccessibility="no-hide-descendants" onPress={pick} />',
    '<Pressable aria-hidden onPress={pick} />',
  ],
  invalid: [
    {
      code: '<Pressable onPress={close}><CloseIcon /></Pressable>',
      errors: [
        {
          messageId: 'missingDescriptors',
          suggestions: [
            {
              messageId: 'addButtonRole',
              output: '<Pressable accessibilityRole="button" onPress={close}><CloseIcon /></Pressable>',
            },
          ],
        },
      ],
    },
  ],
});

jsxTester.run('has-valid-accessibility-actions: no crash on runtime-built actions', actions, {
  valid: [
    // FormidableLabs/eslint-plugin-react-native-a11y#169: this used to crash ESLint.
    `<View
      accessibilityActions={[
        ...(index > 0 ? [{ name: 'decrement' }] : []),
        ...(index < items.length - 1 ? [{ name: 'increment' }] : []),
      ]}
      onAccessibilityAction={onAction}
    />`,
    '<View accessibilityActions={[baseAction, { name: "activate" }]} onAccessibilityAction={onAction} />',
    '<View accessibilityActions={[{ name: actionName, label }]} onAccessibilityAction={onAction} />',
  ],
  invalid: [
    {
      code: '<View accessibilityActions={[...extra, { name: "cut" }]} onAccessibilityAction={onAction} />',
      errors: [{ messageId: 'missingLabel', data: { name: 'cut' } }],
    },
  ],
});

jsxTester.run('has-valid-accessibility-state: mixed literal and dynamic values', state, {
  valid: ['<View accessibilityState={{ disabled: isDisabled, checked: "mixed" }} />'],
  invalid: [
    {
      code: '<View accessibilityState={{ disabled: "yes", selected: isSelected }} />',
      errors: [{ messageId: 'notBoolean', data: { key: 'disabled' } }],
    },
  ],
});

jsxTester.run('has-valid-accessibility-ignores-invert-colors: imports read from the AST', invertColors, {
  valid: [
    // Double quotes and line breaks: the old regex missed this import.
    `import {
       Image,
       View,
     } from "react-native";
     const A = () => <Image accessibilityIgnoresInvertColors />;`,
    `import { Image } from 'expo-image';
     const A = () => <Image />;`,
  ],
  invalid: [
    {
      code: `import {
         Image,
         View,
       } from "react-native";
       const A = () => <View><Image /></View>;`,
      errors: [{ messageId: 'willInvert' }],
    },
  ],
});

tsxTester.run('has-valid-accessibility-state (TSX)', state, {
  valid: ['const a = <View accessibilityState={{ disabled: true } as const} />;'],
  invalid: [
    {
      code: 'const a = <View accessibilityState={{ pressed: true } satisfies object} />;',
      errors: [{ messageId: 'invalidKey', data: { key: 'pressed' } }],
    },
  ],
});
