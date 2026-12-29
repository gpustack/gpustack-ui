import { BulbOutlined } from '@ant-design/icons';
import {
  AlertBlockInfo,
  CommandViewer,
  CopyButton,
  ScrollerModal
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Button, Flex, Segmented, Spin } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { queryMcpClientConfig } from '../apis';
import {
  MCP_API_KEY_PLACEHOLDER,
  MCP_HUB_PATH,
  directPathOf,
  getMcpPublicUrl
} from '../config/mcp-display';
import type {
  McpAccessPolicy,
  McpClientConfig,
  McpServerPublic
} from '../config/types';

type ClientKey = 'claude' | 'codex' | 'cursor';
type CallKey = 'curl' | 'python';

// Per-client onboarding: one line on what the option is for, then the exact
// steps to paste the config into that client. Members using the consumer
// pages may never have configured an MCP client before, and each one hides
// its config entry point in a different place.
const clientSetupSteps: Record<ClientKey, string[]> = {
  claude: [
    'mcp.clientConfig.modal.steps.claude.1',
    'mcp.clientConfig.modal.steps.claude.2'
  ],
  codex: ['mcp.clientConfig.modal.steps.codex.1'],
  cursor: [
    'mcp.clientConfig.modal.steps.cursor.1',
    'mcp.clientConfig.modal.steps.cursor.2',
    'mcp.clientConfig.modal.steps.cursor.3'
  ]
};

const clientIntro: Record<ClientKey, string> = {
  claude: 'mcp.clientConfig.modal.intro.claude',
  codex: 'mcp.clientConfig.modal.intro.codex',
  cursor: 'mcp.clientConfig.modal.intro.cursor'
};

const langByClient: Record<ClientKey, string> = {
  claude: 'json',
  codex: 'plaintext',
  cursor: 'json'
};

// A public server carries no key. The endpoint may still echo the generic
// placeholder, so remove it from the ready-to-paste configs as well.
type JsonServerEntry = {
  headers?: Record<string, unknown>;
  http_headers?: Record<string, unknown>;
};

const stripJsonAuthorization = (value: string) => {
  try {
    const parsed = JSON.parse(value);
    const servers = parsed?.mcpServers;
    if (servers && typeof servers === 'object') {
      Object.values(servers as Record<string, JsonServerEntry>).forEach(
        (server) => {
          if (server?.headers && typeof server.headers === 'object') {
            delete server.headers.Authorization;
            if (Object.keys(server.headers).length === 0) {
              delete server.headers;
            }
          }
          if (server?.http_headers && typeof server.http_headers === 'object') {
            delete server.http_headers.Authorization;
            if (Object.keys(server.http_headers).length === 0) {
              delete server.http_headers;
            }
          }
        }
      );
    }
    return JSON.stringify(parsed, null, 2);
  } catch {
    return value;
  }
};

const stripCodexAuthorization = (value: string) =>
  value.replace(/^http_headers\s*=.*\r?\n?/m, '');

const withoutAuthorization = (config: McpClientConfig): McpClientConfig => ({
  ...config,
  claude: stripJsonAuthorization(config.claude),
  codex: stripCodexAuthorization(config.codex),
  cursor: stripJsonAuthorization(config.cursor)
});

// Argument skeleton from the tool's inputSchema: required fields only, each
// seeded with a type-appropriate placeholder so the example is runnable after
// filling in real values.
const argsSkeleton = (schema?: Record<string, any>) => {
  const properties = schema?.properties ?? {};
  const required: string[] = schema?.required ?? [];
  const out: Record<string, unknown> = {};
  required.forEach((name) => {
    const raw = properties[name]?.type;
    const types = Array.isArray(raw) ? raw : [raw];
    if (types.includes('string')) out[name] = '...';
    else if (types.includes('number') || types.includes('integer'))
      out[name] = 0;
    else if (types.includes('boolean')) out[name] = false;
    else if (types.includes('array')) out[name] = [];
    else out[name] = {};
  });
  return out;
};

