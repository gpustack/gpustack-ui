export type McpAccessPolicy = 'public' | 'authed' | 'allowed_principals';
export type McpTransport = 'sse' | 'streamable_http';
export type McpState = 'pending' | 'ready' | 'error' | 'unreachable';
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
  upstream_path?: string;
  // Secrets come back masked (`********`); sending the mask back on update
  // keeps the stored value.
  auth?: McpAuth;
  enabled: boolean;
  access_policy: McpAccessPolicy;
  state: McpState;
  state_message?: string;
  last_checked_at?: string;
  path?: string;
  owner_principal_id?: number;
}

// The member-facing projection returned by /my-mcp-servers. It carries the
// same fields as the management item; the server masks `auth` and derives
// `path` before responding.
export type McpServerPublic = McpServerItem;

export interface McpFormData {
  name: string;
  // Only sent on create: the slug is the public path and cannot change.
  slug?: string;
  display_name?: string;
  description?: string;
  endpoint_url: string;
  transport: McpTransport;
  upstream_path?: string;
  auth?: McpAuth;
  // Form-only: headers as editable rows. Converted to `auth.headers` before
  // submit and never sent.
  auth_headers?: { name: string; value: string }[];
  enabled: boolean;
}

export interface McpTool {
  name: string;
  description?: string;
  inputSchema?: Record<string, any>;
}

export interface McpToolsResult {
  tools: McpTool[];
  state: McpState;
  state_message?: string;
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
}

export interface McpClientConfig {
  path: string;
  api_key_placeholder?: string;
  claude: string;
  codex: string;
  cursor: string;
}
