import type * as JSX from 'estree-jsx';
import {
  DEFAULT_TEXT_COMPONENTS,
  isHostComponent,
  isTouchable,
  LAYOUT_COMPONENTS,
  PACKAGE_CONTAINER_COMPONENTS,
} from './components';
import { unwrap } from './static-value';

/**
 * Packages whose components are React Native's own, or behave like them, mapped to the
 * component their default export stands for. `null` means the default export is the whole
 * module (`import ReactNative from 'react-native'`).
 */
const NATIVE_SOURCES: ReadonlyMap<string, string | null> = new Map([
  ['react-native', null],
  ['react-native-gesture-handler', null],
  ['react-native-safe-area-context', null],
  ['expo-image', null],
  ['react-native-reanimated', 'Animated'],
  ['@react-native-community/slider', 'Slider'],
]);

/** What a top-level name in the file refers to. */
type Binding =
  | { readonly kind: 'named'; readonly source: string; readonly imported: string }
  | { readonly kind: 'module'; readonly source: string }
  | { readonly kind: 'local'; readonly init: JSX.Node | undefined };

function importBinding(source: string, specifier: JSX.ImportDeclaration['specifiers'][number]): Binding {
  switch (specifier.type) {
    case 'ImportNamespaceSpecifier':
      return { kind: 'module', source };
    case 'ImportDefaultSpecifier':
      return { kind: 'named', source, imported: 'default' };
    case 'ImportSpecifier': {
      const { imported } = specifier;
      return { kind: 'named', source, imported: imported.type === 'Identifier' ? imported.name : String(imported.value) };
    }
    default: {
      const never: never = specifier;
      throw new Error(`Unhandled import specifier ${String(never)}`);
    }
  }
}

