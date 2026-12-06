# `native-a11y/has-valid-accessibility-role`

Checks `accessibilityRole` and `role` against the values React Native knows.

**Configs:** `recommended`, `strict`, `basic`, `ios`, `android`, `all`

## Why

An unknown role is ignored, so the element loses its role: a screen reader stops saying "button" or "heading". `accessibilityRole` and `role` take different lists: `accessibilityRole="header"` but `role="heading"`.

`role` is only checked on React Native's own components (`View`, `Text`, `Pressable`, `Touchable*`, …) and on components listed in `touchables` through rule options or `settings['native-a11y']`. A custom component may use a `role` prop for something else, such as `<OrderStatusBadge role="buyer" />`.

**WCAG:** [4.1.2 Name, Role, Value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value) (Level A)

## Examples

Incorrect:

```jsx
<View accessibilityRole="heading" />
<View role="header" />
<View role="clickable" />
```

Correct:

```jsx
<View accessibilityRole="header" />
<View role="heading" />
<View role="button" />
```

## Options

`touchables` (string[]): your own components that pass `role` through to React Native, so their `role` is checked too.

You can also set `touchables` once in `settings['native-a11y']`; rule options are merged with project settings:

```js
{
  settings: { 'native-a11y': { touchables: ['MyButton'] } },
}

'native-a11y/has-valid-accessibility-role': ['error', { touchables: ['RuleButton'] }]
```

## Compared with eslint-plugin-react-native-a11y

- Also checks the `role` prop (React Native 0.71+), against React Native's `Role` list.
- Adds the `accessibilityRole` values React Native added since: `dropdownlist`, `grid`, `pager`, `scrollview`, `horizontalscrollview`, `viewgroup`, `webview`, `drawerlayout`, `slidingdrawer` and `iconmenu`.
- Still accepts the old plugin's `img`, `img button` and `img link`, so existing code doesn't start failing.
