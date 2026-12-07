// Runs every test case of eslint-plugin-react-native-a11y 3.5.1 against this plugin.
// The cases were extracted by scripts/extract-incumbent-corpus.mjs (MIT, see LICENSE).
// A drop-in replacement must give the same result for each one. The only allowed
// differences are listed in DIFFERENCES, each with its reason.

import { describe, expect, it } from 'vitest';
import { plugin } from '../../src/plugin';
import { lintWithRule } from '../helpers/lint';
import corpus from './incumbent-corpus.json';

interface CorpusCase {
  readonly code: string;
  readonly options?: readonly unknown[];
  readonly errors?: readonly { readonly message: string; readonly type: string }[];
  readonly output?: string;
}

interface CorpusRule {
  readonly valid: readonly CorpusCase[];
  readonly invalid: readonly CorpusCase[];
}

const rules: Record<string, CorpusRule> = corpus.rules;

/** Intentional differences, keyed by `<rule>:<valid|invalid>:<index>`. */
const DIFFERENCES: Record<string, string> = {};

function isRuleName(name: string): name is keyof typeof plugin.rules {
  return Object.hasOwn(plugin.rules, name);
}

describe('incumbent corpus (eslint-plugin-react-native-a11y 3.5.1)', () => {
  for (const [ruleName, cases] of Object.entries(rules)) {
    if (!isRuleName(ruleName)) throw new Error(`No rule ${ruleName}`);
    const rule = plugin.rules[ruleName];

    describe(ruleName, () => {
      cases.valid.forEach((testCase, index) => {
        const key = `${ruleName}:valid:${index}`;
        it.skipIf(key in DIFFERENCES)(`valid #${index}: ${testCase.code.slice(0, 60)}`, () => {
          const { reports } = lintWithRule(rule, testCase.code, testCase.options);
          expect(reports.map((r) => r.message)).toEqual([]);
        });
      });

      cases.invalid.forEach((testCase, index) => {
        const key = `${ruleName}:invalid:${index}`;
        it.skipIf(key in DIFFERENCES)(`invalid #${index}: ${testCase.code.slice(0, 60)}`, () => {
          const { reports, output } = lintWithRule(rule, testCase.code, testCase.options);
          if (ruleName === 'has-valid-accessibility-descriptors') {
            expect(reports.map((r) => r.nodeType)).toEqual((testCase.errors ?? []).map((e) => e.type));
            expect(reports.every((r) => /accessibilityLabel|aria-label/.test(r.message))).toBe(true);
          } else {
            expect(reports.map((r) => ({ message: r.message, type: r.nodeType }))).toEqual(
              (testCase.errors ?? []).map((e) => ({ message: e.message, type: e.type })),
            );
          }
          if (testCase.output !== undefined) {
            if (ruleName === 'has-valid-accessibility-descriptors') {
              // The old autofix is a suggestion here: same text, applied on request.
              expect(output).toBe(testCase.code);
              expect(reports[0]?.suggestionOutputs[0]).toBe(testCase.output);
            } else {
              expect(output).toBe(testCase.output);
            }
          }
        });
      });
    });
  }
});
