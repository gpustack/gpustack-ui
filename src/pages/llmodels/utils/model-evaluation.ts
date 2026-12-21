import type { PDEvaluationState } from '../components/deployment/evaluation-panel';
import type { FormData } from '../config/types';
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
