# `native-a11y/has-accessibility-props`

**Deprecated.** On touchables, requires either `accessibilityRole` or both of the removed `accessibilityTraits` and `accessibilityComponentType` props.

**Configs:** `strict`, `basic`, `ios`, `android`, `all`

## Why

Kept so configs written for eslint-plugin-react-native-a11y keep working. React Native removed `accessibilityTraits` and `accessibilityComponentType`; use `accessibilityRole` or `role`.

**WCAG:** Not applicable.

## Examples

Incorrect:

```jsx
<TouchableOpacity accessibilityRole="button" accessibilityTraits="button" />
```

Correct:

```jsx
<TouchableOpacity accessibilityRole="button" />
```

## Options

`touchables` (string[]): extra components to treat like `Pressable` and the `Touchable*` components, for example your own `Button`.

You can also set `touchables` once in `settings['native-a11y']`; rule options are merged with project settings:

```js
{
  settings: { 'native-a11y': { touchables: ['MyButton'] } },
}

'native-a11y/has-accessibility-props': ['error', { touchables: ['RuleButton'] }]
```
