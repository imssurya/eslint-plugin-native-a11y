# `native-a11y/has-valid-accessibility-language`

Enforces that `accessibilityLanguage` is a well-formed BCP 47 language tag.

**Configs:** `recommended`, `strict`

## Why

On iOS, VoiceOver uses `accessibilityLanguage` to switch to the right pronunciation and voice for an element. When the tag is malformed (for example `"en_US"` with an underscore, `"english"`, or an empty string), VoiceOver ignores it and reads the text in the system language instead.

**WCAG:** [3.1.2 Language of Parts](https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts) (Level AA)

## Examples

Incorrect:

```jsx
<Text accessibilityLanguage="en_US">Hello</Text>
<Text accessibilityLanguage="english">Hello</Text>
<Text accessibilityLanguage="">Hello</Text>
<Text accessibilityLanguage={123}>Hello</Text>
<Text accessibilityLanguage>Hello</Text>
```

Correct:

```jsx
<Text accessibilityLanguage="en">Hello</Text>
<Text accessibilityLanguage="en-US">Hello</Text>
<Text accessibilityLanguage="ta-IN">வணக்கம்</Text>
<Text accessibilityLanguage="zh-Hans-CN">你好</Text>
<Text accessibilityLanguage={locale}>Hello</Text>
```

## Options

None.

## Compared with eslint-plugin-react-native-a11y

New rule.
