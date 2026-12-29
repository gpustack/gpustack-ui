import { queryAllMyMcpServers } from '@/pages/gateway/mcp/apis';
import {
  closeDataPlaneSession,
  listToolsViaDataPlane
} from '@/pages/gateway/mcp/apis/mcp-data-plane';
import {
  MCP_HUB_PATH,
  hubNamespaceOf
} from '@/pages/gateway/mcp/config/mcp-display';
import type {
  McpServerPublic,
  McpTool
} from '@/pages/gateway/mcp/config/types';
import { useMemoizedFn } from 'ahooks';
import { useEffect, useRef, useState } from 'react';

// The aggregate hub endpoint on the gateway: one tools/list discovers every
// callable provider's tools (and the built-in assistant), namespaced
// {namespace}___{tool} — the bare slug in the default Org, {owner}_{slug}
// everywhere else. /mcp itself is the built-in assistant only. The path is
// the shared constant, so the client-config modal and the dev proxy agree.
export const HUB_PATH = MCP_HUB_PATH;
const NAMESPACE_SEP = '___';

export interface HubToolEntry {
  // The namespaced tool name: both the selection value and the name tools/call
  // addresses on the hub, verbatim as the hub spelled it.
  key: string;
  // The hub namespace the name carries: the bare slug in the default Org,
  // `{owner}_{slug}` outside it. A label, not a server slug.
  namespace: string;
  server?: McpServerPublic;
  // The tool with its local (un-prefixed) name for display.
  tool: McpTool;
}

export interface HubToolGroup {
  namespace: string;
  server?: McpServerPublic;
  entries: HubToolEntry[];
}

// Split on the first separator, the same way the hub does: everything after
// it is the tool's local name, which may itself contain the separator.
export const splitNamespace = (
  name: string
): { namespace: string; local: string } => {
  const idx = name.indexOf(NAMESPACE_SEP);
  if (idx < 0) return { namespace: '', local: name };
  return {
    namespace: name.slice(0, idx),
    local: name.slice(idx + NAMESPACE_SEP.length)
  };
};

// The playground consumes the hub directly, as an external client does:
// discovery and calls both go through /mcp-hub over the gateway. Server
// metadata (display name, state, path) is read from the consumption list to
// group and label the flat tool list; the tools themselves come from the hub.
//
// Only a spec state of `enabled` aggregates a server: `direct` and `disabled`
// are served off the hub (or nowhere), so their tools are not listed. A state
// `enabled` server whose upstream needs a session is still excluded by the
// hub; those servers are returned alongside the groups so the page can say
// why and point at the direct path or the switch to `direct`.
//
// `enabled` defers the first load until the tab is active, so landing on the
// direct tab does not pay for a hub discovery round-trip.
const useHubTools = (options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  const [groups, setGroups] = useState<HubToolGroup[]>([]);
  const [sessionRequired, setSessionRequired] = useState<McpServerPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A refresh fired while an earlier load is still in flight must not let
  // the superseded response land last; each load carries a sequence number
  // and only the current one may write state.
  const requestIdRef = useRef(0);

  const load = useMemoizedFn(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      // Close any prior session before a refresh replaces it (a no-op when
      // the hub is stateless and returns no Mcp-Session-Id).
      await closeDataPlaneSession(HUB_PATH);
      if (requestId !== requestIdRef.current) return;
      // The server list and the hub tools/list are independent; fetch both
      // at once and only group once both have answered.
      const [servers, tools] = await Promise.all([
        queryAllMyMcpServers(),
        listToolsViaDataPlane(HUB_PATH)
      ]);
      if (requestId !== requestIdRef.current) return;
      // Match the hub's spelling, not the bare slug: outside the default Org
      // the namespace is `{owner}_{slug}`, and two Orgs may share one slug.
      const byNamespace = new Map(
        servers.map((server) => [hubNamespaceOf(server), server])
      );

      const groupMap = new Map<string, HubToolGroup>();
      for (const tool of tools) {
        const { namespace, local } = splitNamespace(tool.name);
        const server = byNamespace.get(namespace);
        // The hub should not carry a non-enabled server's tools; drop any that
        // slip through (e.g. a stale cache) so direct/disabled are never
        // listed here.
        if (server && server.state !== 'enabled') continue;
        let group = groupMap.get(namespace);
        if (!group) {
          group = { namespace, server, entries: [] };
          groupMap.set(namespace, group);
        }
        group.entries.push({
          key: tool.name,
          namespace,
          server: group.server,
          tool: { ...tool, name: local }
        });
      }
      setGroups([...groupMap.values()]);
      // Only an enabled server was meant to join the hub, so its exclusion is
      // worth a prompt: use the direct path or switch the server to direct.
      setSessionRequired(
        servers.filter(
          (server) => server.state === 'enabled' && server.session_required
        )
      );
    } catch (e) {
      if (requestId !== requestIdRef.current) return;
      setGroups([]);
      setSessionRequired([]);
      setError((e as Error)?.message ?? String(e));
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
        setLoaded(true);
      }
    }
  });

  useEffect(() => {
    if (enabled && !loaded) {
      load();
    }
  }, [enabled, loaded]);

  useEffect(
    () => () => {
      requestIdRef.current += 1;
      void closeDataPlaneSession(HUB_PATH);
    },
    []
  );

  return {
    groups,
    sessionRequired,
    loading,
    loaded,
    error,
    refresh: load
  };
};

export default useHubTools;
