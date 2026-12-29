import { RightOutlined } from '@ant-design/icons';
import {
  CardWrapper,
  IconFont,
  StatusDot,
  type StatusType
} from '@gpustack/core-ui';
import { history, useIntl } from '@umijs/max';
import { Button, Flex, Popover, Tooltip, Typography } from 'antd';
import type {
  DashboardResourceGroup,
  DashboardResourceSummary
} from '../config/types';
import css from './overview.module.less';

type ResourceKey = 'clusters' | 'workers' | 'gpus' | 'deployments' | 'replicas';

interface SegmentSpec {
  key: ResourceKey;
  labelId: string;
  healthyState: string;
  allHealthyKey: string;
  group: DashboardResourceGroup;
  path: string;
  actionPath: string;
  badgeCount: number;
  badgeTone: 'error' | 'warning';
  badgeText: string;
  popoverTitle: string;
  popoverSubtitle?: string;
}

const STATE_ORDER = [
  'error',
  'unreachable',
  'not_ready',
  'partial',
  'offline',
  'pending',
  'provisioning',
  'provisioned',
  'initializing',
  'analyzing',
  'scheduled',
  'downloading',
  'starting',
  'maintenance',
  'stopped',
  'ready',
  'running',
  'online',
  'deleting'
];

const ERROR_STATES = new Set([
  'error',
  'unreachable',
  'not_ready',
  'partial',
  'offline'
]);

const WARNING_STATES = new Set([
  'pending',
  'provisioning',
  'provisioned',
  'initializing',
  'maintenance'
]);

const TRANSITIONING_STATES = new Set([
  'pending',
  'provisioning',
  'provisioned',
  'initializing',
  'analyzing',
  'scheduled',
  'downloading',
  'starting',
  'deleting'
]);

function sortStates(states?: Record<string, number>): [string, number][] {
  if (!states) return [];
  return Object.entries(states)
    .filter(([, count]) => count > 0)
    .sort(([a], [b]) => {
      const ia = STATE_ORDER.indexOf(a);
      const ib = STATE_ORDER.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });
}

function stateStatusType(state: string): StatusType {
  if (ERROR_STATES.has(state)) return 'error';
  if (WARNING_STATES.has(state)) return 'warning';
  if (state === 'ready' || state === 'running' || state === 'online') {
    return 'success';
  }
  if (TRANSITIONING_STATES.has(state)) return 'transitioning';
  return 'inactive';
}

function formatUtilization(
  value: number | null | undefined,
  precise = false
): string {
  if (value == null || Number.isNaN(value)) {
    return '—';
  }
  return precise
    ? `${Number.isInteger(value) ? value : value.toFixed(1)}%`
    : `${Math.round(value)}%`;
}

function formatVramBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 GiB';
  }
  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB'];
  let size = bytes;
  let index = 0;
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index += 1;
  }
  let precision = index >= 4 || (index === 3 && size < 10) ? 1 : 0;
  let rounded = Number(size.toFixed(precision));
  if (rounded === 1024 && index < units.length - 1) {
    size /= 1024;
    index += 1;
    precision = index >= 4 || (index === 3 && size < 10) ? 1 : 0;
    rounded = Number(size.toFixed(precision));
  }
  return `${rounded} ${units[index]}`;
}

