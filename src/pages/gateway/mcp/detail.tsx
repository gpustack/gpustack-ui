import {
  AlertBlockInfo,
  CardWrapper,
  CopyButton,
  StatusTag
} from '@gpustack/core-ui';
import { Link, useIntl, useSearchParams } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import type { DescriptionsProps } from 'antd';
import { Button, Collapse, Descriptions, Flex, Spin, Tabs } from 'antd';
import { createStyles } from 'antd-style';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { HeaderLeft } from '../../_components/page-box';
import PageBreadcrumb from '../../_components/page-breadcrumb';
import {
  discoverMcpTools,
  queryMcpClientConfig,
  queryMcpServerDetail
} from './apis';
import { PolicyTextMap, TransportTextMap } from './config/mcp-display';
import {
  McpClientConfig,
  McpServerItem,
  McpTool,
  McpToolsResult
} from './config/types';

const useStyles = createStyles(({ css }) => ({
  // Same treatment as kv-cache's `SubTitle` (itself aligned to core-ui's
  // SectionTitle): detail-page block headings separate large blocks, so only
  // the vertical rhythm is local.
  subTitle: css`
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-medium);
    color: var(--ant-color-text);
    margin-block: 24px 16px;
  `,
  nameLink: css`
    color: var(--ant-color-link);

    &:hover {
      color: var(--ant-color-link-hover);
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  `
}));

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

// Schema JSON is the bulk of a tool card, so it starts folded and scrolls
// once expanded instead of pushing the rest of the page away.
const SCHEMA_MAX_HEIGHT = 360;

const ToolCard: React.FC<{ tool: McpTool; index: number }> = ({
  tool,
  index
}) => {
  const intl = useIntl();
  const [expanded, setExpanded] = useState(false);
  const description = tool.description ?? '';
  // ~3 lines of card text; the toggle only appears when the description
  // actually overflows it.
  const descriptionLong = description.length > 220;

  return (
    <CardWrapper style={{ padding: 0 }}>
      <div style={{ padding: 12 }}>
        <div style={{ fontWeight: 600 }}>{tool.name}</div>
        {description && (
          <div
            style={{
              marginTop: 4,
              display: '-webkit-box',
              WebkitBoxOrient: 'vertical',
              WebkitLineClamp: expanded ? 'unset' : 3,
              overflow: 'hidden',
              whiteSpace: 'pre-wrap',
              color: 'var(--ant-color-text-secondary)',
              fontSize: 13
            }}
          >
            {description}
          </div>
        )}
        {descriptionLong && (
          <Button
            type="link"
            size="small"
            style={{ paddingInline: 0, marginTop: 2 }}
            onClick={() => setExpanded((prev) => !prev)}
          >
            {intl.formatMessage({
              id: expanded ? 'common.button.collapse' : 'common.button.expand'
            })}
          </Button>
        )}
        {tool.inputSchema && (
          <Collapse
            ghost
            size="small"
            style={{ marginTop: 4 }}
            items={[
              {
                key: String(index),
                label: intl.formatMessage({ id: 'mcp.detail.tools.schema' }),
                children: (
                  <div
                    style={{ maxHeight: SCHEMA_MAX_HEIGHT, overflow: 'auto' }}
                  >
                    <CodeBlock
                      value={JSON.stringify(tool.inputSchema, null, 2)}
                    />
                  </div>
                )
              }
            ]}
          />
        )}
      </div>
    </CardWrapper>
  );
};

