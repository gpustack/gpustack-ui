import { CopyButton } from '@gpustack/core-ui';

// A lightweight read-only code block: a pre with a copy button, for compact
// spots (expanded rows, result panels) where the full HighlightCode viewer
// with its header would be too heavy.
const McpCodeBlock: React.FC<{ value?: string }> = ({ value }) => (
  <div
    style={{
      position: 'relative',
      padding: 12,
      background: 'var(--ant-color-fill-tertiary)',
      borderRadius: 6
    }}
  >
    <div style={{ position: 'absolute', top: 8, right: 8 }}>
      <CopyButton text={value ?? ''} />
    </div>
    <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
      {value}
    </pre>
  </div>
);

export default McpCodeBlock;
