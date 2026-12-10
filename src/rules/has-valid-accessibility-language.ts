import { createRule, optionsSchema } from '../util/create-rule';
import { getProp } from '../util/jsx';
import { attributeValue } from '../util/static-value';

/**
 * BCP 47 (RFC 5646) language tag pattern restricted to 2-3 letter ISO 639 primary
 * language subtags so plain words like "english" are rejected without needing a
 * runtime subtag registry.
 */
const BCP47_TAG_RE =
  /^[a-zA-Z]{2,3}(-[a-zA-Z]{3}){0,3}(-[a-zA-Z]{4})?(-([a-zA-Z]{2}|[0-9]{3}))?(-([a-zA-Z0-9]{5,8}|[0-9][a-zA-Z0-9]{3}))*(-[0-9A-WY-Za-wy-z](-[a-zA-Z0-9]{2,8})+)*(-x(-[a-zA-Z0-9]{1,8})+)?$/;

export default createRule('has-valid-accessibility-language', {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Enforce that `accessibilityLanguage` is a well-formed BCP 47 language tag so VoiceOver uses the right voice.',
    },
    schema: optionsSchema({}, { allowUnknown: false }),
    messages: {
      notString: 'accessibilityLanguage must be a BCP 47 language tag string, such as "en-US".',
      emptyString:
        'accessibilityLanguage must not be empty. Provide a BCP 47 language tag such as "en-US", or remove the prop.',
      invalidTag:
        'accessibilityLanguage "{{value}}" is not a valid BCP 47 language tag (for example "en", "en-US", or "zh-Hans-CN").',
    },
  },
  createOnce(context) {
    return {
      JSXOpeningElement(node) {
        const prop = getProp(node.attributes, 'accessibilityLanguage');
        if (prop === undefined) return;
        const value = attributeValue(prop);
        if (!value.known || value.value === null || value.value === undefined) return;

        if (typeof value.value !== 'string') {
          context.report({ node: prop, messageId: 'notString' });
          return;
        }
        if (value.value.trim() === '') {
          context.report({ node: prop, messageId: 'emptyString' });
          return;
        }
        if (!BCP47_TAG_RE.test(value.value)) {
          context.report({ node: prop, messageId: 'invalidTag', data: { value: value.value } });
        }
      },
    };
  },
});
