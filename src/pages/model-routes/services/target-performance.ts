import type { ModelMetrics } from '../../llmodels/detail/config/types';
import {
  displayMetricValue,
  metricLowerBound,
  metricValue,
  selectRoleMetric
} from '../../llmodels/detail/utils/metrics';

export const performanceParams = {
  window: '15m',
  role: 'all',
  view: 'aggregate',
  section: 'llm',
  statistic: 'p99',
  summary_only: true
} as const;

// The monitoring tab uses Decode for PD engine latency and request counts.
// Whole-deployment output tokens are already scoped to the producing role.
export function performanceRows(metrics: ModelMetrics['metrics'], pd: boolean) {
  const fields = [
    ['routes.perf.throughput', 'output_tokens', 'rate'],
    ['routes.perf.running', 'running_requests', 'current'],
    ['routes.perf.waiting', 'waiting_requests', 'current'],
    ['modelMonitoring.metric.ttft', 'ttft', 'p99']
  ] as const;
  return fields.map(([label, key, stat]) => {
    const metric = selectRoleMetric(
      metrics[key],
      pd && key !== 'output_tokens',
      'decode'
    );
    // Never turn missing or stale samples into an idle engine. An aggregate
    // with multiple latency summaries has no single valid percentile.
    const value =
      metric?.status === 'available'
        ? displayMetricValue(
            metricValue(metric, stat),
            stat === 'current' ? undefined : metric.unit,
            key,
            stat === 'p99' ? metricLowerBound(metric, stat) : undefined
          )
        : '—';
    return { label, stat, value, metric };
  });
}
