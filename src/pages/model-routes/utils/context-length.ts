import { LB_FORM_MODE } from '../config';
import type {
  ContextLengthConfig,
  LbMode,
  RouteTargetFormItem
} from '../config/types';
import { isSameTarget } from './target';

export const resolveFormMode = (
  mode: LbMode | null | undefined,
  targets: RouteTargetFormItem[],
  contextLength?: ContextLengthConfig | null
) => {
  // The detail config can arrive before the reconciler updates lb_mode.
  if (contextLength || mode === LB_FORM_MODE.contextLength) {
    return LB_FORM_MODE.contextLength;
  }
  const weighted =
    mode == null
      ? targets.some((target) => (target.weight ?? 0) > 0)
      : mode === LB_FORM_MODE.weighted;
  return weighted ? LB_FORM_MODE.weighted : LB_FORM_MODE.policy;
};

// The two named branches are authoritative. The target API can return rows in
// any order and requires overridden_model_name for provider-backed models.
export const contextLengthTargets = (
  config: ContextLengthConfig,
  targets: RouteTargetFormItem[]
): RouteTargetFormItem[] =>
  [config.short_target, config.long_target].map((branch) => {
    const target =
      'model_id' in branch
        ? branch
        : {
            provider_id: branch.provider_id,
            overridden_model_name: branch.model_name
          };
    const existing = targets.find((row) => isSameTarget(row, target));
    return {
      ...(existing?.id != null && { id: existing.id }),
      ...target,
      weight: 0,
      max_running_requests: existing?.max_running_requests ?? null
    };
  });
