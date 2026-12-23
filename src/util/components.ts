/** Components React Native users press. Extend with the `touchables` rule option. */
export const DEFAULT_TOUCHABLES: readonly string[] = [
  'Touchable',
  'TouchableOpacity',
  'TouchableHighlight',
  'TouchableWithoutFeedback',
  'TouchableNativeFeedback',
  'TouchableBounce',
  'Pressable',
];

/**
 * By name only. In a rule, use `createComponentNames` (component-names.ts), which also knows
 * where the name was imported from.
 */
export function isTouchable(name: string, extraTouchables: readonly string[]): boolean {
  return DEFAULT_TOUCHABLES.includes(name) || extraTouchables.includes(name);
}

/** Values of `accessibilityRole` in React Native 0.88 (ViewAccessibility.js). */
export const ACCESSIBILITY_ROLES: readonly string[] = [
  'none',
  'button',
  'dropdownlist',
  'togglebutton',
  'link',
  'search',
  'image',
  'keyboardkey',
  'text',
  'adjustable',
  'imagebutton',
  'header',
  'summary',
  'alert',
  'checkbox',
  'combobox',
  'menu',
  'menubar',
  'menuitem',
  'progressbar',
  'radio',
  'radiogroup',
  'scrollbar',
  'spinbutton',
  'switch',
  'tab',
  'tabbar',
  'tablist',
  'timer',
  'list',
  'toolbar',
  'grid',
  'pager',
  'scrollview',
  'horizontalscrollview',
  'viewgroup',
  'webview',
  'drawerlayout',
  'slidingdrawer',
  'iconmenu',
];

/** Old values eslint-plugin-react-native-a11y accepted. Kept so drop-in configs pass. */
export const LEGACY_ACCESSIBILITY_ROLES: readonly string[] = ['img', 'img button', 'img link'];

/** Values of the `role` prop in React Native 0.88 (the ARIA roles it maps). */
export const ROLES: readonly string[] = [
  'alert',
  'alertdialog',
  'application',
  'article',
  'banner',
  'button',
  'cell',
  'checkbox',
  'columnheader',
  'combobox',
  'complementary',
  'contentinfo',
  'definition',
  'dialog',
  'directory',
  'document',
  'feed',
  'figure',
  'form',
  'grid',
  'group',
  'heading',
  'img',
  'link',
  'list',
  'listitem',
  'log',
  'main',
  'marquee',
  'math',
  'menu',
  'menubar',
  'menuitem',
  'meter',
  'navigation',
  'none',
  'note',
  'option',
  'presentation',
  'progressbar',
  'radio',
  'radiogroup',
  'region',
  'row',
  'rowgroup',
  'rowheader',
  'scrollbar',
  'searchbox',
  'separator',
  'slider',
  'spinbutton',
  'status',
  'summary',
  'switch',
  'tab',
  'table',
  'tablist',
  'tabpanel',
  'term',
  'timer',
  'toolbar',
  'tooltip',
  'tree',
  'treegrid',
  'treeitem',
];

/** Roles that make an element something people act on, so it needs a name. */
export const INTERACTIVE_ROLES: readonly string[] = [
  'button',
  'link',
  'imagebutton',
  'togglebutton',
  'checkbox',
  'radio',
  'switch',
  'tab',
  'menuitem',
  'combobox',
  'dropdownlist',
  'adjustable',
  'slider',
  'spinbutton',
  'searchbox',
  'keyboardkey',
  'option',
];

/** Props that give an element an accessible name. */
export const LABEL_PROPS: readonly string[] = [
  'accessibilityLabel',
  'aria-label',
  'aria-labelledby',
  'accessibilityLabelledBy',
];

/** `aria-*` props React Native 0.88 supports, and the value each one takes. */
export const ARIA_PROPS: Readonly<Record<string, 'boolean' | 'checked' | 'live' | 'number' | 'string'>> = {
  'aria-busy': 'boolean',
  'aria-checked': 'checked',
  'aria-disabled': 'boolean',
  'aria-expanded': 'boolean',
  'aria-hidden': 'boolean',
  'aria-label': 'string',
  'aria-labelledby': 'string',
  'aria-live': 'live',
  'aria-modal': 'boolean',
  'aria-selected': 'boolean',
  'aria-valuemax': 'number',
  'aria-valuemin': 'number',
  'aria-valuenow': 'number',
  'aria-valuetext': 'string',
};

/** Components that render text. Extend with the `textComponents` rule option. */
export const DEFAULT_TEXT_COMPONENTS: readonly string[] = ['Text', 'Animated.Text'];

/** Components that never carry a name: images, SVG and icon sets. */
export const DEFAULT_NAMELESS_COMPONENTS: readonly string[] = [
  'Image',
  'Animated.Image',
  'ExpoImage',
  'FastImage',
  'Svg',
  'SvgXml',
  'SvgUri',
  'SvgCssUri',
  'Icon',
  'Ionicons',
  'MaterialIcons',
  'MaterialCommunityIcons',
  'FontAwesome',
  'FontAwesome5',
  'FontAwesome6',
  'Feather',
  'AntDesign',
  'Entypo',
  'EvilIcons',
  'Foundation',
  'Octicons',
  'SimpleLineIcons',
  'Zocial',
  'Fontisto',
  'SymbolView',
  'ActivityIndicator',
];

/** React Native's layout components, whose children are checked in their place. */
export const LAYOUT_COMPONENTS: readonly string[] = ['View', 'Animated.View', 'ImageBackground', 'SafeAreaView'];

/** The same, from packages. Several packages export each of these, so they go by name. */
export const PACKAGE_CONTAINER_COMPONENTS: readonly string[] = ['LinearGradient', 'BlurView'];

/** True for images, SVG and icons, including any component whose name ends in `Icon`. */
export function isNamelessComponent(name: string, extra: readonly string[]): boolean {
  return DEFAULT_NAMELESS_COMPONENTS.includes(name) || extra.includes(name) || /Icon$/.test(name);
}

/**
 * React Native's own components, which pass `role` and `aria-*` to the screen reader.
 * A custom component may use those prop names for something else (`role="buyer"`),
 * or name itself from its own props (`<Chip role="checkbox" label="…" />`), so
 * role-based checks only apply to these and to the configured touchables.
 */
export const HOST_COMPONENTS: readonly string[] = [
  'View',
  'Text',
  'Image',
  'ImageBackground',
  'TextInput',
  'ScrollView',
  'FlatList',
  'SectionList',
  'Switch',
  'ActivityIndicator',
  'KeyboardAvoidingView',
  'SafeAreaView',
  'Animated.View',
  'Animated.Text',
  'Animated.Image',
  'Animated.ScrollView',
  ...DEFAULT_TOUCHABLES,
];

export function isHostComponent(name: string, extraTouchables: readonly string[]): boolean {
  return HOST_COMPONENTS.includes(name) || extraTouchables.includes(name);
}
