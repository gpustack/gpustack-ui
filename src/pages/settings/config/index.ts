import type { GeneralKey, GroupKey, Provider } from './types';

export const commonFields = [
  'enabled',
  'provider',
  'external_auth_provider_name',
  'external_auth_default_inactive'
];
export const mappings = [
  'external_auth_name',
  'external_auth_full_name',
  'external_auth_avatar_url'
];
export const providerFields = {
  oidc: [
    'oidc_issuer',
    'oidc_client_id',
    'oidc_client_secret',
    'oidc_redirect_uri',
    'oidc_pkce',
    'oidc_skip_userinfo',
    ...mappings
  ],
  saml: [
    'saml_idp_entity_id',
    'saml_idp_server_url',
    'saml_idp_logout_url',
    'saml_idp_x509_cert',
    'saml_sp_entity_id',
    'saml_sp_acs_url',
    'saml_sp_slo_url',
    'saml_sp_x509_cert',
    'saml_sp_private_key',
    'saml_sp_attribute_prefix',
    ...mappings
  ],
  cas: [
    'cas_server_url',
    'cas_callback_url',
    'cas_validate_endpoint',
    'cas_username_attribute',
    'cas_full_name_attribute',
    'cas_avatar_attribute'
  ]
};
export const providers = Object.keys(providerFields) as Provider[];
export const generalFields = {
  server_external_url: ['server_external_url'],
  system_default_container_registry: ['system_default_container_registry'],
  server_logging: ['log_level'],
  provider_test_egress_allowlist: ['provider_test_egress_allowlist', 'strict']
};
export function isGeneralKey(key: GroupKey): key is GeneralKey {
  return key in generalFields;
}
export const observabilityFields = {
  trace_export: ['enabled', 'endpoint', 'tls', 'authorization'],
  log_export: ['enabled', 'endpoint', 'authorization'],
  log_query: ['enabled', 'url', 'authorization']
};
export const groupFields = {
  ...generalFields,
  authentication: [
    ...commonFields,
    ...new Set(Object.values(providerFields).flat())
  ],
  ...observabilityFields
};
export const groupKeys = Object.keys(groupFields) as GroupKey[];
export const secrets = [
  'oidc_client_secret',
  'saml_sp_private_key',
  'authorization'
];
export const bindings = {
  oidc: ['oidc_issuer', 'oidc_client_id'],
  saml: ['saml_idp_server_url', 'saml_idp_entity_id', 'saml_sp_entity_id'],
  cas: ['cas_server_url'],
  trace_export: ['endpoint', 'tls'],
  log_export: ['endpoint'],
  log_query: ['url']
};
export const callbacks = {
  oidc: 'oidc_redirect_uri',
  saml: 'saml_sp_acs_url',
  cas: 'cas_callback_url'
};
