import type { ModelMetric } from '@/pages/llmodels/detail/config/types';
import type { TimeScope } from '@/pages/resources/detail/config/types';

export type { TimeScope };

export type ClusterTab = 'overview' | 'monitoring' | 'workers' | 'gpus';

export interface ClusterMetrics {
  cluster_id: number;
  source: 'hardware';
  available: boolean;
  reason: string | null;
  start: number;
  end: number;
  step: number;
  last_refreshed_at: number;
  history_scope: string;
  worker_count: number;
  ready_worker_count: number;
  gpu_count: number;
  metrics: Record<string, ModelMetric>;
}

export interface ClusterChartSpec {
  key: string;
  title: string;
  metric?: ModelMetric;
  measures?: string[];
  neutralMeasures?: string[];
  note?: string;
}
