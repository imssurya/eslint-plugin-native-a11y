import type * as JSX from 'estree-jsx';
import { createRule, optionsSchema, STRING_LIST_SCHEMA, stringListConfig } from '../util/create-rule';
import { createComponentNames } from '../util/component-names';
import { isTouchable } from '../util/components';
import { elementName, getProp, isJsxElement } from '../util/jsx';
import { looseBoolean } from '../util/static-value';

type JsxChild = JSX.JSXElement['children'][number];

function findClickableChild(
  children: readonly JsxChild[],
  isClickable: (opening: JSX.JSXOpeningElement) => boolean,
): boolean {
  for (const child of children) {
    if (isJsxElement(child) && isClickable(child.openingElement)) return true;
    if ((child.type === 'JSXElement' || child.type === 'JSXFragment') && findClickableChild(child.children, isClickable)) {
      return true;
    }
  }
  return false;
}

export default createRule('no-nested-touchables', {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow touchables inside an element with `accessible={true}`: assistive technology treats the whole element as one, so the inner controls can\'t be reached.',
    },
    schema: optionsSchema({ touchables: STRING_LIST_SCHEMA }, { allowUnknown: true }),
    messages: {
      nested: 'Elements with accessible={true} must not have any clickable elements inside',
    },
  },
  createOnce(context) {
    let touchables: string[] = [];
    const components = createComponentNames(() => context.sourceCode.ast);
    // By name as well: a project's own `Button` or `Pressable` is still something to press,
    // and it's just as unreachable in here.
    const isClickable = (opening: JSX.JSXOpeningElement): boolean => {
      const name = elementName(opening);
      return [name, components.resolve(name) ?? name].some((n) => isTouchable(n, touchables) || n === 'Button');
    };
    return {
      before() {
        components.reset();
        touchables = stringListConfig(context.options, context.settings, 'touchables');
      },
      JSXElement(node) {
        const opening = node.openingElement;
        if (looseBoolean(getProp(opening.attributes, 'accessible')) !== true) return;
        if (findClickableChild(node.children, isClickable)) {
          context.report({ node: opening, messageId: 'nested' });
        }
      },
    };
  },
});
