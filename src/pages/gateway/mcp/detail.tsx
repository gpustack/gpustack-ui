import {
  AlertBlockInfo,
  CardWrapper,
  CopyButton,
  IconFont,
  NoResult,
  StatusTag
} from '@gpustack/core-ui';
import { Link, useIntl, useSearchParams } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import type { DescriptionsProps } from 'antd';
import { Button, Descriptions, Flex, Spin } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useRef, useState } from 'react';
import { HeaderLeft } from '../../_components/page-box';
import PageBreadcrumb from '../../_components/page-breadcrumb';
import { queryMcpServerDetail } from './apis';
import McpClientConfigModal from './components/mcp-client-config-modal';
import McpToolsGovernance from './components/mcp-tools-governance';
import {
  PolicyTextMap,
  ServerStateTextMap,
  ServerStatusMap,
  StatusReasonTextMap,
  TransportTextMap,
  directPathOf,
  getMcpPublicUrl
} from './config/mcp-display';
import { McpServerItem } from './config/types';

const McpDetail: React.FC = () => {
  const intl = useIntl();
  const [searchParams] = useSearchParams();
  // A route without a usable id (missing, non-numeric, zero or negative) is
  // not a load: the page shows the not-found state instead of requesting
  // `/mcp-servers/0`.
  const rawId = Number(searchParams.get('id'));
  const id = Number.isInteger(rawId) && rawId > 0 ? rawId : 0;
  const [detail, setDetail] = useState<McpServerItem | null>(null);
  const [loading, setLoading] = useState(true);
  // Tracked apart from `detail`: a failed or invalid load must end the
  // spinner and say so, not spin forever over an empty page.
  const [failed, setFailed] = useState(false);
  const [clientConfigOpen, setClientConfigOpen] = useState(false);
  // Rotated per load so a slow answer for a previous id cannot land on the
  // current one when the route changes without a remount.
  const sessionRef = useRef(0);

  const loadDetail = useMemoizedFn(async () => {
    const session = ++sessionRef.current;
    setFailed(false);
    if (!id) {
      setDetail(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const server = await queryMcpServerDetail(id);
      if (session !== sessionRef.current) return;
      setDetail(server);
    } catch {
      // The request layer already showed the error; the page keeps an inline
      // state so the user can retry without leaving.
      if (session !== sessionRef.current) return;
      setDetail(null);
      setFailed(true);
    } finally {
      if (session === sessionRef.current) {
        setLoading(false);
      }
    }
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

  // The observed status is a projection of the spec state and the last sync.
  // It reads as a health badge on its own labelled row (not 状态, which now
  // names the integration method), followed by the reason when one is set.
  const statusEntry = detail
    ? (ServerStatusMap[detail.status] ?? ServerStatusMap.NotSynced)
    : undefined;

  const infoItems: DescriptionsProps['items'] = [
    {
      key: 'path',
      label: intl.formatMessage({ id: 'mcp.detail.path' }),
      // The connect action sits next to the address it configures, like the
      // endpoint rows on other MCP consoles' detail pages.
      children: publicUrl ? (
        <Flex align="center" gap={4} style={{ minWidth: 0 }}>
          <span
            title={publicUrl}
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {publicUrl}
          </span>
          <CopyButton text={publicUrl} />
          <Button
            size="small"
            icon={<IconFont type="icon-code" className="font-size-16" />}
            onClick={() => setClientConfigOpen(true)}
          >
            {intl.formatMessage({ id: 'mcp.user.button.clientConfig' })}
          </Button>
        </Flex>
      ) : (
        '-'
      ),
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
    {
      key: 'state',
      label: intl.formatMessage({ id: 'mcp.table.state' }),
      children: detail
        ? intl.formatMessage({
            id: ServerStateTextMap[detail.state ?? 'enabled']
          })
        : '-'
    },
    // A delegated server (the built-in helper) runs as the caller and
    // authorizes each call itself: say so on a labelled line next to the
    // integration method, since its tool table is not editable here.
    ...(detail?.authz === 'delegated'
      ? [
          {
            key: 'authz',
            label: intl.formatMessage({ id: 'mcp.detail.authz' }),
            children: intl.formatMessage({ id: 'mcp.detail.authz.delegated' }),
            span: 2
          }
        ]
      : []),
    {
      key: 'health_status',
      label: intl.formatMessage({ id: 'mcp.detail.healthStatus' }),
      children:
        detail && statusEntry ? (
          <StatusTag
            statusValue={{
              status: statusEntry.status,
              text: intl.formatMessage({ id: statusEntry.textId }),
              message: detail.status_message || ''
            }}
          />
        ) : (
          '-'
        )
    },
    ...(detail?.status_reason
      ? [
          {
            key: 'status_reason',
            label: intl.formatMessage({ id: 'mcp.detail.statusReason' }),
            children: intl.formatMessage({
              id: StatusReasonTextMap[detail.status_reason]
            })
          }
        ]
      : []),
    {
      key: 'session_required',
      label: intl.formatMessage({ id: 'mcp.detail.session' }),
      children: detail
        ? intl.formatMessage({
            id: detail.session_required
              ? 'mcp.detail.session.required'
              : 'mcp.detail.session.notRequired'
          })
        : '-'
    },
    {
      key: 'protocol_version',
      label: intl.formatMessage({ id: 'mcp.detail.protocolVersion' }),
      children: detail?.protocol_version || '-'
    },
    ...(detail?.last_synced_at
      ? [
          {
            key: 'last_synced_at',
            label: intl.formatMessage({ id: 'mcp.detail.lastSynced' }),
            children: dayjs(detail.last_synced_at).format('YYYY-MM-DD HH:mm:ss')
          }
        ]
      : [])
  ];

  return (
    <>
      <HeaderLeft>
        <PageBreadcrumb items={breadcrumbItems} />
      </HeaderLeft>
      {/* A missing or non-numeric id is not a load: say so instead of
          spinning over an empty page. */}
      {!id && (
        <NoResult
          minHeight="calc(100vh - 300px)"
          loadend
          dataSource={[]}
          image={<IconFont type="icon-captive_portal" />}
          title={intl.formatMessage({ id: 'mcp.detail.notFound' })}
        />
      )}
      {id && failed && (
        <AlertBlockInfo
          type="danger"
          style={{ marginBottom: 12 }}
          message={
            <Flex align="center" justify="space-between" gap={12}>
              <span>{intl.formatMessage({ id: 'mcp.detail.loadFailed' })}</span>
              <Button
                type="link"
                size="small"
                loading={loading}
                onClick={loadDetail}
              >
                {intl.formatMessage({ id: 'common.button.retry' })}
              </Button>
            </Flex>
          }
        />
      )}
      <Spin spinning={loading}>
        {detail && (
          <>
            {(detail.status_message ||
              (detail.state === 'enabled' && detail.session_required)) && (
              <Flex vertical gap={12} style={{ marginBottom: 12 }}>
                {detail.status_message && (
                  <AlertBlockInfo
                    type={detail.status === 'Error' ? 'danger' : 'warning'}
                    message={detail.status_message}
                  />
                )}
                {/* An enabled server would join the hub, but the hub is
                    stateless: suggest the switch (or the direct path)
                    explicitly. */}
                {detail.state === 'enabled' && detail.session_required && (
                  <AlertBlockInfo
                    type="warning"
                    message={intl.formatMessage(
                      { id: 'mcp.detail.session.hubExcluded' },
                      { path: directPathOf(detail) }
                    )}
                  />
                )}
              </Flex>
            )}
            <CardWrapper style={{ padding: 0 }}>
              <div style={{ padding: '4px 16px 16px' }}>
                <Descriptions
                  column={2}
                  // The health badge moved into the labelled descriptions row,
                  // so the title stays the bare name.
                  title={
                    <span style={{ fontSize: 20, fontWeight: 500 }}>
                      {detail.name}
                    </span>
                  }
                  items={infoItems}
                />
              </div>
            </CardWrapper>

            <McpToolsGovernance
              // Keyed on the server: a failed load keeps the current
              // server's rows for an in-place retry, but a route change to
              // another server must not show the previous one's tools.
              key={id}
              id={id}
              accessPolicy={detail.access_policy}
              // The built-in helper's catalog is platform-seeded and
              // role-filtered by the server: read-only, no governance.
              readOnly={detail.authz === 'delegated'}
              // A sync changes the server's observed status and the last
              // sync time, not only the tool rows: reload the page's own
              // data with them.
              onSyncApplied={loadDetail}
            />
          </>
        )}
        <McpClientConfigModal
          open={clientConfigOpen}
          id={id}
          path={publicUrl}
          accessPolicy={detail?.access_policy}
          onCancel={() => setClientConfigOpen(false)}
        />
      </Spin>
    </>
  );
};

export default McpDetail;
