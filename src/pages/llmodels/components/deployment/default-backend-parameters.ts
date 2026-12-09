import _ from 'lodash';
import { mergeBackendParameters } from '../../config';
import type { EvaluateResult } from '../../config/types';

export const REFRESH_DEFAULT_BACKEND_PARAM_KEYS = new Set([
  'local_path',
  'backend',
  'cluster_id',
  'gpu_selector',
  'gpu_type_selector',
  'worker_selector',
  'scheduleType',
  'manualGpuMode',
  'distributed_inference_across_workers',
  'gpus_per_replica',
  'replicas'
]);

const normalizeParams = (params?: string[] | null): string[] =>
  Array.isArray(params) ? params : [];

export const isPDEnabled = (allValues?: Record<string, any>): boolean =>
  Array.isArray(allValues?.roles) && allValues.roles.length > 0;

export const hasUserEditedBackendParams = (options: {
  changedValues?: Record<string, any>;
  allValues?: Record<string, any>;
  seededBackendParams: string[];
  forceRefresh?: boolean;
}): boolean => {
  const {
    changedValues = {},
    allValues = {},
    seededBackendParams,
    forceRefresh = false
  } = options;
  if (forceRefresh || isPDEnabled(allValues)) {
    return false;
  }
  if ('backend_parameters' in changedValues) {
    return true;
  }
  const currentParams = normalizeParams(allValues.backend_parameters);
  return !_.isEqual(currentParams, seededBackendParams);
};

export const shouldRequestServerDefaultBackendParams = (options: {
  changedValues?: Record<string, any>;
  allValues?: Record<string, any>;
  userEditedBackendParams: boolean;
  seededBackendParams: string[];
  forceRefresh?: boolean;
}): boolean => {
  const {
    changedValues = {},
    allValues = {},
    userEditedBackendParams,
    seededBackendParams,
    forceRefresh = false
  } = options;

  if (userEditedBackendParams || isPDEnabled(allValues)) {
    return false;
  }

  const changedKeys = Object.keys(changedValues);
  const hasRefreshTrigger =
    forceRefresh ||
    changedKeys.length === 0 ||
    changedKeys.some((key) => REFRESH_DEFAULT_BACKEND_PARAM_KEYS.has(key));
  if (!hasRefreshTrigger) {
    return false;
  }

  const currentParams = normalizeParams(allValues.backend_parameters);
  return (
    currentParams.length === 0 || _.isEqual(currentParams, seededBackendParams)
  );
};

export const prepareEvaluationValuesForDefaultParams = <
  T extends Record<string, any>
>(
  allValues: T,
  requestDefaults: boolean
): T => {
  if (!requestDefaults) {
    return allValues;
  }
  return {
    ...allValues,
    backend_parameters: undefined
  };
};

export const resolveAutoSeededBackendParams = (options: {
  evaluateResult?: EvaluateResult | null;
  fallbackParams?: string[];
}): string[] => {
  const { evaluateResult, fallbackParams = [] } = options;
  const serverParams = evaluateResult?.default_spec?.backend_parameters;
  if (Array.isArray(serverParams) && serverParams.length > 0) {
    return mergeBackendParameters(fallbackParams, serverParams);
  }
  return [...fallbackParams];
};
