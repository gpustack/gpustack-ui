import type { MonitoringCapabilities } from '@/pages/llmodels/detail/config/types';
import { tenantKey } from '@/pages/llmodels/detail/hooks/use-monitoring-data';
import { ScopedResource } from '@/pages/llmodels/detail/services/scoped-resource';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { ClusterListItem } from '../../config/types';
import type { ClusterMetrics, TimeScope } from '../config/types';
import {
  queryClusterCapabilities,
  queryClusterDetailItem,
  queryClusterMetrics
} from '../services/requests';

const clusterIdentity = (data: ClusterListItem) =>
  JSON.stringify([data.id, data.owner_principal_id, data.name]);

export const useClusterDetailData = (
  clusterId: number,
  tenant: string,
  initialScope: TimeScope
) => {
  const [stores] = useState(() => ({
    detail: new ScopedResource<ClusterListItem>(),
    metrics: new ScopedResource<ClusterMetrics>(),
    capabilities: new ScopedResource<MonitoringCapabilities>()
  }));
  const detail = useSyncExternalStore(
    stores.detail.subscribe,
    () => stores.detail.snapshot
  );
  const metrics = useSyncExternalStore(
    stores.metrics.subscribe,
    () => stores.metrics.snapshot
  );
  const capabilities = useSyncExternalStore(
    stores.capabilities.subscribe,
    () => stores.capabilities.snapshot
  );

  const [scope, setScope] = useState(initialScope);
  const scopeRef = useRef(scope);
  const initialScopeKey = JSON.stringify([
    initialScope.window,
    initialScope.start ?? null,
    initialScope.end ?? null
  ]);
  const prevInitialScopeKeyRef = useRef(initialScopeKey);
  const clusterIdRef = useRef(clusterId);
  const lastDetailRef = useRef<ClusterListItem | null>(null);
  const lastMetricsRef = useRef<ClusterMetrics | null>(null);
  const active = useRef(true);
  const generation = useRef(0);

  clusterIdRef.current = clusterId;

  const current = (targetClusterId: number = clusterIdRef.current) =>
    active.current &&
    tenantKey() === tenant &&
    clusterIdRef.current === targetClusterId;
  const key = (part: unknown, targetClusterId: number = clusterIdRef.current) =>
    JSON.stringify([tenant, targetClusterId, part]);

  const loadMetrics = (
    next: TimeScope,
    data: ClusterListItem,
    targetClusterId: number = clusterIdRef.current
  ) =>
    stores.metrics.load(
      key([clusterIdentity(data), next], targetClusterId),
      async (signal) => {
        const result = await queryClusterMetrics(targetClusterId, next, signal);
        if (result.cluster_id !== data.id) {
          throw new Error('Cluster identity changed during collection');
        }
        return result;
      },
      () =>
        current(targetClusterId) &&
        !!stores.detail.snapshot.data &&
        clusterIdentity(stores.detail.snapshot.data) === clusterIdentity(data)
    );

  const refresh = async (targetClusterId: number = clusterIdRef.current) => {
    const run = ++generation.current;
    await stores.detail.load(
      key('detail', targetClusterId),
      (signal) => queryClusterDetailItem(targetClusterId, signal),
      () => current(targetClusterId)
    );
    if (!current(targetClusterId) || run !== generation.current) return;
    const data = stores.detail.snapshot.data;
    if (!data) {
      stores.metrics.reset();
      stores.capabilities.reset();
      return;
    }
    void loadMetrics(scopeRef.current, data, targetClusterId);
    void stores.capabilities.load(
      key(clusterIdentity(data), targetClusterId),
      (signal) => queryClusterCapabilities(targetClusterId, signal),
      () => current(targetClusterId)
    );
  };

  const changeScope = (patch: Partial<TimeScope>) => {
    const next = { ...scopeRef.current, ...patch };
    if ('window' in patch) {
      next.start = undefined;
      next.end = undefined;
    }
    scopeRef.current = next;
    setScope(next);
    const data = stores.detail.snapshot.data;
    if (data && data.id === clusterIdRef.current) {
      void loadMetrics(next, data, clusterIdRef.current);
    }
  };

  useEffect(() => {
    if (prevInitialScopeKeyRef.current === initialScopeKey) return;
    prevInitialScopeKeyRef.current = initialScopeKey;
    scopeRef.current = initialScope;
    setScope(initialScope);
    const data = stores.detail.snapshot.data;
    if (data && data.id === clusterIdRef.current) {
      void loadMetrics(initialScope, data, clusterIdRef.current);
    }
  }, [initialScopeKey]);

  useEffect(() => {
    active.current = true;
    void refresh(clusterId);
    const timer = setInterval(() => {
      if (document.hidden) return;
      if (current(clusterId)) void refresh(clusterId);
      else Object.values(stores).forEach((store) => store.reset());
    }, 60000);
    return () => {
      active.current = false;
      generation.current++;
      clearInterval(timer);
    };
  }, [clusterId, tenant]);

  useEffect(
    () => () => {
      lastDetailRef.current = null;
      lastMetricsRef.current = null;
      Object.values(stores).forEach((store) => store.reset());
    },
    []
  );

  const tenantActive = tenantKey() === tenant;
  if (!tenantActive) {
    lastDetailRef.current = null;
    lastMetricsRef.current = null;
  }

  const detailMatchesCluster =
    tenantActive && detail.key === key('detail', clusterId);
  const currentDetail = detailMatchesCluster ? detail.data : null;
  const detailLoading = tenantActive
    ? detailMatchesCluster
      ? detail.loading
      : true
    : false;

  if (currentDetail) {
    lastDetailRef.current = currentDetail;
  } else if (!detailLoading) {
    lastDetailRef.current = null;
    lastMetricsRef.current = null;
  }

  const switching =
    detailLoading && !currentDetail && lastDetailRef.current !== null;
  const displayDetail =
    currentDetail ?? (detailLoading ? lastDetailRef.current : null);

  const effectiveDetail = {
    ...detail,
    data: displayDetail,
    loading: detailLoading,
    error: detailMatchesCluster ? detail.error : null,
    stale: detailMatchesCluster ? detail.stale : false
  };

  const identity = currentDetail ? clusterIdentity(currentDetail) : null;
  const metricsMatchesScope =
    tenantActive &&
    !!identity &&
    metrics.key === key([identity, scope], clusterId);
  const currentMetrics = metricsMatchesScope ? metrics.data : null;
  const metricsLoading = tenantActive
    ? metricsMatchesScope
      ? metrics.loading
      : !!currentDetail || switching
    : false;

  if (currentMetrics) {
    lastMetricsRef.current = currentMetrics;
  } else if (!metricsLoading && !detailLoading) {
    lastMetricsRef.current = null;
  }

  const metricsTransitioning = metricsLoading && !currentMetrics;
  const displayMetrics =
    currentMetrics ?? (metricsLoading ? lastMetricsRef.current : null);

  const scopedMetrics = {
    ...metrics,
    data: displayMetrics,
    error: metricsMatchesScope ? metrics.error : null,
    stale: metricsMatchesScope ? metrics.stale : false,
    loading: metricsLoading
  };
  const scopedCapabilities =
    identity && capabilities.key === key(identity, clusterId)
      ? capabilities
      : { ...capabilities, data: null, error: null, stale: false };

  return {
    clusterId,
    detail: effectiveDetail,
    switching,
    metrics: scopedMetrics,
    metricsTransitioning,
    capabilities: scopedCapabilities,
    scope,
    changeScope,
    refresh: () => refresh(clusterId)
  };
};

export type ClusterDetailData = ReturnType<typeof useClusterDetailData>;
