import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { queryModelDetail, queryModelInstancesList } from '../../apis';
import { isPDModel } from '../../config';
import type { ListItem, ModelInstanceListItem } from '../../config/types';
import { modelTenantKey, subscribeModelChanges } from '../../model-changes';
import type {
  DetailTab,
  KVConductorStatus,
  ModelMetrics,
  ModelResourceMetrics,
  MonitoringCapabilities,
  MonitoringScope
} from '../config/types';
import {
  queryKVConductorStatus,
  queryMonitoringCapabilities,
  queryResourceMetrics,
  queryRuntimeMetrics,
  resourceParams,
  runtimeParams
} from '../services/requests';
import { ScopedResource } from '../services/scoped-resource';
import { hasMonitoringRole } from '../utils/monitoring-roles';
import { applyMonitoringScopePatch } from '../utils/time-range';

const defaultScope: MonitoringScope = {
  latencyMetric: 'tpot',
  window: '1h',
  instanceIds: [],
  role: 'all',
  view: 'aggregate'
};
export const tenantKey = modelTenantKey;
const subscribeTenant = (listener: () => void) => {
  // Host extensions own the tenant headers; observing their value also covers
  // same-tab switches, which do not emit the browser storage event.
  const timer = setInterval(listener, 250);
  window.addEventListener('storage', listener);
  window.addEventListener('focus', listener);
  return () => {
    clearInterval(timer);
    window.removeEventListener('storage', listener);
    window.removeEventListener('focus', listener);
  };
};
export const useMonitoringTenant = () =>
  useSyncExternalStore(subscribeTenant, tenantKey, () => '');

