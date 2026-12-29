import {
  AutoTooltip,
  ExpandedRowGrid,
  type ChildGridOptions
} from '@gpustack/core-ui';
import { Link, useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Switch } from 'antd';
import { useEffect, useState } from 'react';
import { patchMcpTool } from '../apis';
import type { McpServerItem, McpToolItem } from '../config/types';
import { McpToolPolicyCell } from './mcp-policy-text';

interface McpToolSubTableProps extends Pick<
  ChildGridOptions,
  'gridTemplate' | 'prefixWidth' | 'columns'
> {
  tools: McpToolItem[];
  server: McpServerItem;
  // A built-in / delegated server's tools are platform-seeded and
  // role-filtered by the server: show them read-only (description in place
  // of the enable toggle).
  readOnly?: boolean;
}

const twoLineClamp: React.CSSProperties = {
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 2,
  overflow: 'hidden',
  whiteSpace: 'pre-wrap'
};

// The toggles land under an unrelated parent header (path), so a small
// tertiary label beside each keeps them readable, as in other child rows.
const toggleLabelStyle: React.CSSProperties = {
  fontSize: 12,
  color: 'var(--ant-color-text-tertiary)'
};

// The lightweight governance view inside an expanded provider row: a quick
// enable toggle and the effective policy at a glance. Heavy management (sync,
// grants, schema, test) lives on the detail page, linked from here.
const McpToolSubTable: React.FC<McpToolSubTableProps> = ({
  tools,
  server,
  readOnly,
  gridTemplate,
  prefixWidth,
  columns
}) => {
  const intl = useIntl();
  const [rows, setRows] = useState<McpToolItem[]>(tools);
  // Rows with a PATCH in flight: the switch shows a spinner and a second
  // toggle on the same row is ignored until the first one settles.
  const [patchingIds, setPatchingIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    setRows(tools);
  }, [tools]);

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
        setRows((prev) =>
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

  // Child rows share the parent's column grid like every other expandable
  // list: name (name) | toggles (path) | policy (access_policy) | manage
  // (operations), with empty spacers for whatever sits between the anchors
  // (the integration-method and created-at columns). Spans are computed from
  // the visible parent columns, so the policy cell stays under the provider's
  // access-policy column when those middle columns are shown, hidden or
  // reordered; losing an anchor falls back to an independent four-track grid.
  const columnKeys =
    (columns?.map((col) => col.dataIndex).filter(Boolean) as string[]) ?? [];
  const useFallbackGrid = ![
    'name',
    'path',
    'access_policy',
    'operations'
  ].every((key) => columnKeys.includes(key));
  const gapBetween = (from: string, to: string) =>
    Math.max(0, columnKeys.indexOf(to) - columnKeys.indexOf(from) - 1);
  const policyGap = useFallbackGrid ? 0 : gapBetween('path', 'access_policy');
  const manageGap = useFallbackGrid
    ? 0
    : gapBetween('access_policy', 'operations');
  const effectiveGridTemplate = useFallbackGrid
    ? 'minmax(180px, 4fr) minmax(240px, 5fr) minmax(140px, 3fr) 120px'
    : gridTemplate;

  const policyTag = (tool: McpToolItem) => (
    <McpToolPolicyCell
      toolPolicy={tool.access_policy}
      providerPolicy={server.access_policy}
    />
  );

  const toggle = (tool: McpToolItem, labelId: string) => (
    <span className="flex-center" style={{ gap: 6 }}>
      <span style={toggleLabelStyle}>
        {intl.formatMessage({ id: labelId })}
      </span>
      <Switch
        size="small"
        checked={tool.enabled}
        // A spinner while the row's PATCH is in flight; the lock in `patch`
        // ignores a second toggle on the same row meanwhile.
        loading={patchingIds.has(tool.id)}
        onChange={(checked) => patch(tool, { enabled: checked })}
      />
    </span>
  );

  if (rows.length === 0) {
    return (
      <ExpandedRowGrid
        gridTemplate={gridTemplate}
        prefixWidth={prefixWidth}
        style={{ color: 'var(--ant-color-text-secondary)' }}
      >
        <ExpandedRowGrid.Cell span={columns?.length}>
          {intl.formatMessage({ id: 'mcp.tools.empty.hint' })}
        </ExpandedRowGrid.Cell>
      </ExpandedRowGrid>
    );
  }

  return (
    <div>
      {rows.map((tool) => (
        <ExpandedRowGrid
          key={tool.id}
          gridTemplate={effectiveGridTemplate}
          prefixWidth={prefixWidth}
          independentGrid={useFallbackGrid}
          style={{ color: 'var(--ant-color-text-secondary)' }}
        >
          <ExpandedRowGrid.Cell span={1}>
            <AutoTooltip ghost minWidth={20}>
              <span style={{ fontFamily: 'var(--ant-font-family-code)' }}>
                {tool.name}
              </span>
            </AutoTooltip>
          </ExpandedRowGrid.Cell>
          <ExpandedRowGrid.Cell span={1}>
            {readOnly ? (
              <div style={twoLineClamp} title={tool.description}>
                {tool.description || '-'}
              </div>
            ) : (
              <span className="flex-center" style={{ gap: 16 }}>
                {toggle(tool, 'mcp.tools.column.enabled')}
              </span>
            )}
          </ExpandedRowGrid.Cell>
          {/* The integration-method (and any other) column between the path
              and the access policy is absorbed here, so the effective policy
              sits under the provider's access-policy column. */}
          {policyGap > 0 && <ExpandedRowGrid.Cell span={policyGap} />}
          <ExpandedRowGrid.Cell span={1}>
            {policyTag(tool)}
          </ExpandedRowGrid.Cell>
          {/* Created-at (or whatever else) sits between the policy and the
              actions anchor. */}
          {manageGap > 0 && <ExpandedRowGrid.Cell span={manageGap} />}
          <ExpandedRowGrid.Cell span={1}>
            <Link to={`/gateway/mcp/detail?id=${server.id}`}>
              {intl.formatMessage({ id: 'mcp.tools.manage' })}
            </Link>
          </ExpandedRowGrid.Cell>
        </ExpandedRowGrid>
      ))}
    </div>
  );
};

export default McpToolSubTable;
