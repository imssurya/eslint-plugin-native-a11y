import rule from '../../src/rules/has-valid-accessibility-language';
import { jsxTester, tsxTester } from '../helpers/rule-tester';

jsxTester.run('has-valid-accessibility-language', rule, {
  valid: [
    '<Text accessibilityLanguage="en">Hello</Text>',
    '<Text accessibilityLanguage="fil">Kamusta</Text>',
    '<Text accessibilityLanguage="en-US">Hello</Text>',
    '<Text accessibilityLanguage="ta-IN">வணக்கம்</Text>',
    '<Text accessibilityLanguage="pt-BR">Olá</Text>',
    '<Text accessibilityLanguage="zh-Hans-CN">你好</Text>',
    '<Text accessibilityLanguage="es-419">Hola</Text>',
    '<Text accessibilityLanguage={`en-US`}>Hello</Text>',
    '<Text accessibilityLanguage={undefined}>Hello</Text>',
    '<Text accessibilityLanguage={null}>Hello</Text>',
    // Dynamic values are unknown and must never be reported.
    '<Text accessibilityLanguage={lang}>Hello</Text>',
    '<Text accessibilityLanguage={i18n.locale}>Hello</Text>',
    '<Text accessibilityLanguage={getLanguage()}>Hello</Text>',
    '<Text accessibilityLanguage={isFrench ? "fr-FR" : "en-US"}>Hello</Text>',
    '<Text accessibilityLanguage={`${lang}-US`}>Hello</Text>',
    // Spread props without an explicit accessibilityLanguage prop.
    '<Text {...props}>Hello</Text>',
    '<Text {...props} accessibilityLanguage="en-US">Hello</Text>',
    // Custom and namespaced components.
    '<CustomText accessibilityLanguage="ta-IN">வணக்கம்</CustomText>',
    '<Animated.Text accessibilityLanguage="pt-BR">Olá</Animated.Text>',
    // Absent prop.
    '<Text>Hello</Text>',
  ],
  invalid: [
    {
      code: '<Text accessibilityLanguage="en_US">Hello</Text>',
      errors: [{ messageId: 'invalidTag', data: { value: 'en_US' } }],
    },
    {
      code: '<Text accessibilityLanguage="english">Hello</Text>',
      errors: [{ messageId: 'invalidTag', data: { value: 'english' } }],
    },
    {
      code: '<Text accessibilityLanguage=" en-US ">Hello</Text>',
      errors: [{ messageId: 'invalidTag', data: { value: ' en-US ' } }],
    },
    {
      code: '<Text accessibilityLanguage="">Hello</Text>',
      errors: [{ messageId: 'emptyString' }],
    },
    {
      code: '<Text accessibilityLanguage="   ">Hello</Text>',
      errors: [{ messageId: 'emptyString' }],
    },
    {
      code: '<Text accessibilityLanguage={123}>Hello</Text>',
      errors: [{ messageId: 'notString' }],
    },
    {
      code: '<Text accessibilityLanguage={true}>Hello</Text>',
      errors: [{ messageId: 'notString' }],
    },
    {
      code: '<Text accessibilityLanguage>Hello</Text>',
      errors: [{ messageId: 'notString' }],
    },
    {
      code: '<CustomText {...props} accessibilityLanguage="en_US">Hello</CustomText>',
      errors: [{ messageId: 'invalidTag', data: { value: 'en_US' } }],
    },
  ],
});

tsxTester.run('has-valid-accessibility-language (tsx)', rule, {
  valid: [
    '<Text accessibilityLanguage={"en-US" as const}>Hello</Text>',
    '<Text accessibilityLanguage={"ta-IN" satisfies string}>வணக்கம்</Text>',
    '<Text accessibilityLanguage={lang as string}>Hello</Text>',
    '<CustomText<string> accessibilityLanguage="zh-Hans-CN">你好</CustomText>',
  ],
  invalid: [
    {
      code: '<Text accessibilityLanguage={"en_US" as const}>Hello</Text>',
      errors: [{ messageId: 'invalidTag', data: { value: 'en_US' } }],
    },
    {
      code: '<Text accessibilityLanguage={"english" as string}>Hello</Text>',
      errors: [{ messageId: 'invalidTag', data: { value: 'english' } }],
    },
    {
      code: '<CustomText<string> accessibilityLanguage={123 as number}>Hello</CustomText>',
      errors: [{ messageId: 'notString' }],
    },
  ],
});
