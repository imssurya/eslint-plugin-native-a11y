# `native-a11y/has-accessibility-hint`

Requires an `accessibilityHint` wherever there is an `accessibilityLabel`.

**Configs:** `basic`, `ios`, `android`, `all`

## Why

A hint tells people what will happen when they activate an element, when the label doesn't make that clear. Apple and Google treat hints as optional, and many users turn them off, so this rule is not in `recommended` or `strict`. To use it, turn it on by name: `'native-a11y/has-accessibility-hint': 'error'`.

**WCAG:** [3.3.2 Labels or Instructions](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions) (advisory)

## Examples

Incorrect:

```jsx
<Pressable accessibilityLabel="Archive" onPress={archive} />
```

Correct:

```jsx
<Pressable accessibilityLabel="Archive" accessibilityHint="Moves the conversation to the archive" onPress={archive} />
```

## Options

None.
