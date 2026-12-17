import { HelpTooltip } from '@/pages/_components/monitoring';
import { finite } from '@/pages/llmodels/detail/utils/metrics';
import { scopeTimeLabel } from '@/pages/llmodels/detail/utils/time-range';
import { convertFileSize } from '@/utils';
import { ReloadOutlined } from '@ant-design/icons';
import { TextAttribute } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Col, Flex, Row, Typography } from 'antd';
import ClusterChartHelp from '../components/cluster-chart-help';
import ClusterMetricGrid, {
  useClusterCharts
} from '../components/cluster-metric-grid';
import ClusterMonitoringNotice from '../components/cluster-monitoring-notice';
import styles from '../components/detail.module.less';
import { useClusterDetailContext } from '../config/context';

const formatPercent = (value?: number | null) => {
  const num = finite(value);
  return num != null ? `${Number(num.toFixed(1))}%` : '—';
};

const formatBytes = (value?: number | null) => {
  const num = finite(value);
  return num != null ? convertFileSize(num, 1) : '—';
};

export default function OverviewTab() {
  const { detail, scope, setTab, refresh } = useClusterDetailContext();
  const intl = useIntl();
  const charts = useClusterCharts();
  const cluster = detail.data!;
  const load = cluster.load;
  const hasGpus = cluster.gpus > 0;
  const t = (id: string, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);

  const cards = [
    {
      key: 'gpu',
      label: t('dashboard.gpuutilization'),
      value: formatPercent(load?.gpu_utilization),
      sub: !hasGpus
        ? t('clusters.load.noGpus')
        : cluster.ready_workers
          ? `${t('clusters.load.peak')}: ${formatPercent(load?.gpu_utilization_max)} · ${t('clusters.load.onlineGpus')}: ${load?.online_gpus ?? '—'}`
          : t('clusters.load.noReadyWorkers')
    },
    {
      key: 'vram',
      label: t('dashboard.vramutilization'),
      value: formatPercent(load?.vram_utilization),
      sub: !hasGpus
        ? t('clusters.load.noGpus')
        : cluster.ready_workers
          ? `${t('resources.table.allocated')}: ${formatBytes(load?.vram_allocated)} / ${formatBytes(load?.vram_total)} · ${t('clusters.load.peak')}: ${formatPercent(load?.vram_utilization_max)}`
          : t('clusters.load.noReadyWorkers')
    },
    {
      key: 'cpu',
      label: t('dashboard.cpuutilization'),
      value: formatPercent(load?.cpu_utilization),
      sub: cluster.ready_workers
        ? `${t('clusters.load.peak')}: ${formatPercent(load?.cpu_utilization_max)} · ${t('resources.nodes')}: ${cluster.ready_workers}/${cluster.workers}`
        : t('clusters.load.noReadyWorkers')
    },
    {
      key: 'ram',
      label: t('dashboard.memoryutilization'),
      value: formatPercent(load?.ram_utilization),
      sub: cluster.ready_workers
        ? `${t('resources.table.used')}: ${formatBytes(load?.ram_used)} / ${formatBytes(load?.ram_total)} · ${t('clusters.load.peak')}: ${formatPercent(load?.ram_utilization_max)}`
        : t('clusters.load.noReadyWorkers')
    }
  ];

  const previewCharts = hasGpus
    ? [charts.gpu[0], charts.gpu[1]]
    : [charts.host[0], charts.host[1]];

  return (
    <Flex vertical gap={20}>
      <Flex gap={6} align="center" justify="space-between">
        <Flex align="center" gap={4}>
          <Typography.Text type="secondary">
            {t('clusters.load.liveSnapshot')}
          </Typography.Text>
          <HelpTooltip
            label={t('clusters.load.liveSnapshot')}
            content={t('clusters.load.liveSnapshotHelp')}
          />
        </Flex>
        <Button
          type="text"
          size="small"
          icon={<ReloadOutlined />}
          aria-label={t('resourceDetail.refresh')}
          onClick={() => void refresh()}
          loading={detail.loading}
        />
      </Flex>
      <Row gutter={[16, 16]}>
        {cards.map((card) => (
          <Col xs={12} lg={6} key={card.key}>
            <div className={styles.stat}>
              <span className={styles.statLabel}>{card.label}</span>
              <div className={styles.statValue}>{card.value}</div>
              <div className={styles.statSub}>{card.sub}</div>
            </div>
          </Col>
        ))}
      </Row>
      <Flex justify="space-between" align="center" gap={12}>
        <Flex gap={6} align="center">
          <h2 className={styles.sectionTitle}>{t('resourceDetail.trends')}</h2>
          <span title={scopeTimeLabel(scope)}>
            <TextAttribute variant="filled" className={styles.statBadge}>
              {scope.start == null ? scope.window : t('resourceDetail.custom')}
            </TextAttribute>
          </span>
          <ClusterChartHelp />
        </Flex>
        <Button
          type="link"
          size="small"
          style={{ paddingInline: 0 }}
          onClick={() => setTab('monitoring')}
        >
          {t('resourceDetail.viewMonitoring')} →
        </Button>
      </Flex>
      <ClusterMonitoringNotice />
      <ClusterMetricGrid charts={previewCharts} />
    </Flex>
  );
}
