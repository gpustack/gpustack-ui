import { AutoTooltip, ThemeTag } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex } from 'antd';
import React from 'react';

export const envEntries = (env?: Record<string, string> | null): string[] =>
  Object.entries(env || {}).map(([key, value]) => `${key}=${value}`);

export const LAUNCH_CONFIG_COLUMN_WIDTH = 360;

export const renderLaunchParameter = (parameter: string) => (
  <span style={{ minWidth: 0, maxWidth: '100%', overflowWrap: 'anywhere' }}>
    {parameter}
  </span>
);

export const renderLaunchEnv = (entry: string) => (
  <ThemeTag style={{ maxWidth: '100%' }}>
    <AutoTooltip ghost minWidth={0}>
      {entry}
    </AutoTooltip>
  </ThemeTag>
);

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

const tableConfigStyle = {
  // An intrinsic-width table column can grow to fit the widest cell.
  maxWidth: `calc(${LAUNCH_CONFIG_COLUMN_WIDTH}px - 2 * var(--ant-table-cell-padding-inline-sm, var(--ant-padding-xs, 8px)))`
};

// A member's launch setting in two parts: what the user configured and what
// GPUStack added on top. Label injected settings so rows with one source retain
// their provenance.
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
  const labelled = injected.length > 0;
  const group = (labelId: string, items: string[]) => {
    if (!items.length) {
      return null;
    }
    const label = labelled ? intl.formatMessage({ id: labelId }) : undefined;
    return (
      <Flex
        vertical
        gap={4}
        role={label ? 'group' : undefined}
        aria-label={label}
        style={labelled && summary ? summaryGroupStyle : undefined}
      >
        {label && <span style={sourceLabelStyle}>{label}</span>}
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
  };
  return (
    <Flex
      vertical
      gap={8}
      style={summary ? { minWidth: 0, maxWidth: '100%' } : tableConfigStyle}
    >
      {group('models.instance.params.configured', configured)}
      {group('benchmark.detail.members.autoInjected', injected)}
    </Flex>
  );
};

export default LaunchConfig;
