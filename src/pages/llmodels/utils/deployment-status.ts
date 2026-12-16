import { StatusMaps } from '@/config';
import type { StatusType } from '@/config/types';
import {
  InstanceStatusMap,
  InstanceStatusMapValue,
  modelReplicaCounts,
  ModelStateLabelMap,
  ModelStateMap,
  ModelStateValueMap,
  MyModelsStatusLabelMap,
  MyModelsStatusValueMap
} from '../config';
import type { ListItem, ModelInstanceListItem } from '../config/types';
import { isSchedulePaused, isWaitingForSchedule } from './deployment-lifecycle';

type IntlLike = {
  formatMessage: (
    descriptor: { id: string },
    values?: Record<string, any>
  ) => string;
};

export interface DeploymentStatus {
  inactive: boolean;
  deleting: boolean;
  status: StatusType;
  text: string;
  message: string;
}

export interface DeploymentStatusOptions {
  ready?: number;
  instances?: Pick<ModelInstanceListItem, 'state' | 'state_message'>[] | null;
}

// Diagnostic priority order for unready instance states when the model-level
// `state_message` is empty (e.g. worker offline -> `unreachable`, or instances
// still starting/downloading).
const UNREADY_INSTANCE_STATE_ORDER = [
  InstanceStatusMap.Unreachable,
  InstanceStatusMap.Error,
  InstanceStatusMap.Pending,
  InstanceStatusMap.Scheduled,
  InstanceStatusMap.Analyzing,
  InstanceStatusMap.Initializing,
  InstanceStatusMap.Downloading,
  InstanceStatusMap.Starting,
  InstanceStatusMap.Unknown
];

function summarizeUnreadyInstances(
  instances?: Pick<ModelInstanceListItem, 'state' | 'state_message'>[] | null
): string {
  if (!instances?.length) {
    return '';
  }

  const unready = instances.filter(
    (instance) =>
      !!instance.state && instance.state !== InstanceStatusMap.Running
  );
  if (!unready.length) {
    return '';
  }

  const counts = new Map<string, number>();
  const messagesByState = new Map<string, Set<string>>();
  for (const instance of unready) {
    const state = instance.state;
    counts.set(state, (counts.get(state) ?? 0) + 1);
    const trimmed = instance.state_message?.trim();
    if (trimmed) {
      let messages = messagesByState.get(state);
      if (!messages) {
        messages = new Set<string>();
        messagesByState.set(state, messages);
      }
      messages.add(trimmed);
    }
  }

  const presentStates = [...counts.keys()];
  const orderedStates = [
    ...UNREADY_INSTANCE_STATE_ORDER.filter((state) => counts.has(state)),
    ...presentStates.filter(
      (state) => !UNREADY_INSTANCE_STATE_ORDER.includes(state)
    )
  ];

  const breakdown = orderedStates
    .map(
      (state) =>
        `${counts.get(state)} ${InstanceStatusMapValue[state] || state}`
    )
    .join(', ');

  const uniqueMessages = new Set<string>();
  for (const state of orderedStates) {
    for (const msg of messagesByState.get(state) ?? []) {
      uniqueMessages.add(msg);
    }
  }

  if (!uniqueMessages.size) {
    return breakdown;
  }

  return [breakdown, ...uniqueMessages].join('\n');
}

export function getDeploymentStatus(
  model: ListItem,
  intl: IntlLike,
  options: DeploymentStatusOptions = {}
): DeploymentStatus {
  const ready = options.ready ?? modelReplicaCounts(model).ready;

  if (model.deleted_at) {
    return {
      inactive: false,
      deleting: true,
      status: StatusMaps.transitioning,
      text: intl.formatMessage({ id: 'models.table.delete.pending' }),
      message: ''
    };
  }

  const paused = isSchedulePaused(model);
  const waiting = isWaitingForSchedule(model);
  if (paused || waiting || (model.replicas === 0 && ready === 0)) {
    const text = intl.formatMessage({
      id: paused
        ? 'models.scaling.paused'
        : waiting
          ? 'models.scaling.waiting'
          : MyModelsStatusLabelMap[MyModelsStatusValueMap.Stopped]
    });
    return {
      inactive: true,
      deleting: false,
      status: StatusMaps.inactive,
      text,
      message: ''
    };
  }

  // The backend state can be absent until the first reconciliation.
  const state =
    model.state ||
    (ready > 0 ? ModelStateValueMap.Running : ModelStateValueMap.Pending);
  const instanceReason =
    ready === 0 &&
    (state === ModelStateValueMap.Pending || state === ModelStateValueMap.Error)
      ? summarizeUnreadyInstances(options.instances)
      : '';

  return {
    inactive: false,
    deleting: false,
    status: ModelStateMap[state] || StatusMaps.inactive,
    text: ModelStateLabelMap[state]
      ? intl.formatMessage({ id: ModelStateLabelMap[state] })
      : state,
    message:
      model.state_message ||
      instanceReason ||
      (state === ModelStateValueMap.Pending && ready === 0
        ? intl.formatMessage({ id: 'models.state.pending.noReadyInstances' })
        : '')
  };
}