/** The names a file imports or declares at its top level. */
function topLevelBindings(program: JSX.Program): Map<string, Binding> {
  const bindings = new Map<string, Binding>();
  for (const statement of program.body) {
    const node =
      (statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration') &&
      statement.declaration
        ? statement.declaration
        : statement;
    if (node.type === 'ImportDeclaration') {
      const source = String(node.source.value);
      for (const specifier of node.specifiers) bindings.set(specifier.local.name, importBinding(source, specifier));
    } else if ((node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration') && node.id) {
      bindings.set(node.id.name, { kind: 'local', init: undefined });
    } else if (node.type === 'VariableDeclaration') {
      // `const { Pressable } = require('react-native')` isn't an Identifier, so it stays
      // unknown and is checked by name.
      for (const { id, init } of node.declarations) {
        if (id.type === 'Identifier') bindings.set(id.name, { kind: 'local', init: init ?? undefined });
      }
    }
  }
  return bindings;
}

/** `Pressable` or `RN.Pressable` as written, for an identifier or a plain member expression. */
function writtenName(input: JSX.Node): string | undefined {
  const node = unwrap(input);
  if (node.type === 'Identifier') return node.name;
  if (node.type !== 'MemberExpression' || node.computed || node.property.type !== 'Identifier') return undefined;
  const object = writtenName(node.object);
  return object === undefined ? undefined : `${object}.${node.property.name}`;
}

/** The component inside `Animated.createAnimatedComponent(Component)`, as written. */
function animatedComponent(init: JSX.Node | undefined): string | undefined {
  const call = init === undefined ? undefined : unwrap(init);
  if (call?.type !== 'CallExpression') return undefined;
  const callee = writtenName(call.callee);
  if (callee === undefined || !/(^|\.)createAnimatedComponent$/.test(callee)) return undefined;
  const [argument] = call.arguments;
  return argument === undefined ? undefined : writtenName(argument);
}

const STYLED_SOURCES: ReadonlySet<string> = new Set(['styled-components/native', '@emotion/native']);

type StyledTarget =
  | { readonly kind: 'wrapped'; readonly name: string }
  | { readonly kind: 'native'; readonly name: string };

/**
 * The component wrapped by `styled(Component)`... or `styled.Component`..., when `styled`
 * comes from `styled-components/native` or `@emotion/native`. `.attrs(...)` and
 * `.withConfig(...)` chains are left unresolved because they may supply a label or role.
 */
function styledComponent(
  init: JSX.Node | undefined,
  isStyledImport: (name: string) => boolean,
): StyledTarget | undefined {
  const outer = init === undefined ? undefined : unwrap(init);
  if (outer === undefined) return undefined;
  let targetNode: JSX.Node;
  if (outer.type === 'TaggedTemplateExpression') targetNode = outer.tag;
  else if (outer.type === 'CallExpression') targetNode = outer.callee;
  else return undefined;

  const target = unwrap(targetNode);
  if (target.type === 'CallExpression') {
    if (target.callee.type !== 'Identifier' || !isStyledImport(target.callee.name)) return undefined;
    const [argument] = target.arguments;
    const name = argument === undefined ? undefined : writtenName(argument);
    return name === undefined ? undefined : { kind: 'wrapped', name };
  }
  if (target.type === 'MemberExpression' && !target.computed && target.property.type === 'Identifier') {
    if (target.object.type !== 'Identifier' || !isStyledImport(target.object.name)) return undefined;
    return { kind: 'native', name: target.property.name };
  }
  return undefined;
}

/** Tells React Native's own components from a project's, by where each name comes from. */
export interface ComponentNames {
  /** Forgets the previous file. Call it in `before()`. */
  reset(): void;
  /**
   * The React Native component a JSX name stands for: `Btn` is `Pressable` after
   * `import { Pressable as Btn } from 'react-native'`. `undefined` for a component of the
   * project's own, even one that is named `Pressable`. A name the file neither imports nor
   * declares is taken as it is.
   */
  resolve(name: string): string | undefined;
  /** True for a component React Native users press, or one listed in `touchables`. */
  isTouchable(name: string, touchables: readonly string[]): boolean;
  /** True for one of React Native's own components, or one listed in `touchables`. */
  isHostComponent(name: string, touchables: readonly string[]): boolean;
  /** True for React Native's `Text`, or one listed in `textComponents`. */
  isTextComponent(name: string, textComponents: readonly string[]): boolean;
  /** True for a layout component, whose children are checked in its place. */
  isContainer(name: string): boolean;
  /** True when the name is `imported` from one of `sources`, renamed or not. */
  isImportedFrom(name: string, imported: string, sources: readonly string[]): boolean;
}

/**
 * Reads the file's imports the first time a name is looked up. `getProgram` is called again
 * after each `reset()`, because Oxlint sets a rule up once and reuses it for every file.
 */
export function createComponentNames(getProgram: () => JSX.Program): ComponentNames {
  let bindings: Map<string, Binding> | undefined;
  const lookUp = (name: string): Binding | undefined => (bindings ??= topLevelBindings(getProgram())).get(name);

  const isStyledImport = (name: string): boolean => {
    const binding = lookUp(name);
    return binding?.kind === 'named' && binding.imported === 'default' && STYLED_SOURCES.has(binding.source);
  };

  /** `seen` stops at names that refer to each other. */
  const resolveName = (name: string, seen: readonly string[]): string | undefined => {
    const dot = name.indexOf('.');
    const head = dot === -1 ? name : name.slice(0, dot);
    const rest = dot === -1 ? '' : name.slice(dot + 1);
    const binding = lookUp(head);
    if (binding === undefined) return name;
    if (binding.kind === 'local') {
      if (rest !== '' || seen.includes(head)) return undefined;
      const wrapped = animatedComponent(binding.init);
      if (wrapped !== undefined) return resolveName(wrapped, [...seen, head]);
      const styled = styledComponent(binding.init, isStyledImport);
      if (styled === undefined) return undefined;
      return styled.kind === 'native' ? styled.name : resolveName(styled.name, [...seen, head]);
    }
    const defaultExport = NATIVE_SOURCES.get(binding.source);
    if (defaultExport === undefined) return undefined;
    let base: string | null;
    if (binding.kind === 'module') base = null;
    else base = binding.imported === 'default' ? defaultExport : binding.imported;
    if (base === null) return rest === '' ? undefined : rest;
    return rest === '' ? base : `${base}.${rest}`;
  };
  const resolve = (name: string): string | undefined => resolveName(name, []);
  const matches = (name: string, test: (resolved: string) => boolean): boolean => {
    const resolved = resolve(name);
    return resolved !== undefined && test(resolved);
  };

  return {
    reset() {
      bindings = undefined;
    },
    resolve,
    isTouchable: (name, touchables) =>
      touchables.includes(name) || matches(name, (resolved) => isTouchable(resolved, [])),
    isHostComponent: (name, touchables) =>
      touchables.includes(name) || matches(name, (resolved) => isHostComponent(resolved, [])),
    isTextComponent: (name, textComponents) =>
      textComponents.includes(name) || matches(name, (resolved) => DEFAULT_TEXT_COMPONENTS.includes(resolved)),
    isContainer: (name) =>
      PACKAGE_CONTAINER_COMPONENTS.includes(name) || matches(name, (resolved) => LAYOUT_COMPONENTS.includes(resolved)),
    isImportedFrom(name, imported, sources) {
      const binding = lookUp(name);
      return binding?.kind === 'named' && binding.imported === imported && sources.includes(binding.source);
    },
  };
}
