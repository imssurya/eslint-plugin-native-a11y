import rule from '../../src/rules/image-has-name';
import { jsxTester, tsxTester } from '../helpers/rule-tester';

jsxTester.run('image-has-name', rule, {
  valid: [
    // Named with each name prop. Each image here is accessible,
    // so the name is what the rule checks.
    '<Image accessible accessibilityLabel="A cat sitting on a windowsill" />',
    '<Image accessible aria-label="A cat sitting on a windowsill" />',
    '<Image accessible alt="A cat sitting on a windowsill" />',
    // Dynamic names may hold text: only a name known to be empty is reported.
    '<Image accessible accessibilityLabel={alt} />',
    '<Image accessible accessibilityLabel={`cat`} />',
    '<Image accessible accessibilityLabel={`${animal} on a windowsill`} />',
    // An array value is dynamic, not a name.
    '<Image accessible accessibilityLabel={["A cat"]} />',
    // A spread may carry the name.
    '<Image {...props} />',
    // Decorative images need no name.
    '<Image accessible={false} />',
    '<Image aria-hidden />',
    '<Image accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />',
    // A name on the parent does not count, but this image has its own.
    '<View accessibilityLabel="A cat"><Image accessible accessibilityLabel="A cat sitting on a windowsill" /></View>',
    // Not stopped on, so no name is needed.
    '<Image source={cat} />',
    '<Image />',
    // A dynamic accessible value cannot be resolved, so it is left alone.
    '<Image accessible={isDecorative} />',
    // alt names the image and makes it a stop on its own.
    '<Image alt="A cat sitting on a windowsill" />',
    // Not stopped on: a parent label does not matter when the image
    // itself is skipped by screen readers.
    '<View accessibilityLabel="A cat"><Image source={cat} /></View>',
    // Hidden on iOS only, and not stopped on, so no name is needed.
    '<Image accessibilityElementsHidden source={cat} />',
    // Other components are someone else's job.
    '<Avatar source={cat} />',
    "import { Image } from 'components';\nconst f = () => <Image source={cat} />;",
    // expo-image, named (plain and aliased).
    "import { Image } from 'expo-image';\nconst f = () => <Image accessible accessibilityLabel=\"A cat\" source={cat} />;",
    "import { Image as ExpoImage } from 'expo-image';\nconst f = () => <ExpoImage accessible accessibilityLabel=\"A cat\" source={cat} />;",
    // Aliased react-native Image, named.
    "import { Image as RNImage } from 'react-native';\nconst f = () => <RNImage accessible accessibilityLabel=\"A cat\" source={cat} />;",
    // expo-image and aliased react-native Image, not stopped on.
    "import { Image } from 'expo-image';\nconst f = () => <Image source={cat} />;",
    "import { Image as RNImage } from 'react-native';\nconst f = () => <RNImage source={cat} />;",
  ],
  invalid: [
    // An accessible image with no name.
    {
      code: '<Image accessible source={cat} />',
      errors: [{ messageId: 'missingName' }],
    },
    {
      code: '<Image accessible={true} source={cat} />',
      errors: [{ messageId: 'missingName' }],
    },
    // A role of image makes the image a stop.
    {
      code: '<Image role="image" source={cat} />',
      errors: [{ messageId: 'missingName' }],
    },
    {
      code: '<Image accessibilityRole="image" source={cat} />',
      errors: [{ messageId: 'missingName' }],
    },
    {
      code: '<Image role="img" source={cat} />',
      errors: [{ messageId: 'missingName' }],
    },
    // title is not an Image prop, so it does not name the image.
    {
      code: '<Image accessible title="A cat sitting on a windowsill" />',
      errors: [{ messageId: 'missingName' }],
    },
    // An empty name is reported.
    {
      code: '<Image accessible accessibilityLabel="" />',
      errors: [{ messageId: 'emptyName', data: { prop: 'accessibilityLabel' } }],
    },
    {
      code: '<Image accessible aria-label=" " />',
      errors: [{ messageId: 'emptyName', data: { prop: 'aria-label' } }],
    },
    {
      code: '<Image alt="" />',
      errors: [{ messageId: 'emptyName', data: { prop: 'alt' } }],
    },
    // Hidden on iOS only is usually a bug, so it still needs a name.
    {
      code: '<Image accessible accessibilityElementsHidden source={cat} />',
      errors: [{ messageId: 'missingName' }],
    },
    // expo-image, accessible without a name.
    {
      code: "import { Image } from 'expo-image';\nconst f = () => <Image accessible source={cat} />;",
      errors: [{ messageId: 'missingName' }],
    },
    // Aliased react-native Image, accessible without a name.
    {
      code: "import { Image as RNImage } from 'react-native';\nconst f = () => <RNImage accessible source={cat} />;",
      errors: [{ messageId: 'missingName' }],
    },
  ],
});

tsxTester.run('image-has-name (TSX)', rule, {
  valid: [
    'const f = (p: Props) => <Image accessible accessibilityLabel={p.alt as string} source={cat} />;',
    'const f = (p: Props) => <Image {...(p as ImageProps)} />;',
  ],
  invalid: [
    {
      code: 'const f = () => <Image accessible accessibilityLabel={"" as string} />;',
      errors: [{ messageId: 'emptyName', data: { prop: 'accessibilityLabel' } }],
    },
    {
      code: "import { Image } from 'expo-image';\nconst f = () => <Image accessible source={cat} />;",
      errors: [{ messageId: 'missingName' }],
    },
  ],
});
