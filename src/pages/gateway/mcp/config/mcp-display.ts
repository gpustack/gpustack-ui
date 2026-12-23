import type { McpState } from './types';

// Display maps shared by the list columns and the detail page, so a value
// reads the same way everywhere (e.g. `authed` is always 已认证用户).
export const TransportTextMap: Record<string, string> = {
  sse: 'mcp.transport.sse',
  streamable_http: 'mcp.transport.streamable'
};

export const PolicyTextMap: Record<string, string> = {
  public: 'mcp.policy.public',
  authed: 'mcp.policy.authed',
  allowed_principals: 'mcp.policy.allowedPrincipals'
};

// The member list uses friendlier, read-only labels: it is not an access
// editor, so the management wording ("Allowed Principals") is too technical.
export const MemberPolicyTextMap: Record<string, string> = {
  public: 'mcp.user.policy.public',
  authed: 'mcp.user.policy.authed',
  allowed_principals: 'mcp.user.policy.allowedPrincipals'
};

export const StateStatusMap: Record<
  McpState,
  { status: 'success' | 'transitioning' | 'error'; textId: string }
> = {
  ready: { status: 'success', textId: 'mcp.state.ready' },
  pending: { status: 'transitioning', textId: 'mcp.state.pending' },
  error: { status: 'error', textId: 'mcp.state.error' },
  unreachable: { status: 'error', textId: 'mcp.state.unreachable' }
};

// The path alone is not what a user pastes into a client; the address they
// copy is the one reachable from where the UI itself was loaded (the gateway
// in production).
export const getMcpPublicUrl = (path?: string) =>
  path ? `${window.location.origin}${path}` : undefined;
