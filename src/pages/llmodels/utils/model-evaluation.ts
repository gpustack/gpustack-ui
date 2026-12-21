import type { PDEvaluationState } from '../components/deployment/evaluation-panel';
import type { EvaluateResult, FormData } from '../config/types';
import { backendOptionsMap } from '../constants/backend-parameters';
import type { MessageStatus } from '../hooks';
import {
  getPDResolutionReasons,
  isEngineValidationWarning
} from './pd-resolution-reason';

export const SKIP_MODEL_EVALUATION_ENV = 'GPUSTACK_SKIP_MODEL_EVALUATION';

export type EvaluationChangeOptions = {
  debounce?: boolean;
  policyChanged?: boolean;
};

// Roles have already been normalized to their wire overrides here.
export function hasIncompleteCustomRuntime(deployment: Partial<FormData>) {
  const incomplete = (
    backend?: string | null,
    image?: string | null,
    command?: string | null
  ) =>
    backend === backendOptionsMap.custom &&
    (!image?.trim() || !command?.trim());
  return (
    incomplete(
      deployment.backend,
      deployment.image_name,
      deployment.run_command
    ) ||
    (deployment.roles ?? []).some((role) =>
      incomplete(
        role.backend ?? deployment.backend,
        role.backend
          ? role.image_name
          : (role.image_name ?? deployment.image_name),
        role.backend
          ? role.run_command
          : (role.run_command ?? deployment.run_command)
      )
    )
  );
}

export const shouldSkipModelEvaluation = (
  env?: Record<string, unknown> | null
): boolean => {
  const value = env?.[SKIP_MODEL_EVALUATION_ENV];
  return typeof value === 'string' && value.length > 0;
};

// The evaluator uses compatible=false for both rejected inputs and a
// deployment that cannot be placed right now. Only the latter can be queued.
export function isPlacementAdvisory(result: EvaluateResult, draft: FormData) {
  if (result.compatible !== false) return false;
  const { placement_preview: preview, resource_claim_by_cluster_id: claims } =
    result;
  if (result.error) {
    // Hitting the replica simulation limit preserves the first placement's
    // estimate. Other evaluation failures return no resource claims.
    return Boolean(
      draft.replicas > 1 &&
      !preview &&
      !result.compatibility_messages?.length &&
      claims?.[draft.cluster_id]
    );
  }
  if (preview) {
    return (
      preview.placeable_replicas < preview.requested_replicas &&
      !result.compatibility_messages?.length &&
      !(
        draft.distributed_inference_across_workers === false &&
        preview.instances?.some((instance) => instance.workers.length > 1)
      )
    );
  }
  // Pre-placement rejections have no claim map. A local cache check can
  // also empty the map, but emits no scheduling diagnostics or role demand.
  return Boolean(
    claims &&
    Object.keys(claims).length === 0 &&
    (result.scheduling_messages?.length ||
      result.role_resource_demands_by_cluster_id?.[draft.cluster_id]?.length)
  );
}

export function deploymentSubmitState(
  resource: MessageStatus,
  pd?: PDEvaluationState | null
) {
  const blocked = Boolean(
    (resource.show &&
      (resource.type === 'transition' || resource.type === 'danger')) ||
    pd?.checking ||
    pd?.resolution?.can_commit === false ||
    pd?.savedRevisionConflict
  );
  const engineWarning = Boolean(
    resource.evaluateResult?.validation_warnings?.length ||
    getPDResolutionReasons(pd?.resolution).some(isEngineValidationWarning)
  );
  const showExtraButton =
    !blocked &&
    ((resource.show && resource.type !== 'success') ||
      (pd?.visible && (pd.severity === 'warning' || pd.severity === 'error')));
  return { blocked, engineWarning, showExtraButton: Boolean(showExtraButton) };
}
