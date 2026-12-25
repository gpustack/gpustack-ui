export interface BackendVersionDefinition {
  image_name?: string | null;
  run_command?: string | null;
  entrypoint?: string | null;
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

export type BackendFamily = 'vLLM' | 'SGLang';

export interface FormData {
  backend_name: string;
  backend_family?: BackendFamily | null;
  description?: string;
  version_configs?: VersionConfigs[];
  default_run_command?: string | null;
  default_entrypoint?: string | null;
  health_check_path?: string | null;
  default_version?: string;
  default_backend_param?: string[];
  allowed_proxy_uris?: string[];
  content?: string;
  enabled?: boolean;
  backend_source?: string;
  default_env?: Record<string, any>;
  parameter_format?: 'space' | 'equal' | null;
  common_parameters?: string[];
}

export interface ListItem extends FormData {
  id: number;
  is_built_in?: boolean;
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
