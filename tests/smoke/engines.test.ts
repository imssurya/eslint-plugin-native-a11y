// Lints one fixture with the BUILT plugin (dist/) in ESLint 8 (eslintrc), ESLint 9,
// ESLint 10 and Oxlint, and checks that all four report the same problems.
// Run with `npm run test:smoke` (it builds first).

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const root = join(import.meta.dirname, '..', '..');
const fixture = join(root, 'tests', 'fixtures', 'screen.jsx');
const code = readFileSync(fixture, 'utf8');
const plugin: unknown = require(join(root, 'dist', 'index.js'));

interface Problem {
  readonly line: number;
  readonly column: number;
  readonly rule: string;
}

function sorted(problems: readonly Problem[]): string[] {
  return problems.map((p) => `${p.line}:${p.column} ${p.rule}`).sort();
}

function strictConfig(): Record<string, unknown> {
  const configs: unknown = Reflect.get(Object(plugin), 'configs');
  return Reflect.get(Object(configs), 'strict');
}

async function eslintFlat(moduleName: string): Promise<Problem[]> {
  const { ESLint } = require(moduleName);
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: [{ files: ['**/*.jsx'] }, strictConfig()],
  });
  const [result] = await eslint.lintText(code, { filePath: fixture });
  return result.messages.map((m: { line: number; column: number; ruleId: string }) => ({
    line: m.line,
    column: m.column,
    rule: m.ruleId.replace('native-a11y/', ''),
  }));
}

async function eslint8Legacy(): Promise<Problem[]> {
  const { ESLint } = require('eslint-v8');
  const configs: unknown = Reflect.get(Object(plugin), 'configs');
  const eslint = new ESLint({
    useEslintrc: false,
    overrideConfig: {
      ...Reflect.get(Object(configs), 'strict-legacy'),
      parserOptions: { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true } },
    },
    plugins: { 'native-a11y': plugin },
  });
  const [result] = await eslint.lintText(code, { filePath: fixture });
  return result.messages.map((m: { line: number; column: number; ruleId: string }) => ({
    line: m.line,
    column: m.column,
    rule: m.ruleId.replace('native-a11y/', ''),
  }));
}

function oxlint(): Problem[] {
  const dir = mkdtempSync(join(tmpdir(), 'native-a11y-oxlint-'));
  const rules = Reflect.get(Object(strictConfig()), 'rules');
  writeFileSync(
    join(dir, '.oxlintrc.json'),
    JSON.stringify({
      jsPlugins: [{ name: 'native-a11y', specifier: join(root, 'dist', 'index.js') }],
      rules,
    }),
  );
  const target = join(dir, 'screen.jsx');
  writeFileSync(target, code);
  let stdout: string;
  try {
    stdout = execFileSync(join(root, 'node_modules', '.bin', 'oxlint'), ['-c', join(dir, '.oxlintrc.json'), '--format', 'json', target], {
      encoding: 'utf8',
    });
  } catch (error: unknown) {
    // oxlint exits with 1 when it finds errors; the report is still on stdout.
    stdout = String(Reflect.get(Object(error), 'stdout'));
  }
  const report: { diagnostics: { code: string; labels: { span: { line: number; column: number } }[] }[] } =
    JSON.parse(stdout);
  return report.diagnostics.map((d) => ({
    line: d.labels[0]?.span.line ?? 0,
    column: d.labels[0]?.span.column ?? 0,
    rule: d.code.replace(/^native-a11y\((.*)\)$/, '$1'),
  }));
}

/** Runs Oxlint on one thread over the given files and returns the names of the files it reported. */
function oxlintFiles(files: Readonly<Record<string, string>>, rules: Readonly<Record<string, string>>): string[] {
  const dir = mkdtempSync(join(tmpdir(), 'native-a11y-oxlint-'));
  writeFileSync(
    join(dir, '.oxlintrc.json'),
    JSON.stringify({ jsPlugins: [{ name: 'native-a11y', specifier: join(root, 'dist', 'index.js') }], rules }),
  );
  const targets = Object.entries(files).map(([name, source]) => {
    writeFileSync(join(dir, name), source);
    return join(dir, name);
  });
  let stdout: string;
  try {
    stdout = execFileSync(
      join(root, 'node_modules', '.bin', 'oxlint'),
      ['--threads', '1', '-c', join(dir, '.oxlintrc.json'), '--format', 'json', ...targets],
      { encoding: 'utf8' },
    );
  } catch (error: unknown) {
    stdout = String(Reflect.get(Object(error), 'stdout'));
  }
  const report: { diagnostics: { filename: string }[] } = JSON.parse(stdout);
  return report.diagnostics.map((d) => d.filename.slice(dir.length + 1)).sort();
}

describe('the built plugin gives the same results in every engine', () => {
  it('ESLint 10, 9, 8 (eslintrc) and Oxlint agree', async () => {
    const eslint10 = sorted(await eslintFlat('eslint'));
    expect(eslint10.length).toBeGreaterThan(10);
    // The unhandled-actions check uses scope analysis, so make sure every engine runs it.
    expect(eslint10.filter((p) => p.endsWith(' has-valid-accessibility-actions'))).toHaveLength(1);
    // touch-target-size finds the StyleSheet through scope analysis and must skip the shadowed `styles`.
    expect(eslint10.filter((p) => p.endsWith(' touch-target-size'))).toHaveLength(1);
    // One report for an unlabelled TextInput, from the rule that explains it.
    const inputLine = code.split('\n').findIndex((line) => line.includes('<TextInput />')) + 1;
    expect(eslint10.filter((p) => p.startsWith(`${inputLine}:`)).map((p) => p.split(' ')[1])).toEqual(['text-input-has-label']);
    // Components are recognised by their import: `Btn` and `RN.Pressable` are React Native's,
    // the TouchableOpacity from './TouchableOpacity' isn't.
    const lineOf = (text: string): number => code.split('\n').findIndex((line) => line.includes(text)) + 1;
    const reportedAt = (text: string): string[] =>
      eslint10.filter((p) => p.startsWith(`${lineOf(text)}:`)).map((p) => p.split(' ')[1] ?? '');
    expect(reportedAt('<Btn ')).toEqual(['has-accessible-name']);
    expect(reportedAt('<RN.Pressable ')).toEqual(['has-accessible-name']);
    expect(reportedAt('<TouchableOpacity ')).toEqual([]);
    expect(sorted(await eslintFlat('eslint-v9'))).toEqual(eslint10);
    expect(sorted(await eslint8Legacy())).toEqual(eslint10);
    expect(sorted(oxlint())).toEqual(eslint10);
  });

  it('Oxlint resets each rule between files', () => {
    // Oxlint sets each rule up once (createOnce) and reuses it for every file. A file that
    // imports TextInput under another name must not make the next file's plain
    // <TextInput /> look like a custom component.
    const files: Record<string, string> = {};
    for (const n of [1, 2, 3]) {
      files[`a${n}.jsx`] = "import { TextInput as Input } from 'react-native';\nexport const A = () => <Input />;\n";
      files[`b${n}.jsx`] = 'export const B = () => <TextInput />;\n';
    }
    expect(oxlintFiles(files, { 'native-a11y/text-input-has-label': 'error' })).toEqual(Object.keys(files).sort());
  });
});
