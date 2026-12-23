import type { LbGroupFormItem, RouteTargetFormItem } from '../config/types';
import { findFallbackRow } from './fallback-target';

type Target = RouteTargetFormItem;
export type SourcePath = (string | number)[];

// The cascader distinguishes LoRA aliases of a deployment and models of a
// provider. Derive its path from the same row the form submits.
export function sourcePath(target?: Target | null): SourcePath {
  if (target?.model_id != null) {
    return [
      'deployments',
      target.overridden_model_name
        ? `${target.model_id}_lora_${target.overridden_model_name}`
        : target.model_id
    ];
  }
  if (target?.provider_id != null && target.overridden_model_name) {
    return [target.provider_id, target.overridden_model_name];
  }
  return [];
}

export const targetRowKey = (target: Target, index: number) =>
  target.id != null ? `id-${target.id}` : `new-${target.rowKey ?? index}`;

// A role changes only presentation order. Edits and rule memberships always
// address the index in the original form array.
export function orderedTargets(targets: Target[], pointer?: Target | null) {
  const backup = findFallbackRow(pointer, targets);
  return targets
    .map((target, index) => ({
      index,
      target,
      backup: target === backup,
      key: targetRowKey(target, index)
    }))
    .sort((a, b) => Number(a.backup) - Number(b.backup));
}

export function targetLabels(
  targets: Target[],
  sources: { name: string; provider: string }[]
): string[] {
  const names = sources.map(({ name, provider }) => {
    if (!name || sources.filter((s) => s.name === name).length < 2) return name;
    return provider ? `${provider} / ${name}` : name;
  });
  return names.map((name, i) =>
    name && names.indexOf(name) !== names.lastIndexOf(name)
      ? `${name} #${targets[i].id ?? i + 1}`
      : name
  );
}

export function affectedRules(
  groups: LbGroupFormItem[],
  targets: Target[],
  current: Target,
  backup: Target | undefined
) {
  const affected = groups.filter(
    (group) => current !== backup && current.groups?.includes(group.name)
  );
  const blocked = affected.filter(
    (group) =>
      !targets.some(
        (row) =>
          row !== current &&
          row !== backup &&
          sourcePath(row).length &&
          row.groups?.includes(group.name)
      )
  );
  return { affected, blocked };
}

// A swap preserves both target IDs and instance limits. The promoted target
// inherits the outgoing primary's exact role, including an empty rule list.
// An explicit [] clears stale memberships on the server.
export function swapRoles(
  targets: Target[],
  primary: Target,
  backup: Target | undefined,
  weighted: boolean
) {
  const next = targets.map((row) => {
    if (row === primary) {
      return { ...row, weight: 0, groups: [] };
    }
    if (row === backup) {
      return {
        ...row,
        groups: [...(primary.groups ?? [])],
        weight: weighted && !(Number(primary.weight) > 0) ? 100 : primary.weight
      };
    }
    return row;
  });
  return { targets: next, backup: next[targets.indexOf(primary)] };
}
