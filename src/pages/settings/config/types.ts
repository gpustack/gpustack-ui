export type GeneralKey =
  | 'server_external_url'
  | 'system_default_container_registry'
  | 'server_logging'
  | 'provider_test_egress_allowlist';
export type GroupKey =
  | GeneralKey
  | 'authentication'
  | 'trace_export'
  | 'log_export'
  | 'log_query';
export type Provider = 'oidc' | 'saml' | 'cas';
export type Capability = {
  key: GroupKey;
  fields: string[];
  supports_test: boolean;
};
export type Values = Record<
  string,
  string | string[] | boolean | null | undefined
> & {
  enabled?: boolean;
  provider?: Provider | null;
};
export interface Setting {
  key: GroupKey;
  revision: number;
  source: 'default' | 'deployment' | 'settings';
  editable: boolean;
  locked_by?: string[];
  key_ready?: boolean;
  managed_export_enabled?: boolean | null;
  value: Values;
  secrets_set: string[];
  hint?:
    | 'restart_required'
    | 'review_required'
    | 'setup_required'
    | 'forwarder_unavailable'
    | null;
}
export interface SettingUpdate {
  expected_revision: number;
  changes: Values;
}
export type FieldErrors = Record<string, string>;
export interface FormProps {
  base: Setting;
  draft: Values;
  fields: string[];
  disabled: boolean;
  errors: FieldErrors;
  change: (field: string, value: Values[string]) => void;
}
