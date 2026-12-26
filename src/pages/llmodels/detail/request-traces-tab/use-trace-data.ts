import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { tenantKey } from '../hooks/use-monitoring-data';
import { ScopedResource } from '../services/scoped-resource';
import { traceRecordKey } from './presentation';
import {
  getTraceCapabilities,
  getTraceDetail,
  getTraceRecords,
  type TraceCapabilities,
  type TraceDetail,
  type TraceFilters,
  type TraceRecord,
  type TraceSamples
} from './requests';

export const defaultTraceWindow = '24h';
export const defaultFilters: TraceFilters = {
  range: { window: defaultTraceWindow }
};

type RowsQuery = { filters: TraceFilters };

function appendSamples(
  previous: TraceSamples,
  batch: TraceSamples
): TraceSamples {
  // A time boundary can split a busy second. Keep different entries of a retry.
  const byEntry = new Map<string, TraceRecord>();
  for (const row of [...(previous.items ?? []), ...(batch.items ?? [])]) {
    byEntry.set(traceRecordKey(row), row);
  }
  const items = Array.from(byEntry.values()).sort(
    (a, b) => b.started_at_ms - a.started_at_ms
  );
  return { ...batch, items, truncated: previous.truncated || batch.truncated };
}

function useSnapshot<T>(store: ScopedResource<T>) {
  return useSyncExternalStore(store.subscribe, () => store.snapshot);
}

export function useTraceData(
  modelId: number,
  tenant: string,
  initialFilters: TraceFilters = defaultFilters
) {
  const [stores] = useState(() => ({
    capabilities: new ScopedResource<TraceCapabilities>(),
    rows: new ScopedResource<TraceSamples>(),
    detail: new ScopedResource<TraceDetail>()
  }));
  const capabilities = useSnapshot(stores.capabilities);
  const rows = useSnapshot(stores.rows);
  const detail = useSnapshot(stores.detail);
  const scope = JSON.stringify([tenant, modelId]);
  const activeScope = useRef<string | null>(null);
  // The filters of a link belong to the deployment it was opened on.
  const openedScope = useRef(scope);
  const openedFilters = useRef(initialFilters);
  const pendingRefresh = useRef<RowsQuery | null>(null);
  const [append, setAppend] = useState(false);
  const [searchVersion, setSearchVersion] = useState(0);
  const isCurrent = () =>
    activeScope.current === scope && tenantKey() === tenant;

  const loadRows = (filters: TraceFilters, more = false) => {
    if (!isCurrent()) return;
    if (pendingRefresh.current) {
      // Run the latest search against the capabilities returned by this refresh.
      pendingRefresh.current.filters = filters;
      return;
    }
    const key = JSON.stringify([tenant, modelId, filters]);
    const snapshot = stores.rows.snapshot;
    const previous = more && snapshot.key === key ? snapshot.data : null;
    if (more && (snapshot.loading || !previous?.next_query)) return;
    // A fresh search resets the viewport even when the filters are unchanged.
    if (!more) setSearchVersion((version) => version + 1);
    setAppend(more);
    return stores.rows.load(
      key,
      async (signal) => {
        const batch = await getTraceRecords(
          modelId,
          filters,
          signal,
          previous?.next_query
        );
        return previous ? appendSamples(previous, batch) : batch;
      },
      isCurrent
    );
  };
  const refresh = async (filters: TraceFilters) => {
    if (!isCurrent()) return;
    const pending: RowsQuery = { filters };
    pendingRefresh.current = pending;
    await stores.capabilities.load(
      scope,
      (signal) => getTraceCapabilities(modelId, signal),
      isCurrent
    );
    if (pendingRefresh.current !== pending || !isCurrent()) return;
    pendingRefresh.current = null;
    const { data, error } = stores.capabilities.snapshot;
    if (!error && data?.tracing_enabled && data.trace_query_configured) {
      await loadRows(pending.filters);
    } else {
      stores.rows.reset();
      stores.detail.reset();
    }
  };
  useEffect(() => {
    activeScope.current = scope;
    if (openedScope.current !== scope) {
      openedScope.current = scope;
      openedFilters.current = defaultFilters;
    }
    void refresh(openedFilters.current);
    return () => {
      activeScope.current = null;
      pendingRefresh.current = null;
      Object.values(stores).forEach((store) => store.reset());
    };
  }, [scope]);

  const loadDetail = (row: TraceRecord) => {
    if (!isCurrent()) return;
    return stores.detail.load(
      JSON.stringify([tenant, modelId, traceRecordKey(row)]),
      (signal) => getTraceDetail(modelId, row, signal),
      isCurrent
    );
  };

  return {
    capabilities,
    rows,
    searchVersion,
    appending: append && rows.loading,
    appendFailed: append && rows.error != null && !!rows.data?.next_query,
    detail,
    refresh,
    loadRows,
    loadDetail,
    closeDetail: stores.detail.reset
  };
}
