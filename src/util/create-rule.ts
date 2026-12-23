import { eslintCompatPlugin } from '@oxlint/plugins';
import type { Rule } from 'eslint';
import type * as JSX from 'estree-jsx';
import { PACKAGE_NAME, ruleDocsUrl } from '../meta';

/** Any node as ESLint and Oxlint pass it to a rule: it knows its parent. */
export interface ParentLink {
  readonly type: string;
  readonly parent?: ParentLink | null;
}

export type WithParent<T> = T & { readonly parent: ParentLink };

/**
 * The visitors the rules in this plugin use. ESLint's `Rule.RuleListener` type only
 * knows plain ESTree nodes, so JSX visitors are typed here instead.
 */
export interface JsxRuleListener {
  /**
   * Runs before each file. Rules are set up once (`createOnce`), so options, settings and
   * per-file state are read or reset here, not when the visitor is built.
   */
  readonly before?: () => boolean | void;
  readonly JSXOpeningElement?: (node: WithParent<JSX.JSXOpeningElement>) => void;
  readonly JSXElement?: (node: WithParent<JSX.JSXElement>) => void;
  readonly JSXAttribute?: (node: WithParent<JSX.JSXAttribute>) => void;
  readonly ImportDeclaration?: (node: JSX.ImportDeclaration) => void;
  readonly 'Program:exit'?: () => void;
}

interface RuleDefinitionBase {
  readonly meta: Rule.RuleMetaData;
}

/**
 * A rule built with Oxlint's `createOnce` (preferred): called once, not once per file.
 * `context` stays the same object, and its file-specific parts (options, settings,
 * sourceCode, filename) are only available inside `before` and the visitors.
 */
export interface CreateOnceRuleDefinition extends RuleDefinitionBase {
  readonly createOnce: (context: Rule.RuleContext) => JsxRuleListener;
  readonly create?: never;
}

/**
 * A rule built with ESLint's `create`, called once per file. It is passed through
 * unchanged, and Oxlint runs it the same way. Prefer `createOnce` for new rules.
 */
export interface CreateRuleDefinition extends RuleDefinitionBase {
  readonly create: (context: Rule.RuleContext) => JsxRuleListener;
  readonly createOnce?: never;
}

export type RuleDefinition = CreateOnceRuleDefinition | CreateRuleDefinition;

/**
 * Builds a rule module and points its docs URL at docs/rules/<name>.md.
 *
 * A `createOnce` rule keeps it, which Oxlint uses, and `eslintCompatPlugin` adds the
 * `create` that ESLint calls for each file. It runs `before` and returns the same visitors.
 * A `create` rule is returned as it is.
 */
export function createRule(name: string, definition: RuleDefinition): Rule.RuleModule {
  const meta = {
    ...definition.meta,
    docs: { ...definition.meta.docs, url: ruleDocsUrl(name) },
  };
  // ESLint's listener type has no JSX keys. ESLint and Oxlint call these visitors
  // with JSX nodes at runtime, so the listener is widened here, in one place.
  if (definition.createOnce === undefined) {
    const { create } = definition;
    return {
      meta,
      create(context: Rule.RuleContext): Rule.RuleListener {
        return create(context) as Rule.RuleListener;
      },
    };
  }
  const { createOnce } = definition;
  const rule = {
    meta,
    createOnce(context: Rule.RuleContext): Rule.RuleListener {
      return createOnce(context) as Rule.RuleListener;
    },
  };
  // Adds `create` to `rule` in place. Each rule is converted on its own, so a rule
  // imported directly (as the tests do) works in ESLint too. ESLint's and Oxlint's rule
  // types describe the same object but don't line up (`defaultOptions`, the context), so
  // the object crosses between them here, in one place.
  type OxlintPlugin = Parameters<typeof eslintCompatPlugin>[0];
  eslintCompatPlugin({ meta: { name: PACKAGE_NAME }, rules: { [name]: rule } } as unknown as OxlintPlugin);
  if (typeof Reflect.get(rule, 'create') !== 'function') throw new Error(`${name}: eslintCompatPlugin added no create()`);
  return rule as unknown as Rule.RuleModule;
}

/** Reads `options[0][key]` as a list of strings (the shape the rule schemas allow). */
export function stringListOption(options: readonly unknown[], key: string): string[] {
  const first = options[0];
  if (typeof first !== 'object' || first === null) return [];
  const value: unknown = Reflect.get(first, key);
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

/** Reads a component list from the project's `settings['native-a11y']`. */
export function stringListSetting(settings: Rule.RuleContext['settings'], key: string): string[] {
  if (typeof settings !== 'object' || settings === null) return [];
  const nativeA11y: unknown = Reflect.get(settings, 'native-a11y');
  if (typeof nativeA11y !== 'object' || nativeA11y === null) return [];
  const value: unknown = Reflect.get(nativeA11y, key);
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

/** Merges project settings and rule options, keeping each component name once. */
export function stringListConfig(
  options: readonly unknown[],
  settings: Rule.RuleContext['settings'],
  key: string,
): string[] {
  return [...new Set([...stringListSetting(settings, key), ...stringListOption(options, key)])];
}

/** Reads `options[0][key]` as a number, or returns the fallback. */
export function numberOption(options: readonly unknown[], key: string, fallback: number): number {
  const first = options[0];
  if (typeof first !== 'object' || first === null) return fallback;
  const value: unknown = Reflect.get(first, key);
  return typeof value === 'number' ? value : fallback;
}

/** Reads `options[0][key]` as a boolean, or returns the fallback. */
export function booleanOption(options: readonly unknown[], key: string, fallback: boolean): boolean {
  const first = options[0];
  if (typeof first !== 'object' || first === null) return fallback;
  const value: unknown = Reflect.get(first, key);
  return typeof value === 'boolean' ? value : fallback;
}

/**
 * A JSON schema for an options object with the given properties.
 * Rules ported from eslint-plugin-react-native-a11y keep `allowUnknown: true`: the old
 * schemas accepted any key, and configs written for the old plugin must keep working.
 */
export function optionsSchema(
  properties: Record<string, unknown>,
  { allowUnknown }: { readonly allowUnknown: boolean },
): Rule.RuleMetaData['schema'] {
  return [{ type: 'object', properties, additionalProperties: allowUnknown }];
}

export const STRING_LIST_SCHEMA = {
  type: 'array',
  items: { type: 'string' },
  uniqueItems: true,
} as const;
