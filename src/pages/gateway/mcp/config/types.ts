export type McpAccessPolicy = 'public' | 'authed' | 'allowed_principals';
// A tool's catalog policy can additionally be a platform-seeded role gate
// (`owner` / `admin`) on a delegated server: the hub filters those rows by
// the caller's role and the management API never accepts them as a write.
export type McpToolAccessPolicy = McpAccessPolicy | 'owner' | 'admin';
// Who authorizes a server's callers. `governed`: the gateway enforces the
// tool table and injects the server's stored upstream credential.
// `delegated`: the server runs inside GPUStack, receives the caller's own
// credential and authorizes each call itself. Seed-only, never settable.
export type McpServerAuthz = 'governed' | 'delegated';
export type McpTransport = 'sse' | 'streamable_http';
// The spec state: what the operator asked for. `disabled` removes the server
// from the gateway and the hub, `enabled` serves its own path and aggregates
// it into the hub, `direct` serves the own path only. It replaces the old
// `enabled` / `hub_enabled` switches.
export type McpServerState = 'disabled' | 'enabled' | 'direct';
// The observed status: a projection of the spec and the last sync, owned by
// the server (the sync path and the gateway controller), never settable.
export type McpServerStatus =
  | 'Disabled'
  | 'NotSynced'
  | 'Progressing'
  | 'Ready'
  | 'Error'
  | 'NotReady';
export type McpServerStatusReason =
  | 'syncing'
  | 'route_pending'
  | 'sync_failed'
  | 'gateway_reconcile_failed'
  | 'session_required';
export type McpAuthType = 'none' | 'bearer' | 'basic' | 'headers';

export interface McpAuth {
  type: McpAuthType;
  token?: string;
  username?: string;
  password?: string;
  headers?: Record<string, string>;
}

export interface McpServerItem {
  id: number;
  created_at: string;
  updated_at: string;
  name: string;
  slug: string;
  display_name?: string;
  description?: string;
  endpoint_url: string;
  transport: McpTransport;
  // Secrets come back masked (`********`); sending the mask back on update
  // keeps the stored value.
  auth?: McpAuth;
  // The operator's intent in one value (see McpServerState).
  state: McpServerState;
  // The observed status, projected from the spec and the last sync.
  status: McpServerStatus;
  status_reason?: McpServerStatusReason;
  status_message?: string;
  last_synced_at?: string;
  // A platform-seeded built-in server (the assistant): immutable, undeletable.
  builtin?: boolean;
  // Read-only on every projection; the built-in helper is seeded delegated.
  authz: McpServerAuthz;
  access_policy: McpAccessPolicy;
  path?: string;
  owner_principal_id?: number;
  // The upstream's initialize response requires a session id. The hub is
  // stateless and cannot join one, so the server is excluded from it and a
  // client has to connect to its own path.
  session_required: boolean;
  // The protocol version the upstream selected during discovery.
  protocol_version?: string;
}

// The member-facing projection returned by /my-mcp-servers. The server's
// member view is narrower than the management item (no endpoint, transport,
// auth, builtin or access_policy — management facts a consumer never reads);
// the alias stays wide so the shared renderers accept both, and `authz` is
// carried on both so a consumer can tell delegated from governed.
export type McpServerPublic = McpServerItem;

export interface McpFormData {
  name: string;
  // Only sent on create: the slug is the public path and cannot change.
  slug?: string;
  display_name?: string;
  description?: string;
  endpoint_url: string;
  transport: McpTransport;
  auth?: McpAuth;
  // Form-only: headers as editable rows. Converted to `auth.headers` before
  // submit and never sent.
  auth_headers?: { name: string; value: string }[];
  // One tri-state control replaces the old enabled / hub_enabled switches.
  state: McpServerState;
  // Create only: the initial access policy and grant set, sent in the same
  // POST as the server. On edit they are managed through the access control
  // modal, so the form never sets them.
  access_policy?: McpAccessPolicy;
  principals?: McpPrincipalAccess[];
}

export interface McpTool {
  name: string;
  description?: string;
  inputSchema?: Record<string, any>;
}

export interface McpPrincipalAccess {
  principal_type: 'user' | 'group' | 'org';
  principal_id: number;
  principal_name?: string;
  principal_display_name?: string;
}

export interface McpAccessData {
  access_policy: McpAccessPolicy;
  principals?: McpPrincipalAccess[];
}

export interface McpProbeResult {
  reachable: boolean;
  transport: McpTransport;
  message?: string;
  tools: McpTool[];
  // Reported by the probe so the create form can warn before a session-bound
  // upstream is registered.
  session_required?: boolean;
  protocol_version?: string;
}

export interface McpToolCallResult {
  result: Record<string, any>;
  is_error: boolean;
  duration_ms: number;
}

export interface McpClientConfig {
  path: string;
  api_key_placeholder?: string;
  claude: string;
  codex: string;
  cursor: string;
}

// A governed tool row from the catalog. `access_policy` null means the tool
// inherits its provider's policy; `effective_access_policy` is what a caller
// actually hits (the override when set, else the provider's).
export interface McpToolItem {
  id: number;
  created_at: string;
  updated_at: string;
  mcp_server_id: number;
  name: string;
  display_name?: string;
  description?: string;
  input_schema?: Record<string, any>;
  annotations?: Record<string, any>;
  enabled: boolean;
  access_policy?: McpToolAccessPolicy | null;
  schema_hash?: string;
  last_seen_at?: string;
  server_slug?: string;
  server_name?: string;
  effective_access_policy?: McpToolAccessPolicy;
}

export interface McpToolSyncResult {
  dry_run: boolean;
  status: McpServerStatus;
  status_reason?: McpServerStatusReason;
  status_message?: string;
  // Set by an apply; a dry run writes nothing and reports no timestamp.
  last_synced_at?: string;
  added: McpTool[];
  removed: string[];
  schema_changed: string[];
  unchanged: string[];
  applied: boolean;
  session_required?: boolean;
  protocol_version?: string;
}

export interface McpToolAccessData {
  access_policy?: McpAccessPolicy | null;
  inherited_access_policy?: McpAccessPolicy;
  principals?: McpPrincipalAccess[];
}
