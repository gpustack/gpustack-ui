import type { ListItem, ModelInstanceListItem } from '../../config/types';

type DeploymentRoles = Pick<
  ListItem,
  'roles' | 'role_status' | 'pd_running_plan'
>;
type InstanceRole = Pick<ModelInstanceListItem, 'role'>;

export const hasMonitoringRole = (
  role: string,
  model?: DeploymentRoles | null,
  instances?: InstanceRole[] | null
) =>
  !!(
    model?.pd_running_plan?.roles?.[role] ||
    model?.roles?.some((member) => member.name === role) ||
    model?.role_status?.[role] ||
    instances?.some((instance) => instance.role === role)
  );

export const monitoringRoleName = (role: string) =>
  (
    ({
      encoder: 'Encoder',
      prefill: 'Prefill',
      decode: 'Decode',
      router: 'Router',
      'kv-conductor': 'KV Conductor'
    }) as Record<string, string>
  )[role] || role;

export const encoderMetricKeys = [
  'encoder_requests',
  'encoder_pending_requests',
  'encoder_queue_wait',
  'encoder_preprocess',
  'encoder_forward',
  'encoder_transfer',
  'encoder_e2e',
  'encoder_cache_hit_rate'
] as const;
