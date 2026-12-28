# `native-a11y/has-autofill-props`

Enforces that a password `TextInput` has `autoComplete` or `textContentType`.

**Configs:** `strict`

## Why

A `TextInput` with `secureTextEntry` is almost always a password field. Password managers on iOS and Android offer to fill it when the app says what the field is for. Without that, people have to remember and type the password themselves, which is harder for many people with motor or cognitive disabilities.

The rule reports a `TextInput` whose `secureTextEntry` is true and that has neither prop. It skips inputs with spread props and dynamic `secureTextEntry` values.

**WCAG:** [1.3.5 Identify Input Purpose](https://www.w3.org/WAI/WCAG22/Understanding/identify-input-purpose) (Level AA)

## Examples

Incorrect:

```jsx
<TextInput secureTextEntry />
```

Correct:

```jsx
<TextInput secureTextEntry autoComplete="password" />
<TextInput secureTextEntry textContentType="newPassword" />
<TextInput secureTextEntry autoComplete="off" />
```

`autoComplete` works on both platforms. `textContentType` works on iOS only.

## Options

None.

## Compared with eslint-plugin-react-native-a11y

New rule. It was first proposed by @nobuhiko in [FormidableLabs/eslint-plugin-react-native-a11y#172](https://github.com/FormidableLabs/eslint-plugin-react-native-a11y/pull/172).
