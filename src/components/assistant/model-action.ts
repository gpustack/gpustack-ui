// Check proposal freshness and PD bindings before calling the existing model APIs.
// Keep confirmation UI and receipts in the action cards.

import {
  createModel,
  deleteModel,
  queryModelDetail,
  restartModel,
  updateModel
} from '@/pages/llmodels/apis';
import {
  resolvePDDeployment,
  type PDDeploymentDraft,
  type PDDeploymentResolution
} from '@/pages/llmodels/apis/pd-deployments';
import { rollbackRevision } from '@/pages/llmodels/components/deployment/revisions/services';
import type { FormData, ListItem } from '@/pages/llmodels/config/types';
import { modelTenantKey } from '@/pages/llmodels/model-changes';
import {
  commitFromPDPreview,
  pdDraftFingerprint,
  pdPreviewTokenExpired,
  requiresPDBinding
} from '@/pages/llmodels/utils/pd-write-intent';
import { isAxiosError } from 'axios';
import isEqual from 'lodash/isEqual';
import omit from 'lodash/omit';
import {
  assistantWriteOptions,
  type DeployAction,
  type ModelAction
} from './api';
import type { DeploymentScope } from './deployment-observation';

type ModelDetail = DeploymentScope & ListItem & Record<string, unknown>;

const requestOptions = { skipErrorHandler: true };
export class StaleModelAction extends Error {}

export function isStaleModelAction(error: unknown) {
  return (
    error instanceof StaleModelAction ||
    (isAxiosError<{ details?: { code?: string } }>(error) &&
      error.response?.status === 409 &&
      error.response.data?.details?.code === 'model_configuration_changed')
  );
}

function guardedWriteOptions(fingerprint: string) {
  return {
    ...assistantWriteOptions,
    headers: {
      ...assistantWriteOptions.headers,
      'X-GPUStack-Expected-Configuration-Fingerprint': fingerprint
    }
  };
}

export type SavedModelVersion = DeploymentScope & {
  updated_at?: string;
};

type ModelActionResult = SavedModelVersion & {
  status?: number;
  restarted?: boolean;
};

export async function readModelActionTarget(
  action: Pick<ModelAction, 'model_id' | 'model_name' | 'resume_replicas'>,
  tenant: string,
  signal?: AbortSignal
) {
  if (tenant !== modelTenantKey()) throw new StaleModelAction();
  const current: ModelDetail = await queryModelDetail(action.model_id, {
    ...requestOptions,
    ...(signal && { signal })
  });
  if (
    tenant !== modelTenantKey() ||
    current.id !== action.model_id ||
    current.name !== action.model_name ||
    current.deleted_at != null ||
    (action.resume_replicas && current.replicas !== 0)
  )
    throw new StaleModelAction();
  return current;
}

export type ActionPDPreview = {
  fingerprint: string;
  resolution: PDDeploymentResolution;
};

export class PDReviewRequired extends Error {
  constructor(readonly preview: ActionPDPreview) {
    super();
  }
}

export async function previewActionPD(
  draft: PDDeploymentDraft,
  signal?: AbortSignal
): Promise<ActionPDPreview> {
  return {
    fingerprint: pdDraftFingerprint(draft),
    resolution: await resolvePDDeployment(draft, signal)
  };
}

function confirmedPDCommit(
  draft: PDDeploymentDraft,
  preview?: ActionPDPreview
) {
  if (preview?.fingerprint !== pdDraftFingerprint(draft)) return;
  const commit = commitFromPDPreview(preview.resolution);
  return pdPreviewTokenExpired(commit) ? undefined : commit;
}

export function createPDDraft(payload: Record<string, unknown>) {
  if (!requiresPDBinding(payload)) return;
  return { deployment: payload as PDDeploymentDraft['deployment'] };
}

export async function deployAssistantModel(
  payload: DeployAction['payload'],
  tenant: string,
  preview?: ActionPDPreview
): Promise<{ id: number } & DeploymentScope> {
  if (tenant !== modelTenantKey() || payload.pd_plan_commit != null)
    throw new StaleModelAction();
  const draft = createPDDraft(payload);
  const commit = draft && confirmedPDCommit(draft, preview);
  if (draft && !commit)
    throw new PDReviewRequired(await previewActionPD(draft));
  return createModel(
    {
      data: {
        ...payload,
        ...(commit && { pd_plan_commit: commit })
      } as FormData
    },
    assistantWriteOptions
  );
}

const identityFields = [
  'name',
  'source',
  'huggingface_repo_id',
  'huggingface_filename',
  'model_scope_model_id',
  'model_scope_file_path',
  'ollama_library_model_name',
  'local_path'
];

function launchRoles(roles: unknown) {
  return Array.isArray(roles)
    ? roles.map((role) => omit(role, 'replicas'))
    : roles;
}

