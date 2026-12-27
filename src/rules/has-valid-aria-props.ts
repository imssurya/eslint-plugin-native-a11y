import { createRule, optionsSchema, STRING_LIST_SCHEMA, stringListConfig, stringListOption } from '../util/create-rule';
import { createComponentNames } from '../util/component-names';
import { ARIA_PROPS } from '../util/components';
import { attributeName, elementName } from '../util/jsx';
import { attributeValue } from '../util/static-value';

export default createRule('has-valid-aria-props', {
  meta: {
    type: 'problem',
    hasSuggestions: true,
    docs: {
      description:
        'Enforce that `aria-*` props are ones React Native supports, with values of the right type.',
    },
    schema: optionsSchema(
      { allow: STRING_LIST_SCHEMA, touchables: STRING_LIST_SCHEMA },
      { allowUnknown: false },
    ),
    messages: {
      unsupported:
        '{{prop}} is not supported by React Native, so iOS and Android ignore it. Supported: aria-label, aria-labelledby, aria-hidden, aria-live, aria-modal, aria-busy, aria-checked, aria-disabled, aria-expanded, aria-selected and aria-value*.',
      notBoolean: '{{prop}} must be a boolean, like {{prop}}={true}. A string such as "true" is not a boolean.',
      fixBoolean: 'Replace with {{prop}}={{{bool}}}.',
      notChecked: 'aria-checked must be true, false or "mixed".',
      notLive: 'aria-live must be "polite", "assertive" or "off".',
      notNumber: '{{prop}} must be a number.',
      notString: '{{prop}} must be a string.',
      emptyString: '{{prop}} must not be empty: screen readers would have nothing to read.',
    },
  },
  createOnce(context) {
    let allowed: string[] = [];
    let touchables: string[] = [];
    let isWebFile = false;
    const components = createComponentNames(() => context.sourceCode.ast);
    return {
      before() {
        components.reset();
        allowed = stringListOption(context.options, 'allow');
        touchables = stringListConfig(context.options, context.settings, 'touchables');
        isWebFile = /\.web\.(js|jsx|ts|tsx)$/.test(context.filename ?? '');
      },
      JSXOpeningElement(node) {
        const name = elementName(node);
        // Lower-case tags are DOM elements (react-native-web or plain React): jsx-a11y covers those.
        if (/^[a-z]/.test(name)) return;
        // A custom component may take aria-* props for the web; only React Native's own drop them.
        const isHost = components.isHostComponent(name, touchables);
        for (const attribute of node.attributes) {
          if (attribute.type !== 'JSXAttribute') continue;
          const prop = attributeName(attribute);
          if (!prop.startsWith('aria-') || allowed.includes(prop)) continue;
          const kind = ARIA_PROPS[prop];
          if (kind === undefined) {
            if (isHost && !isWebFile) context.report({ node: attribute, messageId: 'unsupported', data: { prop } });
            continue;
          }
          const value = attributeValue(attribute);
          if (!value.known || value.value === null || value.value === undefined) continue;
          const v = value.value;
          const boolSuggestion =
            (v === 'true' || v === 'false') && attribute.value
              ? [
                  {
                    messageId: 'fixBoolean' as const,
                    data: { prop, bool: v },
                    fix: (fixer: { replaceText: (node: unknown, text: string) => unknown }) =>
                      fixer.replaceText(attribute.value!, `{${v}}`) as never,
                  },
                ]
              : undefined;
          switch (kind) {
            case 'boolean':
              if (typeof v !== 'boolean') {
                context.report({
                  node: attribute,
                  messageId: 'notBoolean',
                  data: { prop },
                  suggest: boolSuggestion,
                });
              }
              break;
            case 'checked':
              if (typeof v !== 'boolean' && v !== 'mixed') {
                context.report({
                  node: attribute,
                  messageId: 'notChecked',
                  suggest: boolSuggestion,
                });
              }
              break;
            case 'live':
              if (v !== 'polite' && v !== 'assertive' && v !== 'off') {
                context.report({ node: attribute, messageId: 'notLive' });
              }
              break;
            case 'number':
              if (typeof v !== 'number' || !Number.isFinite(v)) {
                context.report({ node: attribute, messageId: 'notNumber', data: { prop } });
              }
              break;
            case 'string':
              if (typeof v !== 'string') {
                context.report({ node: attribute, messageId: 'notString', data: { prop } });
              } else if (v.trim() === '' && prop !== 'aria-valuetext') {
                context.report({ node: attribute, messageId: 'emptyString', data: { prop } });
              }
              break;
            default: {
              const never: never = kind;
              throw new Error(`Unhandled aria prop kind ${String(never)}`);
            }
          }
        }
      },
    };
  },
});