export const useMonitoringData = (
  id: number,
  tenant: string,
  {
    initialTab = 'overview',
    preparing = false
  }: { initialTab?: DetailTab; preparing?: boolean } = {}
) => {
  const [stores] = useState(() => ({
    model: new ScopedResource<ListItem>(),
    instances: new ScopedResource<ModelInstanceListItem[]>(),
    kvConductor: new ScopedResource<KVConductorStatus>(),
    runtime: new ScopedResource<ModelMetrics>(),
    resources: new ScopedResource<ModelResourceMetrics>(),
    capabilities: new ScopedResource<MonitoringCapabilities>()
  }));
  const model = useSyncExternalStore(
    stores.model.subscribe,
    () => stores.model.snapshot
  );
  const instances = useSyncExternalStore(
    stores.instances.subscribe,
    () => stores.instances.snapshot
  );
  const kvConductor = useSyncExternalStore(
    stores.kvConductor.subscribe,
    () => stores.kvConductor.snapshot
  );
  const runtime = useSyncExternalStore(
    stores.runtime.subscribe,
    () => stores.runtime.snapshot
  );
  const resources = useSyncExternalStore(
    stores.resources.subscribe,
    () => stores.resources.snapshot
  );
  const capabilities = useSyncExternalStore(
    stores.capabilities.subscribe,
    () => stores.capabilities.snapshot
  );
  const [scope, setScope] = useState<MonitoringScope>(defaultScope);
  const scopeRef = useRef(scope);
  const activeRef = useRef(true);
  const tabRef = useRef(initialTab);
  const preparingRef = useRef(preparing);
  preparingRef.current = preparing;
  const effectiveScope = (next: MonitoringScope, tab = tabRef.current) =>
    tab === 'monitoring' ||
    (tab === 'overview' && isPDModel(stores.model.snapshot.data || {}))
      ? { ...next, role: 'all' as const, instanceIds: [] }
      : next;
  const requestKey = (params: object) => JSON.stringify([tenant, id, params]);
  const isCurrent = () => activeRef.current && tenantKey() === tenant;
  const loadRuntime = (next: MonitoringScope) => {
    const requestScope = effectiveScope(next);
    return stores.runtime.load(
      requestKey(runtimeParams(requestScope)),
      (signal) => queryRuntimeMetrics(id, requestScope, signal),
      isCurrent
    );
  };
  const loadResources = (next: MonitoringScope) => {
    const requestScope = effectiveScope(next);
    return stores.resources.load(
      requestKey(resourceParams(requestScope)),
      (signal) => queryResourceMetrics(id, requestScope, signal),
      isCurrent
    );
  };
  const loadKVConductor = () => {
    if (tabRef.current !== 'monitoring' || preparingRef.current) return;
    if (
      !hasMonitoringRole(
        'kv-conductor',
        stores.model.snapshot.data,
        stores.instances.snapshot.data
      )
    ) {
      if (stores.kvConductor.snapshot.key) stores.kvConductor.reset();
      return;
    }
    void stores.kvConductor.load(
      requestKey({ kind: 'kv-conductor' }),
      (signal) => queryKVConductorStatus(id, signal),
      isCurrent
    );
  };
  const refreshData = async () => {
    if (!activeRef.current) return;
    await stores.model.load(
      requestKey({ kind: 'model' }),
      (signal) =>
        queryModelDetail(id, {
          signal,
          skipErrorHandler: preparingRef.current
        }),
      isCurrent
    );
    if (!isCurrent()) return;
    if (!stores.model.snapshot.data) {
      stores.runtime.reset();
      stores.resources.reset();
      stores.instances.reset();
      stores.kvConductor.reset();
      return;
    }
    const pendingInstances = stores.instances.load(
      requestKey({ kind: 'instances' }),
      async (signal) =>
        (
          await queryModelInstancesList(
            { id, page: -1 },
            { signal, skipErrorHandler: true }
          )
        ).items || [],
      isCurrent
    );
    if (hasMonitoringRole('kv-conductor', stores.model.snapshot.data)) {
      loadKVConductor();
    } else {
      void pendingInstances.then(() => {
        if (isCurrent() && !stores.instances.snapshot.loading)
          loadKVConductor();
      });
    }
    void loadRuntime(scopeRef.current);
    void loadResources(scopeRef.current);
  };
  const refresh = () => {
    if (!activeRef.current) return;
    void refreshData();
    void stores.capabilities.load(
      requestKey({ kind: 'capabilities' }),
      (signal) => queryMonitoringCapabilities(id, signal),
      isCurrent
    );
  };
  const changeScope = (patch: Partial<MonitoringScope>) => {
    const next = applyMonitoringScopePatch(scopeRef.current, patch);
    const runtimeChanged =
      JSON.stringify(runtimeParams(effectiveScope(next))) !==
      JSON.stringify(runtimeParams(effectiveScope(scopeRef.current)));
    const hardwareChanged =
      JSON.stringify(resourceParams(effectiveScope(next))) !==
      JSON.stringify(resourceParams(effectiveScope(scopeRef.current)));
    scopeRef.current = next;
    setScope(next);
    if (stores.model.snapshot.data) {
      if (runtimeChanged) void loadRuntime(next);
      if (hardwareChanged) void loadResources(next);
    }
  };
  const changeTabScope = (tab: DetailTab) => {
    if (tabRef.current === tab) return;
    const previous = effectiveScope(scopeRef.current);
    tabRef.current = tab;
    const next = effectiveScope(scopeRef.current);
    if (!stores.model.snapshot.data) return;
    if (tab === 'monitoring') loadKVConductor();
    if (
      JSON.stringify(runtimeParams(previous)) !==
      JSON.stringify(runtimeParams(next))
    )
      void loadRuntime(scopeRef.current);
    if (
      JSON.stringify(resourceParams(previous)) !==
      JSON.stringify(resourceParams(next))
    )
      void loadResources(scopeRef.current);
  };
  useEffect(() => {
    if (
      !preparing &&
      tabRef.current === 'monitoring' &&
      stores.model.snapshot.data &&
      !stores.kvConductor.snapshot.key &&
      !stores.kvConductor.snapshot.loading
    ) {
      loadKVConductor();
    }
  }, [preparing]);
  useEffect(() => {
    activeRef.current = true;
    refresh();
    const unsubscribe = subscribeModelChanges((change) => {
      if (change.id === id && change.tenant === tenant) void refreshData();
    });
    const timer = setInterval(() => {
      if (tenantKey() !== tenant) {
        Object.values(stores).forEach((store) => store.reset());
        return;
      }
      void refreshData();
    }, 60000);
    return () => {
      activeRef.current = false;
      unsubscribe();
      clearInterval(timer);
      Object.values(stores).forEach((store) => store.reset());
    };
  }, []);
  return {
    id,
    model,
    instances,
    kvConductor,
    runtime,
    resources,
    capabilities,
    scope,
    changeScope,
    changeTabScope,
    refresh
  };
};
export type MonitoringData = ReturnType<typeof useMonitoringData>;
