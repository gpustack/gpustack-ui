// Render thinking and grouped tool progress from the ordered timeline.

import {
  BulbOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  MinusCircleOutlined,
  RightOutlined
} from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Flex, Spin } from 'antd';
import { useId, useState } from 'react';
import type { ToolStep } from './timeline';
import styles from './tool-activity.module.less';

const stepIcons = {
  succeeded: <CheckCircleOutlined />,
  failed: <ExclamationCircleOutlined />,
  warning: <ExclamationCircleOutlined />,
  running: <Spin size="small" />,
  retrying: <Spin size="small" />,
  retried: <MinusCircleOutlined />,
  unfinished: <MinusCircleOutlined />
};

type Status = keyof typeof stepIcons;
type Row = { step: ToolStep; label: string; status: Status };
type Translate = (
  id: string,
  values?: Record<string, number | string>
) => string;

function stepStatus(step: ToolStep, running: boolean): Status {
  if (step.retried) return 'retried';
  if (step.ok === true) return 'succeeded';
  if (step.ok === undefined || step.retryable) {
    if (!running) return 'unfinished';
    return step.retryable || step.previousErrors?.length
      ? 'retrying'
      : 'running';
  }
  return step.warning ? 'warning' : 'failed';
}

function summaryFacts(step: ToolStep, t: Translate) {
  const s = step.summary;
  const count = (key: string, value?: number) =>
    value === undefined ? '' : t(key, { count: value });
  const round = s?.log_round ?? step.scope?.log_round;
  const facts = [
    count('instance', s?.instance_id ?? step.scope?.instance_id),
    !s?.entries?.length && count('model', s?.model_id ?? step.scope?.model_id),
    round && t(round)
  ];
  if (!s) return facts.filter(Boolean);
  switch (s.kind) {
    case 'resources':
      facts.push(
        count('clusters', s.clusters),
        count('workers', s.workers),
        count('gpus', s.gpus)
      );
      break;
    case 'catalog':
    case 'specs':
      facts.push(
        count(s.kind === 'catalog' ? 'catalogMatches' : 'specs', s.total)
      );
      if (s.page !== undefined && s.shown !== undefined) {
        facts.push(t('pageResults', { page: s.page, count: s.shown }));
      }
      break;
    case 'placement':
      facts.push(
        s.needs_choice && t('needsChoice'),
        count('placements', s.total),
        count('vram', s.vram_gib)
      );
      break;
    case 'deployments':
      facts.push(
        s.total === 0 ? t('emptyDeployments') : count('deployments', s.total)
      );
      if (s.total !== 0) facts.push(count('instances', s.instances));
      break;
    case 'instance':
      facts.push(...(s.entries ?? []), count('restarts', s.restarts));
      break;
    case 'model':
      facts.push(
        ...(s.entries ?? []),
        count('affected', s.affected),
        count('gpus', s.gpus)
      );
      break;
    case 'logs':
      facts.push(count('lines', s.kept_lines));
      break;
    case 'metrics':
      facts.push(
        count('worker', s.worker_id),
        s.window,
        s.total === 0 ? t('noSamples') : count('metrics', s.total)
      );
      break;
    case 'docs':
      facts.push(count('docs', s.total));
      break;
  }
  if (s.truncated && s.page === undefined) facts.push(t('partialResults'));
  return facts.filter(Boolean);
}

function issueText({ step, status }: Row, t: Translate) {
  if (step.error_kind) return t(step.error_kind);
  return step.error || step.summary?.reasons?.[0] || t(status);
}

function groupSummary(rows: Row[], stopped: boolean, t: Translate) {
  const active = rows.filter(
    (row) => row.status === 'running' || row.status === 'retrying'
  );
  const current = active.find((row) => row.status === 'retrying') ?? active[0];
  const issues = rows.filter(
    (row) => row.status === 'failed' || row.status === 'warning'
  );
  const issue = issues.find((row) => row.status === 'failed') ?? issues[0];
  const unfinished = rows.filter((row) => row.status === 'unfinished').length;
  const progress = current
    ? t(current.status === 'retrying' ? 'retryAction' : 'runningAction', {
        action: current.label
      })
    : '';
  const more =
    active.length > 1 ? t('runningCount', { count: active.length }) : '';
  const incomplete = unfinished
    ? t('unfinishedCount', { count: unfinished })
    : '';
  if (issue) {
    return {
      status: issue.status,
      topic: issue.label + ' · ' + issueText(issue, t),
      suffix:
        issues.length > 1 ? t('moreIssues', { count: issues.length - 1 }) : '',
      progress: progress ? progress + more : incomplete
    };
  }
  if (stopped || unfinished) {
    return {
      status: 'unfinished' as const,
      topic: stopped ? t('stopped') : incomplete,
      suffix: stopped && incomplete ? ' · ' + incomplete : ''
    };
  }
  if (current) return { status: current.status, topic: progress, suffix: more };
  if (rows.every((row) => row.status === 'retried'))
    return { status: 'retried' as const, topic: t('retried') };
  const summary = rows[0].step.summary;
  const empty =
    rows.length === 1 && summary?.kind === 'deployments' && summary.total === 0;
  return {
    status: 'succeeded' as const,
    topic: empty
      ? t('emptyDeployments')
      : t('completed', {
          count: rows.filter((row) => row.status === 'succeeded').length
        })
  };
}

