import type { MetricSeries, ModelMetric } from '../config/types';
import { selectRoleMetric } from './metrics';
import { pdUnsupportedMetric } from './pd-metrics';

export const observedCount = (value: number | null) =>
  value != null && Number.isSafeInteger(value) && value >= 0 ? value : null;

export const kvConductorIndexHistory = (metric?: ModelMetric, step = 0) => {
  const local = selectRoleMetric(metric, true, 'kv-conductor');
  if (
    local?.measurement_scope !== 'kv_conductor_index' ||
    local.kind !== 'gauge' ||
    local.unit !== 'blocks'
  )
    return pdUnsupportedMetric('blocks', 'kv_conductor_index', 'gauge');

  const series = local.series
    .filter((item) => item.statistic === 'current')
    .map((item) => {
      const points: MetricSeries['points'] = [];
      for (const [time, value] of item.points) {
        const count = observedCount(value);
        const previous = points.at(-1);
        // Prometheus omits steps without a sample. Supply one null so the
        // chart draws a gap even when every Conductor missed the same steps.
        if (
          count != null &&
          previous &&
          previous[1] != null &&
          step > 0 &&
          time - previous[0] > step
        )
          points.push([previous[0] + step, null]);
        points.push([time, count]);
      }
      return { ...item, points };
    });
  const summaries = local.summaries
    .filter((summary) => summary.statistic === 'current')
    .map((summary) => ({ ...summary, value: observedCount(summary.value) }));
  return { ...local, series, summaries };
};
