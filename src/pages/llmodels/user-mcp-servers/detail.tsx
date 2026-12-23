import {
  AlertBlockInfo,
  CardWrapper,
  CopyButton,
  IconFont,
  StatusTag
} from '@gpustack/core-ui';
import { Link, useIntl, useSearchParams } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import type { DescriptionsProps } from 'antd';
import { Button, Descriptions, Flex, Result, Spin } from 'antd';
import { useEffect, useState } from 'react';
import { HeaderLeft, HeaderRight } from '../../_components/page-box';
import PageBreadcrumb from '../../_components/page-breadcrumb';
import { queryMyMcpServerDetail } from '../../gateway/mcp/apis';
import McpClientConfigModal from '../../gateway/mcp/components/mcp-client-config-modal';
import McpToolsSection from '../../gateway/mcp/components/mcp-tools-section';
import {
  StateStatusMap,
  TransportTextMap,
  getMcpPublicUrl
} from '../../gateway/mcp/config/mcp-display';
import type { McpServerPublic } from '../../gateway/mcp/config/types';

const UserMcpServerDetail: React.FC = () => {
  const intl = useIntl();
  const [searchParams] = useSearchParams();
  const rawId = searchParams.get('id') || '';
  const validId = /^[1-9][0-9]*$/.test(rawId);
  const id = validId ? Number(rawId) : 0;
  const [detail, setDetail] = useState<McpServerPublic | null>(null);
  const [failed, setFailed] = useState(false);
  const [clientConfigOpen, setClientConfigOpen] = useState(false);

  const loadDetail = useMemoizedFn(async () => {
    if (!id) {
      return;
    }
    setFailed(false);
    try {
      setDetail(await queryMyMcpServerDetail(id));
    } catch (error) {
      // The request layer already showed the error toast; the page renders
      // its own not-found state instead of spinning forever.
      setFailed(true);
    }
  });

  useEffect(() => {
    loadDetail();
  }, [id]);

  const displayName = detail?.display_name || detail?.name || '';
  const publicUrl = getMcpPublicUrl(detail?.path);

  const state = !detail
    ? null
    : detail.enabled
      ? (StateStatusMap[detail.state] ?? StateStatusMap.pending)
      : { status: 'inactive' as const, textId: 'common.status.disabled' };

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

  const infoItems: DescriptionsProps['items'] = [
    {
      key: 'description',
      label: intl.formatMessage({ id: 'mcp.user.table.description' }),
      children: detail?.description || '-',
      span: 2
    },
    {
      key: 'path',
      label: intl.formatMessage({ id: 'mcp.detail.path' }),
      children: copyValue(publicUrl),
      span: 2
    },
    {
      key: 'transport',
      label: intl.formatMessage({ id: 'mcp.table.transport' }),
      children: detail?.transport
        ? intl.formatMessage({
            id: TransportTextMap[detail.transport] ?? detail.transport
          })
        : '-'
    },
    {
      key: 'state',
      label: intl.formatMessage({ id: 'common.table.status' }),
      children: state ? (
        <StatusTag
          statusValue={{
            status: state.status,
            text: intl.formatMessage({ id: state.textId }),
            message: detail?.state_message
          }}
        />
      ) : (
        '-'
      )
    }
  ];

  const breadcrumbItems = [
    {
      title: (
        <Link to="/models/mcp-servers">
          {intl.formatMessage({ id: 'menu.models.userMcpServers' })}
        </Link>
      )
    },
    {
      title: displayName
    }
  ];

  if (!validId || failed) {
    return (
      <Result
        status="404"
        title={intl.formatMessage({ id: 'mcp.detail.notFound' })}
      />
    );
  }

  return (
    <>
      <HeaderLeft>
        <PageBreadcrumb items={breadcrumbItems} />
      </HeaderLeft>
      <HeaderRight>
        <Button
          icon={<IconFont type="icon-code" />}
          onClick={() => setClientConfigOpen(true)}
        >
          {intl.formatMessage({ id: 'mcp.user.button.clientConfig' })}
        </Button>
      </HeaderRight>
      <Spin spinning={!detail}>
        {detail?.state_message && (
          <AlertBlockInfo type="danger" message={detail.state_message} />
        )}
        <CardWrapper style={{ padding: 0 }}>
          <div style={{ padding: '4px 16px 16px' }}>
            <Descriptions
              column={{ xs: 1, sm: 1, md: 2 }}
              title={
                <Flex align="center" gap={8}>
                  <span style={{ fontSize: 20, fontWeight: 600 }}>
                    {displayName}
                  </span>
                  {state && (
                    <StatusTag
                      statusValue={{
                        status: state.status,
                        text: intl.formatMessage({ id: state.textId })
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
      </Spin>
      <McpClientConfigModal
        open={clientConfigOpen}
        id={id}
        path={publicUrl}
        accessPolicy={detail?.access_policy}
        onCancel={() => setClientConfigOpen(false)}
      />
    </>
  );
};

export default UserMcpServerDetail;
