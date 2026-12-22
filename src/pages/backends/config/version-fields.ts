import { mapValues, omit, pick } from 'lodash';
import type { FormData, ListItem, VersionConfigs } from './types';

export function normalizeCommonParameters(parameters: string[]): string[];
export function normalizeCommonParameters(
  parameters?: string[] | null
): string[] | null | undefined;
export function normalizeCommonParameters(
  parameters?: string[] | null
): string[] | null | undefined {
  if (!parameters) return parameters;
  return parameters.map((item) => item.trim());
}

export function normalizeHealthCheckPath(value?: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function shiftCollapseKeysOnRemove(
  keys: Set<number | string>,
  removedIndex: number
): Set<number | string> {
  const next = new Set<number | string>();
  for (const key of keys) {
    if (typeof key === 'number') {
      if (key === removedIndex) continue;
      next.add(key > removedIndex ? key - 1 : key);
    } else {
      next.add(key);
    }
  }
  return next;
}

export const newBackendVersion = (): VersionConfigs => ({
  version_no: '',
  image_name: '',
  run_command: '',
  entrypoint: '',
  is_default: false,
  env: {}
});

export const backendVersionFields = (value?: Partial<VersionConfigs>) =>
  pick(value, [
    'image_name',
    'run_command',
    'custom_framework',
    'entrypoint',
    'env'
  ]);

export const commonParameterHints = (parameters?: string[] | null) =>
  (parameters || []).map((parameter) => ({
    label: parameter,
    value: parameter
  }));

// Editable defaults follow the version row when its name changes. Catalog
// versions only appear in the read-only version map and the default selector.
export const backendDefaultVersion = (
  versions: VersionConfigs[] | undefined,
  selectedVersion: string | undefined,
  catalogVersions: Record<string, VersionConfigs> | undefined
) => {
  const editableDefault = versions?.find((version) => version.is_default);
  if (editableDefault?.version_no) return editableDefault.version_no;
  return selectedVersion &&
    catalogVersions &&
    Object.hasOwn(catalogVersions, selectedVersion)
    ? selectedVersion
    : '';
};

const EXPORT_TOP_LEVEL_FIELDS = [
  'backend_name',
  'backend_family',
  'description',
  'default_version',
  'is_built_in',
  'default_backend_param',
  'parameter_format',
  'common_parameters',
  'default_run_command',
  'default_entrypoint',
  'default_env',
  'health_check_path',
  'version_configs',
  'built_in_version_configs',
  'framework_index_map'
] as const;

const BUILT_IN_VERSION_EXPORT_FIELDS = [
  'image_name',
  'run_command',
  'entrypoint',
  'custom_framework',
  'built_in_frameworks',
  'env'
] as const;

export const buildBackendUpdatePayload = (
  values: FormData,
  currentData?: ListItem
) => {
  const isBuiltIn = currentData?.backend_source === 'built_in';
  const omitFields = isBuiltIn
    ? ['built_in_version_configs', 'default_version']
    : ['built_in_version_configs'];

  const defaultEntrypoint =
    values.default_entrypoint !== undefined
      ? values.default_entrypoint
      : isBuiltIn
        ? currentData?.default_entrypoint
        : undefined;

  const defaultRunCommand =
    values.default_run_command !== undefined
      ? values.default_run_command
      : isBuiltIn
        ? currentData?.default_run_command
        : undefined;

  const healthCheckPath =
    values.health_check_path !== undefined
      ? normalizeHealthCheckPath(values.health_check_path)
      : isBuiltIn
        ? currentData?.health_check_path
        : normalizeHealthCheckPath(values.health_check_path);

  return {
    built_in_version_configs: currentData?.built_in_version_configs,
    ...omit(values, omitFields),
    ...(defaultEntrypoint !== undefined
      ? { default_entrypoint: defaultEntrypoint }
      : {}),
    ...(defaultRunCommand !== undefined
      ? { default_run_command: defaultRunCommand }
      : {}),
    ...(healthCheckPath !== undefined
      ? { health_check_path: healthCheckPath }
      : {})
  };
};

export const buildBackendUpdateYamlObject = (
  jsonData: Record<string, any>,
  currentData?: ListItem
): Record<string, any> => {
  const isBuiltIn = currentData?.backend_source === 'built_in';
  return {
    ...jsonData,
    backend_name: currentData?.backend_name,
    ...(isBuiltIn ? { default_version: currentData?.default_version } : {}),
    built_in_version_configs: currentData?.built_in_version_configs
  };
};

export const buildBackendExportData = (item: ListItem) => {
  const data = pick(structuredClone(item), EXPORT_TOP_LEVEL_FIELDS) as Record<
    string,
    any
  >;

  if (data.backend_family == null) {
    delete data.backend_family;
  }

  if (data.version_configs && typeof data.version_configs === 'object') {
    data.version_configs = mapValues(data.version_configs, (v: any) =>
      backendVersionFields(v)
    );
  }

  if (
    data.built_in_version_configs &&
    typeof data.built_in_version_configs === 'object'
  ) {
    data.built_in_version_configs = mapValues(
      data.built_in_version_configs,
      (v: any) => pick(v, BUILT_IN_VERSION_EXPORT_FIELDS)
    );
  }

  return data;
};
