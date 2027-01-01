export default {
  'settings.enterValue': 'Enter {name}',
  'settings.general.description':
    'Manage deployment defaults, Server logging, benchmark archives, and content sources.',
  'settings.authentication.description':
    'Configure single sign-on and map user attributes.',
  'settings.observability.description':
    'Set destinations for traces and logs and the Loki URL for log queries.',
  'settings.priorityClasses.description':
    'Manage request priority classes. Higher values give requests higher priority.',
  'settings.general': 'General & troubleshooting',
  'settings.server_external_url': 'External Server URL',
  'settings.server_external_url.description':
    'Used for login callbacks and cluster access. If blank, configure the CAS callback separately. Restart all Servers after changing this URL.',
  'settings.system_default_container_registry': 'Default container registry',
  'settings.system_default_container_registry.description':
    'Omit the scheme or leave blank for the default registry. Cluster settings take precedence. Restart existing Workers to use the new registry for future deployments.',
  'settings.general.basic': 'General settings',
  'settings.troubleshooting': 'Troubleshooting',
  'settings.debug': 'Debug mode',
  'settings.log_level': 'Server log level',
  'settings.server_logging.description':
    'Debug mode uses DEBUG or TRACE. Turning it off restores INFO. Changes reach all Servers in seconds and do not affect Workers.',
  'settings.invalidExternalUrl':
    'Enter an HTTPS base URL without credentials, a query string or a fragment.',
  'settings.invalidRegistry':
    'Enter a domain, IP, localhost or host with a port. An optional project path is allowed. Omit the scheme and credentials.',
  'settings.provider_test_egress_allowlist.section':
    'Provider egress allowlist',
  'settings.provider_test_egress_allowlist': 'Allowed CIDRs, IPs, or hostnames',
  'settings.provider_test_egress_allowlist.description':
    'Private, loopback, and internal network addresses are blocked by default for server-side model provider tests and Assistant connections. Add internal CIDRs, IPs, or hostnames here to allow them (press Enter or separate with commas). Cloud metadata addresses are always blocked.',
  'settings.provider_test_egress_allowlist.strict': 'Strict allowlist mode',
  'settings.provider_test_egress_allowlist.strict.description':
    'When enabled, only listed targets and built-in hosted provider defaults are allowed; unlisted custom public endpoints are also blocked.',
  'settings.provider_test_egress_allowlist.strictSummary': 'Strict',
  'settings.provider_test_egress_allowlist.strictWarning':
    'Strict mode blocks custom public endpoints that are not listed above, such as Azure OpenAI or AWS Bedrock endpoints. Add their domains if you use them.',
  'settings.invalidEgressAllowlist':
    'Enter valid IPs, CIDRs, or bare hostnames (max 256). Omit schemes, ports, paths, wildcards, and cloud metadata or 0.0.0.0/0 ranges.',
  'settings.partialSave':
    'Some settings were saved. Review the remaining changes and try again.',
  'settings.generalReview':
    'Deployment settings no longer override this value. Review and save it to apply it again.',
  'settings.reviewSave': 'Confirm and save',
  'settings.restart_required': 'Restart all Servers to apply the new URL.',
  'settings.authentication': 'Authentication & SSO',
  'settings.observability': 'Observability',
  'settings.trace_export': 'Trace export',
  'settings.log_export': 'Log export',
  'settings.log_query': 'Loki query',
  'settings.basic': 'Basics',
  'settings.identity': 'Identity provider',
  'settings.mapping': 'User attribute mapping',
  'settings.mappingHint':
    'Enter attribute names from the provider. Leave blank to use protocol defaults.',
  'settings.enableSSO': 'Enable single sign-on',
  'settings.localLogin':
    'Local login stays available. Before enabling SSO or changing providers, sign in as a local administrator in another browser window.',
  'settings.provider': 'Protocol',
  'settings.external_auth_provider_name': 'Login button name',
  'settings.external_auth_default_inactive': 'Deactivate new users by default',
  'settings.inactiveHint':
    'An administrator must activate new users after their first sign-in.',
  'settings.oidc_issuer': 'Issuer URL',
  'settings.oidc_client_id': 'Client ID',
  'settings.oidc_client_secret': 'Client Secret',
  'settings.oidc_redirect_uri': 'Redirect URI',
  'settings.oidc_pkce': 'Enable PKCE',
  'settings.pkceHint': 'Verify authorization codes with S256.',
  'settings.oidc_skip_userinfo': 'Skip UserInfo',
  'settings.skipHint': 'Read user attributes from the ID token.',
  'settings.saml_idp_entity_id': 'IdP Entity ID',
  'settings.saml_idp_server_url': 'IdP SSO URL',
  'settings.saml_idp_logout_url': 'IdP logout URL',
  'settings.saml_idp_x509_cert': 'IdP signing certificate',
  'settings.saml_sp_entity_id': 'SP Entity ID',
  'settings.saml_sp_acs_url': 'SP ACS URL',
  'settings.saml_sp_slo_url': 'SP SLO URL',
  'settings.saml_sp_x509_cert': 'SP certificate',
  'settings.saml_sp_private_key': 'SP private key',
  'settings.saml_sp_attribute_prefix': 'Attribute prefix',
  'settings.signing': 'Single logout and SP signing (optional)',
  'settings.cas_server_url': 'CAS Server URL',
  'settings.cas_callback_url': 'CAS callback URL',
  'settings.cas_validate_endpoint': 'Ticket validation path',
  'settings.callbackRequired':
    'Enter the HTTPS callback URL registered with your identity provider. Use the site domain instead of a loopback address.',
  'settings.registerCallback': 'Register this URL with your identity provider.',
  'settings.casCallback':
    'Register this callback URL and allow the dynamic gpustack_cas_state parameter. Start CAS sign-in on the same HTTPS host.',
  'settings.username': 'Username',
  'settings.fullName': 'Full name',
  'settings.avatar': 'Avatar URL',
  'settings.preview': 'Preview login page',
  'settings.previewHint': 'Preview only. This does not start a sign-in.',
  'settings.configured': 'Already set',
  'settings.replace': 'Replace',
  'settings.keep': 'Keep existing credential',
  'settings.willClear': 'Will be cleared on save',
  'settings.newCredential':
    'The target changed. Enter a new credential or clear it if optional.',
  'settings.enableExport': 'Enable external export',
  'settings.enableQuery': 'Enable log queries',
  'settings.experimental': 'Experimental',
  'settings.trace_export.direct':
    'The deployment sends traces directly to an external Collector. Built-in Tempo is disabled.',
  'settings.trace_export.description':
    'Keep inference traces in built-in Tempo and send a copy to an external Collector.',
  'settings.log_export.description':
    'Send filtered and redacted logs to an external Collector. To search logs in diagnostics, also configure Loki query.',
  'settings.log_query.description':
    'Query existing logs for diagnostics and the AI Assistant. Log export is independent.',
  'settings.trace_export.endpoint': 'Collector address (OTLP/gRPC)',
  'settings.log_export.endpoint': 'Collector URL (OTLP/HTTP)',
  'settings.url': 'Loki base URL',
  'settings.tls': 'Enable TLS',
  'settings.tlsHint': 'Verify the Collector with a trusted certificate.',
  'settings.authorization': 'Authorization',
  'settings.externalWarning':
    'Data from all organizations will be sent to this destination. Confirm that you trust it.',
  'settings.managed':
    'This group is read-only because the deployment manages it. Change the settings in the deployment.',
  'settings.upgradeReadOnly':
    'System settings are read-only on this Server. If an upgrade is in progress, wait until it finishes and the operator enables writes again.',
  'settings.keyRequired':
    'This Server has no valid encryption key. You can test drafts and save settings without credentials. To save credentials, set the same GPUSTACK_SYSTEM_SETTINGS_KEY on every Server or use server.settingsKeySecretName in Helm.',
  'settings.keyUnavailable':
    'The settings encryption key is unavailable or cannot decrypt stored credentials. Restore the original key on every Server and retry. A new key cannot recover existing credentials.',
  'settings.readOnly': 'Read-only',
  'settings.unsaved': 'Unsaved',
  'settings.discard': 'Discard changes',
  'settings.continue': 'Keep editing',
  'settings.authentication.test': 'Check connection',
  'settings.validate': 'Validate configuration',
  'settings.trace_export.test': 'Send test span',
  'settings.log_export.test': 'Send test log',
  'settings.log_query.test': 'Test query',
  'settings.saved': 'Configuration saved.',
  'settings.stop': 'Disable {name}?',
  'settings.authentication.stop':
    'Single sign-on will be hidden. Local login will remain available.',
  'settings.trace_export.stop':
    'External trace export will stop. Log export is unaffected.',
  'settings.log_export.stop':
    'External log export will stop. Trace export is unaffected.',
  'settings.log_query.stop':
    'Diagnostics will no longer be able to query Loki.',
  'settings.changeTarget': 'Confirm external destination',
  'settings.changeIdentity': 'Change identity provider or user mapping?',
  'settings.identityWarning':
    'Users may need to restart sign-in. Existing account bindings may prevent this change.',
  'settings.identityConflict':
    'Existing accounts are bound to this protocol. Keep the original identity provider and username mapping, or continue using the original deployment configuration.',
  'settings.conflict':
    'Configuration, ownership or version changed. Refresh before retrying.',
  'settings.loadFailed': 'Could not load configuration.',
  'settings.catalogFailed':
    'System settings are unavailable. Reload to try again.',
  'settings.saveFailed':
    'Could not save. Check the configuration and server settings.',
  'settings.checkFields': 'Check the highlighted fields.',
  'settings.invalidUrl':
    'Enter an HTTP(S) URL without credentials, query or fragment.',
  'settings.requiresHttps': 'Use HTTPS for single sign-on.',
  'settings.requiresTls': 'Authorization requires TLS or HTTPS.',
  'settings.pem': 'Enter a PEM certificate.',
  'settings.hostPort':
    'Enter a host and port, for example collector.example.com:4317.',
  'settings.logPath': 'Include the full log ingestion path, such as /v1/logs.',
  'settings.useAuth': 'Use Authorization',
  'settings.authTestHint':
    'Check the draft without saving. Only a real sign-in can verify login and mapping.',
  'settings.testHint': 'Test the draft from the server without saving it.',
  'settings.review_required':
    'Deployment control ended. The previous settings are paused. Review them, then enable and save to resume.',
  'settings.trace_export.setup_required':
    'Enable managed tracing before exporting. For Docker, set GPUSTACK_MANAGED_TRACE_EXPORT=true and recreate the Server container. For Helm, upgrade the Server release with tracing.managedExport=true.',
  'settings.log_export.setup_required':
    'Enable managed log collection and grant access to log sources. For Docker, set GPUSTACK_MANAGED_LOG_EXPORT=true and recreate the Server container. For Helm, upgrade the Server release with logging.managedExport=true.',
  'settings.trace_export.forwarder_unavailable':
    'Managed tracing is enabled, but the local trace forwarder is unavailable. Check the Server startup logs and trace forwarding configuration.',
  'settings.log_export.forwarder_unavailable':
    'Managed log collection is enabled, but the local log forwarder is unavailable. Check the Server startup logs and log forwarding configuration.',
  'settings.exportSaved':
    'Configuration saved. The new settings will load in a few seconds.',
  'settings.test.oidc.success':
    'OIDC discovery information verified. Sign in separately to check credentials, callback and user mapping.',
  'settings.test.oidc.failure':
    'OIDC check failed. Verify the issuer URL, discovery endpoints and the Server’s HTTPS access to the provider.',
  'settings.test.saml.success':
    'SAML configuration and certificates validated. Sign in separately to check assertions and user mapping.',
  'settings.test.saml.failure':
    'SAML validation failed. Check the IdP and SP settings, certificate validity and whether the SP private key matches its certificate.',
  'settings.test.cas.success':
    'The CAS login endpoint is reachable. Sign in separately to verify tickets and user mapping.',
  'settings.test.cas.failure':
    'CAS check failed. Check the CAS server URL and HTTPS access to its login endpoint from the Server.',
  'settings.test.trace_export.success':
    'The Collector accepted the test span sent by the Server. Downstream storage was not checked.',
  'settings.test.trace_export.failure':
    'Could not send the test span. Check the OTLP/gRPC address, TLS settings, authorization and network access from the Server.',
  'settings.test.log_export.success':
    'The Collector accepted the test log sent by the Server. Downstream storage was not checked.',
  'settings.test.log_export.failure':
    'Could not send the test log. Check the full OTLP/HTTP URL, authorization and network access from the Server.',
  'settings.test.log_query.success':
    'Loki accepted the query. An empty result is valid.',
  'settings.test.log_query.failure':
    'Loki query failed. Check the base URL, query permissions and network access from the Server.'
};
