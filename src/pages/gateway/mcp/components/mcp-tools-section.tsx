import { AlertBlockInfo, CardWrapper } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Button, Collapse, Flex, Spin } from 'antd';
import { createStyles } from 'antd-style';
import { useEffect, useState } from 'react';
import { discoverMcpTools } from '../apis';
import type { McpTool, McpToolsResult } from '../config/types';
import McpCodeBlock from './mcp-code-block';

const useStyles = createStyles(({ css }) => ({
  // Same treatment as kv-cache's `SubTitle` (itself aligned to core-ui's
  // SectionTitle): detail-page block headings separate large blocks, so only
  // the vertical rhythm is local.
  subTitle: css`
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-medium);
    color: var(--ant-color-text);
    margin-block: 24px 16px;
  `
}));

// Schema JSON is the bulk of a tool card, so it starts folded and scrolls
// once expanded instead of pushing the rest of the page away.
const SCHEMA_MAX_HEIGHT = 360;

const ToolCard: React.FC<{ tool: McpTool; index: number }> = ({
  tool,
  index
}) => {
  const intl = useIntl();
  const [expanded, setExpanded] = useState(false);
  const description = tool.description ?? '';
  // ~3 lines of card text; the toggle only appears when the description
  // actually overflows it.
  const descriptionLong = description.length > 220;

  return (
    <CardWrapper style={{ padding: 0 }}>
      <div style={{ padding: 12 }}>
        <div style={{ fontWeight: 600 }}>{tool.name}</div>
        {description && (
          <div
            style={{
              marginTop: 4,
              display: '-webkit-box',
              WebkitBoxOrient: 'vertical',
              WebkitLineClamp: expanded ? 'unset' : 3,
              overflow: 'hidden',
              whiteSpace: 'pre-wrap',
              color: 'var(--ant-color-text-secondary)',
              fontSize: 13
            }}
          >
            {description}
          </div>
        )}
        {descriptionLong && (
          <Button
            type="link"
            size="small"
            style={{ paddingInline: 0, marginTop: 2 }}
            onClick={() => setExpanded((prev) => !prev)}
          >
            {intl.formatMessage({
              id: expanded ? 'common.button.collapse' : 'common.button.expand'
            })}
          </Button>
        )}
        {tool.inputSchema && (
          <Collapse
            ghost
            size="small"
            style={{ marginTop: 4 }}
            items={[
              {
                key: String(index),
                label: intl.formatMessage({ id: 'mcp.detail.tools.schema' }),
                children: (
                  <div
                    style={{ maxHeight: SCHEMA_MAX_HEIGHT, overflow: 'auto' }}
                  >
                    <McpCodeBlock
                      value={JSON.stringify(tool.inputSchema, null, 2)}
                    />
                  </div>
                )
              }
            ]}
          />
        )}
      </div>
    </CardWrapper>
  );
};

interface McpToolsSectionProps {
  id: number;
  // The member detail page nests the section under a page-level tab, where a
  // second "Tools" heading would repeat the tab label.
  showTitle?: boolean;
}

const McpToolsSection: React.FC<McpToolsSectionProps> = ({
  id,
  showTitle = true
}) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const [tools, setTools] = useState<McpToolsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const loadTools = useMemoizedFn(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setTools(await discoverMcpTools(id));
    } catch (error) {
      // The request layer already showed the error toast; the section keeps
      // an inline state so the user can retry in place.
      setTools(null);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  });

  useEffect(() => {
    loadTools();
  }, [id]);

  const errorMessage = failed
    ? intl.formatMessage({ id: 'mcp.detail.tools.failed' })
    : tools?.state_message;

  return (
    <>
      <Flex
        align="center"
        justify="space-between"
        className={showTitle ? styles.subTitle : undefined}
        style={showTitle ? undefined : { marginBottom: 12 }}
      >
        <span>
          {showTitle && intl.formatMessage({ id: 'mcp.detail.tools.title' })}
        </span>
        <Button size="small" loading={loading} onClick={loadTools}>
          {intl.formatMessage({ id: 'common.button.refresh' })}
        </Button>
      </Flex>
      {errorMessage && (
        <AlertBlockInfo
          type="danger"
          style={{ marginBottom: 12 }}
          message={
            <Flex align="center" justify="space-between" gap={12}>
              <span>{errorMessage}</span>
              <Button
                type="link"
                size="small"
                loading={loading}
                onClick={loadTools}
              >
                {intl.formatMessage({ id: 'common.button.retry' })}
              </Button>
            </Flex>
          }
        />
      )}
      <Spin spinning={loading}>
        <div style={{ display: 'grid', gap: 8 }}>
          {(tools?.tools ?? []).map((tool: McpTool, index: number) => (
            <ToolCard key={tool.name} tool={tool} index={index} />
          ))}
          {!loading && !errorMessage && !tools?.tools?.length && (
            <div style={{ color: 'var(--ant-color-text-secondary)' }}>
              {intl.formatMessage({ id: 'mcp.detail.tools.empty' })}
            </div>
          )}
        </div>
      </Spin>
    </>
  );
};

export default McpToolsSection;
