import type { Scope, SourceCode } from 'eslint';
import type * as JSX from 'estree-jsx';
import { createRule, optionsSchema, type ParentLink } from '../util/create-rule';
import { getProp } from '../util/jsx';
import {
  attributeExpression,
  isDynamicReference,
  isFunctionNode,
  TS_WRAPPERS,
  objectEntries,
  staticValue,
  unwrap,
} from '../util/static-value';

/** Actions screen readers know. Any other action needs a `label`. */
const STANDARD_ACTIONS = ['magicTap', 'escape', 'activate', 'increment', 'decrement', 'longpress'];

/** Steps up through nodes that only wrap an expression: `?.` chains and TypeScript casts. */
function outerExpression(node: ParentLink): ParentLink {
  let current = node;
  while (current.parent && (current.parent.type === 'ChainExpression' || TS_WRAPPERS.has(current.parent.type))) {
    current = current.parent;
  }
  return current;
}

/**
 * The `switch` whose discriminant is this member read, if it is one: `x.actionName`
 * read whole (possibly through `?.` or a cast) and switched on.
 */
function switchOnActionName(member: ParentLink): JSX.SwitchStatement | undefined {
  const read = outerExpression(member);
  const parent = read.parent;
  if (parent?.type !== 'SwitchStatement') return undefined;
  const statement = parent as unknown as JSX.SwitchStatement;
  return (statement.discriminant as unknown) === read ? statement : undefined;
}

/** `node.name` read as a plain, non-computed property of the expression around `node`. */
function propertyRead(node: ParentLink, name: string): ParentLink | undefined {
  const object = outerExpression(node);
  const parent = object.parent;
  if (parent?.type !== 'MemberExpression') return undefined;
  const member = parent as unknown as JSX.MemberExpression & ParentLink;
  if ((member.object as unknown) !== object || member.computed) return undefined;
  return member.property.type === 'Identifier' && member.property.name === name ? member : undefined;
}

/**
 * The variable that holds the event, or the destructured `nativeEvent`, and the
 * property chain each of its reads must take to reach `actionName`.
 */
function eventVariable(
  fn: JSX.ArrowFunctionExpression | JSX.FunctionExpression,
  sourceCode: SourceCode,
): { variable: Scope.Variable; path: string[] } | undefined {
  const param = fn.params[0];
  if (param === undefined) return undefined;
  const variables = sourceCode.getDeclaredVariables(fn as unknown as Parameters<SourceCode['getDeclaredVariables']>[0]);
  if (param.type === 'Identifier') {
    const variable = variables.find((v) => v.name === param.name);
    return variable && { variable, path: ['nativeEvent', 'actionName'] };
  }
  // `({ nativeEvent }) => ...`, or `({ nativeEvent: e })`, and nothing else in the pattern.
  if (param.type !== 'ObjectPattern' || param.properties.length !== 1) return undefined;
  const [property] = param.properties;
  if (property?.type !== 'Property' || property.computed) return undefined;
  if (property.key.type !== 'Identifier' || property.key.name !== 'nativeEvent') return undefined;
  if (property.value.type !== 'Identifier') return undefined;
  const name = property.value.name;
  const variable = variables.find((v) => v.name === name);
  return variable && { variable, path: ['actionName'] };
}

/**
 * The action names an inline `onAccessibilityAction` handles, or `undefined` when
 * that can't be known. It is known only when the event goes nowhere but a
 * `switch` on `event.nativeEvent.actionName`: every reference to the event (or
 * to a destructured `nativeEvent`) must be that switch's discriminant, and the
 * switches have no `default` and only string cases. Passing the event on,
 * destructuring `actionName` or reading it in an `if` keeps the rule quiet.
 */
function handledActions(handler: JSX.Node | undefined, sourceCode: SourceCode): Set<string> | undefined {
  if (handler === undefined) return undefined;
  const fn = unwrap(handler);
  if (fn.type !== 'ArrowFunctionExpression' && fn.type !== 'FunctionExpression') return undefined;
  const event = eventVariable(fn, sourceCode);
  if (event === undefined || event.variable.references.length === 0) return undefined;
  // `arguments[0]` is the event too.
  if (fn.type === 'FunctionExpression') {
    const scope = sourceCode.scopeManager?.acquire(fn as unknown as Parameters<Scope.ScopeManager['acquire']>[0]);
    const args = scope?.set.get('arguments');
    if (args && args.references.length > 0) return undefined;
  }

  const handled = new Set<string>();
  for (const reference of event.variable.references) {
    let node: ParentLink | undefined = reference.identifier as unknown as ParentLink;
    for (const name of event.path) node = node && propertyRead(node, name);
    const statement = node && switchOnActionName(node);
    if (statement === undefined) return undefined;
    for (const branch of statement.cases) {
      const value = branch.test ? staticValue(branch.test) : undefined;
      // `default:` or a case that isn't a string may handle anything.
      if (value?.known !== true || typeof value.value !== 'string') return undefined;
      handled.add(value.value);
    }
  }
  return handled;
}

