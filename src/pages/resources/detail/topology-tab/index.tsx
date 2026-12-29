import { displayMetricValue } from '@/pages/llmodels/detail/utils/metrics';
import { CardWrapper } from '@gpustack/core-ui';
import { Alert, Empty, Flex, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { useResource } from '../config/context';
import { useResourceIntl } from '../hooks/use-resource-intl';
import { effectiveRdmaPorts } from '../utils/rdma';
import {
  FoldedInterconnectCards,
  RdmaPortChipsCard,
  UnifiedInterconnectCard
} from './components/interconnect-matrix';
import styles from './topology-tab.module.less';
import {
  extractNumaNodes,
  hasGpuRdmaAffinity,
  shouldUseSingleRowLayout,
  summarizeTopologyHardware
} from './utils';

function useContainerWidth(el: HTMLDivElement | null) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!el) return undefined;
    const update = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 0) setWidth((prev) => (prev === next ? prev : next));
    };
    update();
    window.addEventListener('resize', update);
    if (typeof ResizeObserver === 'undefined') {
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver((entries) => {
      const next = Math.round(
        entries[0]?.contentRect.width || el.getBoundingClientRect().width
      );
      if (next > 0) setWidth((prev) => (prev === next ? prev : next));
    });
    observer.observe(el);
    return () => {
      window.removeEventListener('resize', update);
      observer.disconnect();
    };
  }, [el]);

  return width;
}

export default function TopologyTab() {
  const { detail, metrics, navigateToMonitoringPort } = useResource();
  const t = useResourceIntl();
  const [matrixHostEl, setMatrixHostEl] = useState<HTMLDivElement | null>(null);
  const containerWidth = useContainerWidth(matrixHostEl);

  const data = detail.data!;
  const topology = data.topology;
  const rdmaPorts = effectiveRdmaPorts(data, metrics.data);
  const metricMap = metrics.data?.metrics;

  if (!topology || topology.devices.length === 0) {
    return (
      <Flex vertical gap={16} data-topology-unavailable>
        <CardWrapper style={{ paddingBlock: 24 }}>
          <div className={styles.emptyWrap}>
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                <Flex vertical gap={4} align="center">
                  <Typography.Text>{t('topologyUnavailable')}</Typography.Text>
                  <Typography.Text type="secondary">
                    {t('topologyUnavailableHint')}
                  </Typography.Text>
                </Flex>
              }
            />
          </div>
        </CardWrapper>
        {rdmaPorts.length > 0 && (
          <RdmaPortChipsCard
            rdmaPorts={rdmaPorts}
            metricMap={metricMap}
            navigateToMonitoringPort={navigateToMonitoringPort}
            t={t}
          />
        )}
      </Flex>
    );
  }

  const summary = summarizeTopologyHardware(data, rdmaPorts, metricMap);
  const detailRdmaPorts = Array.isArray(data.rdma_ports) ? data.rdma_ports : [];
  const showRdmaStrip = hasGpuRdmaAffinity(topology, detailRdmaPorts);
  const numaNodes = extractNumaNodes(
    topology.devices,
    showRdmaStrip ? detailRdmaPorts : []
  );
  const hostSpecs = [
    summary.cpuCores != null ? `${summary.cpuCores} ${t('cpuCores')}` : null,
    summary.memoryBytes != null
      ? displayMetricValue(summary.memoryBytes, 'bytes')
      : null,
    summary.kernelRelease
  ].filter(Boolean) as string[];
  const crossCpuCount = topology.cross_cpu_pairs?.length ?? 0;

  // Keep GPU×GPU and GPU×RDMA side-by-side at equal cell size when the
  // viewport fits all columns cleanly; fold into two stacked cards when narrow.
  const singleRow = shouldUseSingleRowLayout(
    containerWidth,
    topology.devices.length,
    showRdmaStrip ? detailRdmaPorts.length : 0
  );

  return (
    <Flex vertical gap={16} data-topology-tab>
      <div className={styles.summaryBar} data-topology-summary>
        <div className={styles.summaryMetrics}>
          <div className={styles.summaryItem}>
            <span className={styles.summaryLabel}>
              {t('topologySummaryGpus')}
            </span>
            <span className={styles.summaryValueRow}>
              <span className={styles.summaryValue}>
                {summary.gpuCount > 0 ? `${summary.gpuCount}×` : '—'}
              </span>
              {(summary.gpuModel || summary.manufacturer) && (
                <span className={styles.summarySub}>
                  {summary.gpuModel || summary.manufacturer}
                </span>
              )}
            </span>
          </div>

          {summary.gpuCount >= 2 && (
            <div className={styles.summaryItem}>
              <span className={styles.summaryLabel}>
                {t('topologySummaryFastLinks')}
              </span>
              <span className={styles.summaryValueRow}>
                <span className={styles.summaryValue}>
                  {summary.fastLinkPairs}
                </span>
                {summary.degradedPairs > 0 && (
                  <span className={styles.summaryDegraded}>
                    {t('topologyDegradedCount', {
                      count: summary.degradedPairs
                    })}
                  </span>
                )}
              </span>
            </div>
          )}

          {summary.rdmaPortCount > 0 && (
            <div className={styles.summaryItem}>
              <span className={styles.summaryLabel}>
                {t('topologySummaryRdma')}
              </span>
              <span className={styles.summaryValueRow}>
                <span className={styles.summaryValue}>
                  {summary.rdmaPortCount}
                </span>
                {summary.degradedRdmaPorts > 0 && (
                  <span className={styles.summaryDegraded}>
                    {t('topologyDegradedCount', {
                      count: summary.degradedRdmaPorts
                    })}
                  </span>
                )}
              </span>
            </div>
          )}
        </div>

        {hostSpecs.length > 0 && (
          <div className={styles.summaryHost}>
            {hostSpecs.map((spec, idx) => (
              <span key={spec}>
                {idx > 0 && <span className={styles.summaryHostSep}> · </span>}
                {spec}
              </span>
            ))}
          </div>
        )}
      </div>

      {crossCpuCount > 0 && (
        <Alert
          type="warning"
          showIcon
          title={t('crossCpuWarningTitle')}
          description={t('crossCpuWarningDescription', {
            count: crossCpuCount
          })}
          data-topology-cross-cpu-alert
        />
      )}

      <div
        ref={setMatrixHostEl}
        className={styles.matrixMeasureHost}
        data-topology-measure-host
      >
        {singleRow || !showRdmaStrip ? (
          <UnifiedInterconnectCard
            topology={topology}
            rdmaPorts={showRdmaStrip ? detailRdmaPorts : []}
            numaNodes={numaNodes}
            containerWidth={containerWidth}
          />
        ) : (
          <FoldedInterconnectCards
            topology={topology}
            rdmaPorts={detailRdmaPorts}
            numaNodes={numaNodes}
            containerWidth={containerWidth}
          />
        )}
      </div>

      {rdmaPorts.length > 0 && !showRdmaStrip && (
        <RdmaPortChipsCard
          rdmaPorts={rdmaPorts}
          metricMap={metricMap}
          navigateToMonitoringPort={navigateToMonitoringPort}
          t={t}
        />
      )}
    </Flex>
  );
}
