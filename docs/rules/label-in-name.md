# `native-a11y/label-in-name`

Enforces that a touchable's `accessibilityLabel` or `aria-label` contains its visible `Text` (WCAG 2.5.3).

**Configs:** `strict`

## Why

People using Voice Control (iOS) or Voice Access (Android) press a button by saying what's on it. If a button shows "Save" but its `accessibilityLabel` is "Submit form", saying "tap Save" does nothing.

Comparison is case-insensitive and ignores punctuation and extra whitespace. Dynamic labels, dynamic text children and spread props are skipped.

**WCAG:** [2.5.3 Label in Name](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name) (Level A)

## Examples

Incorrect:

```jsx
<Pressable accessibilityLabel="Submit form" onPress={save}>
  <Text>Save</Text>
</Pressable>
```

Correct:

```jsx
<Pressable accessibilityLabel="Save draft" onPress={save}>
  <Text>Save</Text>
</Pressable>
```
