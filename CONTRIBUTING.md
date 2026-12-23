# Contributing

Thanks for helping make React Native apps accessible. Small pull requests are the best kind: one rule, one fix or one false positive at a time.

The [roadmap](https://github.com/imssurya/eslint-plugin-native-a11y/issues/64) lists everything that's up for grabs, by size. You don't need to be an accessibility expert: each issue says what the problem is and who it affects. Questions are welcome in the issue or in [Discussions](https://github.com/imssurya/eslint-plugin-native-a11y/discussions/categories/q-a). Everyone here follows the [code of conduct](CODE_OF_CONDUCT.md).

## Pick an issue

Issues labelled [`good first issue`](https://github.com/imssurya/eslint-plugin-native-a11y/issues?q=is%3Aopen+label%3A%22good+first+issue%22+no%3Aassignee) or [`help wanted`](https://github.com/imssurya/eslint-plugin-native-a11y/issues?q=is%3Aopen+label%3A%22help+wanted%22+no%3Aassignee) are ready to work on. Comment `/assign` on one and it's assigned to you, so two people don't build the same thing. If you can't finish it, comment `/unassign` so someone else can pick it up. For anything else, open an issue first and we'll agree on the approach.

Good first issues are for your first contribution here. Please take one at a time, and once you've had one merged, pick from `help wanted` instead, so newcomers always have somewhere to start.

Comment `/assign` first; PRs for issues assigned to someone else, or opened without asking, may be closed.

## Help without writing a rule

- **Try it on your app** and [report what's wrong](https://github.com/imssurya/eslint-plugin-native-a11y/issues/new?template=false-positive.yml). A rule that reports correct code is the most useful bug report there is.
- **Tell us what gets in your way.** If you use a screen reader, larger text or voice control, say which problems you run into most in mobile apps, in [Ideas](https://github.com/imssurya/eslint-plugin-native-a11y/discussions/categories/ideas).
- **Improve the docs.** If a page was unclear to you, it's unclear to others.

## Set up

```sh
npm install
npm test            # unit tests and the compatibility corpus
ESLINT_MAJOR=8 npm test  # the same on ESLint 8.57 (eslintrc); also 9. CI runs both
npm run typecheck
npm run test:smoke  # builds, then lints a fixture in ESLint 8, 9, 10 and Oxlint
```

Node.js 20 or later for development. The project uses npm.

## Add a rule

1. **Open an issue first** (use the "Rule proposal" template). Say what it catches, which WCAG criterion it maps to, and show code that is wrong and code that is right. Agreeing on scope first saves you rework.
2. Create `src/rules/<rule-name>.ts`. Copy a small rule as a template, for example [no-test-id-as-label](src/rules/no-test-id-as-label.ts):
   - build it with `createRule(name, { meta, createOnce })` from `src/util/create-rule.ts`. `createOnce` is Oxlint's faster API: it runs once and its visitors are reused for every file, so read `context.options`, `context.settings` and `context.filename`, and reset any per-file state, in a `before()` visitor, never in the body of `createOnce` (ESLint gets a `create` that does the same). `createRule` still accepts a plain `create`, which is passed through unchanged, but new rules should use `createOnce`
   - read props with the helpers in `src/util/jsx.ts`
   - find React Native's components with `createComponentNames` from `src/util/component-names.ts`, and call its `reset()` in `before()`. It knows that `Btn` is `Pressable` after `import { Pressable as Btn }`, and that a `Pressable` from the project's own files isn't React Native's
   - read values with `attributeValue` from `src/util/static-value.ts`, and **only report values that are `known`**: a variable, a call or a condition must never cause a report
   - use `messageId`s and plain-English messages that say what to do
3. Register it in `src/rules/index.ts`. Add it to `strict` in `src/configs.ts`; add it to `recommended` only if it has close to no false positives.
4. Add `tests/rules/<rule-name>.test.ts` with valid and invalid cases. Include the tricky ones: spread props, dynamic values, a component of the project's own with the same name, and TSX (`tsxTester`).
5. Add `docs/rules/<rule-name>.md` (same sections as the other pages) and a row in the README's rules table.
6. Run `npm run check`.

Don't edit `tests/compat/incumbent-corpus.json`: it is the old plugin's test suite and proves this one is a drop-in replacement. If a change must break one of those cases on purpose, add it to `DIFFERENCES` in `tests/compat/incumbent-corpus.test.ts` with the reason, and explain it in the pull request.

## Add a test-time rule

Rules for [`native-a11y`](packages/native-a11y) check the rendered tree instead of the source.

1. Create `packages/native-a11y/src/rules/<rule-name>.ts`, using [label-not-test-id](packages/native-a11y/src/rules/label-not-test-id.ts) as a template.
   - A rule has an `id`, its `wcag` criteria, a `description` and a one-line `fix`.
   - Its `check(element, { root, options })` returns one sentence about what is wrong, or `null`.
   - Use the helpers in `src/element.ts` (`isInteractive`, `roleOf`…) and `src/name.ts` (`accessibleName`).
2. Add it to `packages/native-a11y/src/rules/index.ts`.
3. Add `packages/native-a11y/tests/rules/<rule-name>.test.ts` with `testRule(...)`. The fixtures in `tests/helpers.ts` (`pressable`, `text`, `textInput`, `image`) are shaped like what React Native renders.
4. Add `packages/native-a11y/docs/rules/<rule-name>.md` and a row in its README.
5. Run `npm run check:native-a11y`. If the rule depends on how a real component renders, add a case to `packages/native-a11y/integration/tests/real-components.test.js` and run `npm run test:integration` (it installs React Native there the first time: `npm ci --prefix packages/native-a11y/integration`). CI also runs those tests on Expo SDK 54 (React Native 0.81, React 19.1) from `packages/native-a11y/integration-expo54`; to try that locally, `npm ci --prefix packages/native-a11y/integration-expo54` once, then `npm run test:integration:expo54`.

## Report a false positive

Open a "False positive" issue with the smallest code that triggers it, the rule, and what you expected. A failing test case in a pull request is even better.

## Docs

The docs site, https://imssurya.github.io/eslint-plugin-native-a11y/, is built from the READMEs and the `docs/rules` folders, so edit those rather than `website/`. To preview it:

```sh
cd website
npm install
npm run dev
```

## Pull requests

- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/), for example `feat(has-accessible-name): support textComponents` or `fix(has-valid-aria-props): allow aria-valuetext=""`.
- Keep the pull request to one change, with tests.
- AI tools are fine to use. You must understand every line you submit and be able to answer review questions about it. Write the pull request description yourself, and say if an AI tool wrote a large part of the code.

## Code style

TypeScript in strict mode: no `any`, no `as` without a comment saying why, explicit return types on exported functions, `interface` for object shapes and `type` for unions. File names are kebab-case.
