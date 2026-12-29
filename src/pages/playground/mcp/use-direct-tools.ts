import { listToolsViaDataPlane } from '@/pages/gateway/mcp/apis/mcp-data-plane';
import type { McpServerPublic } from '@/pages/gateway/mcp/config/types';
import { useMemoizedFn } from 'ahooks';
import { useRef, useState } from 'react';
import { directPathOf } from './use-direct-servers';
import type { HubToolGroup } from './use-hub-tools';

// Tools of one server (enabled or direct), discovered over its own data-plane
// path exactly as an external client does (the helper handles the
// Mcp-Session-Id the initialize response may return). The group shape matches
// the hub's so the same workbench renders both; tool names stay un-prefixed
// because the direct path addresses the provider alone.
const useDirectTools = () => {
  const [server, setServer] = useState<McpServerPublic | null>(null);
  const [groups, setGroups] = useState<HubToolGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Rapid back-to-back tests must not let a superseded response land.
  const requestIdRef = useRef(0);

  const load = useMemoizedFn(async (target: McpServerPublic) => {
    const requestId = ++requestIdRef.current;
    setServer(target);
    setGroups([]);
    setLoading(true);
    setLoaded(false);
    setError(null);
    try {
      const tools = await listToolsViaDataPlane(directPathOf(target));
      if (requestId !== requestIdRef.current) return;
      setGroups([
        {
          // The direct path addresses the provider alone, so its tools carry
          // no prefix and the bare slug is the group's label.
          namespace: target.slug,
          server: target,
          entries: tools.map((tool) => ({
            key: tool.name,
            namespace: target.slug,
            server: target,
            tool
          }))
        }
      ]);
    } catch (e) {
      if (requestId !== requestIdRef.current) return;
      setGroups([]);
      setError((e as Error)?.message ?? String(e));
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
        setLoaded(true);
      }
    }
  });

  const refresh = useMemoizedFn(() => {
    if (server) {
      load(server);
    }
  });

  // Clearing the provider selection: drop the tool list and invalidate any
  // in-flight discovery so its response cannot land after the reset.
  const reset = useMemoizedFn(() => {
    requestIdRef.current += 1;
    setServer(null);
    setGroups([]);
    setLoading(false);
    setLoaded(false);
    setError(null);
  });

  return { groups, loading, loaded, error, load, refresh, reset };
};

export default useDirectTools;
