import { Flex, Typography } from 'antd';
import { formatTraceDuration, type TraceMessage } from './presentation';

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
    <Flex vertical gap={2}>
      <Typography.Text>
        {label} {formatTraceDuration(durationMs)}
      </Typography.Text>
      {firstResponseMs != null && (
        <Typography.Text type="secondary">
          {t('ttft')} {formatTraceDuration(firstResponseMs)}
        </Typography.Text>
      )}
    </Flex>
  );
}
