import rule from '../../src/rules/text-input-has-label';
import { jsxTester, tsxTester } from '../helpers/rule-tester';

jsxTester.run('text-input-has-label', rule, {
  valid: [
    '<TextInput accessibilityLabel="Email" placeholder="jane@example.com" />',
    '<TextInput aria-label="Search" />',
    '<TextInput aria-labelledby="email-label" />',
    '<TextInput accessibilityLabelledBy="email-label" placeholder="Email" />',
    // Dynamic labels may hold text: only a label known to be empty is reported.
    '<TextInput accessibilityLabel={t("email")} placeholder="Email" />',
    '<TextInput accessibilityLabel={label} />',
    '<TextInput accessibilityLabel={`${field} address`} />',
    // A spread may carry the label.
    '<TextInput {...props} placeholder="Email" />',
    "import { TextInput } from 'react-native-paper';\nconst f = () => <TextInput label=\"Email\" />;",
    '<TextInput {...field} />',
    // Hidden from screen readers on both platforms.
    '<TextInput aria-hidden placeholder="Email" />',
    '<TextInput accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />',
    // Other components are someone else's job.
    '<Input placeholder="Email" />',
    '<View placeholder="Email" />',
  ],
  invalid: [
    {
      code: '<TextInput placeholder="Email" />',
      errors: [
        {
          messageId: 'placeholderOnly',
          suggestions: [
            { messageId: 'useLabel', output: '<TextInput accessibilityLabel="Email" placeholder="Email" />' },
          ],
        },
      ],
    },
    {
      code: '<TextInput placeholder=\'Say "hi"\' />',
      errors: [
        {
          messageId: 'placeholderOnly',
          suggestions: [
            {
              messageId: 'useLabel',
              output: '<TextInput accessibilityLabel={"Say \\"hi\\""} placeholder=\'Say "hi"\' />',
            },
          ],
        },
      ],
    },
    {
      // The placeholder is dynamic: still placeholder-only, but nothing to suggest.
      code: '<TextInput placeholder={t("email")} />',
      errors: [{ messageId: 'placeholderOnly', suggestions: [] }],
    },
    {
      code: '<TextInput value={email} onChangeText={setEmail} />',
      errors: [{ messageId: 'missingLabel' }],
    },
    {
      code: '<TextInput accessibilityLabel="" placeholder="Email" />',
      errors: [{ messageId: 'emptyLabel', data: { prop: 'accessibilityLabel' } }],
    },
    {
      code: '<TextInput aria-label=" " />',
      errors: [{ messageId: 'emptyLabel', data: { prop: 'aria-label' } }],
    },
    {
      // Hidden on iOS only is usually a bug, so it still needs a label.
      code: '<TextInput accessibilityElementsHidden placeholder="Email" />',
      errors: [{ messageId: 'placeholderOnly', suggestions: 1 }],
    },
  ],
});

tsxTester.run('text-input-has-label (TSX)', rule, {
  valid: [
    'const f = (p: Props) => <TextInput accessibilityLabel={p.label as string} placeholder="Email" />;',
    'const f = (p: Props) => <TextInput {...(p as TextInputProps)} />;',
  ],
  invalid: [
    {
      code: 'const f = (p: Props) => <TextInput placeholder={"Email" as const} />;',
      errors: [
        {
          messageId: 'placeholderOnly',
          suggestions: [
            {
              messageId: 'useLabel',
              output:
                'const f = (p: Props) => <TextInput accessibilityLabel="Email" placeholder={"Email" as const} />;',
            },
          ],
        },
      ],
    },
    {
      code: 'const f = () => <TextInput accessibilityLabel={"" as string} />;',
      errors: [{ messageId: 'emptyLabel', data: { prop: 'accessibilityLabel' } }],
    },
    {
      code: "import { TextInput as Input } from 'react-native';\nconst f = () => <Input placeholder=\"Email\" />;",
      errors: [
        {
          messageId: 'placeholderOnly',
          suggestions: [
            {
              messageId: 'useLabel',
              output:
                "import { TextInput as Input } from 'react-native';\nconst f = () => <Input accessibilityLabel=\"Email\" placeholder=\"Email\" />;",
            },
          ],
        },
      ],
    },
  ],
});
