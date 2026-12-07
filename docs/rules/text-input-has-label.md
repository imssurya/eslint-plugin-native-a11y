# `native-a11y/text-input-has-label`

Enforces that `TextInput` has a label. A placeholder is not a label.

**Configs:** `strict`

## Why

A placeholder disappears as soon as people type, and some screen readers stop announcing it then. A `TextInput` named only by its placeholder, or by nothing, is announced as "text field", so people can't tell which field they are in.

The rule accepts `accessibilityLabel`, `aria-label`, `aria-labelledby` and `accessibilityLabelledBy`. It reports a `TextInput` with none of them, and a label that is known to be empty (`accessibilityLabel=""`). It offers to copy a known placeholder into `accessibilityLabel` as a suggestion, not an autofix, because placeholder copy such as "e.g. jane@example.com" is not always a good label.

A dynamic label (`accessibilityLabel={t('email')}`), spread props, `TextInput` imported from another package (such as `react-native-paper`), and inputs hidden from screen readers on both platforms are not reported.

[has-valid-accessibility-descriptors](has-valid-accessibility-descriptors.md) also reports a `TextInput` without a label, with a generic message. This rule says what is wrong and how to fix it, so it is in `strict` only, to avoid two reports for the same input in `recommended`.

**WCAG:** [3.3.2 Labels or Instructions](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions) (Level A), [4.1.2 Name, Role, Value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value) (Level A)

## Examples

Incorrect:

```jsx
<TextInput placeholder="Email" />
<TextInput value={email} onChangeText={setEmail} />
<TextInput accessibilityLabel="" placeholder="Email" />
```

Correct:

```jsx
<TextInput accessibilityLabel="Email" placeholder="jane@example.com" />
<Text nativeID="email-label">Email</Text>
<TextInput aria-labelledby="email-label" />
<TextInput accessibilityLabel={t('email')} />
```

## Options

None.

## Compared with eslint-plugin-react-native-a11y

New rule.
