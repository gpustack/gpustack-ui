import { request } from '@umijs/max';
import type { ListItem } from '../../config/types';
import { queryHeaderMetadata, type HeaderMetadata } from './header-metadata';

interface CacheConfiguration {
  enabled?: boolean;
  mode?: string | null;
  cache_service_id?: number | null;
}
export interface CacheBinding {
  role: string | null;
  enabled: boolean | undefined;
  mode: string | null;
  serviceId: number | null;
}
export interface DeploymentMetadata extends HeaderMetadata {
  cacheServices: Record<number, { name: string; provider: string | null }>;
  gpuTypeDisplayNames?: Record<string, string>;
}

const deploymentGPUTypeNames = (model: ListItem): string[] => [
  ...new Set(
    [
      model.gpu_type_selector?.type,
      ...(model.roles || []).map((role) => role.gpu_type_selector?.type)
    ].filter((name): name is string => Boolean(name))
  )
];

export const deploymentCacheBindings = (model: ListItem): CacheBinding[] => {
  const root = (model as ListItem & { extended_kv_cache?: CacheConfiguration })
    .extended_kv_cache;
  const configurations = model.roles?.length
    ? model.roles.map((role) => ({
        role: role.name,
        cache: (role.extended_kv_cache ?? root) as
          | CacheConfiguration
          | undefined
      }))
    : [{ role: null, cache: root }];
  return configurations.map(({ role, cache }) => ({
    role,
    enabled: cache?.enabled,
    // Existing deployments without a mode use local cache.
    mode: cache ? cache.mode || 'local' : null,
    serviceId:
      cache?.enabled &&
      cache.mode === 'shared' &&
      Number.isSafeInteger(cache.cache_service_id) &&
      cache.cache_service_id! > 0
        ? cache.cache_service_id!
        : null
  }));
};

export const queryDeploymentMetadata = async (
  model: ListItem,
  signal: AbortSignal
): Promise<DeploymentMetadata> => {
  const ids = [
    ...new Set(
      deploymentCacheBindings(model).flatMap((binding) =>
        binding.serviceId == null ? [] : [binding.serviceId]
      )
    )
  ];
  const gpuTypes = deploymentGPUTypeNames(model);
  const [header, services, instanceTypesResult] = await Promise.all([
    queryHeaderMetadata(model, signal),
    Promise.allSettled(
      ids.map((id) =>
        request<{
          id: number;
          cluster_id: number;
          name: string;
          provider_name?: string;
        }>(`/cache-services/${id}`, {
          method: 'GET',
          signal,
          skipErrorHandler: true
        })
      )
    ),
    gpuTypes.length && model.cluster_id
      ? request<{
          items?: Array<{
            name?: string;
            clusterId?: number;
            cluster_id?: number;
            spec?: { displayName?: string };
          }>;
        }>('/gpu-instance-types', {
          method: 'GET',
          params: { cluster_id: model.cluster_id, page: -1 },
          signal,
          skipErrorHandler: true
        }).catch(() => null)
      : Promise.resolve(null)
  ]);
  const cacheServices: DeploymentMetadata['cacheServices'] = {};
  services.forEach((result, index) => {
    if (result.status !== 'fulfilled') return;
    const service = result.value;
    if (
      service.id !== ids[index] ||
      service.cluster_id !== model.cluster_id ||
      typeof service.name !== 'string'
    )
      return;
    cacheServices[service.id] = {
      name: service.name,
      provider:
        typeof service.provider_name === 'string' ? service.provider_name : null
    };
  });
  const gpuTypeDisplayNames: Record<string, string> = {};
  (instanceTypesResult?.items || []).forEach((item) => {
    const itemClusterId = item.clusterId ?? item.cluster_id;
    if (
      typeof item.name === 'string' &&
      gpuTypes.includes(item.name) &&
      (itemClusterId == null || itemClusterId === model.cluster_id) &&
      typeof item.spec?.displayName === 'string' &&
      item.spec.displayName
    ) {
      gpuTypeDisplayNames[item.name] = item.spec.displayName;
    }
  });
  return { ...header, cacheServices, gpuTypeDisplayNames };
};
