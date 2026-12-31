import type { ContextLengthTarget, RouteTargetFormItem } from '../config/types';

export const targetPath = (
  target?: RouteTargetFormItem | ContextLengthTarget
) => {
  if (!target) return [];
  if ('model_name' in target) return [target.provider_id, target.model_name];
  if (target.model_id != null) {
    return [
      'deployments',
      target.overridden_model_name
        ? `${target.model_id}_lora_${target.overridden_model_name}`
        : target.model_id
    ];
  }
  return 'provider_id' in target
    ? [target.provider_id, target.overridden_model_name]
    : [];
};

export const isSameTarget = (
  left?: RouteTargetFormItem | null,
  right?: RouteTargetFormItem | null
) => {
  if (!left || !right) return false;
  const sameSource =
    (left.model_id != null && left.model_id === right.model_id) ||
    (left.provider_id != null && left.provider_id === right.provider_id);
  return (
    sameSource &&
    (left.overridden_model_name ?? null) ===
      (right.overridden_model_name ?? null)
  );
};
