import type { ListItem } from '../config/types';

type DeploymentLifecycle = Pick<
  ListItem,
  'replicas' | 'scaling_schedule' | 'deleted_at'
>;

export const isSchedulePaused = (record: DeploymentLifecycle) =>
  !!record.scaling_schedule?.enabled && !!record.scaling_schedule.paused;

export const isWaitingForSchedule = (record: DeploymentLifecycle) =>
  !!record.scaling_schedule?.enabled &&
  !isSchedulePaused(record) &&
  record.replicas === 0;

export const canResumeDeployment = (record: DeploymentLifecycle) =>
  !record.deleted_at &&
  (isSchedulePaused(record) ||
    (record.replicas === 0 && !record.scaling_schedule?.enabled));

export const canPauseDeployment = (record: DeploymentLifecycle) =>
  !record.deleted_at &&
  !isSchedulePaused(record) &&
  (record.replicas > 0 || !!record.scaling_schedule?.enabled);

export const getDeploymentFormReplicas = (
  record?: Partial<DeploymentLifecycle>
) => {
  if (record?.scaling_schedule?.enabled) {
    return record.scaling_schedule.baseline_replicas ?? record.replicas ?? 1;
  }
  return record?.replicas ?? 1;
};
