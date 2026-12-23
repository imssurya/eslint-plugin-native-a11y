import * as RN from 'react-native';
import { Image, Pressable, Pressable as Btn, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { TouchableOpacity } from './TouchableOpacity';

export function Screen({ close, save, ids }) {
  return (
    <View>
      <Pressable onPress={close}>
        <CloseIcon />
      </Pressable>
      <Pressable onPress={save} accessibilityRole="button">
        <Text allowFontScaling={false}>Save</Text>
      </Pressable>
      <View role="clickable" aria-hidden="true" aria-describedby="hint" />
      <Pressable testID={ids.save} accessibilityLabel={ids.save} accessibilityRole="button">
        <Text>Save</Text>
      </Pressable>
      <Text maxFontSizeMultiplier={1.2}>Small cap</Text>
      <TextInput />
      <View accessible={true}>
        <Pressable accessibilityRole="button"><Text>Inner</Text></Pressable>
      </View>
      <Image source={{ uri: 'https://example.com/a.png' }} />
      <View accessibilityState={{ disabled: 'yes' }} accessibilityValue={{ min: 0, max: 10 }} />
      <View
        accessibilityActions={[{ name: 'activate' }, { name: 'escape' }]}
        onAccessibilityAction={(event) => {
          switch (event.nativeEvent.actionName) {
            case 'activate':
              save();
              break;
          }
        }}
      />
      <View
        accessibilityActions={[{ name: 'activate' }, { name: 'escape' }]}
        onAccessibilityAction={(event) => {
          switch (event.nativeEvent.actionName) {
            case 'activate':
              save();
              break;
          }
          close(event);
        }}
      />
      <Switch value={true} />
      <Slider x={0} />
      <Pressable style={styles.close} onPress={close} accessibilityRole="button" accessibilityLabel="Close" />
      <Chip styles={styles} onPress={close} />
      <TouchableOpacity title="Our own component" onPress={close} />
      <Btn onPress={close} accessibilityRole="button"><CloseIcon /></Btn>
      <RN.Pressable onPress={close} accessibilityRole="button"><CloseIcon /></RN.Pressable>
    </View>
  );
}

function Slider({ x }) {
  return <View style={{ left: x }} />;
}

function Chip({ styles, onPress }) {
  return <Pressable style={styles.close} onPress={onPress} accessibilityRole="button" accessibilityLabel="Remove" />;
}

const styles = StyleSheet.create({ close: { width: 16, height: 48 } });
