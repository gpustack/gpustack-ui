import { MetricChart } from '@/pages/_components/monitoring';
import { compactMetricEmpty } from '@/pages/llmodels/detail/utils/metric-state';
import { samplingIsStale } from '@/pages/resources/detail/utils/metrics';
import { useIntl } from '@umijs/max';
import { Col, Row, Spin } from 'antd';
import { memo, useMemo } from 'react';
import { useClusterDetailContext } from '../config/context';
import type { ClusterChartSpec } from '../config/types';
import { buildClusterCharts } from '../utils/charts';
import styles from './detail.module.less';

const MemoMetricChart = memo(MetricChart);

export const useClusterCharts = () => {
  const { metrics } = useClusterDetailContext();
  const intl = useIntl();
  const metricMap = metrics.data?.metrics;

  return useMemo(() => {
    const t = (id: string) => intl.formatMessage({ id });
    return buildClusterCharts(metricMap, {
      avg: t('clusters.load.avg'),
      peak: t('clusters.load.peak'),
      actualUsed: t('resourceDetail.actualUsed'),
      physicalTotal: t('resourceDetail.physicalTotal'),
      gpuUtilization: t('dashboard.gpuutilization'),
      vramUtilization: t('dashboard.vramutilization'),
      vramCapacity: t('clusters.monitoring.vramCapacity'),
      cpuUtilization: t('dashboard.cpuutilization'),
      ramUtilization: t('dashboard.memoryutilization'),
      ramCapacity: t('clusters.monitoring.ramCapacity'),
      gpuUtilizationNote: t('clusters.monitoring.gpuUtilHelp'),
      vramUtilizationNote: t('clusters.monitoring.vramUtilHelp'),
      vramCapacityNote: t('clusters.monitoring.vramCapacityHelp'),
      cpuUtilizationNote: t('clusters.monitoring.cpuUtilHelp'),
      ramUtilizationNote: t('clusters.monitoring.ramUtilHelp'),
      ramCapacityNote: t('clusters.monitoring.ramCapacityHelp')
    });
  }, [metricMap, intl]);
};

export default function ClusterMetricGrid({
  charts,
  compactEmpty = false
}: {
  charts: ClusterChartSpec[];
  compactEmpty?: boolean;
}) {
  const { metrics, scope, switching, metricsTransitioning } =
    useClusterDetailContext();
  const metricsStart = metrics.data?.start;
  const metricsEnd = metrics.data?.end;
  const suppressStaleNotice = samplingIsStale(metrics.data?.metrics);
  const timeRange = useMemo(
    () =>
      scope.start != null && metricsStart != null && metricsEnd != null
        ? { start: metricsStart, end: metricsEnd }
        : undefined,
    [scope.start, metricsStart, metricsEnd]
  );

  return (
    <Spin spinning={!switching && metricsTransitioning} size="middle">
      <Row gutter={[16, 16]}>
        {charts.map((chart) => (
          <Col
            xs={24}
            lg={charts.length === 1 ? 24 : 12}
            key={chart.key}
            className={styles.cardCol}
          >
            <MemoMetricChart
              metricKey={chart.key}
              title={chart.title}
              metric={chart.metric}
              measures={chart.measures}
              neutralMeasures={chart.neutralMeasures}
              suppressStaleNotice={suppressStaleNotice}
              compactEmpty={compactEmpty && compactMetricEmpty(chart.metric)}
              note={chart.note}
              timeRange={timeRange}
            />
          </Col>
        ))}
      </Row>
    </Spin>
  );
}
