import {
  AlertBlockInfo,
  CardWrapper,
  CopyButton,
  StatusTag
} from '@gpustack/core-ui';
import { Link, useIntl, useSearchParams } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import type { DescriptionsProps } from 'antd';
import { Descriptions, Flex, Spin } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { HeaderLeft } from '../../_components/page-box';
import PageBreadcrumb from '../../_components/page-breadcrumb';
import { queryMcpServerDetail } from './apis';
import McpClientConfigSection from './components/mcp-client-config-section';
import McpToolsSection from './components/mcp-tools-section';
import {
  PolicyTextMap,
  TransportTextMap,
  getMcpPublicUrl
} from './config/mcp-display';
import { McpServerItem } from './config/types';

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

const McpDetail: React.FC = () => {
  const intl = useIntl();
  const [searchParams] = useSearchParams();
  const id = Number(searchParams.get('id'));
  const [detail, setDetail] = useState<McpServerItem | null>(null);

  const loadDetail = useMemoizedFn(async () => {
    if (!id) {
      return;
    }
    setDetail(await queryMcpServerDetail(id));
  });

  useEffect(() => {
    loadDetail();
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
  const publicUrl = getMcpPublicUrl(detail?.path);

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

        <McpToolsSection id={id} />
        <McpClientConfigSection id={id} path={publicUrl} />
      </Spin>
    </>
  );
};

export default McpDetail;
