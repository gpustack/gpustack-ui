import type { ModelInstanceListItem } from '@/pages/llmodels/config/types';
import type {
  ModelMetric,
  ResourceDevice
} from '@/pages/llmodels/detail/config/types';
import type { ListItem } from '../../config/types';

export type ResourceTarget = {
  kind: 'worker' | 'gpu';
  id: string;
  deviceId?: string;
};
export type ResourceTab =
  | 'overview'
  | 'monitoring'
  | 'topology'
  | 'instances'
  | 'configuration';
export interface MonitoringFocus {
  section: string;
  portKey?: string;
}
export interface RDMAPortStatus {
  adapter: string;
  port: number;
  link_layer: string;
  state: string;
  state_code: number;
  phys_state: string;
  rate_gbps?: number | null;
  netdev?: string | null;
  pci_bdf?: string | null;
  numa_node?: number | null;
  supported_counters: string[];
}
export interface TopologyDeviceInfo {
  index: number;
  bdf?: string | null;
  uuid?: string | null;
  parent_uuid?: string | null;
  name?: string | null;
  cpu_affinity: string;
  numa_affinity: string;
  links_count?: number | null;
  links_active_count?: number | null;
  degraded: boolean;
}
export type TopologyTier =
  | 'self'
  | 'fast'
  | 'switch'
  | 'host'
  | 'cross_cpu'
  | 'unknown';
export interface WorkerTopology {
  manufacturer: string;
  devices: TopologyDeviceInfo[];
  distances: number[][];
  tiers: string[][];
  labels: string[][];
  cross_cpu_pairs: [number, number][];
  degraded_pairs: [number, number][];
  gpu_rdma_distances: number[][];
  gpu_rdma_tiers: string[][];
  gpu_rdma_labels: string[][];
  collected_at?: number | null;
}
export interface TimeScope {
  window: string;
  start?: number;
  end?: number;
}
export interface ResourcePlacement {
  worker_id: number;
  worker_name: string;
  worker_ip?: string | null;
  gpu_indexes: number[];
  is_main: boolean;
}
export interface ResourceAssociation {
  id: number;
  name: string;
  model_id: number;
  model_name: string;
  state: string;
  state_message?: string | null;
  download_progress?: number | null;
  sleep_status?: ModelInstanceListItem['sleep_status'];
  role?: string | null;
  backend?: string | null;
  backend_version?: string | null;
  gpu_device_ids: string[];
  spans_workers: boolean;
  placements?: ResourcePlacement[];
  placements_complete?: boolean;
}
export interface ResourceDetail {
  worker: ListItem;
  can_edit: boolean;
  cluster_name: string | null;
  selected_device_id: string | null;
  devices: ResourceDevice[];
  instances: ResourceAssociation[];
  rdma_ports?: RDMAPortStatus[];
  topology?: WorkerTopology | null;
}
export interface ResourceMetrics {
  worker_id: number;
  selected_device_id: string | null;
  source: 'hardware';
  available: boolean;
  reason: string | null;
  start: number;
  end: number;
  step: number;
  last_refreshed_at: number;
  history_scope: string;
  devices: ResourceDevice[];
  rdma_ports?: RDMAPortStatus[];
  metrics: Record<string, ModelMetric>;
}
