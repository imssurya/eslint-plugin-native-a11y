import type * as ESTree from 'estree';

/**
 * Tracks a named import from `'react-native'` so rules only target React Native's own component
 * (including aliases like `import { TextInput as Input } from 'react-native'`), while still
 * checking files that have no imports at all.
 *
 * New rules should use `createComponentNames` (component-names.ts), which also follows
 * `import * as RN` and `createAnimatedComponent`.
 */
export function createReactNativeImportTracker(importedName: string) {
  let hasImports = false;
  let localName: string | undefined;

  return {
    /** Forgets the previous file's imports. */
    reset(): void {
      hasImports = false;
      localName = undefined;
    },
    visitImport(node: ESTree.ImportDeclaration): void {
      hasImports = true;
      if (node.source.value !== 'react-native') return;
      for (const specifier of node.specifiers) {
        if (
          specifier.type === 'ImportSpecifier' &&
          specifier.imported.type === 'Identifier' &&
          specifier.imported.name === importedName
        ) {
          localName = specifier.local.name;
        }
      }
    },
    matches(elementName: string): boolean {
      if (!hasImports) return elementName === importedName;
      return localName !== undefined && elementName === localName;
    },
  };
}
