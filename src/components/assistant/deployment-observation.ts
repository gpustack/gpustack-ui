// Combine model and instance snapshots with watch events to determine progress.
// Decide here when observation can stop.

import {
  MODELS_API,
  queryModelDetail,
  queryModelInstancesList
} from '@/pages/llmodels/apis';
import {
  isRoleDraining,
  isRoleWaiting,
  orderedRoleStatus
} from '@/pages/llmodels/components/pd/role-status';
import {
  DegradationValueMap,
  RoleValueMap,
  isModelServable,
  isRestartInFlight,
  modelReplicaCounts
} from '@/pages/llmodels/config';
import type {
  DisaggregationSpec,
  RoleStatus,
  ScalingSchedule
} from '@/pages/llmodels/config/types';
import { modelTenantKey } from '@/pages/llmodels/model-changes';
import { isWaitingForSchedule } from '@/pages/llmodels/utils/deployment-lifecycle';
import { useChunkRequest } from '@gpustack/core-ui';
import { isAxiosError } from 'axios';
import { createElement, useCallback, useEffect, useRef, useState } from 'react';

const OBSERVE_MS = 180_000;

type Instance = Pick<
  Awaited<ReturnType<typeof queryModelInstancesList>>['items'][number],
  'id' | 'name' | 'state' | 'state_message' | 'download_progress' | 'role'
>;

type Progress = {
  kind:
    | 'waiting'
    | 'serving'
    | 'downloading'
    | 'starting'
    | 'partial'
    | 'ready'
    | 'stale'
    | 'blocked'
    | 'waitingForSchedule'
    | 'pausing'
    | 'paused'
    | 'deleting';
  instances: Instance[];
  ready: number;
  replicas: number;
  message?: string | null;
  roleStatus?: Record<string, RoleStatus> | null;
  degradations?: string[] | null;
  readiness?: DisaggregationSpec['readiness'] | null;
  isMultiRole?: boolean;
};
type Check =
  | Progress
  | {
      kind:
        | 'checking'
        | 'missing'
        | 'forbidden'
        | 'unavailable'
        | 'superseded'
        | 'scopeUnknown';
    };
type ObservationModel = {
  id: number;
  replicas: number;
  ready_replicas: number;
  scaling_schedule?: ScalingSchedule | null;
  configuration_fingerprint?: string;
  restarting_since?: string | null;
  state?: string | null;
  state_message?: string | null;
  roles?: { name: string; replicas: number }[] | null;
  role_status?: Record<string, RoleStatus> | null;
  disaggregation?: {
    mode?: string | null;
    readiness?: DisaggregationSpec['readiness'] | null;
  } | null;
  degradations?: string[] | null;
  stale?: boolean | null;
  deleted_at?: string | null;
};

export type DeploymentScope = Pick<
  ObservationModel,
  'configuration_fingerprint' | 'restarting_since'
>;

export type DeploymentTarget = {
  id: number;
  tenant: string;
  mode: 'deployment';
  scope: DeploymentScope;
};

type Target =
  | DeploymentTarget
  | { id: number; tenant: string; mode: 'deletion' };
type Event<T> = { type: number; data: T };

export function operationChanged(
  scope: DeploymentScope,
  model: ObservationModel
) {
  return (
    (scope.configuration_fingerprint != null &&
      model.configuration_fingerprint != null &&
      model.configuration_fingerprint !== scope.configuration_fingerprint) ||
    (scope.restarting_since !== undefined &&
      model.restarting_since != null &&
      model.restarting_since !== scope.restarting_since)
  );
}

export const isTerminalObservation = (check: { kind: string }) =>
  [
    'ready',
    'paused',
    'missing',
    'forbidden',
    'stale',
    'superseded',
    'scopeUnknown'
  ].includes(check.kind);

