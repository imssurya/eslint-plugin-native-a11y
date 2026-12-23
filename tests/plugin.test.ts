import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Linter, Rule } from 'eslint';
import { describe, expect, it } from 'vitest';
import { NAMESPACE, PACKAGE_NAME, PACKAGE_VERSION } from '../src/meta';
import { plugin } from '../src/plugin';

const root = join(import.meta.dirname, '..');
const pkg: { name: string; version: string } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const ruleNames = Object.keys(plugin.rules);
const rulesByName: Record<string, Rule.RuleModule> = plugin.rules;
const configsByName: Record<string, Linter.Config | Linter.LegacyConfig> = plugin.configs;

/** eslint-plugin-react-native-a11y 3.5.1 src/index.js, copied by hand. */
const INCUMBENT_BASIC = [
  'has-accessibility-hint',
  'has-accessibility-props',
  'has-valid-accessibility-actions',
  'has-valid-accessibility-component-type',
  'has-valid-accessibility-descriptors',
  'has-valid-accessibility-role',
  'has-valid-accessibility-state',
  'has-valid-accessibility-states',
  'has-valid-accessibility-traits',
  'has-valid-accessibility-value',
  'no-nested-touchables',
];
const INCUMBENT_IOS = ['has-valid-accessibility-ignores-invert-colors'];
const INCUMBENT_ANDROID = ['has-valid-accessibility-live-region', 'has-valid-important-for-accessibility'];

function ruleIds(names: readonly string[]): string[] {
  return names.map((name) => `${NAMESPACE}/${name}`).sort();
}

describe('package metadata', () => {
  it('matches package.json', () => {
    expect(PACKAGE_NAME).toBe(pkg.name);
    expect(PACKAGE_VERSION).toBe(pkg.version);
    expect(plugin.meta).toEqual({ name: pkg.name, version: pkg.version, namespace: NAMESPACE });
  });
});

describe('rules', () => {
  it.each(ruleNames)('%s has a description, a docs URL and a docs page', (name) => {
    const rule = rulesByName[name];
    expect(rule?.meta?.docs?.description).toBeTruthy();
    expect(rule?.meta?.docs?.url).toMatch(new RegExp(`/docs/rules/${name}\\.md$`));
    expect(existsSync(join(root, 'docs', 'rules', `${name}.md`))).toBe(true);
  });

  it.each(ruleNames)('%s is listed in the README', (name) => {
    expect(readFileSync(join(root, 'README.md'), 'utf8')).toContain(`[${name}](docs/rules/${name}.md)`);
  });
});

describe('configs', () => {
  it('only reference rules that exist', () => {
    for (const config of Object.values(configsByName)) {
      for (const id of Object.keys(config.rules ?? {})) {
        expect(ruleIds(ruleNames)).toContain(id);
      }
    }
  });

  it('keep the old plugin rule sets in the drop-in configs', () => {
    const expected = {
      basic: INCUMBENT_BASIC,
      ios: [...INCUMBENT_BASIC, ...INCUMBENT_IOS],
      android: [...INCUMBENT_BASIC, ...INCUMBENT_ANDROID],
      all: [...INCUMBENT_BASIC, ...INCUMBENT_IOS, ...INCUMBENT_ANDROID],
    };
    for (const [name, rules] of Object.entries(expected)) {
      const legacy = configsByName[name];
      const flat = configsByName[`flat/${name}`];
      expect(Object.keys(legacy?.rules ?? {}).sort()).toEqual(ruleIds(rules));
      expect(Object.keys(flat?.rules ?? {}).sort()).toEqual(ruleIds(rules));
      expect(Object.values(legacy?.rules ?? {}).every((severity) => severity === 'error')).toBe(true);
    }
  });

  it('leave deprecated rules out of recommended', () => {
    for (const id of Object.keys(plugin.configs.recommended.rules ?? {})) {
      const rule = rulesByName[id.replace(`${NAMESPACE}/`, '')];
      expect(rule?.meta?.deprecated ?? false).toBe(false);
    }
  });

  it('put every rule in strict, except the hint rule', () => {
    // Apple and Google treat hints as optional, so asking for one on every label is mostly noise.
    const expected = ruleNames.filter((name) => name !== 'has-accessibility-hint');
    expect(Object.keys(plugin.configs.strict.rules ?? {}).sort()).toEqual(ruleIds(expected));
  });

  it.each(['recommended', 'recommended-legacy', 'strict', 'strict-legacy'])('%s reports an unlabelled TextInput once', (name) => {
    const rules = configsByName[name]?.rules ?? {};
    expect(rules[`${NAMESPACE}/text-input-has-label`]).toBe('error');
    expect(rules[`${NAMESPACE}/has-valid-accessibility-descriptors`]).toEqual(['error', { textInputs: false }]);
  });

  it('register the plugin under its namespace in flat configs', () => {
    expect(plugin.configs.recommended.plugins?.[NAMESPACE]).toBe(plugin);
    expect(plugin.configs['recommended-legacy'].plugins).toEqual([NAMESPACE]);
  });
});
