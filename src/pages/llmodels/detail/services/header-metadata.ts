import { request } from '@umijs/max';
import { TargetStatusValueMap } from '../../../model-routes/config';
import type { RouteTarget } from '../../../model-routes/config/types';
import type { ListItem } from '../../config/types';
import {
  compareModelRoutes,
  isLoraRoute,
  isPrimaryAutoRoute,
  normalizeAccessPolicy,
  type ModelRouteDetailFields
} from '../../utils/model-routes';

export interface ModelRouteSummary {
  model_id: number;
  route_id: number;
  route_name: string;
  has_backup_target?: boolean;
  has_primary_target?: boolean;
  state: string;
  access_policy: string | null;
  created_model_id: number | null;
  is_primary: boolean;
  is_lora: boolean;
  generic_proxy?: boolean;
  categories?: string[];
  owner_principal_id?: number;
}

export interface HeaderMetadata {
  clusterName: string | null;
  target: ModelRouteSummary | null;
  routes: ModelRouteSummary[];
}

const BULK_ROUTE_LOOKUP_THRESHOLD = 5;

const isNotFoundError = (error: unknown): boolean =>
  (error as { response?: { status?: number }; status?: number })?.response
    ?.status === 404 || (error as { status?: number })?.status === 404;

const fetchRouteDetailsById = async (
  routeIds: number[],
  signal: AbortSignal
): Promise<{
  details: Map<number, ModelRouteDetailFields>;
  deletedIds: Set<number>;
}> => {
  const details = new Map<number, ModelRouteDetailFields>();
  const deletedIds = new Set<number>();

  if (routeIds.length > BULK_ROUTE_LOOKUP_THRESHOLD) {
    try {
      const response = await request<{ items: ModelRouteDetailFields[] }>(
        '/model-routes',
        {
          method: 'GET',
          params: { page: -1 },
          signal,
          skipErrorHandler: true
        }
      );
      if (Array.isArray(response?.items)) {
        const wanted = new Set(routeIds);
        for (const item of response.items) {
          if (Number.isSafeInteger(item?.id) && wanted.has(item.id)) {
            details.set(item.id, item);
          }
        }
        for (const id of routeIds) {
          if (!details.has(id)) {
            deletedIds.add(id);
          }
        }
      }
    } catch {
      // Preserve route targets without policy details when list lookup fails.
    }
    return { details, deletedIds };
  }

  const routeResponses = await Promise.allSettled(
    routeIds.map((routeId) =>
      request<ModelRouteDetailFields>(`/model-routes/${routeId}`, {
        method: 'GET',
        signal,
        skipErrorHandler: true
      })
    )
  );

  routeIds.forEach((routeId, index) => {
    const response = routeResponses[index];
    if (response.status === 'fulfilled') {
      if (response.value?.id === routeId) {
        details.set(routeId, response.value);
      }
    } else if (isNotFoundError(response.reason)) {
      deletedIds.add(routeId);
    }
  });

  return { details, deletedIds };
};

export const queryHeaderMetadata = async (
  model: Pick<ListItem, 'id' | 'cluster_id'> & { name?: string },
  signal: AbortSignal
): Promise<HeaderMetadata> => {
  const [cluster, targets] = await Promise.allSettled([
    request<{ id: number; name: string }>(`/clusters/${model.cluster_id}`, {
      method: 'GET',
      signal,
      skipErrorHandler: true
    }),
    request<{ items: RouteTarget[] }>('/model-route-targets', {
      method: 'GET',
      params: { model_id: model.id, page: -1 },
      signal,
      skipErrorHandler: true
    })
  ]);
  const clusterName =
    cluster.status === 'fulfilled' &&
    cluster.value?.id === model.cluster_id &&
    typeof cluster.value.name === 'string'
      ? cluster.value.name || null
      : null;

  if (targets.status !== 'fulfilled' || !Array.isArray(targets.value?.items)) {
    return { clusterName, target: null, routes: [] };
  }

  const grouped = new Map<number, RouteTarget[]>();
  for (const item of targets.value.items) {
    if (
      item.model_id !== model.id ||
      !Number.isSafeInteger(item.route_id) ||
      typeof item.route_name !== 'string' ||
      !item.route_name.trim()
    ) {
      continue;
    }
    const existing = grouped.get(item.route_id);
    if (existing) {
      existing.push(item);
    } else {
      grouped.set(item.route_id, [item]);
    }
  }

  const routeIds = [...grouped.keys()];
  if (routeIds.length === 0) {
    return { clusterName, target: null, routes: [] };
  }

  const { details, deletedIds } = await fetchRouteDetailsById(routeIds, signal);

  const routes: ModelRouteSummary[] = routeIds
    .filter((routeId) => !deletedIds.has(routeId))
    .map((routeId) => {
      const routeTargets = grouped.get(routeId)!;
      const detail = details.get(routeId) ?? null;
      const routeName =
        (typeof detail?.name === 'string' && detail.name.trim()) ||
        routeTargets[0].route_name.trim();
      const state = routeTargets.some(
        (item) => item.state === TargetStatusValueMap.Active
      )
        ? TargetStatusValueMap.Active
        : TargetStatusValueMap.Unavailable || 'unavailable';
      const createdModelId =
        typeof detail?.created_model_id === 'number' &&
        Number.isSafeInteger(detail.created_model_id)
          ? detail.created_model_id
          : null;
      const lora = isLoraRoute({
        modelId: model.id,
        routeName,
        route: detail,
        targets: routeTargets
      });
      const primary = isPrimaryAutoRoute({
        modelId: model.id,
        routeName,
        route: detail,
        isLora: lora
      });
      return {
        model_id: model.id,
        route_id: routeId,
        route_name: routeName,
        has_backup_target: routeTargets.some(
          (row) => !!row.fallback_status_codes?.length
        ),
        has_primary_target: routeTargets.some(
          (row) => !row.fallback_status_codes?.length
        ),
        state,
        access_policy: normalizeAccessPolicy(detail?.access_policy),
        created_model_id: createdModelId,
        is_primary: primary,
        is_lora: lora,
        generic_proxy:
          typeof detail?.generic_proxy === 'boolean'
            ? detail.generic_proxy
            : undefined,
        categories: Array.isArray(detail?.categories)
          ? detail.categories
          : undefined,
        owner_principal_id:
          typeof detail?.owner_principal_id === 'number'
            ? detail.owner_principal_id
            : undefined
      };
    })
    .sort((left, right) => compareModelRoutes(left, right, model));

  const target =
    routes.find((route) => route.state === TargetStatusValueMap.Active) ?? null;

  return { clusterName, target, routes };
};
