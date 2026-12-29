import ToolbarConfigProvider from '@/components/toolbar-config-provider';
import { PageAction } from '@/config';
import AccessControlModal from '@/pages/llmodels/components/access-control-modal';
import { SyncOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Alert, Button, Flex, Input, Spin, Switch, Table, Tooltip } from 'antd';
import { createStyles } from 'antd-style';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  patchMcpTool,
  queryAllMcpServerTools,
  queryMcpToolAccess,
  updateMcpToolAccess
} from '../apis';
import type {
  McpAccessPolicy,
  McpPrincipalAccess,
  McpTool,
  McpToolItem
} from '../config/types';
import McpCodeBlock from './mcp-code-block';
import { McpToolPolicyCell } from './mcp-policy-text';
import McpToolSyncModal from './mcp-tool-sync-modal';
import McpToolTestDrawer from './mcp-tool-test-drawer';

// The shared thin scrollbar for the schema panel's overflow region.
import '../style/mcp.less';

const useStyles = createStyles(({ css }) => ({
  subTitle: css`
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-medium);
    color: var(--ant-color-text);
    margin-block: 24px 16px;
  `,
  toolName: css`
    font-family: var(--ant-font-family-code);
    font-weight: var(--font-weight-medium);
    white-space: nowrap;
  `
}));

const SCHEMA_MAX_HEIGHT = 360;
const INHERIT = 'inherit';

const twoLineClamp = {
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical' as const,
  WebkitLineClamp: 2,
  overflow: 'hidden',
  whiteSpace: 'pre-wrap' as const,
  color: 'var(--ant-color-text-secondary)'
};

// Schema JSON is the bulk of an expanded row, so it scrolls instead of
// pushing the rest of the page away.
const ToolSchemaPanel: React.FC<{ schema?: Record<string, any> }> = ({
  schema
}) => (
  <div
    className="mcp-thin-scroll"
    style={{ maxHeight: SCHEMA_MAX_HEIGHT, overflow: 'auto' }}
  >
    <McpCodeBlock value={JSON.stringify(schema, null, 2)} />
  </div>
);

// A stable reference for antd's expandedRowRender: an inline arrow would be a
// new function every render and remount every expanded row.
const renderSchema = (tool: McpToolItem) => (
  <ToolSchemaPanel schema={tool.input_schema} />
);

interface McpToolsGovernanceProps {
  id: number;
  // The provider's policy, shown as the inherited baseline for each tool.
  accessPolicy: McpAccessPolicy;
  // A delegated server (the built-in helper) authorizes each caller itself:
  // its catalog is platform-seeded and read-only here — no sync, no enable
  // toggles, no policy editing. Browsing, searching and testing stay.
  readOnly?: boolean;
  // A sync changed the server's observed status too, not just the rows: the
  // page reloads its own data when this fires.
  onSyncApplied?: () => void;
}

