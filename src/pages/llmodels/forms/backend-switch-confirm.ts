import _ from 'lodash';
import type { RoleFormItem } from '../config/types';
import { hasAffectedRoleBackendSettings } from '../utils/pd-role-backends';

export interface BackendSwitchBaseline {
  backend_parameters?: string[] | null;
  env?: Record<string, any> | null;
}

export const normalizeBackendParameters = (
  params?: string[] | null
): string[] =>
  Array.isArray(params)
    ? params.filter((item) => typeof item === 'string' && item.trim() !== '')
    : [];

export const normalizeEnvRecord = (
  env?: Record<string, any> | null
): Record<string, string> => {
  if (!env || typeof env !== 'object') {
    return {};
  }
  return Object.entries(env).reduce<Record<string, string>>(
    (acc, [key, value]) => {
      if (key.trim() !== '') {
        acc[key] = value == null ? '' : String(value);
      }
      return acc;
    },
    {}
  );
};

export interface ShouldConfirmBackendSwitchParams {
  isRoleScoped?: boolean;
  currentBackend?: string | null;
  nextBackend?: string | null;
  backendParameters?: string[] | null;
  env?: Record<string, any> | null;
  imageName?: string | null;
  runCommand?: string | null;
  roles?: RoleFormItem[] | null;
  /**
   * Optional auto-seeded baseline (used by DeployModal). When provided,
   * untouched auto-seeded backend_parameters or env do not trigger a prompt.
   */
  baseline?: BackendSwitchBaseline | null;
}

export const shouldConfirmBackendSwitch = ({
  isRoleScoped = false,
  currentBackend,
  nextBackend,
  backendParameters,
  env,
  imageName,
  runCommand,
  roles,
  baseline
}: ShouldConfirmBackendSwitchParams): boolean => {
  if (isRoleScoped || !nextBackend || nextBackend === currentBackend) {
    return false;
  }

  const normalizedParams = normalizeBackendParameters(backendParameters);
  const hasParams = baseline
    ? normalizedParams.length > 0 &&
      !_.isEqual(
        normalizedParams,
        normalizeBackendParameters(baseline.backend_parameters)
      )
    : normalizedParams.length > 0;

  const normalizedEnv = normalizeEnvRecord(env);
  const hasEnvKeys = Object.keys(normalizedEnv).length > 0;
  const hasEnv = baseline
    ? hasEnvKeys && !_.isEqual(normalizedEnv, normalizeEnvRecord(baseline.env))
    : hasEnvKeys;

  const hasImageName =
    typeof imageName === 'string' && imageName.trim().length > 0;
  const hasRunCommand =
    typeof runCommand === 'string' && runCommand.trim().length > 0;

  return Boolean(
    hasParams ||
    hasEnv ||
    hasImageName ||
    hasRunCommand ||
    hasAffectedRoleBackendSettings(roles)
  );
};
