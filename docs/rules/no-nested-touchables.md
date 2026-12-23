# `native-a11y/no-nested-touchables`

Disallows touchables (and `Button`) inside an element with `accessible={true}`. Your own components with one of those names count too: they're just as hard to reach in there.

**Configs:** `recommended`, `strict`, `basic`, `ios`, `android`, `all`

## Why

An accessible element is one stop for a screen reader. Controls inside it can't be focused or activated on their own.

**WCAG:** [2.1.1 Keyboard](https://www.w3.org/WAI/WCAG22/Understanding/keyboard) (Level A), [4.1.2 Name, Role, Value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)

## Examples

Incorrect:

```jsx
<View accessible={true}>
  <Text>Order #1234</Text>
  <Pressable onPress={cancel}><Text>Cancel</Text></Pressable>
</View>
```

Correct:

```jsx
<View>
  <View accessible={true}><Text>Order #1234</Text></View>
  <Pressable onPress={cancel}><Text>Cancel</Text></Pressable>
</View>
```

## Options

`touchables` (string[]): extra components to treat like `Pressable` and the `Touchable*` components, for example your own `Button`.

You can also set `touchables` once in `settings['native-a11y']`; rule options are merged with project settings:

```js
{
  settings: { 'native-a11y': { touchables: ['MyButton'] } },
}

'native-a11y/no-nested-touchables': ['error', { touchables: ['RuleButton'] }]
```

## Compared with eslint-plugin-react-native-a11y

- `accessible={someVariable}` is no longer treated as `true`.
