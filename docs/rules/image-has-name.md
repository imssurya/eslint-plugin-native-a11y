# `native-a11y/image-has-name`

Require an accessible name on images screen readers stop on, or mark them decorative.

**Configs:** `strict`

## Why

Screen readers announce an image with no name as just "image", so people cannot tell what it shows. A name from the image's own props — `accessibilityLabel`, `aria-label` or `alt` — tells them. A name on a parent `View` does not count: it names the view, not the image.

Only images screen readers stop on are reported: an image with `accessible` set, an `alt` prop, or a `role`/`accessibilityRole` of `image` or `img`. A dynamic `accessible` value cannot be resolved, so it is left alone. `alt` both makes the image a stop and names it — an empty `alt` is a stop with no name.

If the image is decorative, say so with `accessible={false}` (or `aria-hidden`) instead of giving it a name. A name that is dynamic — a variable, a call, or a spread — is left alone: the rule only reports a name it can see is empty, or no name at all.

This mirrors the `image-has-name` audit rule in `packages/native-a11y`, which checks the same thing at test time.

**WCAG:** [1.1.1 Non-text Content](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html) (Level A)

## Examples

Incorrect:

```tsx
<Image accessible source={cat} />
<Image alt="" source={cat} />
<Image accessible accessibilityLabel="" source={cat} />
<Image role="image" source={cat} />
```

Correct:

```tsx
<Image accessible accessibilityLabel="A cat sitting on a windowsill" source={cat} />
<Image accessible aria-label="A cat sitting on a windowsill" source={cat} />
<Image alt="A cat sitting on a windowsill" source={cat} />
<Image accessible={false} source={decoration} />
// Not stopped on, so no name is needed.
<Image source={cat} />
<View accessibilityLabel="A cat">
  <Image source={cat} />
</View>
```

## Options

None.

## Compared with eslint-plugin-react-native-a11y

New rule.