function ToolActivityRow({ row, t }: { row: Row; t: Translate }) {
  const { step, status, label } = row;
  const s = step.summary;
  const facts = summaryFacts(step, t);
  const issue = status === 'failed' || status === 'warning';
  const details: string[] = [];
  if (issue) {
    if (!s?.previous_error || s.kept_lines === undefined)
      facts.push(issueText(row, t));
    if (step.error_kind === 'forbidden' && step.error) details.push(step.error);
    details.push(
      ...(s?.reasons ?? []).filter((reason) => !facts.includes(reason))
    );
  } else if (status !== 'succeeded' || !facts.length || !s) {
    facts.push(t(status));
    if (step.error) details.push(step.error);
  }
  if (s?.previous_error) {
    facts.push(
      t('previous'),
      s.previous_error === step.error ? issueText(row, t) : s.previous_error
    );
  } else if (s?.previous_lines !== undefined) {
    facts.push(t('previous'), t('lines', { count: s.previous_lines }));
    if (s.previous_truncated) facts.push(t('partialResults'));
  }
  if (step.previousErrors?.length) {
    facts.push(t('retries', { count: step.previousErrors.length }));
    if (step.previousErrors[0])
      details.push(t('firstError') + ' · ' + step.previousErrors[0]);
  }
  const entries =
    s?.kind === 'model' || s?.kind === 'instance' ? [] : s?.entries;
  return (
    <Flex
      component="li"
      align="flex-start"
      gap="var(--ant-margin-xs)"
      className={styles.step}
      data-status={status}
    >
      <span className={styles.marker} aria-hidden>
        {stepIcons[status]}
      </span>
      <div className={styles.body}>
        <Flex
          align="baseline"
          wrap
          gap="calc(var(--ant-margin-xxs) / 2) var(--ant-margin-xs)"
          className={styles.line}
        >
          <strong>{label}</strong>
          <span
            className={styles.result}
            aria-label={
              facts.includes(t(status))
                ? undefined
                : [t(status), ...facts].join(' · ')
            }
          >
            {facts.join(' · ')}
          </span>
        </Flex>
        <code className={styles.toolName}>{step.name}</code>
        {!!entries?.length && (
          <div className={styles.note}>{entries.join(' · ')}</div>
        )}
        {details.map((text, index) => (
          <div className={styles.note} key={index}>
            {text}
          </div>
        ))}
      </div>
    </Flex>
  );
}

export default function ToolActivity({
  steps,
  running,
  stopped = false
}: {
  steps: ToolStep[];
  running: boolean;
  stopped?: boolean;
}) {
  const intl = useIntl();
  const t: Translate = (id, values) =>
    intl.formatMessage({ id: 'assistant.activity.' + id }, values);
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const rows = steps.map((step) => {
    const key = 'assistant.tools.' + step.name;
    const label = Object.hasOwn(intl.messages, key)
      ? intl.formatMessage({ id: key })
      : t('genericStep');
    return { step, label, status: stepStatus(step, running) };
  });
  const { status, topic, suffix, progress } = groupSummary(rows, stopped, t);
  const summary = topic + (suffix ?? '') + (progress ? ' · ' + progress : '');
  const toggle = t(expanded ? 'hide' : 'show');
  return (
    <div
      className={styles.group}
      role="group"
      aria-label={intl.formatMessage({ id: 'assistant.executionSteps' })}
      data-status={status}
    >
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={expanded}
        aria-controls={id}
        aria-label={toggle + ' · ' + summary}
        title={summary}
        onClick={() => setExpanded(!expanded)}
      >
        <span className={styles.marker} aria-hidden>
          {stepIcons[status]}
        </span>
        <Flex
          component="span"
          align="center"
          className={styles.headline}
          aria-live="polite"
          aria-atomic="true"
        >
          <span className={styles.topic}>{topic}</span>
          {suffix && <span className={styles.suffix}>{suffix}</span>}
          {progress && <span className={styles.progress}> · {progress}</span>}
        </Flex>
        <RightOutlined
          className={styles.chevron}
          rotate={expanded ? 90 : 0}
          aria-hidden
        />
      </button>
      <ol id={id} className={styles.steps} hidden={!expanded}>
        {expanded &&
          rows.map((row) => (
            <ToolActivityRow key={row.step.id} row={row} t={t} />
          ))}
      </ol>
    </div>
  );
}

export function ThinkingActivity({
  content,
  active
}: {
  content: string;
  active: boolean;
}) {
  const intl = useIntl();
  const id = useId();
  const [userExpanded, setUserExpanded] = useState<boolean>();
  const expanded = userExpanded ?? active;
  return (
    <div className={styles.group} data-status={active ? 'running' : 'thinking'}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => setUserExpanded(!expanded)}
      >
        <span className={styles.marker} aria-hidden>
          {active ? <Spin size="small" /> : <BulbOutlined />}
        </span>
        <Flex component="span" align="center" className={styles.headline}>
          {intl.formatMessage({
            id: active
              ? 'assistant.activity.thinking'
              : 'assistant.activity.thoughtProcess'
          })}
        </Flex>
        <RightOutlined
          className={styles.chevron}
          rotate={expanded ? 90 : 0}
          aria-hidden
        />
      </button>
      <div id={id} className={styles.thinking} hidden={!expanded}>
        {expanded && content}
      </div>
    </div>
  );
}
