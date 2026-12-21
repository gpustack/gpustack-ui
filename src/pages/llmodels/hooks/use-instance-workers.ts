import { useEffect, useState } from 'react';
import { useDeploymentsContext } from '../config/deploments-context';
import type { ModelInstanceListItem } from '../config/types';

export type WorkerIdentity = { id: number; name: string; ip?: string };

// Keep only display fields. One page owns the cache, including requests that
// overlap when a worker appears in several instances or role groups.
export function createWorkerLookup(
  fetchWorker: (
    id: number,
    options: { skipErrorHandler: boolean }
  ) => Promise<WorkerIdentity>
) {
  const requests = new Map<number, Promise<WorkerIdentity | undefined>>();
  return (id: number) => {
    const pending = requests.get(id);
    if (pending) return pending;
    const result = fetchWorker(id, { skipErrorHandler: true })
      .then(({ name, ip }) => ({ id, name, ip }))
      .catch((error: any) => {
        // Keep permanent 404s cached so deleted workers are not re-fetched on
        // every hover or remount, while allowing transient errors to retry.
        if (error?.response?.status !== 404) requests.delete(id);
        return undefined;
      });
    requests.set(id, result);
    return result;
  };
}

const isWorkerId = (id: number) => Number.isInteger(id) && id > 0;

export function missingWorkerIds(record: ModelInstanceListItem) {
  const peers = record.distributed_servers?.subordinate_workers ?? [];
  const complete = new Set<number>();
  const ids = new Set<number>();
  for (const { worker_id, worker_name, worker_ip } of [record, ...peers]) {
    if (!isWorkerId(worker_id)) continue;
    ids.add(worker_id);
    if (worker_name && worker_ip) complete.add(worker_id);
  }
  for (const { worker_id } of record.distributed_servers?.workloads ?? []) {
    if (isWorkerId(worker_id)) ids.add(worker_id);
  }
  // SSE can reorder placements without changing the workers being rendered.
  return [...ids].filter((id) => !complete.has(id)).sort((a, b) => a - b);
}

// The table displays only the primary name. The tooltip resolves missing
// addresses, subordinate workers and workloads when it mounts.
export function usePrimaryWorkerName(record: ModelInstanceListItem) {
  const { worker_id, worker_name } = record;
  const workers = useWorkersById(
    !worker_name && isWorkerId(worker_id) ? String(worker_id) : ''
  );
  return workerIdentity(record, workers).name;
}

export function useInstanceWorkers(record: ModelInstanceListItem) {
  return useWorkersById(missingWorkerIds(record).join(','));
}

function useWorkersById(missing: string) {
  const { lookupWorker } = useDeploymentsContext();
  const [resolved, setResolved] = useState<{
    ids: string;
    workers: WorkerIdentity[];
  }>();
  useEffect(() => {
    if (!missing || !lookupWorker) return;
    let current = true;
    Promise.all(missing.split(',').map((id) => lookupWorker(Number(id)))).then(
      (results) => {
        if (current)
          setResolved({
            ids: missing,
            workers: results.filter((item): item is WorkerIdentity => !!item)
          });
      }
    );
    return () => {
      current = false;
    };
  }, [missing, lookupWorker]);

  if (!missing || !resolved) return [];
  if (resolved.ids === missing) return resolved.workers;
  const needed = new Set(missing.split(',').map(Number));
  return resolved.workers.filter((worker) => needed.has(worker.id));
}

export function workerIdentity(
  placement: {
    worker_id: number;
    worker_name?: string | null;
    worker_ip?: string | null;
  },
  workers: WorkerIdentity[]
) {
  const { worker_id: id, worker_name: name, worker_ip: ip } = placement;
  const fallback =
    (!name || !ip) && id
      ? workers.find((worker) => worker.id === id)
      : undefined;
  return {
    name: name || fallback?.name || (id ? `Worker ${id}` : '-'),
    ip: ip || fallback?.ip
  };
}
