import { tableSorter } from '@/config/settings';
import {
  AutoTooltip,
  DropdownButtons,
  icons,
  StatusTag,
  type TableColumnProps
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Tooltip } from 'antd';
import dayjs from 'dayjs';
import { useMemo } from 'react';
import { McpServerItem, McpState } from '../config/types';

const StateStatusMap: Record<
  McpState,
  { status: 'success' | 'transitioning' | 'error'; textId: string }
> = {
  ready: { status: 'success', textId: 'mcp.state.ready' },
  pending: { status: 'transitioning', textId: 'mcp.state.pending' },
  error: { status: 'error', textId: 'mcp.state.error' },
  unreachable: { status: 'error', textId: 'mcp.state.unreachable' }
};

const PolicyTextMap: Record<string, string> = {
  public: 'mcp.policy.public',
  authed: 'mcp.policy.authed',
  allowed_principals: 'mcp.policy.allowedPrincipals'
};

const TransportTextMap: Record<string, string> = {
  sse: 'mcp.transport.sse',
  streamable_http: 'mcp.transport.streamable'
};

interface ColumnsHookProps {
  handleSelect: (val: string, record: McpServerItem) => void;
}

const useMcpColumns = ({
  handleSelect
}: ColumnsHookProps): TableColumnProps[] => {
  const intl = useIntl();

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
        span: 5,
        minWidth: 180,
        render: (text: string, record: McpServerItem) => (
          <AutoTooltip ghost title={text}>
            <span
              className="text-primary"
              style={{ cursor: 'pointer' }}
              onClick={() => handleSelect('detail', record)}
            >
              {text}
            </span>
          </AutoTooltip>
        )
      },
      {
        title: intl.formatMessage({ id: 'mcp.table.slug' }),
        dataIndex: 'slug',
        span: 3,
        minWidth: 120,
        render: (value: string) => (
          <AutoTooltip ghost title={value}>
            {value}
          </AutoTooltip>
        )
      },
      {
        title: intl.formatMessage({ id: 'mcp.table.endpoint' }),
        dataIndex: 'endpoint_url',
        span: 4,
        minWidth: 160,
        render: (value: string) => (
          <AutoTooltip ghost title={value}>
            {value}
          </AutoTooltip>
        )
      },
      {
        title: intl.formatMessage({ id: 'mcp.table.transport' }),
        dataIndex: 'transport',
        span: 3,
        minWidth: 110,
        render: (value: string) =>
          intl.formatMessage({ id: TransportTextMap[value] ?? value })
      },
      {
        title: intl.formatMessage({ id: 'common.table.status' }),
        dataIndex: 'state',
        span: 3,
        minWidth: 110,
        render: (value: McpState, record: McpServerItem) => {
          if (!record.enabled) {
            return (
              <StatusTag
                statusValue={{
                  status: 'inactive',
                  text: intl.formatMessage({ id: 'common.status.disabled' })
                }}
              />
            );
          }
          const mapped = StateStatusMap[value] ?? StateStatusMap.pending;
          return (
            <Tooltip title={record.state_message}>
              <span>
                <StatusTag
                  statusValue={{
                    status: mapped.status,
                    text: intl.formatMessage({ id: mapped.textId }),
                    message: record.state_message
                  }}
                />
              </span>
            </Tooltip>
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
        width: 150,
        render: (value: string, record: McpServerItem) => (
          <DropdownButtons
            items={[
              {
                label: intl.formatMessage({ id: 'mcp.button.viewTools' }),
                key: 'detail',
                icon: icons.DetailInfo
              },
              {
                label: intl.formatMessage({ id: 'common.button.edit' }),
                key: 'edit',
                icon: icons.EditOutlined
              },
              {
                label: intl.formatMessage({
                  id: 'models.button.accessSettings'
                }),
                key: 'accessControl',
                icon: icons.Permission
              },
              {
                label: intl.formatMessage({ id: 'common.button.delete' }),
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
    [intl, onSelectAction]
  );
};

export default useMcpColumns;
