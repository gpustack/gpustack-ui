import { queryAllMyMcpServers } from '@/pages/gateway/mcp/apis';
import type { McpServerPublic } from '@/pages/gateway/mcp/config/types';
import { useMemoizedFn } from 'ahooks';
import { useEffect, useState } from 'react';

// The server's own data-plane path lives with the other MCP route constants
// so the client-config modal, the playground and the detail page share one
// definition; re-exported here for the hooks that already import it from
// this module.
export { directPathOf } from '@/pages/gateway/mcp/config/mcp-display';

// The direct-services tab's source: every server the member-facing list
// returns that is callable on its own path — `enabled` (also aggregated in
// the hub) and `direct` (own path only) alike. Both states serve the provider
// route with the same auth chain, so the tab lists both and badges the mode.
const useDirectServers = () => {
  const [servers, setServers] = useState<McpServerPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useMemoizedFn(async () => {
    setLoading(true);
    setError(null);
    try {
      const all = await queryAllMyMcpServers();
      setServers(
        all.filter(
          (server) => server.state === 'enabled' || server.state === 'direct'
        )
      );
    } catch (e) {
      setServers([]);
      setError((e as Error)?.message ?? String(e));
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  });

  useEffect(() => {
    load();
  }, []);

  return { servers, loading, loaded, error, refresh: load };
};

export default useDirectServers;
