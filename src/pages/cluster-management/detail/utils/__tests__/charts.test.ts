import type { ModelMetric } from '@/pages/llmodels/detail/config/types';
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildClusterCharts, type ClusterChartLabels } from '../charts';

const labels: ClusterChartLabels = {
  avg: 'Average',
  peak: 'Peak',
  actualUsed: 'Actual Used',
  physicalTotal: 'Physical Total',
  gpuUtilization: 'GPU Utilization',
  vramUtilization: 'VRAM Utilization',
  vramCapacity: 'VRAM Capacity',
  cpuUtilization: 'CPU Utilization',
  ramUtilization: 'RAM Utilization',
  ramCapacity: 'Host Memory Capacity',
  gpuUtilizationNote: 'gpu note',
  vramUtilizationNote: 'vram note',
  vramCapacityNote: 'vram cap note',
  cpuUtilizationNote: 'cpu note',
  ramUtilizationNote: 'ram note',
  ramCapacityNote: 'ram cap note'
};

const sampleAvgMax = (avg: number, max: number): ModelMetric => ({
  kind: 'gauge',
  unit: 'percent',
  measurement_scope: 'cluster_gpu',
  status: 'available',
  reason: null,
  supported_statistics: ['avg', 'max'],
  series: [
    { name: 'avg', statistic: 'avg', dimensions: {}, points: [[1000, avg]] },
    { name: 'max', statistic: 'max', dimensions: {}, points: [[1000, max]] }
  ],
  summaries: [
    { statistic: 'avg', dimensions: {}, value: avg },
    { statistic: 'max', dimensions: {}, value: max }
  ]
});

const sampleSum = (name: string, value: number): ModelMetric => ({
  kind: 'gauge',
  unit: 'bytes',
  measurement_scope: 'cluster_gpu',
  status: 'available',
  reason: null,
  supported_statistics: ['current'],
  series: [
    { name, statistic: 'current', dimensions: {}, points: [[1000, value]] }
  ],
  summaries: [{ statistic: 'current', dimensions: {}, value }]
});

test('buildClusterCharts maps avg/max utilization and used/total capacity series', () => {
  const result = buildClusterCharts(
    {
      gpu_utilization: sampleAvgMax(45, 92),
      vram_utilization: sampleAvgMax(60, 88),
      gpu_memory_used: sampleSum('gpu_memory_used', 100),
      gpu_memory_total: sampleSum('gpu_memory_total', 200),
      host_cpu: sampleAvgMax(30, 75),
      host_memory_utilization: sampleAvgMax(50, 82),
      host_memory_used: sampleSum('host_memory_used', 400),
      host_memory_total: sampleSum('host_memory_total', 800)
    },
    labels
  );

  assert.equal(result.gpu.length, 3);
  assert.equal(result.host.length, 3);

  const gpuUtil = result.gpu[0];
  assert.deepEqual(gpuUtil.measures, ['Average', 'Peak']);
  assert.deepEqual(
    gpuUtil.metric?.series.map((s) => ({
      name: s.name,
      compositionKey: s.compositionKey,
      statistic: s.statistic,
      points: s.points
    })),
    [
      {
        name: 'Average',
        compositionKey: 'avg',
        statistic: 'current',
        points: [[1000, 45]]
      },
      {
        name: 'Peak',
        compositionKey: 'max',
        statistic: 'current',
        points: [[1000, 92]]
      }
    ]
  );

  const vramCap = result.gpu[2];
  assert.deepEqual(vramCap.measures, ['Actual Used', 'Physical Total']);
  assert.deepEqual(vramCap.neutralMeasures, ['Physical Total']);
  assert.deepEqual(
    vramCap.metric?.series.map((s) => s.name),
    ['Actual Used', 'Physical Total']
  );

  const ramCap = result.host[2];
  assert.deepEqual(ramCap.neutralMeasures, ['Physical Total']);
  assert.deepEqual(
    ramCap.metric?.series.map((s) => s.name),
    ['Actual Used', 'Physical Total']
  );
});

test('buildClusterCharts handles missing metrics without throwing', () => {
  const result = buildClusterCharts(undefined, labels);
  assert.equal(result.gpu[0].metric, undefined);
  assert.equal(result.gpu[2].metric, undefined);
  assert.equal(result.host[0].metric, undefined);
  assert.equal(result.host[2].metric, undefined);
});
