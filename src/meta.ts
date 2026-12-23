/** The npm package name. Keep in sync with package.json (a test checks it). */
export const PACKAGE_NAME = 'eslint-plugin-native-a11y';

/** The package version. Keep in sync with package.json (a test checks it). */
export const PACKAGE_VERSION = '0.3.0';

/** The rule namespace used by the shipped configs: `native-a11y/<rule>`. */
export const NAMESPACE = 'native-a11y';

/** Where the rule docs live (each rule's `meta.docs.url`). */
export const REPO_URL = 'https://github.com/imssurya/eslint-plugin-native-a11y';

export function ruleDocsUrl(ruleName: string): string {
  return `${REPO_URL}/blob/main/docs/rules/${ruleName}.md`;
}
