# `tab-has-selected-state`

Tabs say whether they are selected.

## Why

A custom tab built from `Pressable` must expose whether it is the selected one, or screen readers can't tell which tab is selected.

**WCAG:** [4.1.2 Name, Role, Value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)

## Examples

Reported:

```jsx
<Pressable role="tab" onPress={selectTab}><Text>Orders</Text></Pressable>
```

Accepted:

```jsx
<Pressable role="tab" aria-selected={active} onPress={selectTab}><Text>Orders</Text></Pressable>
```

## Options

None.
