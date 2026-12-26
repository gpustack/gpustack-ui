import McpToolsSection from '@/pages/gateway/mcp/components/mcp-tools-section';
import { StateStatusMap } from '@/pages/gateway/mcp/config/mcp-display';
import type { McpServerPublic } from '@/pages/gateway/mcp/config/types';
import { GSDrawer, StatusTag } from '@gpustack/core-ui';
import { Link, useIntl } from '@umijs/max';

interface McpToolsDrawerProps {
  open: boolean;
  server?: McpServerPublic;
  onClose: () => void;
}

const McpToolsDrawer: React.FC<McpToolsDrawerProps> = ({
  open,
  server,
  onClose
}) => {
  const intl = useIntl();
  const name = server?.display_name || server?.name || '';
  const state = !server
    ? null
    : server.enabled
      ? (StateStatusMap[server.state] ?? StateStatusMap.pending)
      : { status: 'inactive' as const, textId: 'common.status.disabled' };

  return (
    <GSDrawer
      open={open}
      onClose={onClose}
      destroyOnHidden
      size={640}
      footer={false}
      title={
        <span>
          <span className="flex-center" style={{ gap: 8 }}>
            {server ? (
              <Link to={`/models/mcp-servers/detail?id=${server.id}`}>
                {name}
              </Link>
            ) : (
              <span>{name}</span>
            )}
            {state && (
              <StatusTag
                statusValue={{
                  status: state.status,
                  text: intl.formatMessage({ id: state.textId }),
                  message: server?.state_message
                }}
              />
            )}
          </span>
          {server?.description && (
            <span
              style={{
                display: 'block',
                marginTop: 2,
                color: 'var(--ant-color-text-secondary)',
                fontSize: 12,
                fontWeight: 400
              }}
            >
              {server.description}
            </span>
          )}
        </span>
      }
      styles={{ body: { paddingInline: 16 } }}
    >
      <div
        style={{
          marginBottom: 12,
          color: 'var(--ant-color-text)',
          fontSize: 'var(--font-size-base)',
          fontWeight: 'var(--font-weight-medium)'
        }}
      >
        {intl.formatMessage({ id: 'mcp.tools.drawer.title' })}
      </div>
      {server && <McpToolsSection id={server.id} showTitle={false} />}
    </GSDrawer>
  );
};

export default McpToolsDrawer;
