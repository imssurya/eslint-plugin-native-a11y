import { INTERACTIVE_ROLES, SWITCH_TYPES, TEXT_INPUT_TYPES } from './roles';
import type { HostElement } from './tree';

/** `role`, else `accessibilityRole`, when it's a string. */
export function roleOf(element: HostElement): string | undefined {
  const role: unknown = element.props.role ?? element.props.accessibilityRole;
  return typeof role === 'string' && role !== '' ? role : undefined;
}

export function isTextInput(element: HostElement): boolean {
  return TEXT_INPUT_TYPES.includes(element.type);
}

export function isSwitch(element: HostElement): boolean {
  return SWITCH_TYPES.includes(element.type);
}

/**
 * True for something people press. Pressable, the Touchables and pressable Text all
 * render a host view with `onClick` (from React Native's Pressability). Text inputs and
 * switches use Pressability too, but they're inputs, checked by their own rules.
 * An interactive `role` counts as well, and `accessible={false}` opts out.
 */
export function isInteractive(element: HostElement): boolean {
  if (element.props.accessible === false) return false;
  if (isTextInput(element) || isSwitch(element)) return false;
  const role = roleOf(element);
  if (role === 'none' || role === 'presentation') return false;
  if (typeof element.props.onClick === 'function' || typeof element.props.onPress === 'function') return true;
  return role !== undefined && INTERACTIVE_ROLES.includes(role);
}

/** `accessibilityState.checked` or `aria-checked`, when it's set. */
export function checkedState(element: HostElement): unknown {
  const state: unknown = element.props.accessibilityState;
  const fromState = typeof state === 'object' && state !== null ? Reflect.get(state, 'checked') : undefined;
  return element.props['aria-checked'] ?? fromState;
}

/** `accessibilityState.selected` or `aria-selected`, when it's set. */
export function selectedState(element: HostElement): unknown {
  const state: unknown = element.props.accessibilityState;
  const fromState = typeof state === 'object' && state !== null ? Reflect.get(state, 'selected') : undefined;
  return element.props['aria-selected'] ?? fromState;
}

/** True when the element exposes its current value: `accessibilityValue.now` or `.text`, or `aria-valuenow` / `aria-valuetext`. */
export function hasValue(element: HostElement): boolean {
  const value: unknown = element.props.accessibilityValue;
  if (typeof value === 'object' && value !== null) {
    const now: unknown = Reflect.get(value, 'now');
    const text: unknown = Reflect.get(value, 'text');
    if (typeof now === 'number' || (typeof text === 'string' && text.trim() !== '')) return true;
  }
  return ['aria-valuenow', 'aria-valuetext'].some((key) => element.props[key] !== undefined && element.props[key] !== null);
}
