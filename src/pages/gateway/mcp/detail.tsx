import { AlertBlockInfo, CopyButton, StatusTag } from '@gpustack/core-ui';
import { useIntl, useNavigate, useSearchParams } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Button, Spin, Tabs } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import PageBreadcrumb from '../../_components/page-breadcrumb';
import {
  discoverMcpTools,
  queryMcpClientConfig,
  queryMcpServerDetail
} from './apis';
import {
  McpClientConfig,
  McpServerItem,
  McpTool,
  McpToolsResult
} from './config/types';

const stateStatus = (state?: string) => {
  switch (state) {
    case 'ready':
      return 'success' as const;
    case 'pending':
      return 'transitioning' as const;
    case 'error':
    case 'unreachable':
      return 'error' as const;
    default:
      return 'inactive' as const;
  }
};

const CodeBlock: React.FC<{ value?: string }> = ({ value }) => (
  <div
    style={{
      position: 'relative',
      padding: 12,
      background: 'var(--ant-color-fill-tertiary)',
      borderRadius: 6
    }}
  >
    <div style={{ position: 'absolute', top: 8, right: 8 }}>
      <CopyButton text={value ?? ''} />
    </div>
    <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
      {value}
    </pre>
  </div>
);

const McpDetail: React.FC = () => {
  const intl = useIntl();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const id = Number(searchParams.get('id'));
  const [detail, setDetail] = useState<McpServerItem | null>(null);
  const [tools, setTools] = useState<McpToolsResult | null>(null);
  const [toolsLoading, setToolsLoading] = useState(false);
  const [clientConfig, setClientConfig] = useState<McpClientConfig | null>(
    null
  );
  const [configTab, setConfigTab] = useState('claude');

  const loadDetail = useMemoizedFn(async () => {
    if (!id) {
      return;
    }
    const [server, config] = await Promise.all([
      queryMcpServerDetail(id),
      queryMcpClientConfig(id).catch(() => null)
    ]);
    setDetail(server);
    if (config) {
      setClientConfig(config);
    }
  });

  const loadTools = useMemoizedFn(async () => {
    if (!id) {
      return;
    }
    setToolsLoading(true);
    try {
      setTools(await discoverMcpTools(id));
    } catch (error) {
      setTools({
        tools: [],
        state: 'unreachable',
        state_message: intl.formatMessage({ id: 'mcp.detail.tools.failed' })
      });
    } finally {
      setToolsLoading(false);
    }
  });

  useEffect(() => {
    loadDetail();
    loadTools();
  }, [id]);

  const breadcrumbItems = [
    {
      title: <a>{intl.formatMessage({ id: 'menu.models.mcpServers' })}</a>,
      onClick: () => navigate(-1)
    },
    {
      title: detail?.name ?? ''
    }
  ];

  const configValue =
    configTab === 'claude'
      ? clientConfig?.claude
      : configTab === 'codex'
        ? clientConfig?.codex
        : clientConfig?.cursor;

  return (
    <div style={{ paddingInline: 24 }}>
      <PageBreadcrumb items={breadcrumbItems} />
      <Spin spinning={!detail}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 20, fontWeight: 600 }}>{detail?.name}</span>
          {detail && (
            <StatusTag
              statusValue={{
                status: stateStatus(detail.state),
                text: intl.formatMessage({
                  id: `mcp.state.${detail.state}`
                })
              }}
            />
          )}
        </div>
        {detail?.state_message && (
          <AlertBlockInfo
            type="danger"
            style={{ marginTop: 12 }}
            message={detail.state_message}
          />
        )}
        <div style={{ marginTop: 16, display: 'grid', gap: 8 }}>
          <div>
            {intl.formatMessage({ id: 'mcp.table.slug' })}: {detail?.slug}
          </div>
          <div>
            {intl.formatMessage({ id: 'mcp.table.endpoint' })}:{' '}
            {detail?.endpoint_url}
          </div>
          <div>
            {intl.formatMessage({ id: 'mcp.table.transport' })}:{' '}
            {detail?.transport}
          </div>
          {detail?.upstream_path && (
            <div>
              {intl.formatMessage({ id: 'mcp.form.upstreamPath' })}:{' '}
              {detail.upstream_path}
            </div>
          )}
          <div>
            {intl.formatMessage({ id: 'mcp.detail.path' })}: {detail?.path}
          </div>
          <div>
            {intl.formatMessage({ id: 'mcp.table.accessPolicy' })}:{' '}
            {detail?.access_policy}
          </div>
          {detail?.last_checked_at && (
            <div>
              {intl.formatMessage({ id: 'mcp.detail.lastChecked' })}:{' '}
              {dayjs(detail.last_checked_at).format('YYYY-MM-DD HH:mm:ss')}
            </div>
          )}
        </div>

        <div style={{ marginTop: 24 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <span style={{ fontSize: 15, fontWeight: 600 }}>
              {intl.formatMessage({ id: 'mcp.detail.tools.title' })}
            </span>
            <Button size="small" loading={toolsLoading} onClick={loadTools}>
              {intl.formatMessage({ id: 'common.button.refresh' })}
            </Button>
          </div>
          {tools?.state_message && (
            <AlertBlockInfo
              type="danger"
              style={{ marginTop: 12 }}
              message={tools.state_message}
            />
          )}
          <Spin spinning={toolsLoading}>
            <div style={{ marginTop: 12, display: 'grid', gap: 8 }}>
              {(tools?.tools ?? []).map((tool: McpTool) => (
                <div
                  key={tool.name}
                  style={{
                    padding: 12,
                    border: '1px solid var(--ant-color-border-secondary)',
                    borderRadius: 6
                  }}
                >
                  <div style={{ fontWeight: 600 }}>{tool.name}</div>
                  {tool.description && (
                    <div style={{ marginTop: 4 }}>{tool.description}</div>
                  )}
                  {tool.inputSchema && (
                    <div style={{ marginTop: 8 }}>
                      <CodeBlock
                        value={JSON.stringify(tool.inputSchema, null, 2)}
                      />
                    </div>
                  )}
                </div>
              ))}
              {!toolsLoading && !tools?.tools?.length && (
                <div style={{ color: 'var(--ant-color-text-secondary)' }}>
                  {intl.formatMessage({ id: 'mcp.detail.tools.empty' })}
                </div>
              )}
            </div>
          </Spin>
        </div>

        <div style={{ marginTop: 24 }}>
          <span style={{ fontSize: 15, fontWeight: 600 }}>
            {intl.formatMessage({ id: 'mcp.detail.clientConfig.title' })}
          </span>
          <div style={{ marginTop: 8 }}>
            {intl.formatMessage({ id: 'mcp.detail.clientConfig.path' })}:{' '}
            {clientConfig?.path ?? detail?.path}
          </div>
          <div style={{ marginTop: 8 }}>
            {intl.formatMessage({
              id: 'mcp.detail.clientConfig.keyPlaceholder'
            })}
          </div>
          <Tabs
            style={{ marginTop: 8 }}
            activeKey={configTab}
            onChange={setConfigTab}
            items={[
              { key: 'claude', label: 'Claude' },
              { key: 'codex', label: 'Codex' },
              { key: 'cursor', label: 'Cursor' }
            ]}
          />
          <CodeBlock value={configValue} />
        </div>
      </Spin>
    </div>
  );
};

export default McpDetail;
