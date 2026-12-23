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
