import type { StatusType } from '@gpustack/core-ui';
import type {
  McpServerState,
  McpServerStatus,
  McpServerStatusReason
} from './types';

// Display maps shared by the list columns and the detail page, so a value
// reads the same way everywhere (e.g. `authed` is always 已认证用户).
export const TransportTextMap: Record<string, string> = {
  sse: 'mcp.transport.sse',
  streamable_http: 'mcp.transport.streamable'
};

export const PolicyTextMap: Record<string, string> = {
  public: 'mcp.policy.public',
  authed: 'mcp.policy.authed',
  allowed_principals: 'mcp.policy.allowedPrincipals',
  // Role gates seeded on a delegated server's tools only; a governed
  // server's own policy is never one of these.
  owner: 'mcp.policy.owner',
  admin: 'mcp.policy.admin'
};

// The spec state: what the operator asked for, as a neutral label.
export const ServerStateTextMap: Record<McpServerState, string> = {
  enabled: 'mcp.serverState.enabled',
  direct: 'mcp.serverState.direct',
  disabled: 'mcp.serverState.disabled'
};

// The observed status: a projection of the spec and the last sync, carrying
// the semantic colour.
export const ServerStatusMap: Record<
  McpServerStatus,
  { status: StatusType; textId: string }
> = {
  Ready: { status: 'success', textId: 'mcp.status.ready' },
  Progressing: { status: 'transitioning', textId: 'mcp.status.progressing' },
  NotSynced: { status: 'inactive', textId: 'mcp.status.notSynced' },
  NotReady: { status: 'warning', textId: 'mcp.status.notReady' },
  Error: { status: 'error', textId: 'mcp.status.error' },
  Disabled: { status: 'inactive', textId: 'mcp.status.disabled' }
};

// Why the status is what it is.
export const StatusReasonTextMap: Record<McpServerStatusReason, string> = {
  syncing: 'mcp.statusReason.syncing',
  route_pending: 'mcp.statusReason.routePending',
  sync_failed: 'mcp.statusReason.syncFailed',
  gateway_reconcile_failed: 'mcp.statusReason.gatewayReconcileFailed',
  session_required: 'mcp.statusReason.sessionRequired'
};

// The path alone is not what a user pastes into a client; the address they
// copy is the one reachable from where the UI itself was loaded (the gateway
// in production).
export const getMcpPublicUrl = (path?: string) =>
  path ? `${window.location.origin}${path}` : undefined;

// The gateway's data-plane routes. The hub aggregates every server enabled
// for it behind one path; a server's own path is derived server-side and
// falls back to the default-owner route shape. These are backend-owned
// shapes, kept in one place so the client-config modal, the playground and
// the detail page cannot drift apart.
export const MCP_HUB_PATH = '/mcp-hub';
export const MCP_DIRECT_PATH_PREFIX = '/mcp/default';

// The server's own data-plane path: the member-facing projection derives
// `path` server-side; fall back to the default-owner route shape.
export const directPathOf = (server: { path?: string; slug: string }): string =>
  server.path ?? `${MCP_DIRECT_PATH_PREFIX}/${server.slug}`;

// The provider segment the hub spells into a tool name (`{namespace}___{tool}`):
// the bare slug inside the default Org, `{owner}_{slug}` everywhere else, since
// (owner, slug) — not the slug alone — is the server's unique key. The owning
// Org travels on the member projection's `path` (/mcp/{owner}/{slug}), so the
// namespace is derived from there instead of assumed from the slug.
export const hubNamespaceOf = (server: {
  path?: string;
  slug: string;
}): string => {
  const segments = (server.path ?? '').split('/').filter(Boolean);
  const owner = segments.length >= 3 ? segments[1] : undefined;
  return !owner || owner === 'default'
    ? server.slug
    : `${owner}_${server.slug}`;
};

// The placeholder the backend puts in a ready-to-paste client config; the
// client-side built configs (hub, direct) carry the same one so every view
// reads alike.
export const MCP_API_KEY_PLACEHOLDER = 'YOUR_GPUSTACK_API_KEY';