// Python literals differ from JSON for booleans and null.
const pyValue = (value: unknown): string => {
  if (value === null) return 'None';
  if (typeof value === 'boolean') return value ? 'True' : 'False';
  if (typeof value === 'number') return String(value);
  if (typeof value === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(pyValue).join(', ')}]`;
  return `{${Object.entries(value as Record<string, unknown>)
    .map(([key, item]) => `${JSON.stringify(key)}: ${pyValue(item)}`)
    .join(', ')}}`;
};

const initializeBody = (clientName: string) => ({
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: {
    protocolVersion: '2025-03-26',
    capabilities: {},
    clientInfo: { name: clientName, version: '1.0' }
  }
});

const callBody = (toolName: string, args: Record<string, unknown>) => ({
  jsonrpc: '2.0',
  id: 2,
  method: 'tools/call',
  params: { name: toolName, arguments: args }
});

// The data-plane invocation path: JSON-RPC over the same endpoint the clients
// connect to, never the control-plane REST route. `placeholder` is omitted
// for a public server, whose examples carry no Authorization header at all.
const buildCallCurl = (
  url: string,
  placeholder: string | undefined,
  toolName: string,
  args: Record<string, unknown>,
  step1: string,
  step2: string
) => {
  const headers = [
    `-H 'Content-Type: application/json'`,
    `-H 'Accept: application/json, text/event-stream'`,
    ...(placeholder ? [`-H 'Authorization: Bearer ${placeholder}'`] : [])
  ];
  return [
    `# ${step1}`,
    `curl -i -X POST '${url}' \\`,
    `  ${headers.join(' \\\n  ')} \\`,
    `  -d '${JSON.stringify(initializeBody('curl'))}'`,
    '',
    `# ${step2}`,
    `curl -X POST '${url}' \\`,
    `  ${headers.join(' \\\n  ')} \\`,
    `  -H 'Mcp-Session-Id: SESSION_ID' \\`,
    `  -d '${JSON.stringify(callBody(toolName, args))}'`
  ].join('\n');
};

const buildCallPython = (
  url: string,
  placeholder: string | undefined,
  toolName: string,
  args: Record<string, unknown>,
  step1: string,
  step2: string
) =>
  [
    'import requests',
    '',
    `URL = "${url}"`,
    'HEADERS = {',
    ...(placeholder ? [`    "Authorization": "Bearer ${placeholder}",`] : []),
    '    "Content-Type": "application/json",',
    '    "Accept": "application/json, text/event-stream",',
    '}',
    '',
    `# ${step1}`,
    'resp = requests.post(URL, headers=HEADERS, json={',
    `    ${pyValue(initializeBody('python')).slice(1, -1)}`,
    '})',
    'session = resp.headers.get("Mcp-Session-Id")',
    'if session:',
    '    HEADERS["Mcp-Session-Id"] = session',
    '',
    `# ${step2}`,
    'resp = requests.post(URL, headers=HEADERS, json={',
    `    ${pyValue(callBody(toolName, args)).slice(1, -1)}`,
    '})',
    '# The response may be JSON or an SSE stream; print it raw.',
    'print(resp.text)'
  ].join('\n');

// Endpoint config built client-side: the same shapes the backend emits for a
// single provider, pointed at a gateway path. Used for the aggregate hub and
// for a direct server's own path — neither needs a control-plane fetch. The
// key placeholder stays in; the caller strips it for a public server.
const buildEndpointConfig = (
  url: string,
  path: string,
  name: string
): McpClientConfig => {
  const key = MCP_API_KEY_PLACEHOLDER;
  const headers = { Authorization: `Bearer ${key}` };
  return {
    path,
    api_key_placeholder: key,
    claude: JSON.stringify(
      { mcpServers: { [name]: { type: 'http', url, headers } } },
      null,
      2
    ),
    codex: `[mcp_servers.${name}]\nurl = "${url}"\nhttp_headers = { Authorization = "Bearer ${key}" }\n`,
    cursor: JSON.stringify(
      { mcpServers: { [name]: { url, headers } } },
      null,
      2
    )
  };
};

interface McpClientConfigModalProps {
  open: boolean;
  id?: number;
  // Origin-qualified URL to display and copy. Falls back to the path in the
  // client-config response when the caller has not resolved one yet.
  path?: string;
  accessPolicy?: McpAccessPolicy;
  // Hub mode: show the aggregate /mcp-hub endpoint instead of one provider's
  // direct path. No server id is needed and nothing is fetched.
  hub?: boolean;
  // Direct mode: one server's own data-plane path, built client-side from
  // the member-facing projection. Nothing is fetched; pass accessPolicy so
  // a public server's config drops the key placeholder.
  server?: McpServerPublic;
  // The tool the caller is looking at, used to prefill the invocation
  // examples.
  tool?: { name: string; inputSchema?: Record<string, any> };
  // Hub mode: the tool's namespaced name exactly as the hub's tools/list
  // spelled it (`{owner}_{slug}___{tool}` outside the default Org). Used
  // verbatim in the call example, never reassembled from a slug.
  hubToolName?: string;
  onCancel: () => void;
}

