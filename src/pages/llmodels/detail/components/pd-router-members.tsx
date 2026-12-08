import { StatusMaps } from '@/config';
import {
  AutoTooltip,
  Table as SealTable,
  StatusDot,
  type TableColumnProps
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex, Space, Typography } from 'antd';
import type {
  MetricComponentWarning,
  MetricView,
  ModelMetric
} from '../config/types';
import { canOmitMetric } from '../utils/metric-state';
import { displayValue } from '../utils/metrics';
import { monitoringRoleName } from '../utils/monitoring-roles';
import { routerMemberRows } from '../utils/router-members';
import HelpTooltip from './help-tooltip';
import { hasMetricNotice, MetricNotice, MetricState } from './metric-state';
import type { PDInstance } from './pd-monitoring-content';

interface Props {
  metric?: ModelMetric;
  inflight?: ModelMetric;
  load?: ModelMetric;
  instances: PDInstance[];
  omitUnavailable?: boolean;
}

// Router member health describes the upstream observed by a router instance.
// It is independent of deployment readiness and the router's own role.
export default function PDRouterMembers({
  metric,
  inflight,
  load,
  instances,
  omitUnavailable = false
}: Props) {
  const intl = useIntl();
  const m = (key: string) =>
    intl.formatMessage({ id: `modelMonitoring.${key}` });
  const t = (key: string) =>
    intl.formatMessage({ id: `modelMonitoring.pd.${key}` });
  const members = routerMemberRows(metric, instances, m('unresolvedMember'), {
    inflight,
    load
  });
  const showLoad = members.some((member) => member.load != null);
  const showInflight = members.some((member) => member.inflight != null);
  const endpointWarnings: MetricComponentWarning[] = (
    [
      [t('routerInflight'), inflight],
      [t('routerLoad'), load]
    ] as const
  ).flatMap(([label, item]) =>
    item && ['query_error', 'restricted'].includes(item.status)
      ? [{ label, status: item.status, reason: item.reason }]
      : []
  );
  if (
    omitUnavailable &&
    canOmitMetric(metric) &&
    !showLoad &&
    !showInflight &&
    !endpointWarnings.length
  )
    return null;
  const noticeBase = metric ?? inflight ?? load;
  const noticeMetric: MetricView | undefined = endpointWarnings.length
    ? noticeBase
      ? {
          ...noticeBase,
          componentWarnings: [
            ...(metric && hasMetricNotice(metric)
              ? [
                  {
                    label: m('routerHealth'),
                    status: metric.status,
                    reason: metric.reason
                  }
                ]
              : []),
            ...endpointWarnings
          ]
        }
      : undefined
    : metric;
  const stateMetric =
    !metric || (canOmitMetric(metric) && endpointWarnings.length)
      ? ([inflight, load].find(
          (item) => item && ['query_error', 'restricted'].includes(item.status)
        ) ?? metric)
      : metric;
  const columns: TableColumnProps[] = [
    {
      dataIndex: 'instance',
      title: m('instance'),
      minWidth: 180,
      render: (value: string) => <AutoTooltip ghost>{value}</AutoTooltip>
    },
    {
      dataIndex: 'role',
      title: m('role'),
      minWidth: 100,
      render: (role: string | null) =>
        role
          ? role === 'inference'
            ? m('inference')
            : monitoringRoleName(role)
          : m('unknown')
    },
    {
      dataIndex: 'observer',
      title: m('observedBy'),
      minWidth: 180,
      render: (value: string) => <AutoTooltip ghost>{value}</AutoTooltip>
    },
    {
      dataIndex: 'value',
      title: m('routerHealth'),
      minWidth: 120,
      render: (value: number | null) => (
        <StatusDot
          statusValue={{
            status:
              value === 1
                ? StatusMaps.success
                : value === 0
                  ? StatusMaps.error
                  : StatusMaps.inactive,
            text: m(
              value === 1
                ? 'healthy'
                : value === 0
                  ? 'unhealthy'
                  : value === -1
                    ? 'removed'
                    : 'unknown'
            )
          }}
        />
      )
    }
  ];
  if (members.some((member) => member.dpRank != null))
    columns.splice(2, 0, {
      dataIndex: 'dpRank',
      title: t('dpRank'),
      minWidth: 96,
      render: (value: string | null) => value ?? '—'
    });
  if (showInflight)
    columns.push({
      dataIndex: 'inflight',
      title: t('routerInflight'),
      minWidth: 156,
      align: 'right',
      render: (value: number | null) =>
        displayValue(value, 'requests', intl.locale)
    });
  if (showLoad)
    columns.push({
      dataIndex: 'load',
      title: t('routerLoad'),
      minWidth: 110,
      align: 'right',
      render: (value: number | null) =>
        displayValue(value, undefined, intl.locale)
    });
  return (
    <Flex vertical gap={8} data-router-members>
      <Space size={4}>
        <Typography.Text strong>{m('routerMembers')}</Typography.Text>
        <HelpTooltip label={m('routerMembers')} content={t('rolePoolHelp')} />
      </Space>
      <MetricNotice metric={noticeMetric} />
      {!members.length ? (
        <MetricState metric={stateMetric} compact={omitUnavailable} />
      ) : (
        <SealTable
          rowKey="id"
          dataSource={members}
          columns={columns}
          scroll={{ x: true }}
        />
      )}
    </Flex>
  );
}
