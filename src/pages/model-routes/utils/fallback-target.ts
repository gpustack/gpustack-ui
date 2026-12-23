import type { RouteTargetFormItem } from '../config/types';

// The fallback pointer (`fallback_target` in the form store): a copy of its
// row's source, kept apart from `targets` so exactly one row carries the
// role. Which row it names is decided here, in one place, for the targets
// table (the Fallback tag), the submit (where the codes go) and the group
// seeding (which rows take memberships).

// Two rows with the same source: a stored row by model id or provider id,
// with the LoRA override telling aliases of one deployment apart.
export const isSameTarget = (
  left?: RouteTargetFormItem | null,
  right?: RouteTargetFormItem | null
): boolean => {
  if (!left || !right) {
    return false;
  }
  if (left.model_id && left.model_id === right.model_id) {
    return left.overridden_model_name === right.overridden_model_name;
  }
  if (left.provider_id && left.provider_id === right.provider_id) {
    return left.overridden_model_name === right.overridden_model_name;
  }
  return false;
};

// Whether `target` is the row the pointer names. A row added in this form
// is identified by its form-only rowKey, a stored row by its server id; a
// pointer with either is never resolved by source, since two rows may
// serve the same model and the first must not answer for the second.
export const isFallbackTarget = (
  pointer?: RouteTargetFormItem | null,
  target?: RouteTargetFormItem | null
): boolean => {
  if (!pointer || !target) {
    return false;
  }
  if (pointer.rowKey != null) {
    return target.rowKey === pointer.rowKey;
  }
  if (pointer.id != null) {
    return target.id === pointer.id;
  }
  return false;
};

// The row the pointer names, or undefined when the row is gone (the
// pointer then keeps the stored fallback alive as a target of its own).
// A pointer with neither identity (a route registered from the provider
// page, whose rows carry no ids) falls back to the first row with that
// source.
export const findFallbackRow = (
  pointer?: RouteTargetFormItem | null,
  rows?: RouteTargetFormItem[]
): RouteTargetFormItem | undefined => {
  if (!pointer) {
    return undefined;
  }
  if (pointer.rowKey != null || pointer.id != null) {
    return (rows || []).find((target) => isFallbackTarget(pointer, target));
  }
  return (rows || []).find((target) => isSameTarget(target, pointer));
};

// The editor, preview and save payload must agree on which responses can
// trigger fallback. Only a newly appointed backup gets the default pair.
export function fallbackStatusCodes(
  target?: RouteTargetFormItem | null,
  pointer?: RouteTargetFormItem | null
): string[] {
  const stored =
    target?.fallback_status_codes ?? pointer?.fallback_status_codes;
  return stored?.length ? stored : ['4xx', '5xx'];
}

export const fallbackCodeLabel = (locale: string, codes: string[]) =>
  new Intl.ListFormat(locale, { type: 'disjunction' }).format(codes);
