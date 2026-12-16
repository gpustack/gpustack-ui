import TimeRangeControl from '@/pages/_components/monitoring/time-range-control';
import { useIntl } from '@umijs/max';
import { FALLBACK_MONITORING_CAPABILITIES, QUICK_TIME_RANGES } from '../config';
import type { TraceTimeRange } from './requests';
import { defaultTraceWindow } from './use-trace-data';

const traceRangeCapabilities = {
  data: {
    ...FALLBACK_MONITORING_CAPABILITIES,
    min_query_seconds: 1,
    supports_custom_range: true
  },
  stale: false
};

export default function TraceTimeRangeControl({
  value = { window: defaultTraceWindow },
  onChange
}: {
  value?: TraceTimeRange;
  onChange?: (range: TraceTimeRange) => void;
}) {
  const intl = useIntl();
  return (
    <TimeRangeControl
      scope={
        'start' in value ? { window: defaultTraceWindow, ...value } : value
      }
      capabilities={traceRangeCapabilities}
      showRetention={false}
      showLabel={false}
      historyNote={intl.formatMessage({ id: 'requestTracing.historyNote' })}
      changeScope={({ window, start, end }) => {
        if (start !== undefined && end !== undefined) {
          onChange?.({ start, end });
          return;
        }
        const preset = QUICK_TIME_RANGES.find(([option]) => option === window);
        if (preset) onChange?.({ window: preset[0] });
      }}
    />
  );
}
