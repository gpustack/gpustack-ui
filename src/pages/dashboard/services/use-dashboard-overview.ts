import { activeModelsAtom } from '@/atoms/dashboard';
import { request } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { useSetAtom } from 'jotai';
import { useEffect, useRef, useState } from 'react';
import type {
  DashboardFilters,
  DashboardOverview,
  DashboardOverviewRequest
} from '../config/types';

const queryOverview: DashboardOverviewRequest = (filters, signal) =>
  request<DashboardOverview>('/dashboard/overview', {
    method: 'GET',
    params: { period: filters.period, cluster_id: filters.cluster_id },
    signal,
    skipErrorHandler: true
  });

export default function useDashboardOverview(
  requestOverview: DashboardOverviewRequest = queryOverview
) {
  const setActiveModels = useSetAtom(activeModelsAtom);
  const [state, setState] = useState<{
    filters: DashboardFilters;
    data: DashboardOverview | null;
    loading: boolean;
    error: boolean;
    options: Pick<DashboardOverview, 'clusters'>;
  }>({
    filters: { period: '7d' },
    data: null,
    loading: true,
    error: false,
    options: { clusters: [] }
  });
  const active = useRef<AbortController>();
  const sequence = useRef(0);

  const load = useMemoizedFn(async (filters: DashboardFilters) => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    const id = ++sequence.current;
    // Preserve the authorized snapshot beneath the loading overlay.
    // Tenant context changes remount the page and start with an empty snapshot.
    setState((previous) => ({
      filters,
      data: previous.data,
      loading: true,
      error: false,
      options: previous.options
    }));
    try {
      const data = await requestOverview(filters, controller.signal);
      if (id === sequence.current && !controller.signal.aborted) {
        setActiveModels(data.active_models);
        setState({
          filters,
          data,
          loading: false,
          error: false,
          options: {
            clusters: data.clusters
          }
        });
      }
    } catch {
      if (id === sequence.current && !controller.signal.aborted) {
        setState((previous) => ({
          filters,
          data: null,
          loading: false,
          error: true,
          options: previous.options
        }));
      }
    }
  });

  useEffect(() => {
    void load({ period: '7d' });
    return () => {
      ++sequence.current;
      active.current?.abort();
    };
  }, []);

  return { ...state, load };
}