export function modelUpdate(action: ModelAction, current: ModelDetail) {
  const keys =
    action.type === 'scale_model'
      ? ['replicas']
      : ['description', 'backend_version'];
  const patch =
    action.patch ??
    Object.fromEntries(
      keys
        .filter((key) => Object.hasOwn(action.after, key))
        .map((key) => [key, action.after[key]])
    );
  if (
    Object.hasOwn(patch, 'pd_plan_commit') ||
    (action.patch
      ? current.updated_at !== action.expected_updated_at
      : Object.keys(patch).some(
          (key) => (current[key] ?? null) !== (action.before[key] ?? null)
        ))
  )
    throw new StaleModelAction();
  const identity = Object.fromEntries(
    identityFields.map((key) => [key, current[key]])
  );
  const data = { ...identity, ...patch };
  // Edited and legacy proposals lack the server's execution comparison.
  // Only the counts may differ when reusing a bound role configuration.
  const roleCountsOnly =
    Array.isArray(patch.roles) &&
    isEqual(launchRoles(current.roles), launchRoles(patch.roles));
  const launchChanged =
    action.execution_changed ??
    Object.keys(patch).some(
      (key) =>
        key !== 'description' &&
        key !== 'replicas' &&
        !(key === 'roles' && roleCountsOnly)
    );
  const bind =
    launchChanged &&
    patch.disaggregation !== null &&
    (current.pd_revision_status?.saved_revision != null ||
      requiresPDBinding(current) ||
      requiresPDBinding(patch));
  // /resolve merges omitted fields from model_id, just like the sparse PUT.
  const draft = bind
    ? {
        model_id: action.model_id,
        deployment: { cluster_id: current.cluster_id, ...data }
      }
    : undefined;
  return {
    data,
    draft,
    replicaStateOnly: !launchChanged && roleCountsOnly,
    patch
  };
}

export async function applyModelAction(
  action: ModelAction,
  tenant = modelTenantKey(),
  preview?: ActionPDPreview
): Promise<ModelActionResult> {
  const current = await readModelActionTarget(action, tenant);
  const { type, configuration_fingerprint: fingerprint } = action;
  const scale = type === 'scale_model' && !action.resume_replicas;
  if (
    (scale || type === 'restart_model') &&
    (!fingerprint || current.configuration_fingerprint !== fingerprint)
  )
    throw new StaleModelAction();
  if (type === 'restart_model') {
    if (current.replicas <= 0) throw new StaleModelAction();
    return restartSavedModel(action.model_id, fingerprint);
  }
  if (type === 'delete_model')
    return deleteModel(action.model_id, assistantWriteOptions);
  if (type === 'rollback_model') {
    const context = action.rollback_context;
    if (
      action.revision == null ||
      context?.expected_saved_revision == null ||
      context.expected_saved_revision !== action.current_revision ||
      context.expected_running_revision === undefined ||
      context.expected_target_revision === undefined
    )
      throw new StaleModelAction();
    return rollbackRevision(
      action.model_id,
      action.revision,
      undefined,
      context,
      assistantWriteOptions
    );
  }

  const { data, draft, replicaStateOnly, patch } = modelUpdate(action, current);
  if (!Object.keys(patch).length) throw new StaleModelAction();
  const commit = draft && confirmedPDCommit(draft, preview);
  if (draft && !commit)
    throw new PDReviewRequired(await previewActionPD(draft));
  if (
    commit &&
    current.pd_revision_status?.saved_revision != null &&
    commit.expected_saved_revision !== current.pd_revision_status.saved_revision
  )
    throw new StaleModelAction();
  return updateModel(
    {
      id: action.model_id,
      data: { ...data, ...(commit && { pd_plan_commit: commit }) } as FormData
    },
    {
      ...(scale && fingerprint
        ? guardedWriteOptions(fingerprint)
        : assistantWriteOptions),
      replicaStateOnly,
      expectedUpdatedAt: action.expected_updated_at
    }
  );
}

export function resumeSavedModel(
  action: ModelAction,
  saved?: { updated_at?: string },
  tenant = modelTenantKey()
) {
  const expected = saved ? saved.updated_at : action.expected_updated_at;
  if (!action.resume_replicas || !expected) throw new StaleModelAction();
  return applyModelAction(
    {
      ...action,
      type: 'scale_model',
      execution_changed: false,
      patch: { replicas: action.resume_replicas },
      expected_updated_at: expected
    },
    tenant
  );
}

export async function retrySavedModelRestart(
  action: Pick<ModelAction, 'model_id' | 'model_name'>,
  saved: SavedModelVersion,
  tenant: string
): Promise<ModelActionResult> {
  if (!saved.updated_at || modelTenantKey() !== tenant)
    throw new StaleModelAction();
  const current = await readModelActionTarget(action, tenant);
  // A previous request may have been accepted even if its response was lost.
  if (
    current.replicas <= 0 ||
    current.updated_at !== saved.updated_at ||
    current.restarting_since != null ||
    !saved.configuration_fingerprint ||
    current.configuration_fingerprint !== saved.configuration_fingerprint
  )
    throw new StaleModelAction();
  return restartSavedModel(action.model_id, saved.configuration_fingerprint);
}

export async function restartSavedModel(
  id: number,
  savedFingerprint?: string | null
): Promise<ModelActionResult> {
  if (!savedFingerprint) throw new StaleModelAction();
  const result = await restartModel(id, guardedWriteOptions(savedFingerprint));
  if (!result.restarted) return { restarted: false };
  // Keep observing the accepted restart if the detail request fails.
  const model: DeploymentScope | undefined = await queryModelDetail(
    id,
    requestOptions
  ).catch(() => undefined);
  return {
    configuration_fingerprint: savedFingerprint,
    restarting_since: model?.restarting_since
  };
}
