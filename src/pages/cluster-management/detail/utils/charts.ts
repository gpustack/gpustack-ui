import type {
  MetricSeries,
  ModelMetric
} from '@/pages/llmodels/detail/config/types';
import { combineMemory } from '@/pages/resources/detail/utils/metrics';
import type { ClusterChartSpec } from '../config/types';

export interface ClusterChartLabels {
  avg: string;
  peak: string;
  actualUsed: string;
  physicalTotal: string;
  gpuUtilization: string;
  vramUtilization: string;
  vramCapacity: string;
  cpuUtilization: string;
  ramUtilization: string;
  ramCapacity: string;
  gpuUtilizationNote: string;
  vramUtilizationNote: string;
  vramCapacityNote: string;
  cpuUtilizationNote: string;
  ramUtilizationNote: string;
  ramCapacityNote: string;
}

const mapAvgPeakMetric = (
  metric: ModelMetric | undefined,
  avgLabel: string,
  peakLabel: string
): ModelMetric | undefined => {
  if (!metric) return undefined;
  const series: MetricSeries[] = metric.series.map((item) => {
    const label = item.statistic === 'max' ? peakLabel : avgLabel;
    return {
      ...item,
      statistic: 'current',
      compositionKey: item.statistic,
      name: label
    };
  });
  return {
    ...metric,
    series
  };
};

const combineClusterCapacity = (
  used: ModelMetric | undefined,
  total: ModelMetric | undefined,
  usedLabel: string,
  totalLabel: string
): ModelMetric | undefined => {
  if (!used && !total) return undefined;
  const labelSeries = (metric: ModelMetric | undefined, label: string) =>
    metric && {
      ...metric,
      series: metric.series.map((s) => ({ ...s, name: label }))
    };
  const combined = combineMemory(
    labelSeries(used, ''),
    labelSeries(total, ''),
    usedLabel,
    totalLabel
  );
  if (!combined) return undefined;
  return {
    ...combined,
    series: combined.series.map((s) => ({
      ...s,
      name: s.name.replace(/ · $/, '')
    }))
  };
};

export const buildClusterCharts = (
  metrics: Record<string, ModelMetric> | undefined,
  labels: ClusterChartLabels
): { gpu: ClusterChartSpec[]; host: ClusterChartSpec[] } => {
  const m = metrics || {};
  const avgPeakMeasures = [labels.avg, labels.peak];
  const capacityMeasures = [labels.actualUsed, labels.physicalTotal];

  return {
    gpu: [
      {
        key: 'gpu_utilization',
        title: labels.gpuUtilization,
        metric: mapAvgPeakMetric(m.gpu_utilization, labels.avg, labels.peak),
        measures: avgPeakMeasures,
        note: labels.gpuUtilizationNote
      },
      {
        key: 'vram_utilization',
        title: labels.vramUtilization,
        metric: mapAvgPeakMetric(m.vram_utilization, labels.avg, labels.peak),
        measures: avgPeakMeasures,
        note: labels.vramUtilizationNote
      },
      {
        key: 'vram_capacity',
        title: labels.vramCapacity,
        metric: combineClusterCapacity(
          m.gpu_memory_used,
          m.gpu_memory_total,
          labels.actualUsed,
          labels.physicalTotal
        ),
        measures: capacityMeasures,
        neutralMeasures: [labels.physicalTotal],
        note: labels.vramCapacityNote
      }
    ],
    host: [
      {
        key: 'host_cpu',
        title: labels.cpuUtilization,
        metric: mapAvgPeakMetric(m.host_cpu, labels.avg, labels.peak),
        measures: avgPeakMeasures,
        note: labels.cpuUtilizationNote
      },
      {
        key: 'host_memory_utilization',
        title: labels.ramUtilization,
        metric: mapAvgPeakMetric(
          m.host_memory_utilization,
          labels.avg,
          labels.peak
        ),
        measures: avgPeakMeasures,
        note: labels.ramUtilizationNote
      },
      {
        key: 'host_memory_capacity',
        title: labels.ramCapacity,
        metric: combineClusterCapacity(
          m.host_memory_used,
          m.host_memory_total,
          labels.actualUsed,
          labels.physicalTotal
        ),
        measures: capacityMeasures,
        neutralMeasures: [labels.physicalTotal],
        note: labels.ramCapacityNote
      }
    ]
  };
};
