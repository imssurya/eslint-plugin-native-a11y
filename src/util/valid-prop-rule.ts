import type { Rule } from 'eslint';
import type { ComponentNames } from './component-names';
import { createComponentNames } from './component-names';
import { createRule, optionsSchema, STRING_LIST_SCHEMA, stringListConfig } from './create-rule';
import { attributeName, elementName, isJsxOpeningElement } from './jsx';
import { attributeExpression, attributeValue, isDynamicReference } from './static-value';

export interface ValidPropRuleSpec {
  readonly name: string;
  readonly description: string;
  /** Each prop to check, with its accepted values and the message for anything else. */
  readonly props: readonly {
    readonly prop: string;
    readonly values: readonly string[];
    readonly message: string;
    /** Only check the prop on these elements. */
    readonly appliesTo?: (elementName: string, touchables: readonly string[], components: ComponentNames) => boolean;
  }[];
  readonly deprecated?: boolean;
}

function isValid(value: unknown, accepted: readonly string[]): boolean {
  if (Array.isArray(value)) return value.every((item) => isValid(item, accepted));
  return typeof value === 'string' && accepted.includes(value);
}

/**
 * A rule that checks a prop against a fixed list of values. Like the old plugin, it
 * reports on the JSXAttribute, checks every item of an array value, and skips values
 * it can't know (identifiers, calls, conditions).
 */
export function createValidPropRule(spec: ValidPropRuleSpec): Rule.RuleModule {
  const messages: Record<string, string> = {};
  spec.props.forEach((entry, index) => {
    messages[`invalid${index}`] = entry.message;
  });

  return createRule(spec.name, {
    meta: {
      type: 'problem',
      docs: { description: spec.description },
      schema: optionsSchema({ touchables: STRING_LIST_SCHEMA }, { allowUnknown: true }),
      messages,
      ...(spec.deprecated === true ? { deprecated: true } : {}),
    },
    createOnce(context) {
      let touchables: string[] = [];
      const components = createComponentNames(() => context.sourceCode.ast);
      return {
        before() {
          touchables = stringListConfig(context.options, context.settings, 'touchables');
          components.reset();
        },
        JSXAttribute(node) {
          const name = attributeName(node);
          const index = spec.props.findIndex((entry) => entry.prop === name);
          const entry = spec.props[index];
          if (entry === undefined) return;
          const { parent } = node;
          if (
            entry.appliesTo &&
            isJsxOpeningElement(parent) &&
            !entry.appliesTo(elementName(parent), touchables, components)
          ) {
            return;
          }
          if (isDynamicReference(attributeExpression(node))) return;
          const value = attributeValue(node);
          if (!value.known || value.value === null || value.value === undefined) return;
          if (!isValid(value.value, entry.values)) {
            context.report({ node, messageId: `invalid${index}` });
          }
        },
      };
    },
  });
}
