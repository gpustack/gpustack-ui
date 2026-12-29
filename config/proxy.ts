const proxyTableList = [
  'cli',
  'v1',
  'v2',
  'auth',
  'v1-openai',
  'version',
  'proxy',
  'update',
  'grafana',
  // backend-served static assets (e.g. cache-provider catalog icons under
  // /static/catalog_icons); without this the dev server 404s them
  'static',
  // The MCP data plane (/mcp/{owner}/{slug} and the aggregate /mcp-hub) the
  // playground calls through the gateway, so dev testing reaches ext-auth and
  // the mcp-provider plugin the same way an external client does. Both paths
  // are listed: /mcp-hub does not start with /mcp/, so the 'mcp' entry alone
  // would leave hub testing in dev on a 404.
  'mcp',
  'mcp-hub'
];

// @ts-ingore
export default function createProxyTable(target?: string) {
  const proxyTable = proxyTableList.reduce(
    (obj: Record<string, object>, api) => {
      const newTarget = target || 'http://localhost';
      obj[`/${api}`] = {
        target: newTarget,
        changeOrigin: true,
        secure: false,
        ws: true,
        log: 'debug',
        pathRewrite: (pth: string) => pth.replace(`/^/${api}`, `/${api}`),
        headers: {
          origin: newTarget,
          Connection: 'keep-alive'
        }
      };
      return obj;
    },
    {}
  );

  return proxyTable;
}