const McpDetail: React.FC = () => {
  const intl = useIntl();
  const { styles } = useStyles();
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
      title: (
        <Link to="/gateway/mcp">
          {intl.formatMessage({ id: 'menu.gateway.mcp' })}
        </Link>
      )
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

  const copyValue = (value?: string) =>
    value ? (
      <Flex align="center" gap={4} style={{ minWidth: 0 }}>
        <span
          title={value}
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}
        >
          {value}
        </span>
        <CopyButton text={value} />
      </Flex>
    ) : (
      '-'
    );

  // The path alone is not what a user pastes into a client; what they copy
  // is the address reachable from where they are, so show and copy the full
  // URL built on the origin the UI itself was loaded from (the gateway in
  // production).
  const publicUrl = detail?.path
    ? `${window.location.origin}${detail.path}`
    : undefined;

  const infoItems: DescriptionsProps['items'] = [
    {
      key: 'path',
      label: intl.formatMessage({ id: 'mcp.detail.path' }),
      children: copyValue(publicUrl),
      span: 2
    },
    {
      key: 'endpoint',
      label: intl.formatMessage({ id: 'mcp.table.endpoint' }),
      children: copyValue(detail?.endpoint_url)
    },
    {
      key: 'slug',
      label: intl.formatMessage({ id: 'mcp.table.slug' }),
      children: detail?.slug || '-'
    },
    {
      key: 'transport',
      label: intl.formatMessage({ id: 'mcp.table.transport' }),
      children: detail
        ? intl.formatMessage({
            id: TransportTextMap[detail.transport] ?? detail.transport
          })
        : '-'
    },
    {
      key: 'access_policy',
      label: intl.formatMessage({ id: 'mcp.table.accessPolicy' }),
      children: detail
        ? intl.formatMessage({
            id: PolicyTextMap[detail.access_policy] ?? detail.access_policy
          })
        : '-'
    },
    ...(detail?.upstream_path
      ? [
          {
            key: 'upstream_path',
            label: intl.formatMessage({ id: 'mcp.form.upstreamPath' }),
            children: detail.upstream_path
          }
        ]
      : []),
    ...(detail?.last_checked_at
      ? [
          {
            key: 'last_checked_at',
            label: intl.formatMessage({ id: 'mcp.detail.lastChecked' }),
            children: dayjs(detail.last_checked_at).format(
              'YYYY-MM-DD HH:mm:ss'
            )
          }
        ]
      : [])
  ];

  return (
    <>
      <HeaderLeft>
        <PageBreadcrumb items={breadcrumbItems} />
      </HeaderLeft>
      <Spin spinning={!detail}>
        {detail?.state_message && (
          <AlertBlockInfo type="danger" message={detail.state_message} />
        )}
        <CardWrapper style={{ padding: 0 }}>
          <div style={{ padding: '4px 16px 16px' }}>
            <Descriptions
              column={2}
              title={
                <Flex align="center" gap={8}>
                  <span style={{ fontSize: 20, fontWeight: 600 }}>
                    {detail?.name}
                  </span>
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
                </Flex>
              }
              items={infoItems}
            />
          </div>
        </CardWrapper>

        <Flex
          align="center"
          justify="space-between"
          className={styles.subTitle}
        >
          <span>{intl.formatMessage({ id: 'mcp.detail.tools.title' })}</span>
          <Button size="small" loading={toolsLoading} onClick={loadTools}>
            {intl.formatMessage({ id: 'common.button.refresh' })}
          </Button>
        </Flex>
        {tools?.state_message && (
          <AlertBlockInfo
            type="danger"
            style={{ marginBottom: 12 }}
            message={tools.state_message}
          />
        )}
        <Spin spinning={toolsLoading}>
          <div style={{ display: 'grid', gap: 8 }}>
            {(tools?.tools ?? []).map((tool: McpTool, index: number) => (
              <ToolCard key={tool.name} tool={tool} index={index} />
            ))}
            {!toolsLoading && !tools?.tools?.length && (
              <div style={{ color: 'var(--ant-color-text-secondary)' }}>
                {intl.formatMessage({ id: 'mcp.detail.tools.empty' })}
              </div>
            )}
          </div>
        </Spin>

        <div className={styles.subTitle}>
          {intl.formatMessage({ id: 'mcp.detail.clientConfig.title' })}
        </div>
        <CardWrapper>
          <Flex align="center" gap={4} style={{ marginBottom: 8 }}>
            <span>
              {intl.formatMessage({ id: 'mcp.detail.clientConfig.path' })}:{' '}
              {publicUrl ?? clientConfig?.path ?? detail?.path}
            </span>
            {publicUrl && <CopyButton text={publicUrl} />}
          </Flex>
          <div style={{ marginBottom: 8 }}>
            {intl.formatMessage({
              id: 'mcp.detail.clientConfig.keyPlaceholder'
            })}
          </div>
          <Tabs
            activeKey={configTab}
            onChange={setConfigTab}
            items={[
              { key: 'claude', label: 'Claude' },
              { key: 'codex', label: 'Codex' },
              { key: 'cursor', label: 'Cursor' }
            ]}
          />
          <CodeBlock value={configValue} />
        </CardWrapper>
      </Spin>
    </>
  );
};

export default McpDetail;
