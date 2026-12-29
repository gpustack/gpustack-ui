import {
  closeDataPlaneSession,
  listToolsViaDataPlane
} from '@/pages/gateway/mcp/apis/mcp-data-plane';
import type { McpServerPublic } from '@/pages/gateway/mcp/config/types';
import { useMemoizedFn } from 'ahooks';
import { useEffect, useRef, useState } from 'react';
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
  // Path whose session this hook currently owns, so switching servers,
  // refreshing, clearing the selection, or unmounting terminates it cleanly.
  const activePathRef = useRef<string | null>(null);

  const load = useMemoizedFn(async (target: McpServerPublic) => {
    const requestId = ++requestIdRef.current;
    const prevPath = activePathRef.current;
    const nextPath = directPathOf(target);
    activePathRef.current = nextPath;
    setServer(target);
    setGroups([]);
    setLoading(true);
    setLoaded(false);
    setError(null);
    try {
      if (prevPath === nextPath) {
        // Refreshing the same server: close its previous session before
        // opening a replacement so session-capped upstreams do not reject it.
        await closeDataPlaneSession(prevPath);
        if (requestId !== requestIdRef.current) return;
      } else if (prevPath) {
        // Switching servers: terminate the previous server's session in the
        // background so the newly selected server starts immediately.
        void closeDataPlaneSession(prevPath);
      }
      const tools = await listToolsViaDataPlane(nextPath);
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

  // Clearing the provider selection: drop the tool list, terminate any held
  // session and invalidate any in-flight discovery so its response cannot
  // land after the reset.
  const reset = useMemoizedFn(() => {
    requestIdRef.current += 1;
    if (activePathRef.current) {
      void closeDataPlaneSession(activePathRef.current);
      activePathRef.current = null;
    }
    setServer(null);
    setGroups([]);
    setLoading(false);
    setLoaded(false);
    setError(null);
  });

  useEffect(
    () => () => {
      requestIdRef.current += 1;
      if (activePathRef.current) {
        void closeDataPlaneSession(activePathRef.current);
        activePathRef.current = null;
      }
    },
    []
  );

  return { groups, loading, loaded, error, load, refresh, reset };
};

export default useDirectTools;