export default function OverviewResources({
  resources
}: {
  resources?: DashboardResourceSummary;
}) {
  const intl = useIntl();
  if (!resources) {
    return null;
  }

  const t = (key: string, values?: Record<string, any>) =>
    intl.formatMessage({ id: `dashboard.overview.${key}` }, values);

  const formatState = (state: string) =>
    intl.formatMessage({
      id: `dashboard.overview.resourceState.${state}`,
      defaultMessage: state
    });

  const readyClusters = resources.clusters.states.ready ?? 0;
  const notReadyClusters = Math.max(
    0,
    resources.clusters.total - readyClusters
  );

  const segments: SegmentSpec[] = [
    {
      key: 'clusters',
      labelId: 'dashboard.clusters',
      healthyState: 'ready',
      allHealthyKey: 'resources.allReady',
      group: resources.clusters,
      path: '/resources/clusters/list',
      actionPath: '/resources/clusters/list',
      badgeCount: notReadyClusters,
      badgeTone: 'warning',
      badgeText: t('resources.notReadyBadge', { count: notReadyClusters }),
      popoverTitle: t('resources.clustersNotReadyTitle', {
        count: notReadyClusters
      })
    },
    {
      key: 'workers',
      labelId: 'dashboard.workers',
      healthyState: 'ready',
      allHealthyKey: 'resources.allReady',
      group: resources.workers,
      path: '/resources/workers',
      actionPath: '/resources/workers',
      badgeCount: resources.workers.unhealthy,
      badgeTone: 'error',
      badgeText: t('resources.unhealthyBadge', {
        count: resources.workers.unhealthy
      }),
      popoverTitle: t('resources.workersUnhealthyTitle', {
        count: resources.workers.unhealthy
      })
    },
    {
      key: 'gpus',
      labelId: 'dashboard.totalgpus',
      healthyState: 'online',
      allHealthyKey: 'resources.allOnline',
      group: resources.gpus,
      path: '/resources/gpus',
      actionPath: '/resources/workers',
      badgeCount: resources.gpus.unhealthy,
      badgeTone: 'error',
      badgeText: t('resources.offlineBadge', {
        count: resources.gpus.unhealthy
      }),
      popoverTitle: t('resources.gpusOfflineTitle', {
        count: resources.gpus.unhealthy
      }),
      popoverSubtitle: t('resources.gpusOfflineHelp')
    },
    {
      key: 'deployments',
      labelId: 'dashboard.deployments',
      healthyState: 'running',
      allHealthyKey: 'resources.allRunning',
      group: resources.deployments,
      path: '/models/deployments',
      actionPath: '/models/deployments',
      badgeCount: resources.deployments.unhealthy,
      badgeTone: 'error',
      badgeText: t('resources.unhealthyBadge', {
        count: resources.deployments.unhealthy
      }),
      popoverTitle: t('resources.deploymentsUnhealthyTitle', {
        count: resources.deployments.unhealthy
      })
    },
    {
      key: 'replicas',
      labelId: 'models.form.replicas',
      healthyState: 'running',
      allHealthyKey: 'resources.allRunning',
      group: resources.replicas,
      path: '/models/deployments',
      actionPath: '/models/deployments',
      badgeCount: resources.replicas.unhealthy,
      badgeTone: 'error',
      badgeText: t('resources.unhealthyBadge', {
        count: resources.replicas.unhealthy
      }),
      popoverTitle: t('resources.replicasUnhealthyTitle', {
        count: resources.replicas.unhealthy
      })
    }
  ];

  const renderTooltipBreakdown = (segment: SegmentSpec): string => {
    const entries = sortStates(segment.group.states);
    if (!entries.length) {
      return t('resources.none');
    }
    const stateSummary = entries
      .map(([state, count]) => `${formatState(state)}: ${count}`)
      .join(' · ');
    if (segment.key === 'gpus') {
      const parts = [stateSummary];
      if (resources.vram_total != null && resources.vram_total > 0) {
        const allocated = Math.max(0, resources.vram_allocated ?? 0);
        const pct = ((allocated / resources.vram_total) * 100).toFixed(1);
        parts.push(
          t('resources.gpuVramAllocationDetail', {
            allocated: formatVramBytes(allocated),
            total: formatVramBytes(resources.vram_total),
            percent: `${pct}%`
          })
        );
      }
      parts.push(
        t('resources.gpuUtilizationSummary', {
          gpu: formatUtilization(resources.gpu_utilization, true),
          vram: formatUtilization(resources.vram_utilization, true)
        })
      );
      return parts.join(' · ');
    }
    return stateSummary;
  };

  const getFooterMeta = (
    segment: SegmentSpec
  ): { text: string; healthy: boolean; help?: string } => {
    const { total, unhealthy, states } = segment.group;
    if (total === 0) {
      return { text: t('resources.none'), healthy: false };
    }
    const entries = sortStates(states);
    const allHealthy =
      entries.length === 1 &&
      entries[0][0] === segment.healthyState &&
      entries[0][1] === total;
    if (segment.key === 'gpus') {
      if (
        unhealthy === total &&
        entries.length === 1 &&
        entries[0][0] === 'offline' &&
        resources.vram_total == null
      ) {
        return { text: t('resources.gpusAllOfflineReason'), healthy: false };
      }
      if (resources.vram_total != null && resources.vram_total > 0) {
        const allocated = Math.max(0, resources.vram_allocated ?? 0);
        return {
          text: t('resources.gpuVramAllocation', {
            allocated: formatVramBytes(allocated),
            total: formatVramBytes(resources.vram_total)
          }),
          healthy: allHealthy,
          help: t('resources.gpuVramAllocationHelp')
        };
      }
      return {
        text: t('resources.gpuVramAllocationUnavailable'),
        healthy: allHealthy,
        help: t('resources.gpuVramAllocationHelp')
      };
    }
    if (allHealthy) {
      return { text: t(segment.allHealthyKey), healthy: true };
    }
    return { text: renderTooltipBreakdown(segment), healthy: false };
  };

  const renderPopoverContent = (segment: SegmentSpec) => {
    const breakdown = sortStates(segment.group.states);
    return (
      <div
        className={css.resourcePopover}
        onClick={(event) => event.stopPropagation()}
      >
        {segment.popoverSubtitle ? (
          <Typography.Text type="secondary" className={css.popoverSubtitle}>
            {segment.popoverSubtitle}
          </Typography.Text>
        ) : null}
        {breakdown.length > 0 ? (
          <Flex wrap gap="6px 12px" className={css.popoverSummary}>
            {breakdown.map(([state, count]) => (
              <StatusDot
                key={state}
                statusValue={{
                  status: stateStatusType(state),
                  text: `${formatState(state)}: ${count}`
                }}
              />
            ))}
          </Flex>
        ) : null}
        {segment.group.unhealthy_items.length > 0 ? (
          <div className={css.popoverList}>
            {segment.group.unhealthy_items.map((item) => (
              <Flex
                key={`${segment.key}-${item.id}`}
                justify="space-between"
                align="center"
                gap="small"
                className={css.popoverRow}
              >
                <span className={css.name} title={item.name}>
                  {item.name}
                </span>
                <StatusDot
                  style={{ flexShrink: 0 }}
                  statusValue={{
                    status: stateStatusType(item.state),
                    text: formatState(item.state)
                  }}
                />
              </Flex>
            ))}
            {segment.badgeCount > segment.group.unhealthy_items.length ? (
              <Typography.Text type="secondary" className={css.popoverMore}>
                {t('resources.moreItems', {
                  count:
                    segment.badgeCount - segment.group.unhealthy_items.length
                })}
              </Typography.Text>
            ) : null}
          </div>
        ) : null}
        <Flex justify="flex-end" className={css.popoverFooter}>
          <Button
            type="link"
            size="small"
            icon={<RightOutlined />}
            iconPosition="end"
            style={{ paddingInline: 0 }}
            onClick={() => history.push(segment.actionPath)}
          >
            {t('resources.viewList')}
          </Button>
        </Flex>
      </div>
    );
  };

  return (
    <section
      className={css.resourceGrid}
      data-testid="dashboard-resource-strip"
      aria-label={t('resources.title')}
    >
      {segments.map((segment) => {
        const label = intl.formatMessage({
          id: segment.labelId,
          defaultMessage: segment.key
        });
        const meta = getFooterMeta(segment);
        const tooltipText = renderTooltipBreakdown(segment);
        return (
          <div
            key={segment.key}
            className={css.resourceCardShell}
            data-resource-key={segment.key}
            data-has-issue={segment.badgeCount > 0 ? segment.badgeTone : 'none'}
          >
            <CardWrapper
              style={{
                height: '100%',
                minWidth: 0,
                paddingBlock: 16,
                paddingInline: 16
              }}
            >
              <div className={css.resourceCardBody}>
                <Flex
                  justify="space-between"
                  align="center"
                  gap={6}
                  className={css.resourceCardHeader}
                >
                  <button
                    type="button"
                    className={css.resourceTitleButton}
                    title={label}
                    onClick={() => history.push(segment.path)}
                  >
                    <span className={css.resourceLabel}>{label}</span>
                    <RightOutlined className={css.resourceChevron} />
                  </button>
                  {segment.badgeCount > 0 ? (
                    <Popover
                      trigger="click"
                      placement="bottomRight"
                      title={segment.popoverTitle}
                      content={renderPopoverContent(segment)}
                    >
                      <button
                        type="button"
                        className={css.statusBadge}
                        data-tone={segment.badgeTone}
                        data-testid={`resource-badge-${segment.key}`}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <span className={css.statusDot} aria-hidden="true" />
                        <span>{segment.badgeText}</span>
                      </button>
                    </Popover>
                  ) : null}
                </Flex>
                <div className={css.resourceValueRow}>
                  <button
                    type="button"
                    className={css.resourceCountButton}
                    onClick={() => history.push(segment.path)}
                  >
                    <strong className={css.resourceValue}>
                      {segment.group.total.toLocaleString('en-US')}
                    </strong>
                  </button>
                </div>
                <div
                  className={css.resourceMeta}
                  data-healthy={meta.healthy ? 'true' : 'false'}
                >
                  <Tooltip title={tooltipText} trigger={['hover', 'focus']}>
                    <span
                      className={css.resourceMetaText}
                      tabIndex={0}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6
                      }}
                    >
                      {meta.healthy ? (
                        <span className={css.healthyDot} aria-hidden="true" />
                      ) : null}
                      <span className={css.resourceMetaText}>{meta.text}</span>
                    </span>
                  </Tooltip>
                  {meta.help ? (
                    <Tooltip title={meta.help} trigger={['hover', 'focus']}>
                      <span
                        tabIndex={0}
                        role="img"
                        aria-label={meta.help}
                        className={css.help}
                        data-testid={`resource-help-${segment.key}`}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <IconFont type="icon-help" aria-hidden />
                      </span>
                    </Tooltip>
                  ) : null}
                </div>
              </div>
            </CardWrapper>
          </div>
        );
      })}
    </section>
  );
}
