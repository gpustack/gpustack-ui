import { isNil, mapValues, omitBy, pick, pickBy } from 'lodash';
import { isBuiltInRouter } from './backend-kind';
import type { FormData, ListItem, VersionConfigs } from './types';
import { backendVersionFields } from './version-fields';

export const routerBackendEditFields = [
  'backend_name',
  'description',
  'default_backend_param',
  'parameter_format',
  'common_parameters',
  'default_env',
  'version_configs'
] as const;

export function routerBackendUpdate(data: FormData) {
  return pick(data, routerBackendEditFields);
}

export function editableRouterVersions(versions: FormData['version_configs']) {
  return pickBy(
    versions,
    (version: VersionConfigs, name: string) =>
      name.endsWith('-custom') &&
      version.built_in_frameworks == null &&
      version.bundles == null &&
      version.source_name == null &&
      version.source_type == null
  );
}

export function routerBackendYamlConfig(data: FormData) {
  return {
    ...routerBackendUpdate(data),
    version_configs: mapValues(
      editableRouterVersions(data.version_configs),
      (version: VersionConfigs) => omitBy(backendVersionFields(version), isNil)
    )
  };
}

export function findRouterProgramBackend(items: ListItem[], name: string) {
  const matches = items.filter(
    (item) =>
      item.id != null && item.backend_name === name && isBuiltInRouter(item)
  );
  return matches.length === 1
    ? matches[0]
    : matches.find((item) => item.owner_principal_id == null);
}
