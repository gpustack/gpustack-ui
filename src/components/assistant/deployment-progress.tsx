// Display observed deployment progress and report outcomes to the conversation.
// Keep readiness and pause rules in deployment-observation.ts.

import { MODEL_INSTANCE_API } from '@/pages/llmodels/apis';
import {
  orderedRoleStatus,
  roleLabel
} from '@/pages/llmodels/components/pd/role-status';
import type { ViewModalProps } from '@/pages/llmodels/components/view-logs-modal';
import {
  DegradationLabelMap,
  InstanceRealtimeLogStatus,
  InstanceStatusMapValue
} from '@/pages/llmodels/config';
import { PageSize, TextAttribute } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Flex, Typography } from 'antd';
import { createContext, useContext, useEffect, useRef } from 'react';
import styles from './action-card.module.less';
import { ActionDetails, ActionNotice } from './action-summary';
import type { OperationReceipt } from './api';
import {
  isTerminalObservation,
  useDeploymentObservation,
  type DeploymentTarget
} from './deployment-observation';

export type DeploymentLogTarget = Omit<ViewModalProps, 'open' | 'onCancel'>;
export const DeploymentLogsContext = createContext<
  ((target: DeploymentLogTarget) => void) | null
>(null);

export default function DeploymentProgress({
  target,
  active,
  onReceipt
}: {
  target: DeploymentTarget;
  active: boolean;
  onReceipt?: (message: string, receipt: OperationReceipt) => void;
}) {
  const intl = useIntl();
  const t = (id: string, values?: { ready: number; desired: number }) =>
    intl.formatMessage(
      {
        id:
          id === 'waitingForSchedule'
            ? 'models.scaling.waiting'
            : `assistant.progress.${id}`
      },
      values
    );
  const { check, timedOut, refresh, watch } = useDeploymentObservation(
    target,
    active
  );
  const kind = check?.kind ?? 'checking';
  const unrelated = kind === 'superseded' || kind === 'scopeUnknown';
  const failed =
    kind === 'missing' || kind === 'forbidden' || kind === 'unavailable';
  const progress = check && 'instances' in check ? check : undefined;
  const viewLogs = useContext(DeploymentLogsContext);
  const problem =
    kind === 'blocked'
      ? progress?.instances.find(
          ({ state, state_message }) =>
            state === 'error' ||
            state === 'unreachable' ||
            (state === 'pending' && Boolean(state_message?.trim()))
        )
      : undefined;
  const lastReceipt = useRef('');
  useEffect(() => {
    if (!active || !check || !onReceipt) return;
    if (!isTerminalObservation(check) && kind !== 'blocked' && !timedOut)
      return;
    const conditions = progress?.instances
      .filter((instance) => instance.state_message)
      .map(
        (instance) =>
          `#${instance.id}: ${instance.state_message?.slice(0, 500)}`
      )
      .join(' · ');
    const receipt = [
      `#${target.id}`,
      t(kind),
      progress?.message?.slice(0, 500),
      conditions,
      kind === 'ready' && t('inferenceUnverified'),
      timedOut && t('observationPaused')
    ]
      .filter(Boolean)
      .join(' · ');
    if (lastReceipt.current === receipt) return;
    lastReceipt.current = receipt;
    onReceipt(receipt, {
      model_id: target.id,
      operation: 'observe',
      state: kind,
      ...target.scope
    });
  }, [active, check, kind, progress, timedOut, target, onReceipt]);
  return (
    <Flex gap="small" vertical>
      {watch}
      <ActionNotice
        showIcon
        type={
          failed
            ? 'error'
            : kind === 'blocked' || kind === 'stale' || unrelated
              ? 'warning'
              : kind === 'ready'
                ? 'success'
                : 'info'
        }
        title={t(kind)}
        description={
          progress && (
            <Flex gap="small" vertical>
              {progress.isMultiRole ? (
                <Flex vertical gap="small">
                  {orderedRoleStatus(progress.roleStatus).map(
                    ({ name, ready, desired }) => (
                      <Flex key={name} wrap justify="space-between" gap="small">
                        <Typography.Text>
                          {roleLabel(intl, name)}
                        </Typography.Text>
                        <Typography.Text>
                          {t('readyCount', { ready, desired })}
                        </Typography.Text>
                      </Flex>
                    )
                  )}
                </Flex>
              ) : (
                <Typography.Text>
                  {t('readyCount', {
                    ready: progress.ready,
                    desired: progress.replicas
                  })}
                </Typography.Text>
              )}
              {progress.message && (
                <Typography.Text>{progress.message}</Typography.Text>
              )}
              {problem && (
                <Flex vertical gap="small" align="start">
                  <Typography.Text strong>{problem.name}</Typography.Text>
                  {problem.state_message && (
                    <Typography.Text
                      style={{
                        whiteSpace: 'pre-wrap',
                        overflowWrap: 'anywhere'
                      }}
                    >
                      {problem.state_message}
                    </Typography.Text>
                  )}
                </Flex>
              )}
              {(kind === 'ready' || kind === 'serving') &&
                progress.degradations?.map((reason) => (
                  <Typography.Text key={reason} type="warning">
                    {DegradationLabelMap[reason]
                      ? intl.formatMessage({ id: DegradationLabelMap[reason] })
                      : reason}
                  </Typography.Text>
                ))}
            </Flex>
          )
        }
      />
      {kind === 'ready' && (
        <Typography.Text type="secondary">
          {t('inferenceUnverified')}
        </Typography.Text>
      )}
      {timedOut && (
        <ActionNotice type="warning" title={t('observationPaused')} />
      )}
      {!!progress?.instances.length && (
        <ActionDetails title={t('instances')}>
          {progress.instances.map((instance) => (
            <div key={instance.id} className={styles.instanceRow}>
              <Flex wrap align="center" gap={6}>
                <Typography.Text strong>
                  {instance.name} · #{instance.id}
                </Typography.Text>
                {instance.role && (
                  <TextAttribute>
                    {roleLabel(intl, instance.role)}
                  </TextAttribute>
                )}
                <Typography.Text type="secondary" className={styles.metadata}>
                  · {InstanceStatusMapValue[instance.state] ?? instance.state}
                  {instance.state === 'downloading' &&
                  instance.download_progress != null
                    ? ` · ${Math.round(instance.download_progress)}%`
                    : ''}
                </Typography.Text>
              </Flex>
              {instance.state_message && (
                <div className={styles.instanceMessage}>
                  {instance.state_message}
                </div>
              )}
            </div>
          ))}
        </ActionDetails>
      )}
      {!unrelated && (
        <Flex wrap gap="small">
          <Button size="middle" onClick={refresh}>
            {t('checkAgain')}
          </Button>
          {problem && viewLogs && (
            <Button
              size="middle"
              onClick={() =>
                viewLogs({
                  id: problem.id,
                  modelId: target.id,
                  name: problem.name,
                  url: `${MODEL_INSTANCE_API}/${problem.id}/logs`,
                  status: problem.state,
                  tail: InstanceRealtimeLogStatus.includes(problem.state)
                    ? undefined
                    : PageSize - 1
                })
              }
            >
              {intl.formatMessage({ id: 'models.list.more.logs' })}
            </Button>
          )}
        </Flex>
      )}
    </Flex>
  );
}
