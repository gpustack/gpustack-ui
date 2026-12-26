import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { tenantKey } from '../hooks/use-monitoring-data';
import { ScopedResource } from '../services/scoped-resource';
import { traceRecordKey } from './presentation';
import {
  getTraceCapabilities,
  getTraceDetail,
  getTraceRecords,
  tracePageSize,
  type TraceCapabilities,
  type TraceDetail,
  type TraceFilters,
  type TracePage,
  type TraceRecord,
  type TraceScope
} from './requests';

export const defaultTraceWindow = '24h';
export const defaultFilters: TraceFilters = {
  scope: 'platform',
  range: { window: defaultTraceWindow }
};

type RowsQuery = { filters: TraceFilters; pageSize: number; cursor?: string };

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
    rows: new ScopedResource<TracePage>(),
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
  const isCurrent = () =>
    activeScope.current === scope && tenantKey() === tenant;

  const loadRows = (
    filters: TraceFilters,
    pageSize = tracePageSize,
    cursor?: string
  ) => {
    if (!isCurrent()) return;
    if (pendingRefresh.current) {
      // Run the latest search against the capabilities returned by this refresh.
      pendingRefresh.current.filters = filters;
      pendingRefresh.current.pageSize = pageSize;
      pendingRefresh.current.cursor = cursor;
      return;
    }
    return stores.rows.load(
      JSON.stringify([tenant, modelId, filters, pageSize, cursor]),
      (signal) => getTraceRecords(modelId, filters, signal, cursor, pageSize),
      isCurrent
    );
  };
  const refresh = async (filters: TraceFilters, pageSize = tracePageSize) => {
    if (!isCurrent()) return;
    const pending: RowsQuery = { filters, pageSize };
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
      await loadRows(pending.filters, pending.pageSize, pending.cursor);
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
    void refresh(openedFilters.current, tracePageSize);
    return () => {
      activeScope.current = null;
      pendingRefresh.current = null;
      Object.values(stores).forEach((store) => store.reset());
    };
  }, [scope]);

  const loadDetail = (row: TraceRecord, queryScope: TraceScope) => {
    if (!isCurrent()) return;
    return stores.detail.load(
      JSON.stringify([tenant, modelId, queryScope, traceRecordKey(row)]),
      (signal) => getTraceDetail(modelId, row, queryScope, signal),
      isCurrent
    );
  };

  return {
    capabilities,
    rows,
    detail,
    refresh,
    loadRows,
    loadDetail,
    closeDetail: stores.detail.reset
  };
}
