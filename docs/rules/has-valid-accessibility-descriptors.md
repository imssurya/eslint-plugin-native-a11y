# `native-a11y/has-valid-accessibility-descriptors`

Requires touchables and `TextInput` to describe themselves to assistive technology: a role, a label, accessibility actions, or an explicit `accessible` prop.

**Configs:** `recommended`, `strict`, `basic`, `ios`, `android`, `all`

## Why

Without a role or a label, a screen reader can't say what a control is. Touchables and `TextInput` each report a tailored message listing every accepted prop (`accessibilityRole`, `role`, `accessibilityLabel`, `aria-label`, `aria-labelledby`, `accessibilityLabelledBy`, `accessibilityActions`, or `accessible`), so no extra `accessibilityHint` is requested. Elements with spread props are skipped, because the props may come from the spread.

Elements hidden from screen readers on both platforms are skipped: `aria-hidden={true}`, or `accessibilityElementsHidden` (iOS) together with `importantForAccessibility="no-hide-descendants"` (Android).

**WCAG:** [4.1.2 Name, Role, Value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value) (Level A)

## Examples

Incorrect:

```jsx
<TouchableOpacity onPress={goBack}>
  <Text>Back</Text>
</TouchableOpacity>

<TextInput />
```

Correct:

```jsx
<TouchableOpacity accessibilityRole="button" onPress={goBack}>
  <Text>Back</Text>
</TouchableOpacity>

<Pressable role="button" onPress={goBack}><Text>Back</Text></Pressable>

<TextInput aria-label="Email" />
```

## Options

`touchables` (string[]): extra components to treat like `Pressable` and the `Touchable*` components, for example your own `Button`.

You can also set `touchables` once in `settings['native-a11y']`; rule options are merged with project settings:

```js
{
  settings: { 'native-a11y': { touchables: ['MyButton'] } },
}

'native-a11y/has-valid-accessibility-descriptors': ['error', { touchables: ['RuleButton'] }]
```

## Compared with eslint-plugin-react-native-a11y

- `aria-label`, `aria-labelledby` and `accessibilityLabelledBy` now count as a label.
- Elements hidden from screen readers on both platforms are no longer reported.
- The old autofix is now an editor **suggestion**. `--fix` used to insert `accessibilityRole="button"` or `accessibilityLabel="Text input field"` everywhere, which silenced the rule without making anything accessible. The suggestion inserts the same text when you pick it.
