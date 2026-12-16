import { queryUserDirectory } from '@/pages/users/apis';
import { useEffect, useSyncExternalStore } from 'react';

const empty = new Map<number, string>();
let users = empty;
let pending: Promise<void> | undefined;
const missing = new Set<number>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function hasChecked(id?: number | null) {
  return users !== empty && (id == null || users.has(id) || missing.has(id));
}

async function fetchDirectory(creatorId?: number | null) {
  pending ??= queryUserDirectory({ page: -1 })
    .then((res) => {
      users = new Map(
        (res.items || [])
          .filter((u) => u.id != null)
          .map((u) => [u.id as number, u.username])
      );
      for (const id of missing) {
        if (users.has(id)) missing.delete(id);
      }
      listeners.forEach((listener) => listener());
    })
    .finally(() => {
      pending = undefined;
    });
  await pending;
  // A deleted creator can be absent even after a successful refresh.
  if (creatorId != null && !users.has(creatorId)) missing.add(creatorId);
}

/**
 * id → username map of all users, for resolving `owner_principal_id`
 * to a display name (a USER principal's id IS the user's id).
 *
 * Only fetches when `enabled` — callers gate on platform admin, since
 * `/user-directory` 403s for regular users (who only ever see their
 * own resources anyway). Returns an empty map until loaded.
 */
export default function useUserDirectory(
  enabled: boolean,
  creatorId?: number | null
) {
  useEffect(() => {
    if (!enabled || hasChecked(creatorId)) return undefined;
    let active = true;
    // Batch cells from the same render. A row added during an older read
    // only needs a follow-up if it is still mounted and its ID is missing.
    const load = async () => {
      await pending;
      if (active && !hasChecked(creatorId)) await fetchDirectory(creatorId);
    };
    void load().catch(() => {});
    return () => {
      active = false;
    };
  }, [enabled, creatorId]);

  return useSyncExternalStore(
    subscribe,
    () => (enabled ? users : empty),
    () => empty
  );
}
