# Changelog

## 0.2.0 (2026-12-23)

Upgrading can fail tests that passed before: `switch-has-name` and `text-contrast` are on by default.

- Error paths name your components under React Native Testing Library 14 too. Its test-renderer keeps host views only, so paths read `View > View`; component names now come from each element's `unstable_fiber` where it exists, with the host-only path as the fallback. Paths also skip React Native's own `View`/`Text` wrapper when it repeats the host's name, so `ListingScreen > View > Pressable > View` instead of `View > View > View > View` ([#50](https://github.com/imssurya/eslint-plugin-native-a11y/pull/50), thanks @DYYKARE).
- New rule `switch-has-name`: a switch needs an accessible name that says what it turns on or off, or it's announced as just "switch, off" (WCAG 4.1.2). On by default ([#24](https://github.com/imssurya/eslint-plugin-native-a11y/pull/24), thanks @TariQMah).
- New rule `text-contrast`: a `Text` with a literal `color` on a literal `backgroundColor` (its own or its nearest ancestor's) needs a contrast ratio of 4.5:1, or 3:1 for large text (WCAG 1.4.3). On by default ([#48](https://github.com/imssurya/eslint-plugin-native-a11y/pull/48), thanks @ardaemirokutan).

## 0.1.0 (2026-12-06)

First release.

- `toBeAccessible()` for Jest (`native-a11y/extend-expect`) and Vitest (`native-a11y/vitest`); `checkAccessibility()`, `configure()`.
- Reads React Native Testing Library 14 (test-renderer), RNTL 13 and react-test-renderer trees, and `toJSON()` output. No runtime dependencies.
- 11 rules: `pressable-has-name`, `pressable-has-role`, `text-input-has-name`, `image-has-name`, `heading-has-name`, `toggle-has-state`, `adjustable-has-value`, `no-nested-interactive`, `touch-target-size`, `no-disabled-font-scaling`, `label-not-test-id`.
- Checked against real React Native 0.88 renders under both renderers (`integration/`).