export function describeDeployment(
  model: Omit<ObservationModel, 'id'>,
  instances: Instance[]
): Progress {
  const running = instances.filter(({ state }) => state === 'running');
  const readiness = model.disaggregation?.readiness;
  const hasRoleStatus = !!Object.keys(model.role_status ?? {}).length;
  const isMultiRole = hasRoleStatus || !!model.roles?.length;
  const roleStatus = hasRoleStatus
    ? model.role_status
    : model.roles?.length
      ? Object.fromEntries(
          model.roles.map(({ name, replicas }) => [
            name,
            {
              desired: replicas ?? 1,
              ready: running.filter(({ role }) => role === name).length
            }
          ])
        )
      : undefined;
  const { ready, total: replicas } = modelReplicaCounts({
    ...model,
    role_status: roleStatus
  });
  // A running model may serve requests while the requested scale is converging.
  const serving = isModelServable(model);
  const hybridFallback =
    serving && model.degradations?.includes(DegradationValueMap.HybridFallback);
  const atTarget = roleStatus
    ? orderedRoleStatus(roleStatus).every(
        (role) => !isRoleWaiting(role) && !isRoleDraining(role)
      )
    : ready === replicas && running.length === replicas;

  let kind: Progress['kind'] = 'waiting';
  if (
    model.state === 'error' ||
    instances.some(({ role, state, state_message }) => {
      // Motor can serve both stages while P/D instances recover.
      if (
        hybridFallback &&
        (role === RoleValueMap.Prefill || role === RoleValueMap.Decode)
      ) {
        return false;
      }
      return (
        state === 'error' ||
        state === 'unreachable' ||
        (state === 'pending' && !!state_message?.trim())
      );
    })
  )
    kind = 'blocked';
  else if (model.replicas === 0) {
    if (isWaitingForSchedule(model)) kind = 'waitingForSchedule';
    else kind = instances.length ? 'pausing' : 'paused';
  } else if (isRestartInFlight(model.restarting_since)) kind = 'starting';
  else if (serving && atTarget) kind = model.stale ? 'stale' : 'ready';
  else if (serving && model.state && readiness !== 'all') kind = 'serving';
  else if (instances.some((instance) => instance.state === 'downloading'))
    kind = 'downloading';
  else if (
    isMultiRole &&
    (model.state === 'partial' || ready > 0 || running.length)
  )
    kind = 'partial';
  else if (
    instances.some((instance) =>
      ['scheduled', 'initializing', 'starting'].includes(instance.state)
    )
  )
    kind = 'starting';
  return {
    kind,
    ready,
    replicas,
    instances,
    message: model.state_message,
    roleStatus,
    degradations: model.degradations,
    readiness,
    isMultiRole
  };
}