const McpClientConfigModal: React.FC<McpClientConfigModalProps> = ({
  open,
  id,
  path,
  accessPolicy,
  hub,
  server,
  tool,
  hubToolName,
  onCancel
}) => {
  const intl = useIntl();
  const [config, setConfig] = useState<McpClientConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [client, setClient] = useState<ClientKey>('claude');
  const [mode, setMode] = useState<'connect' | 'call'>('connect');
  const [callClient, setCallClient] = useState<CallKey>('curl');
  // Rotated per load so a slow answer for a previous server cannot land on
  // the current one when the modal is reused for another row.
  const sessionRef = useRef(0);

  const loadConfig = useMemoizedFn(async () => {
    if (!id || hub || server) {
      return;
    }
    const session = ++sessionRef.current;
    setLoading(true);
    setFailed(false);
    try {
      const result = await queryMcpClientConfig(id);
      if (session !== sessionRef.current) return;
      setConfig(result);
    } catch {
      // The request layer already showed the error toast; the modal keeps an
      // inline state so the user can retry without closing it.
      if (session !== sessionRef.current) return;
      setConfig(null);
      setFailed(true);
    } finally {
      if (session === sessionRef.current) {
        setLoading(false);
      }
    }
  });

  const hasServer = Boolean(server);
  const serverId = server?.id;
  const serverPath = server?.path;
  const serverSlug = server?.slug;

  useEffect(() => {
    if (!open) {
      sessionRef.current += 1;
      return;
    }
    setClient('claude');
    setMode('connect');
    setCallClient('curl');
    setConfig(null);
    if (hub || hasServer || !id) {
      sessionRef.current += 1;
      setLoading(false);
      setFailed(false);
      return;
    }
    loadConfig();
  }, [open, id, hub, hasServer, serverId, serverPath, serverSlug]);

  const hubUrl = `${window.location.origin}${MCP_HUB_PATH}`;
  const directPath = server ? directPathOf(server) : undefined;
  const directUrl = directPath
    ? `${window.location.origin}${directPath}`
    : undefined;
  const isPublic = hub ? false : accessPolicy === 'public';
  // The config to show: built client-side for the hub, a direct server, or
  // the path-only fallback (none need a control-plane fetch), else the
  // fetched one.
  let baseConfig: McpClientConfig | null;
  if (hub) {
    baseConfig = buildEndpointConfig(hubUrl, MCP_HUB_PATH, 'gpustack');
  } else if (server && directUrl && directPath) {
    baseConfig = buildEndpointConfig(directUrl, directPath, server.slug);
  } else if (!id && path) {
    baseConfig = buildEndpointConfig(path, path, 'gpustack');
  } else {
    baseConfig = config;
  }
  const effectiveConfig: McpClientConfig | null =
    baseConfig && isPublic ? withoutAuthorization(baseConfig) : baseConfig;
  const serviceUrl = hub
    ? hubUrl
    : (directUrl ?? path ?? getMcpPublicUrl(config?.path));
  const placeholder = config?.api_key_placeholder ?? MCP_API_KEY_PLACEHOLDER;
  const callToolName = hub
    ? (hubToolName ?? 'TOOL_NAME')
    : (tool?.name ?? 'TOOL_NAME');
  const callArgs = argsSkeleton(tool?.inputSchema);
  const step1 = intl.formatMessage({ id: 'mcp.clientConfig.modal.call.step1' });
  const step2 = intl.formatMessage({ id: 'mcp.clientConfig.modal.call.step2' });

  // The shown snippet: the invocation example in call mode (one builder per
  // language), the selected client's config in connect mode. A public
  // server's example carries no Authorization header, like its connect
  // config.
  let code: string;
  if (mode === 'call') {
    const builder = callClient === 'python' ? buildCallPython : buildCallCurl;
    code = builder(
      serviceUrl ?? '',
      isPublic ? undefined : placeholder,
      callToolName,
      callArgs,
      step1,
      step2
    );
  } else {
    const configByClient: Record<ClientKey, string | undefined> = {
      claude: effectiveConfig?.claude,
      codex: effectiveConfig?.codex,
      cursor: effectiveConfig?.cursor
    };
    code = configByClient[client] ?? '';
  }

  // The editor language follows the same two axes.
  const langByCall: Record<CallKey, string> = {
    curl: 'shell',
    python: 'python'
  };
  const lang = mode === 'call' ? langByCall[callClient] : langByClient[client];

  const clientOptions = [
    { label: 'Claude', value: 'claude' },
    { label: 'Codex', value: 'codex' },
    { label: 'Cursor', value: 'cursor' }
  ];
  const callOptions = [
    { label: 'cURL', value: 'curl' },
    { label: 'Python', value: 'python' }
  ];

  return (
    <ScrollerModal
      title={intl.formatMessage({ id: 'mcp.clientConfig.modal.title' })}
      open={open}
      centered
      onCancel={onCancel}
      destroyOnHidden
      closeIcon
      mask={{ closable: false }}
      keyboard={false}
      width={600}
      footer={null}
    >
      <Spin spinning={loading}>
        {failed ? (
          <AlertBlockInfo
            type="danger"
            message={
              <Flex align="center" justify="space-between" gap={12}>
                <span>
                  {intl.formatMessage({
                    id: 'mcp.detail.clientConfig.failed'
                  })}
                </span>
                <Button
                  type="link"
                  size="small"
                  loading={loading}
                  onClick={loadConfig}
                >
                  {intl.formatMessage({ id: 'common.button.retry' })}
                </Button>
              </Flex>
            }
          />
        ) : (
          <>
            {isPublic ? (
              <div style={{ marginBottom: 8 }}>
                {intl.formatMessage({
                  id: 'mcp.clientConfig.modal.publicInfo'
                })}
              </div>
            ) : (
              <>
                <div style={{ marginBottom: 8 }}>
                  {intl.formatMessage({
                    id: hub
                      ? 'mcp.clientConfig.modal.hubInfo'
                      : 'mcp.clientConfig.modal.info'
                  })}
                </div>
                <div
                  style={{
                    marginBottom: 8,
                    color: 'var(--ant-color-text-secondary)'
                  }}
                >
                  {intl.formatMessage({
                    id: 'mcp.clientConfig.modal.upstreamNote'
                  })}
                </div>
              </>
            )}
            <Segmented
              size="small"
              style={{ marginBottom: 8 }}
              value={mode}
              onChange={(value) => setMode(value as 'connect' | 'call')}
              options={[
                {
                  value: 'connect',
                  label: intl.formatMessage({
                    id: 'mcp.clientConfig.modal.mode.connect'
                  })
                },
                {
                  value: 'call',
                  label: intl.formatMessage({
                    id: 'mcp.clientConfig.modal.mode.call'
                  })
                }
              ]}
            />
            {mode === 'connect' ? (
              <>
                <div style={{ marginBottom: 8 }}>
                  {intl.formatMessage({ id: clientIntro[client] })}
                </div>
                <ol
                  style={{
                    margin: '0 0 8px',
                    paddingInlineStart: 20,
                    color: 'var(--ant-color-text-secondary)'
                  }}
                >
                  {clientSetupSteps[client].map((stepId) => (
                    <li key={stepId} style={{ marginBottom: 2 }}>
                      {intl.formatMessage({ id: stepId })}
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <div style={{ marginBottom: 8 }}>
                {intl.formatMessage({
                  id: 'mcp.clientConfig.modal.call.intro'
                })}
              </div>
            )}
            <Flex align="center" gap={4} style={{ marginBottom: 8 }}>
              <span>
                {intl.formatMessage({ id: 'mcp.detail.clientConfig.path' })}:{' '}
                {serviceUrl ?? '-'}
              </span>
              {serviceUrl && <CopyButton text={serviceUrl} />}
            </Flex>
            <CommandViewer
              key={mode}
              code={code}
              copyText={code}
              options={mode === 'call' ? callOptions : clientOptions}
              defaultValue={mode === 'call' ? callClient : client}
              lang={lang}
              onChange={(value) => {
                if (mode === 'call') {
                  setCallClient(value as CallKey);
                } else {
                  setClient(value as ClientKey);
                }
              }}
            />
            {mode === 'call' && (
              <div
                style={{
                  marginTop: 8,
                  color: 'var(--ant-color-text-secondary)'
                }}
              >
                {intl.formatMessage({ id: 'mcp.clientConfig.modal.call.tip' })}
              </div>
            )}
            {!isPublic && (
              <Flex align="baseline" style={{ marginTop: 8 }}>
                <BulbOutlined className="m-r-8" />
                <span>
                  {intl.formatMessage(
                    { id: 'playground.viewcode.tips' },
                    {
                      here: (
                        <Button
                          type="link"
                          size="small"
                          href="#/access-control/api-keys"
                          target="_blank"
                          style={{ paddingInline: 2 }}
                        >
                          <span>
                            {' '}
                            {intl.formatMessage({
                              id: 'playground.viewcode.here'
                            })}
                          </span>
                        </Button>
                      )
                    }
                  )}
                </span>
              </Flex>
            )}
          </>
        )}
      </Spin>
    </ScrollerModal>
  );
};

export default McpClientConfigModal;
