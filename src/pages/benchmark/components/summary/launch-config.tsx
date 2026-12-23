import { useIntl } from '@umijs/max';
import { Flex } from 'antd';
import React from 'react';

export const envEntries = (env?: Record<string, string> | null): string[] =>
  Object.entries(env || {}).map(([key, value]) => `${key}=${value}`);

const sourceLabelStyle = {
  color: 'var(--ant-color-text-secondary)',
  fontSize: 'var(--ant-font-size-sm)',
  lineHeight: 'var(--ant-line-height-sm)'
};

const summaryGroupStyle = {
  borderInlineStart: 'var(--ant-line-width) solid var(--ant-color-border)',
  marginInlineStart: 'var(--ant-margin-xxs)',
  paddingInlineStart: 'var(--ant-padding-xs)'
};

// A member's launch setting in two parts: what the user configured and what
// GPUStack added on top. The single-member summary labels injected
// settings even when the user left the configuration empty.
const LaunchConfig: React.FC<{
  configured: string[];
  injected: string[];
  render: (item: string) => React.ReactNode;
  listStyle?: React.CSSProperties;
  layout?: 'summary' | 'table';
}> = ({ configured, injected, render, listStyle, layout = 'table' }) => {
  const intl = useIntl();
  if (!configured.length && !injected.length) {
    return '-';
  }
  const summary = layout === 'summary';
  const labelled = injected.length > 0 && (configured.length > 0 || summary);
  const group = (labelId: string, items: string[]) =>
    items.length > 0 && (
      <Flex
        vertical
        gap={4}
        style={labelled && summary ? summaryGroupStyle : undefined}
      >
        {labelled && (
          <span style={sourceLabelStyle}>
            {intl.formatMessage({ id: labelId })}
          </span>
        )}
        <Flex gap={'4px 8px'} wrap="wrap" style={listStyle}>
          {items.map((item, index) => (
            // A flag can repeat on one command line, so the text alone is
            // not a unique key.
            <React.Fragment key={`${item}-${index}`}>
              {render(item)}
            </React.Fragment>
          ))}
        </Flex>
      </Flex>
    );
  return (
    <Flex vertical gap={8}>
      {group('models.instance.params.configured', configured)}
      {group('benchmark.detail.members.autoInjected', injected)}
    </Flex>
  );
};

export default LaunchConfig;
