# `native-a11y/has-valid-accessibility-state`

Checks that `accessibilityState` is an object with known keys and values.

**Configs:** `recommended`, `strict`, `basic`, `ios`, `android`, `all`

## Why

`disabled`, `selected`, `busy` and `expanded` take booleans; `checked` takes a boolean or `"mixed"`. Other keys are ignored by React Native.

**WCAG:** [4.1.2 Name, Role, Value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value) (Level A)

## Examples

Incorrect:

```jsx
<View accessibilityState="disabled" />
<View accessibilityState={{ pressed: true }} />
<View accessibilityState={{ disabled: 'yes' }} />
```

Correct:

```jsx
<View accessibilityState={{ disabled: true, checked: 'mixed' }} />
<View accessibilityState={{ selected: isSelected }} />
```

## Options

None.

## Compared with eslint-plugin-react-native-a11y

- Checks each literal value even when other values in the object are dynamic. The old rule skipped the whole object when any value was not a literal.
- Offers a suggestion to replace `"true"` and `"false"` string values with the corresponding boolean literal.