function DeploymentWatch({
  target,
  publish,
  observedIds
}: {
  target: Target;
  publish: (check: Check, timedOut?: boolean) => void;
  observedIds: Set<number>;
}) {
  const { setChunkRequest: watchModel } = useChunkRequest();
  const { setChunkRequest: watchInstances } = useChunkRequest();

  useEffect(() => {
    const controller = new AbortController();
    const options = {
      signal: controller.signal,
      timeout: 8_000,
      skipErrorHandler: true
    };
    const current = () =>
      !controller.signal.aborted && target.tenant === modelTenantKey();
    let model: ObservationModel | undefined;
    const instances = new Map<number, Instance>();
    let snapshotLoaded = false;
    let restoreLineage = false;
    let snapshotVersion = 0;
    let pendingModel: Event<ObservationModel> | undefined;
    let pendingInstances: Event<Instance>[] = [];
    let last: Check = { kind: 'checking' };

    const update = (check: Check, timedOut = false) => {
      if (
        !current() ||
        last.kind === 'unavailable' ||
        isTerminalObservation(last)
      )
        return;
      last = check;
      publish(check, timedOut);
    };

    const render = () => {
      if (!model) return;
      if (target.mode === 'deletion') {
        update({
          kind: 'deleting',
          ready: model.ready_replicas,
          replicas: model.replicas,
          instances: []
        });
        return;
      }
      if (operationChanged(target.scope, model)) {
        update({ kind: 'superseded' });
        return;
      }
      if (!snapshotLoaded) return;
      const rows = [...instances.values()];
      if (restoreLineage && rows.length) {
        restoreLineage = false;
        if (observedIds.size && rows.every(({ id }) => !observedIds.has(id))) {
          update({ kind: 'scopeUnknown' });
          return;
        }
      }
      rows.forEach(({ id }) => observedIds.add(id));
      update(describeDeployment(model, rows));
    };
    const applyModel = (event: Event<ObservationModel>) => {
      if (event.type === 3) update({ kind: 'missing' });
      else model = event.data;
    };
    const applyInstance = (event: Event<Instance>) => {
      if (event.type === 3) instances.delete(event.data.id);
      else instances.set(event.data.id, event.data);
    };

    const snapshot = async () => {
      const version = ++snapshotVersion;
      snapshotLoaded = false;
      pendingModel = undefined;
      pendingInstances = [];
      try {
        const [row, result] = await Promise.all([
          queryModelDetail(target.id, options),
          target.mode === 'deployment'
            ? queryModelInstancesList(
                { id: target.id, page: 1, perPage: 100 },
                options
              )
            : undefined
        ]);
        if (!current() || snapshotVersion !== version) return;
        model = row;
        if (pendingModel) applyModel(pendingModel);
        if (result) {
          instances.clear();
          for (const instance of result.items ?? [])
            instances.set(instance.id, instance);
          restoreLineage = true;
        }
        pendingInstances.forEach(applyInstance);
        pendingInstances = [];
        snapshotLoaded = true;
        render();
      } catch (error) {
        if (!current() || snapshotVersion !== version) return;
        const status = isAxiosError(error) ? error.response?.status : undefined;
        update({
          kind:
            status === 404
              ? 'missing'
              : status === 403 || status === 401
                ? 'forbidden'
                : 'unavailable'
        });
      }
    };

    if (!current()) {
      publish({ kind: 'forbidden' });
      return;
    }
    void snapshot();
    const modelRequest = watchModel({
      url: MODELS_API,
      params: { id: target.id },
      handler: (events: Event<ObservationModel>[]) => {
        if (!current()) return;
        for (const event of events) {
          if (event.data.id !== target.id) continue;
          if (!snapshotLoaded) pendingModel = event;
          applyModel(event);
          render();
        }
      },
      beforeReconnect: snapshot
    });
    const instanceRequest =
      target.mode === 'deployment'
        ? watchInstances({
            url: `${MODELS_API}/${target.id}/instances`,
            handler: (events: Event<Instance>[]) => {
              if (!current()) return;
              if (!snapshotLoaded) pendingInstances.push(...events);
              else {
                events.forEach(applyInstance);
                render();
              }
            },
            // An empty reconnect buffer is not evidence that every instance exited.
            beforeReconnect: snapshot
          })
        : undefined;
    const timer = setTimeout(() => update(last, true), OBSERVE_MS);
    return () => {
      controller.abort();
      modelRequest.current?.cancel?.();
      instanceRequest?.current?.cancel?.();
      clearTimeout(timer);
    };
  }, [target, publish, observedIds]);
  return null;
}

export function useDeploymentObservation(
  target: Target | undefined,
  active: boolean,
  onRemoved?: (target: Target) => void
) {
  const [sample, setSample] = useState<{
    target: Target;
    check: Check;
    timedOut: boolean;
  }>();
  const [attempt, setAttempt] = useState(0);
  const lineage = useRef<{ target?: Target; ids: Set<number> }>();
  if (!lineage.current || lineage.current.target !== target) {
    lineage.current = { target, ids: new Set() };
  }
  const onRemovedRef = useRef(onRemoved);
  onRemovedRef.current = onRemoved;
  const current = sample?.target === target ? sample : undefined;
  const stopped =
    !!current &&
    (isTerminalObservation(current.check) ||
      current.check.kind === 'unavailable' ||
      current.timedOut);
  const publishSample = useCallback(
    (check: Check, timedOut = false) => {
      if (!target) return;
      setSample({ target, check, timedOut });
      if (check.kind === 'missing' && target.mode === 'deletion') {
        onRemovedRef.current?.(target);
      }
    },
    [target]
  );
  return {
    check: current?.check,
    timedOut: current?.timedOut,
    watch:
      target &&
      active &&
      !stopped &&
      createElement(DeploymentWatch, {
        key: `${target.id}:${attempt}`,
        target,
        observedIds: lineage.current.ids,
        publish: publishSample
      }),
    refresh: () => {
      setSample(undefined);
      setAttempt((previous) => previous + 1);
    }
  };
}
