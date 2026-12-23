import type { RouteItem } from './types';

export interface DeploymentReplicas {
  model_id: number;
  ready_replicas: number | null;
  replicas: number | null;
}

export interface RoleCapacity {
  deployments?: DeploymentReplicas[] | null;
  local_total: number;
  local_ready: number;
  external_total: number;
  external_enabled: number;
}

export const observationWindows = [1, 5, 15] as const;
export type ObservationWindow = (typeof observationWindows)[number];

export interface UsageEvidence {
  limit_reason?: 'volume' | 'timeout' | null;
  attempts_may_be_missing?: boolean;
  status: 'available' | 'partial' | 'insufficient' | 'limited';
  start: string;
  end: string;
  last_backup_at: string | null;
  last_primary_at: string | null;
}

export interface RouteObservation {
  route_id: number;
  control: {
    primary: RoleCapacity;
    backup: RoleCapacity;
    flags: string[];
    changed_at?: string | null;
  };
  usage: UsageEvidence | null;
}

export interface ReportCounts {
  requests: number;
  backup_requests: number;
  backup_success: number;
  primary_success: number;
  no_success: number;
  unknown: number;
}

export interface TargetResult {
  name: string | null;
  target_id: number;
  role: 'primary' | 'backup';
  source: 'model' | 'provider';
  model_id: number | null;
  provider_id: number | null;
  requests: number;
  success: number;
}

export interface RouteDetails extends RouteObservation {
  as_of: string;
  window: ReportCounts | null;
  minutes: (ReportCounts & { start: string })[];
  targets: TargetResult[];
}

export interface RouteAttention {
  counts: { total: number; control: number };
  items: { route: RouteItem; summary: RouteObservation; kind: 'control' }[];
}
