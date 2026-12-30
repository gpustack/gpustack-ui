import { ColumnWrapper, CopyButton, GSDrawer } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex } from 'antd';
import type { McpTool } from '../config/types';
import McpToolTestPanel from './mcp-tool-test-panel';

interface McpToolTestDrawerProps {
  open: boolean;
  serverId: number;
  tool: McpTool | null;
  onClose: () => void;
}

const McpToolTestDrawer: React.FC<McpToolTestDrawerProps> = ({
  open,
  serverId,
  tool,
  onClose
}) => {
  const intl = useIntl();
  return (
    // The shared drawer shell (inset 8px, aligned close button); the body
    // scrolls through ColumnWrapper, with the drawer body itself locked.
    <GSDrawer
      open={open}
      onClose={onClose}
      width={640}
      destroyOnHidden
      styles={{ body: { overflowY: 'hidden' } }}
      title={
        <Flex align="center" gap={8}>
          <span>{intl.formatMessage({ id: 'mcp.toolTest.title' })}:</span>
          <span style={{ fontFamily: 'var(--ant-font-family-code)' }}>
            {tool?.name}
          </span>
          {tool && <CopyButton text={tool.name} />}
        </Flex>
      }
    >
      <ColumnWrapper>
        {tool?.description && (
          <div
            style={{
              color: 'var(--ant-color-text-secondary)',
              whiteSpace: 'pre-wrap',
              marginBottom: 16
            }}
          >
            {tool.description}
          </div>
        )}
        <McpToolTestPanel serverId={serverId} tool={tool} />
      </ColumnWrapper>
    </GSDrawer>
  );
};

export default McpToolTestDrawer;
