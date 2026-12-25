# `native-a11y/has-valid-accessibility-value`

Checks that `accessibilityValue` is an object with numeric `min`, `max` and `now`, or a string `text`.

**Configs:** `recommended`, `strict`, `basic`, `ios`, `android`, `all`

## Why

Sliders, progress bars and other adjustable controls report their value through `accessibilityValue`. A malformed value is read wrong or not at all.

**WCAG:** [4.1.2 Name, Role, Value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value) (Level A)

## Examples

Incorrect:

```jsx
<Slider accessibilityValue="50%" />
<Slider accessibilityValue={{ min: 0, max: 100 }} />
<Slider accessibilityValue={{ text: 'Half', now: 50 }} />
<Slider accessibilityValue={{ min: 0, max: 10, now: 20 }} />
```

`now` outside `min`..`max` (or `min` above `max`) is reported when all of them are statically known numbers: `now: 20` with `max: 10` makes a screen reader announce the slider at 200%.

Correct:

```jsx
<Slider accessibilityValue={{ min: 0, max: 100, now: 50 }} />
<Slider accessibilityValue={{ text: 'Half volume' }} />
```

## Options

None.

## Compared with eslint-plugin-react-native-a11y

- Objects with a spread (`{ ...range, now }`) no longer report missing keys.
