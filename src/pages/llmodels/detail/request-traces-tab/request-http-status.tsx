import { StatusDot } from '@gpustack/core-ui';
import { Tooltip } from 'antd';
import type { TraceMessage } from './presentation';
import styles from './request-http-status.module.less';
import type { TraceRecord } from './requests';

function httpTone(code: number | null, flags: Set<string>) {
  if (flags.has('DC')) return 'warning';
  if (flags.has('UT') || (code != null && code >= 400)) return 'error';
  if (code != null && code >= 200 && code < 300) return 'success';
  return 'inactive';
}

export default function RequestHttpStatus({
  observation,
  t
}: {
  observation: Pick<TraceRecord, 'status_code' | 'response_flags'>;
  t: TraceMessage;
}) {
  const { status_code: code, response_flags: responseFlags } = observation;
  const hasCode = code != null && code > 0;
  const flags = new Set(responseFlags?.split(',').map((flag) => flag.trim()));
  const notes: string[] = [];
  if (flags.has('DC')) {
    notes.push(
      hasCode ? `${t('httpStatus')}: ${code}` : t('disconnectedBeforeHeaders')
    );
  }
  if (flags.has('UT')) notes.push(t('upstreamTimeout'));
  if (!hasCode && !notes.length) return '—';

  const statusText = () => {
    if (flags.has('DC')) return t('disconnected');
    return hasCode ? String(code) : '—';
  };
  const status = (
    <StatusDot
      statusValue={{
        status: httpTone(code, flags),
        text: statusText()
      }}
      styles={
        notes.length > 0
          ? {
              text: {
                borderBlockEnd: '1px dashed var(--http-status-underline)',
                paddingBlockEnd: 2,
                whiteSpace: 'normal'
              }
            }
          : undefined
      }
    />
  );
  if (!notes.length) return status;

  return (
    <Tooltip
      title={notes.join(' · ')}
      trigger={['hover', 'focus']}
      destroyOnHidden
    >
      <span tabIndex={0} className={styles.trigger}>
        {status}
      </span>
    </Tooltip>
  );
}
