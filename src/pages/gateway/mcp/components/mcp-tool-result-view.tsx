import { CopyButton, IconFont } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Collapse, Flex, Tag } from 'antd';
import type { McpToolCallResult } from '../config/types';
import McpCodeBlock from './mcp-code-block';
// The shared thin scrollbar for the block's overflow regions; imported here
// because the playground mounts this component outside the management pages.
import '../style/mcp.less';

// MCP's CallToolResult is a fixed shape: a list of typed content blocks plus
// an optional structured payload. Blocks are rendered by type so an image or
// a file reads as what it is instead of as base64 inside JSON.
type ContentBlock = {
  type?: string;
  text?: string;
  data?: string;
  mimeType?: string;
  resource?: {
    uri?: string;
    mimeType?: string;
    text?: string;
    blob?: string;
  };
};

const dataUrl = (mimeType: string | undefined, data: string) =>
  `data:${mimeType || 'application/octet-stream'};base64,${data}`;

const blockLabel = (block: ContentBlock) => {
  switch (block.type) {
    case 'image':
      return { color: 'purple', key: 'mcp.toolTest.block.image' };
    case 'audio':
      return { color: 'geekblue', key: 'mcp.toolTest.block.audio' };
    case 'resource':
      return { color: 'cyan', key: 'mcp.toolTest.block.resource' };
    default:
      return { color: 'default', key: 'mcp.toolTest.block.text' };
  }
};

const McpToolResultView: React.FC<{ result: McpToolCallResult }> = ({
  result
}) => {
  const intl = useIntl();
  const blocks: ContentBlock[] = Array.isArray(result.result?.content)
    ? result.result.content
    : [];
  const structured = result.result?.structuredContent;

  return (
    <div style={{ padding: 12, display: 'grid', gap: 12 }}>
      {blocks.map((block, index) => {
        const label = blockLabel(block);
        let body: React.ReactNode = null;
        if (block.type === 'image' && block.data) {
          const url = dataUrl(block.mimeType, block.data);
          body = (
            <Flex vertical gap={8}>
              <img
                src={url}
                alt=""
                style={{ maxWidth: '100%', maxHeight: 320, borderRadius: 6 }}
              />
              <a href={url} download={`image-${index + 1}`}>
                {intl.formatMessage({ id: 'common.button.download' })}
              </a>
            </Flex>
          );
        } else if (block.type === 'audio' && block.data) {
          body = <audio controls src={dataUrl(block.mimeType, block.data)} />;
        } else if (block.type === 'resource' && block.resource) {
          const resource = block.resource;
          body = (
            <Flex vertical gap={6}>
              <Flex align="center" gap={8} wrap>
                <span
                  style={{
                    fontFamily: 'var(--ant-font-family-code)',
                    fontSize: 12,
                    wordBreak: 'break-all'
                  }}
                >
                  {resource.uri || '-'}
                </span>
                {resource.mimeType && <Tag>{resource.mimeType}</Tag>}
                {resource.blob && (
                  <a
                    href={dataUrl(resource.mimeType, resource.blob)}
                    download={`resource-${index + 1}`}
                  >
                    {intl.formatMessage({ id: 'common.button.download' })}
                  </a>
                )}
              </Flex>
              {resource.text && (
                <pre
                  className="mcp-thin-scroll"
                  style={{
                    margin: 0,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-all',
                    fontFamily: 'var(--ant-font-family-code)',
                    fontSize: 13,
                    maxHeight: 320,
                    overflow: 'auto'
                  }}
                >
                  {resource.text}
                </pre>
              )}
            </Flex>
          );
        } else {
          body = (
            <pre
              style={{
                margin: 0,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                fontFamily: 'var(--ant-font-family-code)',
                fontSize: 13,
                lineHeight: 1.6
              }}
            >
              {block.text ?? JSON.stringify(block, null, 2)}
            </pre>
          );
        }
        return (
          <div
            key={index}
            style={{
              padding: 12,
              background: 'var(--ant-color-fill-quaternary)',
              borderRadius: 6
            }}
          >
            <Flex
              align="center"
              justify="space-between"
              style={{ marginBottom: 8 }}
            >
              <Tag color={label.color}>
                {intl.formatMessage({ id: label.key })}
              </Tag>
              {block.text && <CopyButton text={block.text} />}
            </Flex>
            {body}
          </div>
        );
      })}
      {/* A structured-only result is shown by the collapse below; dumping
          the whole result here as well would present the same payload
          twice. */}
      {blocks.length === 0 && structured === undefined && (
        <McpCodeBlock value={JSON.stringify(result.result, null, 2)} />
      )}
      {structured !== undefined && (
        <Collapse
          ghost
          size="small"
          items={[
            {
              key: 'structured',
              label: (
                <Flex align="center" gap={6}>
                  <IconFont type="icon-code" className="font-size-14" />
                  <span style={{ fontFamily: 'var(--ant-font-family-code)' }}>
                    structuredContent
                  </span>
                </Flex>
              ),
              children: (
                <div
                  className="mcp-thin-scroll"
                  style={{ maxHeight: 360, overflow: 'auto' }}
                >
                  <McpCodeBlock value={JSON.stringify(structured, null, 2)} />
                </div>
              )
            }
          ]}
        />
      )}
    </div>
  );
};

export default McpToolResultView;