export default createRule('has-valid-accessibility-actions', {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Enforce that `accessibilityActions` is a non-empty array of `{ name, label }` actions, handled by an `onAccessibilityAction` function.',
    },
    schema: optionsSchema({}, { allowUnknown: true }),
    messages: {
      handlerNotFunction:
        'accessibilityActions: has accessibilityActions but onAccessibilityAction is not a function',
      actionsMissing:
        'accessibilityActions: has onAccessibilityAction function but no accessibilityActions Array',
      notArray: 'accessibilityActions: value must be an Array',
      emptyArray: 'accessibilityActions: Array cannot be empty',
      missingName: 'accessibilityActions: action missing name',
      missingLabel: 'accessibilityActions: custom action "{{name}}" missing label',
      unknownKeys: 'accessibilityActions: action "{{name}}" contains unrecognised keys',
      unhandledAction:
        'accessibilityActions: action "{{name}}" has no case in onAccessibilityAction; handle it or remove it',
    },
  },
  createOnce(context) {
    /** Checks one action and returns its name when it is a known string. */
    function checkAction(node: JSX.JSXOpeningElement, action: JSX.Node): string | undefined {
      const inner = unwrap(action);
      // An action built at runtime (a variable, a call, a spread) can't be checked.
      if (inner.type !== 'ObjectExpression') return undefined;
      const { entries, isComplete } = objectEntries(inner);
      const nameEntry = entries.find((entry) => entry.key === 'name');
      const nameValue = nameEntry?.value;
      const name = nameValue?.known === true ? String(nameValue.value) : undefined;
      if (nameEntry === undefined) {
        if (isComplete) context.report({ node, messageId: 'missingName' });
      } else if (
        name !== undefined &&
        !STANDARD_ACTIONS.includes(name) &&
        isComplete &&
        !entries.some((entry) => entry.key === 'label')
      ) {
        context.report({ node, messageId: 'missingLabel', data: { name } });
      }
      if (entries.some((entry) => entry.key !== 'name' && entry.key !== 'label')) {
        context.report({ node, messageId: 'unknownKeys', data: { name: name ?? 'undefined' } });
      }
      return name;
    }

    return {
      JSXOpeningElement(node) {
        const { attributes } = node;
        const actionsProp = getProp(attributes, 'accessibilityActions');
        const handlerProp = getProp(attributes, 'onAccessibilityAction');

        if (actionsProp === undefined || handlerProp === undefined) {
          if (actionsProp !== undefined) {
            context.report({ node, messageId: 'handlerNotFunction' });
          } else if (handlerProp !== undefined) {
            context.report({ node, messageId: 'actionsMissing' });
          }
          return;
        }

        const handler = attributeExpression(handlerProp);
        if (!isDynamicReference(handler) && !isFunctionNode(handler)) {
          // `<View onAccessibilityAction />` is `true`; a literal, array or object is not a function.
          const isKnown = handler === undefined || staticValue(handler).known;
          if (isKnown) context.report({ node, messageId: 'handlerNotFunction' });
        }

        const actions = attributeExpression(actionsProp);
        if (actions === undefined || isDynamicReference(actions)) return;
        const list = unwrap(actions);
        if (list.type !== 'ArrayExpression') {
          if (staticValue(list).known) context.report({ node, messageId: 'notArray' });
          return;
        }
        if (list.elements.length === 0) {
          context.report({ node, messageId: 'emptyArray' });
          return;
        }
        const names: string[] = [];
        for (const element of list.elements) {
          // Skip holes and spreads such as `...(canUndo ? [{ name: 'undo' }] : [])`.
          if (element === null || element.type === 'SpreadElement') continue;
          const name = checkAction(node, element);
          if (name !== undefined) names.push(name);
        }

        const handled = handledActions(handler, context.sourceCode);
        if (handled === undefined) return;
        for (const name of new Set(names)) {
          if (!handled.has(name)) context.report({ node, messageId: 'unhandledAction', data: { name } });
        }
      },
    };
  },
});
