import {
  AutoTooltip,
  CardWrapper,
  Table as SealTable,
  StatusDot,
  type TableColumnProps
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Col, Flex, Row, Typography } from 'antd';
import MetricChart from '../../components/metric-chart';
import { RequestNotice } from '../../components/metric-state';
import type {
  KVConductorInstanceStatus,
  KVConductorPublisher,
  KVConductorStatus,
  ModelMetrics
} from '../../config/types';
import type { ResourceSnapshot } from '../../services/scoped-resource';
import type { ChartInteraction } from '../../utils/chart-context';
import {
  kvConductorIndexHistory,
  observedCount
} from '../../utils/kv-conductor';
import { compactMetricEmpty } from '../../utils/metric-state';

const healthStatus = {
  healthy: 'success',
  unhealthy: 'error',
  unknown: 'inactive'
} as const;

const sampleStatus = {
  stale: 'warning',
  unavailable: 'inactive'
} as const;

const registrationStatus = {
  registered: 'success',
  unregistered: 'warning'
} as const;

const hasOwn = <T extends Record<string, string>>(
  map: T,
  key: unknown
): key is keyof T =>
  typeof key === 'string' && Object.prototype.hasOwnProperty.call(map, key);

function ConductorStatusCard({
  instance
}: {
  instance: KVConductorInstanceStatus;
}) {
  const intl = useIntl();
  const t = (key: string) =>
    intl.formatMessage({ id: `modelMonitoring.kvConductor.${key}` });
  const unknown = intl.formatMessage({ id: 'modelMonitoring.unknown' });
  const { health, status, sampled_at } = instance;
  const resolvedHealth = hasOwn(healthStatus, health) ? health : 'unknown';
  const resolvedStatus = hasOwn(sampleStatus, status) ? status : null;
  const sampled =
    sampled_at != null && sampled_at > 0 ? new Date(sampled_at * 1000) : null;
  const counts = [
    ['registeredPrefills', instance.registered_prefills],
    ['registeredDP', instance.registered_dp],
    ['indexBlocks', instance.index_blocks]
  ] as const;

  return (
    <CardWrapper style={{ height: '100%' }}>
      <Flex vertical gap={12}>
        <Flex align="center" justify="space-between" wrap gap={8}>
          <Typography.Text strong>{instance.instance_name}</Typography.Text>
          <StatusDot
            statusValue={{
              status: healthStatus[resolvedHealth],
              text: intl.formatMessage({
                id: `modelMonitoring.${resolvedHealth}`
              })
            }}
          />
        </Flex>
        <Flex align="center" justify="space-between" wrap gap={8}>
          <Typography.Text type="secondary">
            {t('sampledAt')}{' '}
            {sampled && Number.isFinite(sampled.getTime()) ? (
              <time dateTime={sampled.toISOString()}>
                {sampled.toLocaleString(intl.locale)}
              </time>
            ) : (
              unknown
            )}
          </Typography.Text>
          {status !== 'available' && (
            <StatusDot
              statusValue={{
                status: resolvedStatus
                  ? sampleStatus[resolvedStatus]
                  : 'inactive',
                text: resolvedStatus ? t(`status.${resolvedStatus}`) : unknown
              }}
            />
          )}
        </Flex>
        <Row gutter={[16, 12]}>
          {counts.map(([label, value]) => (
            <Col xs={24} sm={8} key={label}>
              <Flex vertical gap={4}>
                <Typography.Text type="secondary">{t(label)}</Typography.Text>
                <Typography.Text strong>
                  {observedCount(value)?.toLocaleString(intl.locale) ?? unknown}
                </Typography.Text>
              </Flex>
            </Col>
          ))}
        </Row>
      </Flex>
    </CardWrapper>
  );
}

interface Props {
  snapshot: ResourceSnapshot<KVConductorStatus>;
  runtime?: ModelMetrics | null;
  colorDomain: string[];
  interaction: ChartInteraction;
}

export default function KVConductorMonitoring({
  snapshot,
  runtime,
  colorDomain,
  interaction
}: Props) {
  const intl = useIntl();
  const t = (key: string) =>
    intl.formatMessage({ id: `modelMonitoring.kvConductor.${key}` });
  const unknown = intl.formatMessage({ id: 'modelMonitoring.unknown' });
  const instances = snapshot.data?.instances || [];
  const publishers = instances.flatMap((instance) =>
    (instance.publishers || []).map((publisher, index) => ({
      ...publisher,
      observedBy: instance.instance_name,
      key: `${instance.instance_id}:${publisher.upstream_instance_id}:${publisher.dp_rank ?? 'unknown'}:${index}`
    }))
  );
  const columns: TableColumnProps[] = [
    {
      dataIndex: 'instance_name',
      title: t('prefillInstance'),
      minWidth: 160,
      render: (value: string) => <AutoTooltip ghost>{value}</AutoTooltip>
    },
    {
      dataIndex: 'dp_rank',
      title: intl.formatMessage({ id: 'modelMonitoring.pd.dpRank' }),
      minWidth: 100,
      render: (value: number | null | undefined) =>
        observedCount(value)?.toLocaleString(intl.locale) ?? unknown
    },
    {
      dataIndex: 'event_endpoint',
      title: t('eventEndpoint'),
      minWidth: 210,
      render: (value: string | null) => (
        <AutoTooltip ghost>{value ?? unknown}</AutoTooltip>
      )
    },
    {
      dataIndex: 'registration',
      title: t('registration'),
      minWidth: 140,
      render: (value: KVConductorPublisher['registration']) => {
        const resolvedRegistration = hasOwn(registrationStatus, value)
          ? value
          : null;
        return (
          <StatusDot
            statusValue={{
              status: resolvedRegistration
                ? registrationStatus[resolvedRegistration]
                : 'inactive',
              text: resolvedRegistration
                ? t(`registration.${resolvedRegistration}`)
                : unknown
            }}
          />
        );
      }
    },
    {
      dataIndex: 'observedBy',
      title: t('title'),
      minWidth: 160,
      render: (value: string) => <AutoTooltip ghost>{value}</AutoTooltip>
    }
  ];
  const history = kvConductorIndexHistory(
    runtime?.metrics.kv_conductor_index_blocks,
    runtime?.step
  );
  return (
    <>
      <RequestNotice state={snapshot} />
      {instances.length > 0 ? (
        <Row gutter={[16, 16]}>
          {instances.map((instance) => (
            <Col xs={24} xl={12} key={instance.instance_id}>
              <ConductorStatusCard instance={instance} />
            </Col>
          ))}
        </Row>
      ) : snapshot.data ? (
        <Typography.Text type="secondary">{t('noInstances')}</Typography.Text>
      ) : null}
      {runtime && (
        <MetricChart
          metricKey="kv_conductor_index_blocks"
          title={t('indexHistory')}
          metric={history}
          note={t('indexHistoryHelp')}
          colorDomain={colorDomain}
          interaction={interaction}
          showSummary={false}
          compactEmpty={compactMetricEmpty(history)}
        />
      )}
      {instances.length > 0 && (
        <Flex vertical gap={8}>
          <Typography.Text strong>{t('publishers')}</Typography.Text>
          <SealTable
            rowKey="key"
            dataSource={publishers}
            columns={columns}
            loading={false}
            scroll={{ x: true }}
            empty={t('noPublishers')}
          />
        </Flex>
      )}
    </>
  );
}
