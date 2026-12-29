import { tableSorter } from '@/config/settings';
import { InfoCircleOutlined } from '@ant-design/icons';
import {
  AutoTooltip,
  CopyButton,
  DropdownButtons,
  IconFont,
  icons,
  StatusDot,
  TextAttribute,
  type TableColumnProps
} from '@gpustack/core-ui';
import { Link, useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Tooltip } from 'antd';
import { createStyles } from 'antd-style';
import dayjs from 'dayjs';
import { useMemo } from 'react';
import McpPolicyText from '../components/mcp-policy-text';
import {
  getMcpPublicUrl,
  ServerStateTextMap,
  ServerStatusMap,
  TransportTextMap
} from '../config/mcp-display';
import { McpServerItem, McpServerState } from '../config/types';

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
        // Name, status and slug in one cell: the name links to the detail
        // page (which is also where the tools live), a bare dot after it
        // carries the projected status (the spec state has its own column),
        // and the slug sits underneath as the subtitle.
        render: (text: string, record: McpServerItem) => {
          const statusEntry =
            ServerStatusMap[record.status] ?? ServerStatusMap.NotSynced;
          const statusText = intl.formatMessage({ id: statusEntry.textId });
          const dotTitle = record.status_message
            ? `${statusText}: ${record.status_message}`
            : statusText;
          return (
            <span
              style={{
                display: 'inline-block',
                maxWidth: '100%',
                lineHeight: 1.2,
                verticalAlign: 'middle'
              }}
            >
              <span className="flex-center" style={{ gap: 8 }}>
                <Link
                  className={`${styles.nameLink} font-400`}
                  to={`/gateway/mcp/detail?id=${record.id}`}
                >
                  {text}
                </Link>
                {/* The projected status reads as dot + text, not a bare dot:
                    an admin must be able to see a failed or not-ready sync at
                    a glance, without hovering a colour. The tooltip still
                    carries the detailed message. */}
                <Tooltip title={dotTitle}>
                  <span style={{ flexShrink: 0 }}>
                    <StatusDot
                      statusValue={{
                        status: statusEntry.status,
                        text: statusText
                      }}
                    />
                  </span>
                </Tooltip>
                {record.builtin && (
                  // A subordinate marker after the name, not a category tag.
                  <TextAttribute>
                    {intl.formatMessage({ id: 'mcp.builtin.tag' })}
                  </TextAttribute>
                )}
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
          const fullUrl = getMcpPublicUrl(value);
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
                {value && fullUrl && <CopyButton text={fullUrl} />}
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
        // The spec state the operator chose, as plain text: the observed
        // status stays the dot in the name cell, so the list keeps a single
        // status display form.
        title: intl.formatMessage({ id: 'mcp.table.state' }),
        dataIndex: 'state',
        span: 4,
        minWidth: 140,
        render: (value: McpServerState) =>
          intl.formatMessage({ id: ServerStateTextMap[value] })
      },
      {
        title: intl.formatMessage({ id: 'mcp.table.accessPolicy' }),
        dataIndex: 'access_policy',
        span: 3,
        minWidth: 120,
        render: (value: string) => <McpPolicyText policy={value} />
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
              // A built-in server is platform-owned: no edit, access change or
              // delete. Only viewing its client config stays available.
              ...(record.builtin
                ? []
                : [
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
                    }
                  ]),
              {
                label: 'mcp.user.button.clientConfig',
                key: 'clientConfig',
                icon: <IconFont type="icon-code" />
              },
              ...(record.builtin
                ? []
                : [
                    {
                      label: 'common.button.delete',
                      key: 'delete',
                      icon: icons.DeleteOutlined,
                      danger: true
                    }
                  ])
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
