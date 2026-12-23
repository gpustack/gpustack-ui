import { InfoCircleOutlined } from '@ant-design/icons';
import { tableSorter } from '@/config/settings';
import {
  AutoTooltip,
  config as coreConfig,
  CopyButton,
  DropdownButtons,
  icons,
  type TableColumnProps
} from '@gpustack/core-ui';
import { Link, useIntl } from '@umijs/max';
import { createStyles } from 'antd-style';
import { useMemoizedFn } from 'ahooks';
import { Tooltip } from 'antd';
import dayjs from 'dayjs';
import { useMemo } from 'react';
import { McpServerItem, McpState } from '../config/types';
import { PolicyTextMap, TransportTextMap } from '../config/mcp-display';

const useStyles = createStyles(({ css }) => ({
  // Same link treatment as the deployment name link: link colour, underline
  // on hover, visible focus ring for keyboard users.
  nameLink: css`
    color: var(--ant-color-link);

    &:hover {
      color: var(--ant-color-link-hover);
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    &:focus-visible {
      outline: 2px solid var(--ant-color-primary);
      outline-offset: 2px;
      border-radius: var(--ant-border-radius-xs);
    }
  `
}));

const StateStatusMap: Record<
  McpState,
  { status: 'success' | 'transitioning' | 'error'; textId: string }
> = {
  ready: { status: 'success', textId: 'mcp.state.ready' },
  pending: { status: 'transitioning', textId: 'mcp.state.pending' },
  error: { status: 'error', textId: 'mcp.state.error' },
  unreachable: { status: 'error', textId: 'mcp.state.unreachable' }
};

// Same palette as StatusDot, so the bare dot reads like every other status
// dot in the app; `inactive` has no dot token and reads too dark as a filled
// dot, so it drops to the lighter quaternary text colour.
const stateDotColor = (status: string): string => {
  if (status === 'inactive') {
    return 'var(--ant-color-text-quaternary)';
  }
  const entry = coreConfig.StatusColorMap[status];
  return entry?.dot ?? entry?.text ?? 'var(--ant-color-text-quaternary)';
};

interface ColumnsHookProps {
  handleSelect: (val: string, record: McpServerItem) => void;
}

const useMcpColumns = ({
  handleSelect
}: ColumnsHookProps): TableColumnProps[] => {
  const intl = useIntl();
  const { styles } = useStyles();

  const onSelectAction = useMemoizedFn((val: string, record: McpServerItem) => {
    handleSelect(val, record);
  });

  return useMemo(
    () => [
      {
        title: intl.formatMessage({ id: 'common.table.name' }),
        dataIndex: 'name',
        hideable: false,
        sorter: tableSorter(1),
        span: 6,
        minWidth: 220,
        // Name, state and slug in one cell: the name links to the detail
        // page (which is also where the tools live), a bare dot after it
        // carries the state, and the slug sits underneath as the subtitle.
        render: (text: string, record: McpServerItem) => {
          const state = record.enabled
            ? (StateStatusMap[record.state] ?? StateStatusMap.pending)
            : { status: 'inactive', textId: 'common.status.disabled' };
          const stateText = intl.formatMessage({ id: state.textId });
          const dotTitle = record.state_message
            ? `${stateText}: ${record.state_message}`
            : stateText;
          return (
            <span
              style={{
                display: 'inline-block',
                maxWidth: '100%',
                lineHeight: 1.2,
                verticalAlign: 'middle'
              }}
            >
              <span className="flex-center" style={{ gap: 6 }}>
                <Link
                  className={`${styles.nameLink} font-400`}
                  to={`/gateway/mcp/detail?id=${record.id}`}
                >
                  {text}
                </Link>
                <Tooltip title={dotTitle}>
                  <span
                    aria-label={stateText}
                    style={{
                      flexShrink: 0,
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      backgroundColor: stateDotColor(state.status)
                    }}
                  />
                </Tooltip>
              </span>
              <AutoTooltip ghost title={record.slug}>
                <span
                  className="text-tertiary"
                  style={{
                    display: 'block',
                    fontSize: 12,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {record.slug}
                </span>
              </AutoTooltip>
            </span>
          );
        }
      },
      {
        title: intl.formatMessage({ id: 'mcp.detail.path' }),
        dataIndex: 'path',
        span: 6,
        minWidth: 220,
        // The public path is what a client actually connects to. Displayed
        // relative to keep the column compact, but the tooltip and the copy
        // carry the full origin-qualified URL — that is what gets pasted
        // into a client. The (!) holds the upstream endpoint: secondary
        // information about what sits behind this path.
        render: (value: string, record: McpServerItem) => {
          const transport = intl.formatMessage({
            id: TransportTextMap[record.transport] ?? record.transport
          });
          const fullUrl = value
            ? `${window.location.origin}${value}`
            : undefined;
          return (
            <span style={{ display: 'inline-block', maxWidth: '100%' }}>
              <span
                className="flex-center"
                style={{ gap: 4, maxWidth: '100%' }}
              >
                {/* A plain Tooltip: the full URL must be discoverable on
                    hover even when the relative path is short enough to
                    never overflow. */}
                <Tooltip title={fullUrl ?? value}>
                  <span
                    style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {value || '-'}
                  </span>
                </Tooltip>
                {value && <CopyButton text={fullUrl} />}
                {record.endpoint_url && (
                  <Tooltip
                    title={`${intl.formatMessage({ id: 'mcp.table.endpoint' })}: ${record.endpoint_url}`}
                  >
                    <InfoCircleOutlined
                      aria-label={record.endpoint_url}
                      className="text-tertiary"
                      style={{ fontSize: 13, flexShrink: 0 }}
                    />
                  </Tooltip>
                )}
              </span>
              <AutoTooltip ghost title={transport}>
                <span
                  className="text-tertiary"
                  style={{
                    display: 'block',
                    fontSize: 12,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {transport}
                </span>
              </AutoTooltip>
            </span>
          );
        }
      },
      {
        title: intl.formatMessage({ id: 'mcp.table.accessPolicy' }),
        dataIndex: 'access_policy',
        span: 3,
        minWidth: 120,
        render: (value: string) =>
          intl.formatMessage({ id: PolicyTextMap[value] ?? value })
      },
      {
        title: intl.formatMessage({ id: 'common.table.createTime' }),
        dataIndex: 'created_at',
        sorter: tableSorter(6),
        width: 180,
        render: (value: string) => (
          <AutoTooltip ghost minWidth={20}>
            {dayjs(value).format('YYYY-MM-DD HH:mm:ss')}
          </AutoTooltip>
        )
      },
      {
        title: intl.formatMessage({ id: 'common.table.operation' }),
        dataIndex: 'operations',
        hideable: false,
        resizable: false,
        width: 130,
        render: (value: string, record: McpServerItem) => (
          <DropdownButtons
            items={[
              {
                // DropdownButtons formats a bare label as a message id.
                label: 'common.button.edit',
                key: 'edit',
                icon: icons.EditOutlined
              },
              {
                label: 'models.button.accessSettings',
                key: 'accessControl',
                icon: icons.Permission
              },
              {
                label: 'common.button.delete',
                key: 'delete',
                icon: icons.DeleteOutlined,
                danger: true
              }
            ]}
            onSelect={(val: string) => onSelectAction(val, record)}
          />
        )
      }
    ],
    [intl, onSelectAction, styles.nameLink]
  );
};

export default useMcpColumns;
