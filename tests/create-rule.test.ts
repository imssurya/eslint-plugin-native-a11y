import { describe, expect, it } from 'vitest';
import { createRule } from '../src/util/create-rule';
import { jsxTester } from './helpers/rule-tester';

const meta = {
  type: 'problem' as const,
  docs: { description: 'Test rule.' },
  schema: [],
  messages: { found: 'Found {{name}}.' },
};

// A rule written with ESLint's `create`, as rules opened before `createOnce` are.
const createStyle = createRule('test-create', {
  meta,
  create(context) {
    return {
      JSXOpeningElement(node) {
        if (node.name.type === 'JSXIdentifier' && node.name.name === 'Bad') {
          context.report({ node, messageId: 'found', data: { name: node.name.name } });
        }
      },
    };
  },
});

// The same rule written with `createOnce`.
const createOnceStyle = createRule('test-create-once', {
  meta,
  createOnce(context) {
    return {
      JSXOpeningElement(node) {
        if (node.name.type === 'JSXIdentifier' && node.name.name === 'Bad') {
          context.report({ node, messageId: 'found', data: { name: node.name.name } });
        }
      },
    };
  },
});

describe('createRule', () => {
  it('passes a `create` rule through unchanged, so Oxlint runs it as before', () => {
    expect(typeof createStyle.create).toBe('function');
    expect(Reflect.get(createStyle, 'createOnce')).toBeUndefined();
    expect(createStyle.meta?.docs?.url).toContain('test-create');
  });

  it('keeps `createOnce` and adds an ESLint `create` for a `createOnce` rule', () => {
    expect(typeof createOnceStyle.create).toBe('function');
    expect(typeof Reflect.get(createOnceStyle, 'createOnce')).toBe('function');
  });
});

for (const [name, rule] of [
  ['test-create', createStyle],
  ['test-create-once', createOnceStyle],
] as const) {
  jsxTester.run(name, rule, {
    valid: ['<Good />'],
    invalid: [{ code: '<Bad />', errors: [{ messageId: 'found', data: { name: 'Bad' } }] }],
  });
}
