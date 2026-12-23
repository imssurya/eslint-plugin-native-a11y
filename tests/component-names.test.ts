// Rules recognise React Native's components by where they come from, not only by name:
// a project's own `Pressable` is left alone, and a renamed or namespaced one is checked.

import type { Program } from 'estree-jsx';
import * as espree from 'espree';
import { describe, expect, it } from 'vitest';
import hasAccessibilityProps from '../src/rules/has-accessibility-props';
import hasAccessibleName from '../src/rules/has-accessible-name';
import descriptors from '../src/rules/has-valid-accessibility-descriptors';
import role from '../src/rules/has-valid-accessibility-role';
import aria from '../src/rules/has-valid-aria-props';
import noNested from '../src/rules/no-nested-touchables';
import textInput from '../src/rules/text-input-has-label';
import targetSize from '../src/rules/touch-target-size';
import { createComponentNames } from '../src/util/component-names';
import { jsxTester, tsxTester } from './helpers/rule-tester';

function parse(code: string): Program {
  return espree.parse(code, { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true } }) as Program;
}

const resolveIn = (code: string, name: string): string | undefined =>
  createComponentNames(() => parse(code)).resolve(name);

describe('createComponentNames', () => {
  it.each([
    ["import { Pressable } from 'react-native';", 'Pressable', 'Pressable'],
    ["import { Pressable as Btn } from 'react-native';", 'Btn', 'Pressable'],
    ["import * as RN from 'react-native';", 'RN.Pressable', 'Pressable'],
    ["import * as RN from 'react-native';", 'RN.Animated.View', 'Animated.View'],
    ["import ReactNative from 'react-native';", 'ReactNative.Text', 'Text'],
    ["import { Animated as A } from 'react-native';", 'A.Text', 'Animated.Text'],
    ["import Animated from 'react-native-reanimated';", 'Animated.View', 'Animated.View'],
    ["import Reanimated from 'react-native-reanimated';", 'Reanimated.View', 'Animated.View'],
    ["import { Pressable } from 'react-native-gesture-handler';", 'Pressable', 'Pressable'],
    ["import S from '@react-native-community/slider';", 'S', 'Slider'],
    ["import { SafeAreaView } from 'react-native-safe-area-context';", 'SafeAreaView', 'SafeAreaView'],
    // a wrapped component is still the component
    ["import { Animated, Pressable } from 'react-native'; const Btn = Animated.createAnimatedComponent(Pressable);", 'Btn', 'Pressable'],
    ["import { Pressable as P } from 'react-native'; export const Btn = createAnimatedComponent(P);", 'Btn', 'Pressable'],
    // names the file says nothing about go by name
    ['', 'Pressable', 'Pressable'],
    ["import { View } from 'react-native';", 'Pressable', 'Pressable'],
    ["const { Pressable } = require('react-native');", 'Pressable', 'Pressable'],
  ])('%s <%s> is %s', (code, name, expected) => {
    expect(resolveIn(code, name)).toBe(expected);
  });

  it.each([
    ["import { Pressable } from './Pressable';", 'Pressable'],
    ["import Pressable from '~/components/Pressable';", 'Pressable'],
    ["import { Text } from 'react-native-paper';", 'Text'],
    ['const Pressable = (props) => null;', 'Pressable'],
    ['export function Pressable() {}', 'Pressable'],
    ['export default class Pressable {}', 'Pressable'],
    ["import * as RN from 'react-native';", 'RN'],
    ["import * as UI from './ui';", 'UI.Pressable'],
    ["import { Pressable } from './Pressable'; const Btn = Animated.createAnimatedComponent(Pressable);", 'Btn'],
    ["import { Pressable } from 'react-native'; const Btn = withLabel(Pressable);", 'Btn'],
    // must not loop
    ['const A = createAnimatedComponent(B); const B = createAnimatedComponent(A);', 'A'],
  ])('%s <%s> is the project’s own', (code, name) => {
    expect(resolveIn(code, name)).toBeUndefined();
  });

  it('reads the next file after reset()', () => {
    let code = "import { Pressable as Btn } from 'react-native';";
    const names = createComponentNames(() => parse(code));
    expect(names.resolve('Btn')).toBe('Pressable');
    code = "import { Btn } from './Btn';";
    names.reset();
    expect(names.resolve('Btn')).toBeUndefined();
  });
});

const own = (name: string, jsx: string): string => `import { ${name} } from './${name}';\nconst a = ${jsx};`;
const settings = { 'native-a11y': { touchables: ['Pressable'] } };

