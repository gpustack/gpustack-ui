import { queryUserDirectory } from '@/pages/users/apis';
import { useEffect, useSyncExternalStore } from 'react';

export type UserDirectoryTargetIds =
  | number
  | null
  | undefined
  | ReadonlyArray<number | null | undefined>;

const empty = new Map<number, string>();
let users = empty;
let generation = 0;
let pending: { promise: Promise<void>; generation: number } | undefined;
const missing = new Set<number>();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function normalizeTargetIds(targetIds?: UserDirectoryTargetIds): number[] {
  if (targetIds == null) return [];
  if (typeof targetIds === 'number') return [targetIds];
  const unique = new Set<number>();
  for (const id of targetIds) {
    if (typeof id === 'number') unique.add(id);
  }
  return [...unique].sort((a, b) => a - b);
}

function hasChecked(ids: readonly number[]) {
  return users !== empty && ids.every((id) => users.has(id) || missing.has(id));
}

function fetchDirectory() {
  const currentGen = generation;
  if (pending && pending.generation === currentGen) {
    return pending.promise;
  }
  const request = queryUserDirectory({ page: -1 })
    .then((res) => {
      // Discard responses from before a session reset (e.g. logout).
      if (generation !== currentGen) return;
      users = new Map(
        (res.items || [])
          .filter((u) => u.id != null)
          .map((u) => [u.id as number, u.username])
      );
      for (const id of missing) {
        if (users.has(id)) missing.delete(id);
      }
      notify();
    })
    .finally(() => {
      if (pending?.promise === request) {
        pending = undefined;
      }
    });
  pending = { promise: request, generation: currentGen };
  return request;
}

/**
 * Clears the cached user directory and invalidates any in-flight request.
 * Called on logout so a new session never reuses a prior user's directory.
 */
export function resetUserDirectory(): void {
  generation += 1;
  users = empty;
  pending = undefined;
  missing.clear();
  notify();
}

/**
 * id → username map of all users, for resolving `creator_id` /
 * `owner_principal_id` to a display name (a USER principal's id IS the user's
 * id).
 *
 * Only fetches when `enabled` — callers gate on platform admin, since
 * `/user-directory` 403s for regular users (who only ever see their
 * own resources anyway). Returns an empty map until loaded.
 */
export default function useUserDirectory(
  enabled: boolean,
  targetIds?: UserDirectoryTargetIds
) {
  const idsKey = normalizeTargetIds(targetIds).join(',');

  useEffect(() => {
    const ids = idsKey ? idsKey.split(',').map(Number) : [];
    if (!enabled || hasChecked(ids)) return undefined;
    let active = true;
    const startGen = generation;
    // Batch cells from the same render. A row added during an older read
    // only needs a follow-up if it is still mounted and its ID is missing.
    const load = async () => {
      await pending?.promise;
      if (!active || generation !== startGen || hasChecked(ids)) return;
      await fetchDirectory();
      if (generation !== startGen || users === empty) return;
      // Only a read started after this row appeared can confirm a missing ID.
      for (const id of ids) {
        if (!users.has(id)) missing.add(id);
      }
    };
    void load().catch(() => {});
    return () => {
      active = false;
    };
  }, [enabled, idsKey]);

  return useSyncExternalStore(
    subscribe,
    () => (enabled ? users : empty),
    () => empty
  );
}
