import { GPUSTACK_API_BASE_URL } from '@/config/settings';
import type { MonitoringCapabilities } from '@/pages/llmodels/detail/config/types';
import { resourceTimeParams } from '@/pages/resources/detail/utils/navigation';
import { request } from '@umijs/max';
import { CLUSTERS_API } from '../../apis';
import type { ClusterListItem } from '../../config/types';
import type { ClusterMetrics, TimeScope } from '../config/types';

export const queryClusterDetailItem = (
  clusterId: number,
  signal: AbortSignal
) =>
  request<ClusterListItem>(`${CLUSTERS_API}/${clusterId}`, {
    method: 'GET',
    signal,
    skipErrorHandler: true
  });

export const queryClusterMetrics = async (
  clusterId: number,
  scope: TimeScope,
  signal: AbortSignal
) => {
  const result = await request<ClusterMetrics>(
    `${CLUSTERS_API}/${clusterId}/metrics`,
    {
      method: 'GET',
      params: resourceTimeParams(scope),
      signal,
      skipErrorHandler: true
    }
  );
  if (
    scope.start != null &&
    (result.start !== scope.start || result.end !== scope.end)
  ) {
    throw new Error('Backend did not honor the fixed monitoring range');
  }
  return result;
};

export const queryClusterCapabilities = (
  clusterId: number,
  signal: AbortSignal
) =>
  request<MonitoringCapabilities>(
    `${CLUSTERS_API}/${clusterId}/monitoring-capabilities`,
    {
      method: 'GET',
      signal,
      skipErrorHandler: true
    }
  );

export const clusterGrafanaHref = (clusterId: number, scope: TimeScope) => {
  const params = new URLSearchParams();
  Object.entries(resourceTimeParams(scope)).forEach(([key, value]) =>
    params.set(key, String(value))
  );
  return `/${GPUSTACK_API_BASE_URL}${CLUSTERS_API}/${clusterId}/monitoring-dashboard?${params}`;
};
