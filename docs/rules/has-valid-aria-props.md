# `native-a11y/has-valid-aria-props`

Checks the `aria-*` props React Native supports (0.71 and later) and their value types.

**Configs:** `recommended`, `strict`

## Why

React Native only implements some ARIA props: `aria-label`, `aria-labelledby`, `aria-hidden`, `aria-live`, `aria-modal`, `aria-busy`, `aria-checked`, `aria-disabled`, `aria-expanded`, `aria-selected`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-valuetext`. Any other `aria-*` prop (for example `aria-describedby` or `aria-pressed`) is silently ignored on iOS and Android.

Boolean props need real booleans. `aria-hidden="true"` passes a string, which TypeScript catches but plain JavaScript does not. When a boolean prop or `aria-checked` is given `"true"` or `"false"`, the rule offers a quick-fix suggestion to replace it with `{true}` or `{false}`.

Lower-case DOM elements (`<div>`) are skipped; use eslint-plugin-jsx-a11y for those. Unsupported `aria-*` props are only reported on React Native's own components (and your `touchables` from rule options or `settings['native-a11y']`) outside `.web.*` files: a shared design-system component or a `.web.js`/`.web.jsx`/`.web.ts`/`.web.tsx` file may use them on the web. Value types are checked on every component and file.

**WCAG:** [4.1.2 Name, Role, Value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value) (Level A)

## Examples

Incorrect:

```jsx
<View aria-describedby="hint" />
<View aria-hidden="true" />
<View aria-checked="true" />
<View aria-live="rude" />
<Slider aria-valuenow="42" />
<View aria-label="" />
```

Correct:

```jsx
<View aria-label="Volume" aria-valuemin={0} aria-valuemax={100} aria-valuenow={42} />
<View aria-hidden={true} />
<View aria-checked="mixed" />
<View aria-live="polite" />
```

## Options

`allow` (string[]): `aria-*` props to accept anyway, for example when the same code also runs on the web through react-native-web.

`touchables` (string[]): extra components to treat like React Native components when validating unsupported `aria-*` props.

Both lists can be configured at rule level. `touchables` can also be set once in `settings['native-a11y']`; settings and rule options are merged:

```js
{
  settings: { 'native-a11y': { touchables: ['MyButton'] } },
}

'native-a11y/has-valid-aria-props': ['error', {
  allow: ['aria-describedby'],
  touchables: ['RuleButton'],
}]
```

## Compared with eslint-plugin-react-native-a11y

New rule.
