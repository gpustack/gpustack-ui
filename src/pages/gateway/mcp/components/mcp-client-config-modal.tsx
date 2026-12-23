import { BulbOutlined } from '@ant-design/icons';
import { AlertBlockInfo, CommandViewer, CopyButton } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Button, Flex, Modal, Spin } from 'antd';
import { useEffect, useState } from 'react';
import { queryMcpClientConfig } from '../apis';
import { getMcpPublicUrl } from '../config/mcp-display';
import type { McpAccessPolicy, McpClientConfig } from '../config/types';

type ClientKey = 'claude' | 'codex' | 'cursor' | 'curl';

const langByClient: Record<ClientKey, string> = {
  claude: 'json',
  codex: 'plaintext',
  cursor: 'json',
  curl: 'shell'
};

// A public server carries no key. The endpoint may still echo the generic
// placeholder, so remove it from the ready-to-paste configs as well.
const stripJsonAuthorization = (value: string) => {
  try {
    const parsed = JSON.parse(value);
    const servers = parsed?.mcpServers;
    if (servers && typeof servers === 'object') {
      Object.values(servers).forEach((server: any) => {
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
      });
    }
    return JSON.stringify(parsed, null, 2);
  } catch (error) {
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

const buildCurlConfig = (
  url: string,
  placeholder: string,
  includeAuth: boolean
) => {
  const body = JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2025-03-26',
      capabilities: {},
      clientInfo: { name: 'curl', version: '1.0' }
    }
  });
  const headers = [
    `-H 'Content-Type: application/json'`,
    `-H 'Accept: application/json, text/event-stream'`,
    ...(includeAuth ? [`-H 'Authorization: Bearer ${placeholder}'`] : [])
  ];
  return `curl -X POST '${url}' \\\n  ${headers.join(' \\\n  ')} \\\n  -d '${body}'`;
};

interface McpClientConfigModalProps {
  open: boolean;
  id?: number;
  // Origin-qualified URL to display and copy. Falls back to the path in the
  // client-config response when the caller has not resolved one yet.
  path?: string;
  accessPolicy?: McpAccessPolicy;
  onCancel: () => void;
}

const McpClientConfigModal: React.FC<McpClientConfigModalProps> = ({
  open,
  id,
  path,
  accessPolicy,
  onCancel
}) => {
  const intl = useIntl();
  const [config, setConfig] = useState<McpClientConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [client, setClient] = useState<ClientKey>('claude');

  const loadConfig = useMemoizedFn(async () => {
    if (!id) {
      return;
    }
    setLoading(true);
    setFailed(false);
    try {
      setConfig(await queryMcpClientConfig(id));
    } catch (error) {
      // The request layer already showed the error toast; the modal keeps an
      // inline state so the user can retry without closing it.
      setConfig(null);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  });

  useEffect(() => {
    if (!open || !id) {
      return;
    }
    setClient('claude');
    setConfig(null);
    loadConfig();
  }, [open, id]);

  const isPublic = accessPolicy === 'public';
  const effectiveConfig = config
    ? isPublic
      ? withoutAuthorization(config)
      : config
    : null;
  const serviceUrl = path ?? getMcpPublicUrl(config?.path);
  const placeholder = config?.api_key_placeholder ?? 'YOUR_GPUSTACK_API_KEY';
  const code =
    client === 'curl'
      ? buildCurlConfig(serviceUrl ?? '', placeholder, !isPublic)
      : client === 'codex'
        ? (effectiveConfig?.codex ?? '')
        : client === 'cursor'
          ? (effectiveConfig?.cursor ?? '')
          : (effectiveConfig?.claude ?? '');

  const clientOptions = [
    { label: 'Claude', value: 'claude' },
    { label: 'Codex', value: 'codex' },
    { label: 'Cursor', value: 'cursor' },
    {
      label: intl.formatMessage({ id: 'mcp.clientConfig.modal.curl' }),
      value: 'curl'
    }
  ];

  return (
    <Modal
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
                  {intl.formatMessage({ id: 'mcp.clientConfig.modal.info' })}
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
            <Flex align="center" gap={4} style={{ marginBottom: 8 }}>
              <span>
                {intl.formatMessage({ id: 'mcp.detail.clientConfig.path' })}:{' '}
                {serviceUrl ?? '-'}
              </span>
              {serviceUrl && <CopyButton text={serviceUrl} />}
            </Flex>
            <CommandViewer
              code={code}
              copyText={code}
              options={clientOptions}
              defaultValue="claude"
              lang={langByClient[client]}
              onChange={(value) => setClient(value as ClientKey)}
            />
            {!isPublic && (
              <div
                style={{
                  marginTop: 8,
                  display: 'flex',
                  alignItems: 'baseline'
                }}
              >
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
              </div>
            )}
          </>
        )}
      </Spin>
    </Modal>
  );
};

export default McpClientConfigModal;