jsxTester.run('has-accessible-name: component origin', hasAccessibleName, {
  valid: [
    own('Pressable', '<Pressable label="Close" onPress={close}><CloseIcon /></Pressable>'),
    own('Touchable', '<Touchable title={title} onPress={open} />'),
    own('Switch', '<Switch role="switch" title={title} value={on} />'),
    // your own Text or View may add a name
    "import { Pressable } from 'react-native';\nimport { View } from './View';\nconst a = <Pressable onPress={close}><View label=\"Close\" /></Pressable>;",
  ],
  invalid: [
    { code: own('Pressable', '<Pressable onPress={close}><CloseIcon /></Pressable>'), settings, errors: [{ messageId: 'missingName' }] },
    { code: "import { Pressable as Btn } from 'react-native';\nconst a = <Btn onPress={close}><CloseIcon /></Btn>;", errors: [{ messageId: 'missingName', data: { element: 'Btn' } }] },
    { code: "import * as RN from 'react-native';\nconst a = <RN.Pressable onPress={close}><RN.View><RN.Image source={x} /></RN.View></RN.Pressable>;", errors: [{ messageId: 'missingName', data: { element: 'RN.Pressable' } }] },
    { code: "import Animated from 'react-native-reanimated';\nimport { Pressable } from 'react-native';\nconst Btn = Animated.createAnimatedComponent(Pressable);\nconst a = <Btn onPress={close}><CloseIcon /></Btn>;", errors: [{ messageId: 'missingName' }] },
    { code: "import { Pressable } from 'react-native-gesture-handler';\nconst a = <Pressable onPress={close}><CloseIcon /></Pressable>;", errors: [{ messageId: 'missingName' }] },
    { code: "import { LinearGradient } from 'expo-linear-gradient';\nimport { Pressable } from 'react-native';\nconst a = <Pressable onPress={close}><LinearGradient><CloseIcon /></LinearGradient></Pressable>;", errors: [{ messageId: 'missingName' }] },
  ],
});

tsxTester.run('has-accessible-name: component origin in TSX', hasAccessibleName, {
  valid: ["import { Pressable, type Props } from './Pressable';\nconst a = (p: Props) => <Pressable label=\"Close\" onPress={p.close}><CloseIcon /></Pressable>;"],
  invalid: [
    {
      code: "import { Animated, Pressable, type PressableProps } from 'react-native';\nconst Btn = Animated.createAnimatedComponent(Pressable) as React.FC<PressableProps>;\nconst a = <Btn onPress={close}><CloseIcon /></Btn>;",
      errors: [{ messageId: 'missingName' }],
    },
  ],
});

jsxTester.run('has-valid-accessibility-descriptors: component origin', descriptors, {
  valid: [own('Touchable', '<Touchable onPress={open} />'), own('TextInput', '<TextInput label="Email" />')],
  invalid: [
    { code: own('Pressable', '<Pressable onPress={open} />'), settings, errors: 1 },
    { code: "import * as RN from 'react-native';\nconst a = <RN.TextInput />;", errors: 1 },
  ],
});

jsxTester.run('has-valid-accessibility-role: component origin', role, {
  valid: [own('Text', '<Text role="body">Hi</Text>')],
  invalid: [
    { code: "import { View as Box } from 'react-native';\nconst a = <Box role=\"clickable\" />;", errors: [{ messageId: 'invalid1' }] },
    // accessibilityRole means one thing everywhere, so its value is still checked
    { code: own('Text', '<Text accessibilityRole="body">Hi</Text>'), errors: [{ messageId: 'invalid0' }] },
  ],
});

jsxTester.run('has-valid-aria-props: component origin', aria, {
  valid: [own('View', '<View aria-describedby="hint" />')],
  invalid: [
    { code: "import * as RN from 'react-native';\nconst a = <RN.View aria-describedby=\"hint\" />;", errors: [{ messageId: 'unsupported' }] },
    { code: own('View', '<View aria-hidden="true" />'), errors: [{ messageId: 'notBoolean' }] },
  ],
});

jsxTester.run('touch-target-size: component origin', targetSize, {
  valid: [own('Pressable', '<Pressable style={{ width: 10, height: 10 }} />')],
  invalid: [
    { code: "import { Pressable as Btn } from 'react-native';\nconst a = <Btn style={{ width: 10, height: 10 }} />;", errors: 1 },
  ],
});

jsxTester.run('text-input-has-label: component origin', textInput, {
  valid: [own('TextInput', '<TextInput />')],
  invalid: [{ code: "import * as RN from 'react-native';\nconst a = <RN.TextInput />;", errors: [{ messageId: 'missingLabel' }] }],
});

jsxTester.run('has-accessibility-props: component origin', hasAccessibilityProps, {
  valid: [own('Pressable', '<Pressable accessibilityTraits="button" />')],
  invalid: [{ code: "import { Pressable as Btn } from 'react-native';\nconst a = <Btn accessibilityTraits=\"button\" />;", errors: 1 }],
});

jsxTester.run('no-nested-touchables: component origin', noNested, {
  valid: ["import { View } from 'react-native';\nimport { Row } from './Row';\nconst a = <View accessible><Row /></View>;"],
  invalid: [
    { code: "import { Pressable as Btn, View } from 'react-native';\nconst a = <View accessible><Btn /></View>;", errors: [{ messageId: 'nested' }] },
    // your own Button is still something to press, and can't be reached in here
    { code: own('Button', '<View accessible><Button title="Buy" /></View>'), errors: [{ messageId: 'nested' }] },
  ],
});
