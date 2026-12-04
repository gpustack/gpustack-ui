import { pick } from 'lodash';
import type { CommonParameter, VersionConfigs } from './types';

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
    'env',
    'default_backend_param',
    'common_parameters',
    'health_check_path',
    'ports',
    'capabilities',
    'pd_router',
    'kv_conductor',
    'bundles'
  ]);

export const commonParameterHints = (parameters?: CommonParameter[] | null) =>
  (parameters || []).map((parameter) =>
    typeof parameter === 'string'
      ? { label: parameter, value: parameter }
      : {
          label: parameter.flag,
          value: parameter.flag,
          opts: parameter.options?.map((value) => ({ label: value, value }))
        }
  );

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
