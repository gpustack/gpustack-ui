import { DownOutlined, RightOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Button, Flex, Typography } from 'antd';
import React, { useState } from 'react';
import {
  formatLaunchCommand,
  formatLaunchCommandLine
} from './reseed-injection';

interface LaunchCommandPreviewProps {
  tokens?: string[] | null;
  compact?: boolean;
  defaultExpanded?: boolean;
}

const LaunchCommandPreview: React.FC<LaunchCommandPreviewProps> = ({
  tokens,
  compact = false,
  defaultExpanded = false
}) => {
  const intl = useIntl();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const displayCommand = formatLaunchCommand(tokens);
  if (!displayCommand) {
    return null;
  }
  const copyCommand = formatLaunchCommandLine(tokens);
  const title = intl.formatMessage({
    id: 'models.form.pd.preview.launchCommand'
  });
  const note = intl.formatMessage({
    id: 'models.form.pd.preview.launchCommandNote'
  });

  return (
    <div
      data-launch-command-preview=""
      style={
        compact
          ? {
              marginTop: 4,
              border: '1px solid var(--ant-color-border-secondary)',
              borderRadius: 'var(--ant-border-radius, 6px)',
              background: 'var(--ant-color-bg-container)',
              padding: '6px 8px'
            }
          : {
              marginTop: 12,
              border: '1px solid var(--ant-color-border)',
              borderRadius: 6,
              padding: '10px 12px'
            }
      }
    >
      <Flex align="center" justify="space-between" gap={8}>
        <Button
          type="text"
          size="small"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          icon={
            expanded ? (
              <DownOutlined style={{ fontSize: 10 }} />
            ) : (
              <RightOutlined style={{ fontSize: 10 }} />
            )
          }
          style={{
            padding: 0,
            height: 'auto',
            border: 'none',
            background: 'transparent',
            color: 'var(--ant-color-text-secondary)',
            fontSize: compact ? 'var(--font-size-small, 12px)' : 13,
            textAlign: 'left',
            minWidth: 0
          }}
        >
          {title}
        </Button>
        <Typography.Text
          copyable={{ text: copyCommand }}
          style={{ flexShrink: 0, lineHeight: 1 }}
        />
      </Flex>
      {expanded && (
        <Flex vertical gap={6} style={{ marginTop: 8 }}>
          <pre
            style={{
              margin: 0,
              padding: '8px 10px',
              borderRadius: 'var(--ant-border-radius-sm, 4px)',
              border: '1px solid var(--ant-color-border-secondary)',
              background: 'var(--ant-color-fill-quaternary)',
              fontFamily:
                'var(--ant-font-family-code, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace)',
              fontSize: 'var(--font-size-small, 12px)',
              lineHeight: 1.5,
              whiteSpace: 'pre-wrap',
              overflowWrap: 'anywhere'
            }}
          >
            {displayCommand}
          </pre>
          <Typography.Text
            type="secondary"
            style={{
              fontSize: 'var(--font-size-small, 12px)',
              overflowWrap: 'anywhere'
            }}
          >
            {note}
          </Typography.Text>
        </Flex>
      )}
    </div>
  );
};

export default LaunchCommandPreview;
