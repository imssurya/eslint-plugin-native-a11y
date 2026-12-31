/**
 * Renders real React Native 0.88 components and checks what native-a11y sees, under
 * both renderers people use: RNTL 14 (test-renderer, host elements only) and
 * react-test-renderer (RNTL 13, or used directly).
 *
 * ../integration-expo54 runs this same file on Expo SDK 54 (React Native 0.81, React 19.1).
 */
import React from 'react';
import { Button, Image, Pressable, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { checkAccessibility } from 'native-a11y';

const noop = () => {};
const photo = { uri: 'https://example.com/goat.png' };

const renderers = {
  'RNTL 14': async (element) => {
    await render(element);
    return screen.root;
  },
  'react-test-renderer': async (element) => {
    let renderer;
    await act(async () => {
      renderer = TestRenderer.create(element);
    });
    return renderer.root;
  },
};

const cases = [
  ['Pressable with text, no role', <Pressable onPress={noop}><Text>Save</Text></Pressable>, ['pressable-has-role']],
  ['Pressable with text and a role', <Pressable onPress={noop} accessibilityRole="button"><Text>Save</Text></Pressable>, []],
  ['icon-only Pressable', <Pressable onPress={noop} role="button"><View /></Pressable>, ['pressable-has-name']],
  ['Pressable with a label', <Pressable onPress={noop} role="button" accessibilityLabel="Close"><View /></Pressable>, []],
  ['TouchableOpacity, icon only', <TouchableOpacity onPress={noop}><View /></TouchableOpacity>, ['pressable-has-name', 'pressable-has-role']],
  ['Button', <Button title="Save" onPress={noop} />, []],
  ['TextInput with a placeholder only', <TextInput placeholder="Search" />, ['text-input-has-name']],
  ['TextInput with a label', <TextInput placeholder="Search" accessibilityLabel="Search listings" />, []],
  ['Switch', <Switch value onValueChange={noop} accessibilityLabel="Notifications" />, []],
  ['Switch without a label', <Switch value onValueChange={noop} />, ['switch-has-name']],
  ['accessible Image without a label', <Image source={photo} accessible />, ['image-has-name']],
  ['decorative Image', <Image source={photo} />, []],
  ['pressable Text without a role', <Text onPress={noop}>Terms</Text>, ['pressable-has-role']],
  ['pressable Text link', <Text onPress={noop} role="link">Terms</Text>, []],
  [
    'button inside an accessible group',
    <View accessible>
      <Text>Order #12</Text>
      <Pressable onPress={noop} role="button"><Text>Cancel</Text></Pressable>
    </View>,
    ['no-nested-interactive'],
  ],
  ['Text with scaling turned off', <Text allowFontScaling={false}>Total</Text>, ['no-disabled-font-scaling']],
  [
    'a hidden icon button',
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Pressable onPress={noop}><View /></Pressable>
    </View>,
    [],
  ],
  ['a small button', <Pressable onPress={noop} role="button" accessibilityLabel="Close" style={{ width: 16, height: 16 }} />, ['touch-target-size']],
  ['a checkbox without state', <Pressable onPress={noop} role="checkbox"><Text>Pregnant only</Text></Pressable>, ['toggle-has-state']],
  [
    'a checkbox with state',
    <Pressable onPress={noop} role="checkbox" aria-checked={false}><Text>Pregnant only</Text></Pressable>,
    [],
  ],
  ['a tab without selected state', <Pressable onPress={noop} role="tab"><Text>Orders</Text></Pressable>, ['tab-has-selected-state']],
  ['a tab with selected state', <Pressable onPress={noop} role="tab" aria-selected={true}><Text>Orders</Text></Pressable>, []],
];

function ListingCard() {
  return (
    <Pressable onPress={noop}>
      <View testID="card"><Text>Goat, 2 years</Text></View>
    </Pressable>
  );
}
const MemoCard = React.memo(ListingCard);
function ListingScreen() {
  return <View><MemoCard /></View>;
}

describe.each(Object.entries(renderers))('%s', (_name, renderTree) => {
  test('error paths name your components', async () => {
    const root = await renderTree(<ListingScreen />);
    const [violation] = checkAccessibility(root);
    expect(violation.rule).toBe('pressable-has-role');
    expect(violation.path).toBe('ListingScreen > View > Pressable > View');
  });

  test.each(cases)('%s', async (_title, element, expected) => {
    const root = await renderTree(element);
    expect(checkAccessibility(root).map((v) => v.rule)).toEqual(expected);
  });

  test('toBeAccessible() from native-a11y/extend-expect', async () => {
    const good = await renderTree(<Pressable onPress={noop} role="button"><Text>Save</Text></Pressable>);
    expect(good).toBeAccessible();
    const bad = await renderTree(<Pressable onPress={noop}><View /></Pressable>);
    expect(bad).not.toBeAccessible();
    expect(() => expect(bad).toBeAccessible()).toThrow(/pressable-has-name/);
  });
});
