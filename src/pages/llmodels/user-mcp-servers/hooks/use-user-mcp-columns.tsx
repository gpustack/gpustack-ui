import { tableSorter } from '@/config/settings';
import {
  MemberPolicyTextMap,
  StateStatusMap,
  TransportTextMap,
  getMcpPublicUrl
} from '@/pages/gateway/mcp/config/mcp-display';
import type { McpServerPublic } from '@/pages/gateway/mcp/config/types';
import {
  AutoTooltip,
  CopyButton,
  DropdownButtons,
  IconFont,
  config as coreConfig,
  icons,
  type StatusType,
  type TableColumnProps
} from '@gpustack/core-ui';
import { Link, useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Tooltip } from 'antd';
import { createStyles } from 'antd-style';
import dayjs from 'dayjs';
import { useMemo } from 'react';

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
  `,
  // DropdownButtons' middle-size class fixes every button at 28px. That is
  // right for the icon-only more button, but the labeled primary needs to
  // size to its text.
  operations: css`
    .ant-space-compact > button:first-child {
      width: auto !important;
    }
  `
}));

// Same palette as StatusDot, so the bare dot reads like every other status
// dot in the app; `inactive` has no dot token and reads too dark as a filled
// dot, so it drops to the lighter quaternary text colour.
const stateDotColor = (status: string): string => {
  if (status === 'inactive') {
    return 'var(--ant-color-text-quaternary)';
  }
  const entry = coreConfig.StatusColorMap[status as StatusType];
  return entry?.dot ?? entry?.text ?? 'var(--ant-color-text-quaternary)';
};

interface ColumnsHookProps {
  handleSelect: (val: string, record: McpServerPublic) => void;
}

const useUserMcpColumns = ({
  handleSelect
}: ColumnsHookProps): TableColumnProps[] => {
  const intl = useIntl();
  const { styles } = useStyles();

  const onSelectAction = useMemoizedFn(
    (val: string, record: McpServerPublic) => {
      handleSelect(val, record);
    }
  );

  return useMemo(
    () => [
      {
        title: intl.formatMessage({ id: 'common.table.name' }),
        dataIndex: 'name',
        hideable: false,
        sorter: tableSorter(1),
        span: 6,
        minWidth: 220,
        // Name, state and slug in one cell, exactly like the management list:
        // the name links to the detail page, a bare dot carries the state,
        // and the slug sits underneath as the subtitle.
        render: (text: string, record: McpServerPublic) => {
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
                  to={`/models/mcp-servers/detail?id=${record.id}`}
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
        // carry the full origin-qualified URL.
        render: (value: string) => {
          const fullUrl = value ? getMcpPublicUrl(value) : undefined;
          return (
            <span style={{ display: 'inline-block', maxWidth: '100%' }}>
              <span
                className="flex-center"
                style={{ gap: 4, maxWidth: '100%' }}
              >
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
              </span>
            </span>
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
        title: intl.formatMessage({ id: 'mcp.table.accessPolicy' }),
        dataIndex: 'access_policy',
        span: 3,
        minWidth: 120,
        render: (value?: string) =>
          value
            ? intl.formatMessage({ id: MemberPolicyTextMap[value] ?? value })
            : '-'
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
        width: 200,
        render: (value: string, record: McpServerPublic) => (
          <span className={styles.operations}>
            <DropdownButtons
              items={[
                {
                  // DropdownButtons formats a bare label as a message id.
                  label: 'mcp.user.button.clientConfig',
                  key: 'clientConfig',
                  icon: <IconFont type="icon-code" />
                },
                {
                  label: 'mcp.user.button.viewTools',
                  key: 'viewTools',
                  icon: icons.DetailInfo
                }
              ]}
              showText
              onSelect={(val: string) => onSelectAction(val, record)}
            />
          </span>
        )
      }
    ],
    [intl, onSelectAction, styles.nameLink, styles.operations]
  );
};

export default useUserMcpColumns;