// The admin detail page's governed catalog: enable toggles, a policy override
// (or inherit), per-tool grants, a test panel and the sync diff flow. In
// read-only mode it degrades to the plain catalog with the test panel.
const McpToolsGovernance: React.FC<McpToolsGovernanceProps> = ({
  id,
  accessPolicy,
  readOnly,
  onSyncApplied
}) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const [tools, setTools] = useState<McpToolItem[]>([]);
  const [loading, setLoading] = useState(true);
  // Tracked apart from the rows: a failed load must not read as "no
  // governed tools yet, click Sync".
  const [failed, setFailed] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [syncOpen, setSyncOpen] = useState(false);
  const [testing, setTesting] = useState<McpTool | null>(null);
  const [accessTool, setAccessTool] = useState<McpToolItem | null>(null);
  // Rows with a PATCH in flight: the switch shows a spinner and a second
  // toggle on the same row is ignored until the first one settles.
  const [patchingIds, setPatchingIds] = useState<Set<number>>(new Set());
  // Rotated per load so a slow answer for a previous id cannot land on the
  // current one.
  const sessionRef = useRef(0);

  const loadTools = useMemoizedFn(async () => {
    const session = ++sessionRef.current;
    setLoading(true);
    setFailed(false);
    try {
      const items = await queryAllMcpServerTools(id);
      if (session !== sessionRef.current) return;
      setTools(items);
    } catch {
      // The request layer already toasted; keep the rows and show a retry.
      if (session !== sessionRef.current) return;
      setFailed(true);
    } finally {
      if (session === sessionRef.current) {
        setLoading(false);
      }
    }
  });

  useEffect(() => {
    loadTools();
  }, [id]);

  // The switch is controlled by the row, so it only flips once the server
  // confirms; a failed PATCH keeps the old value on screen. The rejection is
  // swallowed here because the request layer already toasted it.
  const patch = useMemoizedFn(
    async (
      tool: McpToolItem,
      data: Parameters<typeof patchMcpTool>[0]['data']
    ) => {
      if (patchingIds.has(tool.id)) {
        return;
      }
      setPatchingIds((prev) => new Set(prev).add(tool.id));
      try {
        const updated = await patchMcpTool({ id: tool.id, data });
        setTools((prev) =>
          prev.map((row) => (row.id === tool.id ? { ...row, ...updated } : row))
        );
      } catch {
        // Left as it was; nothing to revert.
      } finally {
        setPatchingIds((prev) => {
          const next = new Set(prev);
          next.delete(tool.id);
          return next;
        });
      }
    }
  );

  const filteredTools = useMemo(() => {
    const value = keyword.trim().toLowerCase();
    if (!value) {
      return tools;
    }
    return tools.filter(
      (tool) =>
        tool.name.toLowerCase().includes(value) ||
        (tool.description ?? '').toLowerCase().includes(value)
    );
  }, [tools, keyword]);

  const columns: ColumnsType<McpToolItem> = [
    {
      title: intl.formatMessage({ id: 'mcp.detail.tools.name' }),
      dataIndex: 'name',
      width: 240,
      render: (name: string, tool) => (
        <Flex vertical gap={2}>
          <span className={styles.toolName}>{name}</span>
          {tool.display_name && (
            <span
              style={{ fontSize: 12, color: 'var(--ant-color-text-secondary)' }}
            >
              {tool.display_name}
            </span>
          )}
        </Flex>
      )
    },
    {
      title: intl.formatMessage({ id: 'mcp.detail.tools.description' }),
      dataIndex: 'description',
      render: (description: string) => (
        <div style={twoLineClamp} title={description}>
          {description || '-'}
        </div>
      )
    },
    // A delegated server's rows are platform-seeded: no enable toggle.
    ...(readOnly
      ? []
      : [
          {
            title: intl.formatMessage({ id: 'mcp.tools.column.enabled' }),
            dataIndex: 'enabled',
            width: 80,
            render: (enabled: boolean, tool: McpToolItem) => (
              <Switch
                size="small"
                checked={enabled}
                // A spinner while the row's PATCH is in flight; the lock in
                // `patch` ignores a second toggle on the same row meanwhile.
                loading={patchingIds.has(tool.id)}
                onChange={(checked) => patch(tool, { enabled: checked })}
              />
            )
          }
        ]),
    {
      title: intl.formatMessage({ id: 'mcp.table.accessPolicy' }),
      dataIndex: 'access_policy',
      width: 200,
      // Read-only effective policy; editing (incl. resetting to inherit)
      // lives in the single 访问设置 entry so there is one source of truth.
      render: (_: unknown, tool) => (
        <McpToolPolicyCell
          toolPolicy={tool.access_policy}
          providerPolicy={accessPolicy}
        />
      )
    },
    {
      title: '',
      key: 'actions',
      width: 150,
      render: (_: unknown, tool) => (
        <Flex gap={4}>
          <Button
            type="link"
            size="small"
            onClick={() =>
              setTesting({
                name: tool.name,
                description: tool.description,
                inputSchema: tool.input_schema
              })
            }
          >
            {intl.formatMessage({ id: 'mcp.toolTest.title' })}
          </Button>
          {!readOnly && (
            <Button
              type="link"
              size="small"
              onClick={() => setAccessTool(tool)}
            >
              {intl.formatMessage({ id: 'models.button.accessSettings' })}
            </Button>
          )}
        </Flex>
      )
    }
  ];

  return (
    <>
      {/* Toolbar controls at the 36px toolbar height, like every other page
          toolbar, not the global 40px form size. */}
      <ToolbarConfigProvider>
        <Flex
          align="center"
          justify="space-between"
          className={styles.subTitle}
        >
          <Flex align="center" gap={8}>
            <span>{intl.formatMessage({ id: 'mcp.detail.tools.title' })}</span>
            {!loading && (
              <span style={{ color: 'var(--ant-color-text-secondary)' }}>
                ({tools.length})
              </span>
            )}
          </Flex>
          <Flex align="center" gap={8}>
            {tools.length > 1 && (
              <Input.Search
                allowClear
                placeholder={intl.formatMessage({
                  id: 'mcp.detail.tools.search'
                })}
                style={{ width: 220 }}
                onChange={(event) => setKeyword(event.target.value)}
              />
            )}
            {!readOnly && (
              <Button
                type="primary"
                icon={<SyncOutlined />}
                onClick={() => setSyncOpen(true)}
              >
                {intl.formatMessage({ id: 'mcp.tools.sync.button' })}
              </Button>
            )}
            <Tooltip
              title={intl.formatMessage({ id: 'common.button.refresh' })}
            >
              <Button
                icon={<SyncOutlined />}
                aria-label={intl.formatMessage({ id: 'common.button.refresh' })}
                loading={loading}
                onClick={loadTools}
              />
            </Tooltip>
          </Flex>
        </Flex>
      </ToolbarConfigProvider>
      {failed && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 12 }}
          title={
            <Flex align="center" justify="space-between" gap={12}>
              <span>
                {intl.formatMessage({ id: 'mcp.detail.tools.failed' })}
              </span>
              <Button
                type="link"
                size="small"
                loading={loading}
                onClick={loadTools}
              >
                {intl.formatMessage({ id: 'common.button.retry' })}
              </Button>
            </Flex>
          }
        />
      )}
      {tools.length === 0 && !loading && !failed && !readOnly && (
        // AlertBlockInfo has no `info` style (it would render unstyled);
        // antd's info alert carries the icon and the tint.
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 12 }}
          title={intl.formatMessage({ id: 'mcp.tools.empty.hint' })}
        />
      )}
      <Spin spinning={loading}>
        <Table<McpToolItem>
          size="small"
          rowKey="id"
          className="scroll-table"
          // Wide rows (name, description, toggle, policy, two actions) scroll
          // horizontally past the columns' floors instead of squeezing.
          scroll={{ x: 'max-content' }}
          columns={columns}
          dataSource={filteredTools}
          pagination={false}
          locale={{
            emptyText: intl.formatMessage({ id: 'mcp.detail.tools.empty' })
          }}
          expandable={{
            rowExpandable: (tool) => !!tool.input_schema,
            expandedRowRender: renderSchema
          }}
        />
      </Spin>
      {/* Never mounted for a delegated server: the API refuses its sync, so
          the modal must not open at all. */}
      {!readOnly && (
        <McpToolSyncModal
          open={syncOpen}
          serverId={id}
          onClose={() => setSyncOpen(false)}
          onApplied={() => {
            loadTools();
            onSyncApplied?.();
          }}
        />
      )}
      <McpToolTestDrawer
        open={!!testing}
        serverId={id}
        tool={testing}
        onClose={() => setTesting(null)}
      />
      <AccessControlModal
        open={!!accessTool}
        title={intl.formatMessage({ id: 'models.button.accessSettings' })}
        currentData={accessTool as any}
        action={PageAction.EDIT}
        onCancel={() => setAccessTool(null)}
        queryAccess={async (toolId) => {
          const data = await queryMcpToolAccess(toolId);
          return {
            // A null override reads back as the inherit sentinel so the
            // modal's "follow provider" radio is selected.
            access_policy: data.access_policy ?? INHERIT,
            principals: data.principals
          };
        }}
        updateAccess={async ({ id: toolId, data }) => {
          // The modal already maps the inherit sentinel to a null policy;
          // the shared form type is wider (plugin policies, string principal
          // kinds), so narrow it to the tool access contract.
          await updateMcpToolAccess({
            id: toolId,
            data: {
              access_policy: data.access_policy as McpAccessPolicy | null,
              principals: data.principals?.map((principal) => ({
                principal_type:
                  principal.principal_type as McpPrincipalAccess['principal_type'],
                principal_id: principal.principal_id
              }))
            }
          });
          loadTools();
        }}
        // The subject here is one tool, not the server the generic copy
        // names.
        confirmPublic={{
          title: intl.formatMessage({
            id: 'mcp.tools.access.public.confirm.title'
          }),
          content: intl.formatMessage({
            id: 'mcp.tools.access.public.confirm.content'
          })
        }}
        allowInherit
      />
    </>
  );
};

export default McpToolsGovernance;
