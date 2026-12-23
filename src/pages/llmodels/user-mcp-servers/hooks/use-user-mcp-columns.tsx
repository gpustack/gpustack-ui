import { tableSorter } from '@/config/settings';
import {
  StateStatusMap,
  TransportTextMap,
  getMcpPublicUrl
} from '@/pages/gateway/mcp/config/mcp-display';
import type {
  McpServerPublic,
  McpState
} from '@/pages/gateway/mcp/config/types';
import {
  AutoTooltip,
  CopyButton,
  StatusTag,
  type TableColumnProps
} from '@gpustack/core-ui';
import { Link, useIntl, useNavigate } from '@umijs/max';
import { Button, Flex, Space, Tooltip } from 'antd';
import { createStyles } from 'antd-style';
import { useMemo } from 'react';

const useStyles = createStyles(({ css }) => ({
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

const useUserMcpColumns = (): TableColumnProps[] => {
  const intl = useIntl();
  const navigate = useNavigate();
  const { styles } = useStyles();

  return useMemo(
    () => [
      {
        title: intl.formatMessage({ id: 'mcp.table.displayName' }),
        // The API sorts on the underlying name; the cell prefers the display
        // name and falls back to it.
        dataIndex: 'name',
        hideable: false,
        sorter: tableSorter(1),
        span: 4,
        minWidth: 200,
        render: (value: string | undefined, record: McpServerPublic) => {
          const name = record.display_name || value || record.name;
          return (
            <AutoTooltip ghost title={name}>
              <Link
                className={`${styles.nameLink} font-400`}
                to={`/models/mcp-servers/detail?id=${record.id}`}
              >
                {name}
              </Link>
            </AutoTooltip>
          );
        }
      },
      {
        title: intl.formatMessage({ id: 'mcp.user.table.description' }),
        dataIndex: 'description',
        span: 5,
        minWidth: 200,
        render: (value: string | undefined) =>
          value ? (
            <AutoTooltip ghost title={value}>
              {value}
            </AutoTooltip>
          ) : (
            '-'
          )
      },
      {
        title: intl.formatMessage({ id: 'mcp.detail.path' }),
        dataIndex: 'path',
        span: 5,
        minWidth: 220,
        // Copy the origin-qualified URL: that is what gets pasted into a
        // client. The relative path stays in the cell to keep it compact.
        render: (value: string | undefined) => {
          const fullUrl = getMcpPublicUrl(value);
          return (
            <Flex align="center" gap={4} style={{ minWidth: 0 }}>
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
              {fullUrl && <CopyButton text={fullUrl} />}
            </Flex>
          );
        }
      },
      {
        title: intl.formatMessage({ id: 'mcp.table.transport' }),
        dataIndex: 'transport',
        span: 3,
        minWidth: 150,
        render: (value?: string) =>
          value
            ? intl.formatMessage({ id: TransportTextMap[value] ?? value })
            : '-'
      },
      {
        title: intl.formatMessage({ id: 'common.table.status' }),
        dataIndex: 'state',
        span: 2,
        minWidth: 110,
        render: (value: McpState, record: McpServerPublic) => {
          const state = record.enabled
            ? (StateStatusMap[value] ?? StateStatusMap.pending)
            : { status: 'inactive' as const, textId: 'common.status.disabled' };
          return (
            <StatusTag
              statusValue={{
                status: state.status,
                text: intl.formatMessage({ id: state.textId }),
                message: record.state_message
              }}
            />
          );
        }
      },
      {
        title: intl.formatMessage({ id: 'common.table.operation' }),
        dataIndex: 'operations',
        hideable: false,
        resizable: false,
        width: 260,
        render: (value: string, record: McpServerPublic) => (
          <Space size={0} wrap>
            <Button
              type="link"
              size="small"
              onClick={() =>
                navigate(`/models/mcp-servers/detail?id=${record.id}`)
              }
            >
              {intl.formatMessage({ id: 'mcp.user.button.viewTools' })}
            </Button>
            <Button
              type="link"
              size="small"
              onClick={() =>
                navigate(
                  `/models/mcp-servers/detail?id=${record.id}&tab=client-config`
                )
              }
            >
              {intl.formatMessage({ id: 'mcp.user.button.clientConfig' })}
            </Button>
          </Space>
        )
      }
    ],
    [intl, navigate, styles.nameLink]
  );
};

export default useUserMcpColumns;
