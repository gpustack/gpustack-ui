// Review the proposed workload and start a benchmark only after confirmation.

import {
  DatasetValueMap,
  LoadTypeValueMap,
  TargetModeValueMap,
  targetModeOptions
} from '@/pages/benchmark/config';
import { modelTenantKey } from '@/pages/llmodels/model-changes';
import { useIntl } from '@umijs/max';
import { Button, Typography } from 'antd';
import { useImperativeHandle, useRef, useState } from 'react';
import { ActionConfiguration } from './action-editor';
import {
  ActionCard,
  ActionCluster,
  ActionFacts,
  ActionMetadata,
  ActionNotice,
  ActionTarget
} from './action-summary';
import {
  createAssistantBenchmark,
  getRequestError,
  type BenchmarkAction,
  type OperationReceipt
} from './api';
import AssistantLink from './assistant-link';
import type { CardHandoff } from './handoff';

export type BenchmarkStatus =
  | { state: 'pending'; error?: string }
  | { state: 'submitting' }
  | { state: 'cancelled' }
  | { state: 'submitted'; created: { id: number; name: string } };

export default function BenchmarkActionCard({
  action,
  handoff,
  canDeploy,
  onReceipt,
  onAdjust,
  superseded = false
}: {
  action: BenchmarkAction;
  handoff?: CardHandoff;
  canDeploy: boolean;
  onReceipt: (message: string, receipt: OperationReceipt) => void;
  onAdjust?: () => void;
  superseded?: boolean;
}) {
  const intl = useIntl();
  const t = (id: string, values?: Record<string, number>) =>
    intl.formatMessage({ id: `assistant.benchmark.${id}` }, values);
  const [status, setStatus] = useState<BenchmarkStatus>(
    handoff?.initial?.benchmark ?? { state: 'pending' }
  );
  useImperativeHandle(handoff?.capture, () => ({ benchmark: status }));
  const locked = useRef(false);
  const [tenant] = useState(() => modelTenantKey());
  const { payload } = action;
  const isConcurrency = payload.load_type === LoadTypeValueMap.Concurrency;
  const targetMode = targetModeOptions.find(
    (item) => item.value === payload.target_mode
  );
  const cancelled = intl.formatMessage({ id: 'assistant.action.cancelled' });
  const canRespond =
    canDeploy &&
    !superseded &&
    modelTenantKey() === tenant &&
    status.state === 'pending';

  const report = (state: 'submitted' | 'cancelled', message: string) =>
    onReceipt(`${message} · ${payload.name}`, {
      model_id: action.model_id,
      operation: action.type,
      state
    });

  const cancel = () => {
    if (!canRespond || locked.current) return;
    locked.current = true;
    setStatus({ state: 'cancelled' });
    report('cancelled', cancelled);
  };

  const confirm = async () => {
    if (!canRespond || locked.current) return;
    locked.current = true;
    handoff?.onBusyChange?.(true);
    setStatus({ state: 'submitting' });
    let created;
    try {
      if (modelTenantKey() !== tenant) throw new Error();
      created = await createAssistantBenchmark(payload);
    } catch (error) {
      locked.current = false;
      setStatus({
        state: 'pending',
        error: getRequestError(error, t('error'))
      });
      return;
    } finally {
      handoff?.onBusyChange?.(false);
    }
    setStatus({ state: 'submitted', created });
    report('submitted', t('created'));
  };

  const tokenLengths = [
    payload.dataset_input_tokens == null
      ? null
      : t('inputTokens', { count: payload.dataset_input_tokens }),
    payload.dataset_output_tokens == null
      ? null
      : payload.dataset_name === DatasetValueMap.ShareGPT
        ? '≤ ' + t('outputTokens', { count: payload.dataset_output_tokens })
        : t('outputTokens', { count: payload.dataset_output_tokens })
  ]
    .filter(Boolean)
    .join(' / ');

  const pending =
    !superseded &&
    (status.state === 'pending' || status.state === 'submitting');
  const actionText = (id: string) =>
    intl.formatMessage({ id: 'assistant.action.' + id });
  const statusText =
    status.state === 'submitted'
      ? t('created')
      : actionText(
          status.state === 'cancelled'
            ? 'cancelled'
            : status.state === 'submitting'
              ? 'working'
              : superseded
                ? 'replaced'
                : 'pending'
        );
  const tone =
    status.state === 'submitted'
      ? 'success'
      : status.state === 'submitting'
        ? 'transitioning'
        : pending
          ? 'warning'
          : 'inactive';
  const facts = [];
  if (payload.auto_tune) {
    const range = isConcurrency
      ? 'benchmark.form.autoTune.rangeConcurrency'
      : 'benchmark.form.autoTune.rangeRate';
    if (payload.lower_bound != null && payload.upper_bound != null)
      facts.push({
        key: 'range',
        label: intl.formatMessage({ id: range }),
        value: `${payload.lower_bound}–${payload.upper_bound}`
      });
    for (const [id, value] of [
      ['benchmark.form.autoTune.maxPoints', payload.max_points],
      ['benchmark.form.autoTune.maxTotalSeconds', payload.max_total_seconds],
      ['benchmark.form.slo.ttft', payload.slo_avg_ttft_ms],
      ['benchmark.form.slo.tpot', payload.slo_avg_tpot_ms]
    ] as const) {
      if (value != null)
        facts.push({ key: id, label: intl.formatMessage({ id }), value });
    }
  }
  if (!payload.auto_tune && payload.request_rate != null)
    facts.push({
      key: 'rate',
      label: isConcurrency
        ? intl.formatMessage({ id: 'benchmark.form.concurrency' })
        : t('requestRate'),
      value: isConcurrency
        ? `${payload.request_rate} ${intl.formatMessage({ id: 'benchmark.table.best.unit.concurrency' })}`
        : t('requestRateValue', { count: payload.request_rate })
    });
  if (!payload.auto_tune && payload.total_requests != null)
    facts.push({
      key: 'requests',
      label: t('totalRequests'),
      value: t('totalRequestsValue', { count: payload.total_requests })
    });
  if (payload.dataset_name)
    facts.push({
      key: 'dataset',
      label: t('dataset'),
      value: tokenLengths
        ? payload.dataset_name + ' (' + tokenLengths + ')'
        : payload.dataset_name
    });

  return (
    <ActionCard
      title={intl.formatMessage({
        id: 'assistant.benchmark.title',
        defaultMessage: action.title
      })}
      status={statusText}
      tone={tone}
      footer={
        status.state === 'submitted' ? (
          <AssistantLink
            to={
              '/models/benchmark/detail?id=' +
              status.created.id +
              '&name=' +
              encodeURIComponent(status.created.name)
            }
          >
            {t('view')}
          </AssistantLink>
        ) : (
          canDeploy &&
          pending && (
            <>
              <Button size="middle" disabled={!canRespond} onClick={cancel}>
                {actionText('cancel')}
              </Button>
              {onAdjust && (
                <Button
                  size="middle"
                  disabled={!canRespond}
                  onClick={() => {
                    if (locked.current) return;
                    locked.current = true;
                    onAdjust();
                  }}
                >
                  {actionText('adjust')}
                </Button>
              )}
              <Button
                size="middle"
                type="primary"
                loading={status.state === 'submitting'}
                disabled={!canRespond}
                onClick={confirm}
              >
                {t('confirm')}
              </Button>
            </>
          )
        )
      }
    >
      <ActionTarget
        label={t('target')}
        name={action.model_name}
        id={action.model_id}
      />
      <ActionMetadata
        items={[
          payload.name,
          payload.cluster_id != null && (
            <ActionCluster id={payload.cluster_id} />
          ),
          payload.profile,
          targetMode && intl.formatMessage({ id: targetMode.label }),
          payload.target_mode === TargetModeValueMap.Route
            ? payload.route_name
            : payload.model_instance_name,
          payload.auto_tune &&
            intl.formatMessage({ id: 'benchmark.form.autoTune' })
        ]}
      />
      <ActionFacts items={facts} />
      {pending && <ActionNotice type="info" title={t('impact')} />}
      {pending && status.state === 'pending' && status.error && (
        <ActionNotice type="error" title={status.error} showIcon />
      )}
      {superseded && status.state === 'pending' && (
        <Typography.Text type="secondary">
          {actionText('superseded')}
        </Typography.Text>
      )}
      {status.state === 'submitted' && (
        <ActionNotice type="success" title={t('resultPending')} />
      )}
      {payload.description && (
        <Typography.Text type="secondary">
          {payload.description}
        </Typography.Text>
      )}
      <ActionConfiguration config={payload} />
    </ActionCard>
  );
}
