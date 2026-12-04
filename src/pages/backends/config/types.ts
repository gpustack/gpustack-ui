import type { BackendKind } from './backend-kind';

export interface CommonParameterDefinition {
  flag: string;
  options?: string[] | null;
  value_type?: 'string' | 'int' | 'float' | 'bool' | null;
  min?: number | null;
  max?: number | null;
  description?: string | null;
}

export type CommonParameter = string | CommonParameterDefinition;

export interface BackendVersionDefinition {
  image_name?: string | null;
  run_command?: string | null;
  entrypoint?: string | null;
  default_backend_param?: string[] | null;
  common_parameters?: CommonParameter[] | null;
  health_check_path?: string | null;
  ports?:
    | (
        | string
        | {
            name: string;
            count?: number | string;
            inject_to?: string;
            scope?: string;
          }
      )[]
    | null;
  capabilities?: string[] | null;
  pd_router?: {
    compatible_with: string | null;
    upstream_version?: string | null;
  } | null;
  kv_conductor?: {
    platform: 'linux/arm64' | 'linux/amd64';
  } | null;
  role_images?: { image: string; platform: string }[] | null;
  bundles?: Record<
    string,
    | string
    | {
        version: string;
        entrypoint?: string | null;
        invocation?: string | null;
      }
  > | null;
  source_name?: string | null;
  source_type?: string | null;
}

export interface VersionConfigs extends BackendVersionDefinition {
  is_default: boolean;
  built_in_frameworks?: string[];
  custom_framework?: string;
  version_no?: string;
  is_built_in?: boolean;
  backend_source?: string;
  env: Record<string, any>;
}

export interface VersionListItem extends VersionConfigs {
  availableFrameworks: string[];
}

export interface RouterProgram {
  backend_name: string;
  versions: (BackendVersionDefinition & {
    version: string;
    is_deprecated?: boolean;
    built_in_frameworks?: string[];
    custom_framework?: string;
    env?: Record<string, any>;
  })[];
}

export interface FormData {
  backend_name: string;
  description?: string;
  version_configs?: VersionConfigs[];
  default_run_command?: string;
  default_entrypoint?: string;
  health_check_path?: string;
  default_version?: string;
  default_backend_param?: string[];
  allowed_proxy_uris?: string[];
  content?: string;
  enabled?: boolean;
  backend_source?: string;
  default_env?: Record<string, any>;
  parameter_format?: 'space' | 'equal' | null;
  common_parameters?: CommonParameter[];
}

export interface ListItem extends FormData {
  id: number;
  is_built_in?: boolean;
  backend_kind?: BackendKind;
  router_programs?: RouterProgram[];
  created_at?: string;
  updated_at?: string;
  backend_source: string;
  icon: string;
  recommend_models: string[];
  built_in_version_configs?: Record<string, VersionConfigs>;
  framework_index_map?: Record<string, string[]>;
  // Backend owner — NULL for platform-curated rows shared across orgs;
  // populated for org-scoped overrides / custom backends.
  owner_principal_id?: number | null;
}
