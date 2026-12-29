import { OverrideGroupMap, RoleValueMap } from '../config';
import type {
  BackendOption,
  PDModeResolution,
  RoleFormItem,
  RoleSpec
} from '../config/types';
import {
  resolveBackendEngine,
  supportsEnginePerformance
} from './backend-engine';

export const isGPUDeploymentRole = (name: string) =>
  ['encoder', 'prefill', 'decode'].includes(name);

export const isRoleBackendInherited = (
  role?: Pick<RoleFormItem, 'backend' | 'overrides'> | null
) =>
  !role?.backend?.trim() ||
  role.overrides?.[OverrideGroupMap.Backend] === false;

const hasUserRoleBackendSettings = (role: RoleFormItem): boolean => {
  const injected = (role as Record<string, any>).__injected as
    | { params?: string[]; env?: Record<string, string> }
    | undefined;
  const injectedParams = injected?.params || [];
  const injectedEnv = injected?.env || {};
  const hasUserParams = (role.backend_parameters || []).some(
    (line) => !injectedParams.includes(line)
  );
  const hasUserEnv = Object.entries(role.env || {}).some(
    ([key, value]) => injectedEnv[key] !== value
  );
  const hasSuppressions = Boolean(
    role.default_suppressions?.backend_parameters?.length ||
    role.default_suppressions?.env?.length
  );
  return Boolean(
    hasUserParams ||
    hasUserEnv ||
    role.image_name ||
    role.run_command ||
    hasSuppressions
  );
};

/**
 * Whether changing the deployment-level backend would reset user-configured
 * settings on any inheriting PD role.
 */
export const hasAffectedRoleBackendSettings = (
  roles?: RoleFormItem[] | null
): boolean => {
  if (!roles?.length) return false;
  const hasInheritingEngine = roles.some(
    (role) => isGPUDeploymentRole(role.name) && isRoleBackendInherited(role)
  );
  if (!hasInheritingEngine) return false;
  return roles.some(
    (role) =>
      (isGPUDeploymentRole(role.name) || role.name === RoleValueMap.Router) &&
      isRoleBackendInherited(role) &&
      hasUserRoleBackendSettings(role)
  );
};

/**
 * Reset engine-specific settings on roles that inherit the deployment backend
 * when switching between PD-capable backends (e.g. vLLM -> SGLang).
 *
 * Independent roles with an explicit `role.backend` are untouched, and
 * non-engine fields (replicas, scheduling, GPU selectors) are preserved.
 */
export const resetInheritingRolesOnBackendChange = (
  roles: RoleFormItem[] | null | undefined,
  options: {
    nextBackend: string;
    backendOption?: BackendOption;
    useVersionedDefaults?: boolean;
  }
): RoleFormItem[] | null | undefined => {
  if (!roles?.length) return roles;
  const hasInheritingEngine = roles.some(
    (role) => isGPUDeploymentRole(role.name) && isRoleBackendInherited(role)
  );
  if (!hasInheritingEngine) return roles;

  const { nextBackend, backendOption, useVersionedDefaults } = options;
  const supportsEngineFeatures = supportsEnginePerformance(
    nextBackend,
    backendOption
  );

  let changed = false;
  const nextRoles = roles.map((role) => {
    const isEngine = isGPUDeploymentRole(role.name);
    const isRouter = role.name === RoleValueMap.Router;
    if ((!isEngine && !isRouter) || !isRoleBackendInherited(role)) {
      return role;
    }
    changed = true;
    const v2Role = Boolean(useVersionedDefaults || role.default_suppressions);
    const nextRole: RoleFormItem = {
      ...role,
      backend: null,
      backend_version: null,
      image_name: null,
      run_command: null,
      overrides: {
        ...role.overrides,
        [OverrideGroupMap.Backend]: false,
        [OverrideGroupMap.Parameters]: false
      },
      backend_parameters:
        isEngine && !v2Role
          ? [...(backendOption?.default_backend_param || [])]
          : [],
      env: isEngine && !v2Role ? { ...(backendOption?.default_env || {}) } : {},
      env_mode: 'merge',
      default_suppressions: undefined
    };
    if ('__injected' in nextRole) {
      delete (nextRole as Record<string, any>).__injected;
    }
    if (
      isEngine &&
      !supportsEngineFeatures &&
      role.name !== RoleValueMap.Encoder
    ) {
      nextRole.extended_kv_cache = { enabled: false };
      nextRole.speculative_config = { enabled: false };
    }
    return nextRole;
  });

  return changed ? nextRoles : roles;
};

interface DeploymentBackend {
  backend?: string | null;
  backend_version?: string | null;
  image_name?: string | null;
}

/** Consume API-shaped roles so the form's override markers have been applied. */
export const pdEngineConfigs = (
  roles: readonly RoleSpec[] | null | undefined,
  deployment: DeploymentBackend
) =>
  (roles || [])
    .filter((role) => isGPUDeploymentRole(role.name))
    .map((role) => {
      const independent = !!role.backend?.trim();
      return {
        name: role.name,
        backend: role.backend?.trim() || deployment.backend || 'vLLM',
        backend_version: independent
          ? role.backend_version
          : (role.backend_version ?? deployment.backend_version),
        image_name: independent
          ? role.image_name
          : (role.image_name ?? deployment.image_name)
      };
    });

/** Custom images carry the selected recipe's contract without naming an engine. */
export const pdResolverBackends = (
  roles: readonly RoleSpec[] | null | undefined,
  deployment: DeploymentBackend,
  options: readonly Pick<BackendOption, 'value' | 'backend_family'>[]
): (string | undefined)[] => {
  const engines = pdEngineConfigs(roles, deployment);
  const backends = engines.length
    ? engines.map((engine) => engine.backend)
    : [deployment.backend || 'vLLM'];
  const families = backends.map((backend) =>
    resolveBackendEngine(
      backend,
      options.find((option) => option.value === backend)
    )
  );
  const known = [
    ...new Set(
      families.filter(
        (engine): engine is string => !!engine && engine !== 'Custom'
      )
    )
  ].sort();
  return known.length ? known : [undefined];
};

/** Intersect server verdicts instead of choosing one engine's recommendation. */
export const intersectPDResolutions = (
  resolutions: PDModeResolution[]
): PDModeResolution => {
  const first = resolutions[0];
  if (!first) throw new Error('PD resolution needs at least one engine result');
  if (resolutions.length === 1) return first;
  const mode = resolutions.every((result) => result.mode === first.mode)
    ? first.mode
    : null;
  return {
    ...first,
    mode,
    vendor: resolutions.every((result) => result.vendor === first.vendor)
      ? first.vendor
      : null,
    candidate_vendors: first.candidate_vendors.filter((vendor) =>
      resolutions.every((result) => result.candidate_vendors.includes(vendor))
    ),
    options:
      first.options.length &&
      resolutions.every((result) =>
        first.options.every((option) =>
          result.options.some((item) => item.name === option.name)
        )
      )
        ? first.options.map((option) => ({
            ...(resolutions
              .map((result) =>
                result.options.find((item) => item.name === option.name)
              )
              .find((item) => item && !item.eligible) || option),
            recommended: option.name === mode
          }))
        : []
  };
};
