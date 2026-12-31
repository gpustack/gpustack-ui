import { AutoTooltip } from '@gpustack/core-ui';
import { Flex } from 'antd';
import { formatTraceDuration, type TraceMessage } from './presentation';

// Keep each measurement on one line in the fixed-height trace row.
function durationLine(label: string, ms: number, color: string) {
  return (
    <Flex gap={4} style={{ color }}>
      <AutoTooltip ghost>{label}</AutoTooltip>
      <span style={{ flexShrink: 0 }}>{formatTraceDuration(ms)}</span>
    </Flex>
  );
}

export default function RequestDurationCell({
  label,
  durationMs,
  firstResponseMs,
  t
}: {
  label: string;
  durationMs: number;
  firstResponseMs?: number | null;
  t: TraceMessage;
}) {
  return (
    <Flex vertical gap={2} style={{ minWidth: 0 }}>
      {durationLine(label, durationMs, 'var(--ant-color-text)')}
      {firstResponseMs != null &&
        durationLine(
          t('ttft'),
          firstResponseMs,
          'var(--ant-color-text-description)'
        )}
    </Flex>
  );
}
