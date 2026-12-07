export interface DashboardProps {
  resource_counts: {
    worker_count: number;
    gpu_count: number;
    model_count: number;
    model_instance_count: number;
  };
  system_load: {
    current: {
      cpu: number;
      ram: number;
      gpu: number;
      vram: number;
    };
    history: {
      cpu: {
        timestamp: number;
        value: number;
      }[];
      ram: {
        timestamp: number;
        value: number;
      }[];
      gpu: {
        timestamp: number;
        value: number;
      }[];
      vram: {
        timestamp: number;
        value: number;
      }[];
    };
  };
  model_usage: {
    api_request_history: any[];
    completion_token_history: any[];
    prompt_token_history: any[];
    top_users: {
      user_id: number;
      username: string;
      prompt_token_count: number;
      completion_token_count: number;
    }[];
  };
  active_models: any[];
}

export interface DashboardUsageData {
  api_request_history: any[];
  completion_token_history: any[];
  prompt_token_history: any[];
}

export interface TableRow {
  id: number;
  prompt_token_count: number;
  completion_token_count: number;
  operation: string;
  model_id: number;
  date: string;
  user_id: number;
  request_count: number;
}

export type DashboardPeriod = '24h' | '7d' | '30d';
export type DashboardMetric = 'total_tokens' | 'api_requests';

export interface DashboardFilters {
  period: DashboardPeriod;
  cluster_id?: number;
}

export interface DashboardMetrics {
  input_tokens: number;
  input_cached_tokens: number;
  output_tokens: number;
  total_tokens: number;
  api_requests: number;
  active_users: number;
}

export interface DashboardBucket extends DashboardMetrics {
  start: string;
  end: string;
}

export interface DashboardRank extends DashboardMetrics {
  id: number | null;
  name: string;
}

export interface DashboardApiKey extends DashboardRank {
  user_name?: string | null;
  deleted: boolean;
}

export interface DashboardRoute extends DashboardMetrics {
  key: string;
  id?: number | null;
  name: string;
  deleted: boolean;
}

export interface DashboardRouteTrend {
  key: string;
  total_tokens: number[];
  api_requests: number[];
}

export interface DashboardDeployment {
  id?: number;
  provider_id?: number;
  provider_name?: string;
  name: string;
  resource_claim?: { ram: number; vram: number };
  instance_count: number;
  token_count: number;
  period_token_count: number;
}

export interface DashboardResourceItem {
  id: number;
  name: string;
  state: string;
}

export interface DashboardResourceGroup {
  total: number;
  unhealthy: number;
  states: Record<string, number>;
  unhealthy_items: DashboardResourceItem[];
}

export interface DashboardResourceSummary {
  clusters: DashboardResourceGroup;
  workers: DashboardResourceGroup;
  gpus: DashboardResourceGroup;
  deployments: DashboardResourceGroup;
  replicas: DashboardResourceGroup;
  gpu_utilization?: number | null;
  vram_utilization?: number | null;
  vram_allocated?: number | null;
  vram_total?: number | null;
}

export interface DashboardOverview {
  period: DashboardPeriod;
  timezone: string;
  start: string;
  end: string;
  previous_start: string;
  previous_end: string;
  generated_at: string;
  current: DashboardMetrics;
  previous: DashboardMetrics;
  today: DashboardMetrics;
  lifetime: DashboardMetrics;
  buckets: DashboardBucket[];
  routes_by_tokens: DashboardRoute[];
  routes_by_requests: DashboardRoute[];
  route_trends?: DashboardRouteTrend[];
  route_count: number;
  users_by_tokens: DashboardRank[];
  users_by_requests: DashboardRank[];
  api_keys_by_tokens?: DashboardApiKey[];
  api_keys_by_requests?: DashboardApiKey[];
  active_models: DashboardDeployment[];
  clusters: { id: number; name: string }[];
  unassigned_cluster_requests: number;
  resources?: DashboardResourceSummary;
}

export type DashboardOverviewRequest = (
  filters: DashboardFilters,
  signal: AbortSignal
) => Promise<DashboardOverview>;

export interface DashboardPageProps {
  requestOverview?: DashboardOverviewRequest;
}
