import { modelReplicaCounts } from '../../llmodels/utils/model-replica-counts';
import type { DeploymentReplicas } from '../config/observations';

export type ReplicaCounts = ReturnType<typeof modelReplicaCounts>;

const isCount = (n?: number | null): n is number =>
  n != null && Number.isSafeInteger(n) && n >= 0;

// The deployment picker reads full models. Keep its PD denominator identical
// to Deployments, but don't turn missing fields into a reported zero.
export function deploymentReplicas(
  model: Parameters<typeof modelReplicaCounts>[0]
): ReplicaCounts | null {
  if (model.roles?.length) {
    const roles = Object.values(model.role_status ?? {});
    if (roles.length) {
      if (roles.some((r) => !isCount(r?.ready) || !isCount(r?.desired)))
        return null;
    } else {
      if (
        !isCount(model.ready_replicas) ||
        !model.roles.every((r) => isCount(r?.replicas))
      )
        return null;
      return modelReplicaCounts({ ...model, role_status: null });
    }
  } else if (!isCount(model.ready_replicas) || !isCount(model.replicas))
    return null;
  return modelReplicaCounts(model);
}

// Every base model and all of its LoRA targets share the same replicas.
// The server redacts the entire pool when a deployment is inaccessible.
export function poolReplicas(
  deployments?: DeploymentReplicas[] | null,
  modelId?: number
): ReplicaCounts | null {
  const seen = new Set<number>();
  let ready = 0;
  let total = 0;
  for (const row of deployments ?? []) {
    if (modelId != null && row.model_id !== modelId) continue;
    if (seen.has(row.model_id)) continue;
    if (!isCount(row.ready_replicas) || !isCount(row.replicas)) return null;
    seen.add(row.model_id);
    ready += row.ready_replicas;
    total += row.replicas;
  }
  return seen.size ? { ready, total } : null;
}
