import { ScopedResource } from '@/pages/llmodels/detail/services/scoped-resource';
import { useMonitoringTenant } from '@/pages/llmodels/hooks/use-monitoring-tenant';
import { modelTenantKey } from '@/pages/llmodels/model-changes';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { summaries } from '../apis/observations';

// Only active pages refresh. The resource rejects responses from earlier
// generations, including requests that overlap a tenant or page change.
export function useObservation<T>(
  key: string,
  fetcher: (signal: AbortSignal, manual: boolean) => Promise<T>,
  interval = 60000,
  pauseRefresh?: (value: T) => boolean
) {
  const tenant = useMonitoringTenant();
  const scope = JSON.stringify([tenant, key]);
  const [resource] = useState(() => new ScopedResource<T>());
  const result = useSyncExternalStore(
    resource.subscribe,
    () => resource.snapshot,
    () => resource.snapshot
  );
  const current = useRef({ fetcher, pauseRefresh });
  current.current = { fetcher, pauseRefresh };
  const load = (manual: boolean) => {
    const { data, loading } = resource.snapshot;
    if (!manual && (loading || (data && current.current.pauseRefresh?.(data))))
      return;
    if (key && !document.hidden && tenant === modelTenantKey())
      void resource.load(
        scope,
        (signal) => current.current.fetcher(signal, manual),
        () => tenant === modelTenantKey()
      );
  };
  useEffect(() => {
    if (!key) return;
    const refresh = () => load(false);
    refresh();
    const timer = interval ? window.setInterval(refresh, interval) : undefined;
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      resource.reset();
    };
  }, [scope, interval]);
  return result.key === scope
    ? {
        ...result,
        // A retry clears the transport error before it delivers fresh data.
        // Never flash the previous healthy state during that interval.
        data: result.stale ? null : result.data,
        error: result.error || result.stale,
        load: () => load(true)
      }
    : {
        ...result,
        data: null,
        error: null,
        stale: false,
        loading: Boolean(key),
        load: () => load(true)
      };
}

export function useRouteObservations(
  ids: number[],
  refreshToken: number,
  listPolling = false
) {
  const key = ids.join(',');
  const result = useObservation(
    key,
    (signal) => summaries(ids, signal, true),
    listPolling ? 0 : 60000
  );
  // Watch snapshots can change identity on every heartbeat. Only a table
  // fetch should refresh an unchanged page before the next minute tick.
  const previous = useRef({ key, refreshToken });
  useEffect(() => {
    const last = previous.current;
    previous.current = { key, refreshToken };
    if (!key || last.key !== key || last.refreshToken === refreshToken) return;
    const timeout = window.setTimeout(() => void result.load(), 300);
    return () => window.clearTimeout(timeout);
  }, [key, refreshToken]);
  return result;
}
