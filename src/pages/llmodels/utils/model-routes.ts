import { getGPUStackPlugin } from '@/plugins';
import { TargetStatusValueMap } from '../../model-routes/config';
import type { RouteItem, RouteTarget } from '../../model-routes/config/types';

export const ALLOWED_PRINCIPALS_POLICY = 'allowed_principals';

export interface RouteTargetLike {
  model_id?: number;
  route_id?: number;
  route_name?: string;
  state?: string;
  overridden_model_name?: string | null;
}

export interface RouteMetaLike {
  id?: number;
  name?: string;
  created_model_id?: number | null;
  meta?: Record<string, any> | null;
}

export interface ModelIdentity {
  id: number;
  name?: string;
}

export const normalizeAccessPolicy = (
  policy?: string | null
): string | null => {
  const trimmed = typeof policy === 'string' ? policy.trim() : '';
  if (!trimmed) return null;
  return trimmed === 'allowed_users' ? ALLOWED_PRINCIPALS_POLICY : trimmed;
};

export const formatAccessPolicy = (
  policy: string | null | undefined,
  intl: { formatMessage: (descriptor: { id: string }) => string }
): string => {
  const normalized = normalizeAccessPolicy(policy);
  if (!normalized) return '';
  const pluginAccessControl = getGPUStackPlugin()?.accessControl;
  const prependedMatch = (pluginAccessControl?.prependedPolicies ?? []).find(
    (entry: { policyValue?: string; labelId?: string }) =>
      entry?.policyValue === normalized && typeof entry?.labelId === 'string'
  );
  if (prependedMatch) {
    return intl.formatMessage({ id: prependedMatch.labelId });
  }
  const override = pluginAccessControl?.allowedUsersOverride;
  if (
    normalized === ALLOWED_PRINCIPALS_POLICY ||
    (override?.policyValue && normalized === override.policyValue)
  ) {
    return intl.formatMessage({
      id: override?.labelId ?? 'models.accessSettings.allowedUsers'
    });
  }
  if (normalized === 'authed') {
    return intl.formatMessage({ id: 'models.accessSettings.authed' });
  }
  if (normalized === 'public') {
    return intl.formatMessage({ id: 'models.accessSettings.public' });
  }
  return normalized;
};

export const isLoraRoute = ({
  route,
  targets
}: {
  modelId?: number;
  routeName?: string;
  route?: RouteMetaLike | null;
  targets?: RouteTargetLike[];
}): boolean => {
  const loraMeta = route?.meta?.lora_name;
  if (typeof loraMeta === 'string' && loraMeta.trim()) return true;
  if (
    targets &&
    targets.length > 0 &&
    targets.every(
      (target) =>
        typeof target.overridden_model_name === 'string' &&
        target.overridden_model_name.trim().length > 0
    )
  ) {
    return true;
  }
  return false;
};

export const isPrimaryAutoRoute = ({
  modelId,
  route,
  isLora
}: {
  modelId: number;
  routeName?: string;
  route?: RouteMetaLike | null;
  isLora: boolean;
}): boolean => !isLora && route?.created_model_id === modelId;

export const modelRoutePriority = ({
  model,
  routeName,
  isPrimary,
  isLora
}: {
  model: ModelIdentity;
  routeName: string;
  isPrimary: boolean;
  isLora: boolean;
}): number => {
  if (isPrimary) return 0;
  if (!isLora && model.name && routeName === model.name) return 1;
  if (!isLora) return 2;
  return 3;
};

export const compareModelRoutes = (
  left: {
    route_id: number;
    route_name: string;
    state: string;
    is_primary: boolean;
    is_lora: boolean;
  },
  right: {
    route_id: number;
    route_name: string;
    state: string;
    is_primary: boolean;
    is_lora: boolean;
  },
  model: ModelIdentity
): number => {
  const rankDiff =
    modelRoutePriority({
      model,
      routeName: left.route_name,
      isPrimary: left.is_primary,
      isLora: left.is_lora
    }) -
    modelRoutePriority({
      model,
      routeName: right.route_name,
      isPrimary: right.is_primary,
      isLora: right.is_lora
    });
  if (rankDiff !== 0) return rankDiff;
  const leftActive = left.state === TargetStatusValueMap.Active ? 0 : 1;
  const rightActive = right.state === TargetStatusValueMap.Active ? 0 : 1;
  if (leftActive !== rightActive) return leftActive - rightActive;
  if (left.route_id !== right.route_id) return left.route_id - right.route_id;
  return left.route_name.localeCompare(right.route_name);
};

export const selectPrimaryActiveRouteTarget = <T extends RouteTargetLike>(
  targets: T[] | null | undefined,
  model: ModelIdentity
): T | null => {
  if (!Array.isArray(targets) || targets.length === 0) return null;
  const active = targets.filter(
    (item) =>
      item.model_id === model.id &&
      item.state === TargetStatusValueMap.Active &&
      Number.isSafeInteger(item.route_id) &&
      typeof item.route_name === 'string' &&
      item.route_name.trim().length > 0
  );
  if (active.length === 0) return null;
  const sorted = [...active].sort((left, right) => {
    const leftName = left.route_name!.trim();
    const rightName = right.route_name!.trim();
    const leftLora = isLoraRoute({
      modelId: model.id,
      routeName: leftName,
      targets: [left]
    });
    const rightLora = isLoraRoute({
      modelId: model.id,
      routeName: rightName,
      targets: [right]
    });
    return compareModelRoutes(
      {
        route_id: left.route_id!,
        route_name: leftName,
        state: left.state!,
        is_primary: false,
        is_lora: leftLora
      },
      {
        route_id: right.route_id!,
        route_name: rightName,
        state: right.state!,
        is_primary: false,
        is_lora: rightLora
      },
      model
    );
  });
  return sorted[0] ?? null;
};

export type ModelRouteDetailFields = Pick<
  RouteItem,
  | 'id'
  | 'name'
  | 'access_policy'
  | 'created_model_id'
  | 'meta'
  | 'generic_proxy'
  | 'categories'
  | 'owner_principal_id'
>;

export type ModelRouteTargetFields = Pick<
  RouteTarget,
  'model_id' | 'route_id' | 'route_name' | 'state' | 'overridden_model_name'
>;
