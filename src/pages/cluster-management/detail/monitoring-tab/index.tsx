import MonitoringSectionCard from '@/pages/llmodels/detail/monitoring-tab/components/monitoring-section-card';
import SectionNavigation from '@/pages/llmodels/detail/monitoring-tab/components/section-navigation';
import navStyles from '@/pages/llmodels/detail/monitoring-tab/components/section-navigation.module.less';
import { scrollWhenSectionSettles } from '@/pages/llmodels/detail/utils/section-navigation';
import { scopeTimeLabel } from '@/pages/llmodels/detail/utils/time-range';
import { useIntl } from '@umijs/max';
import { Flex, Typography } from 'antd';
import { useEffect, useRef, useState } from 'react';
import ClusterChartHelp from '../components/cluster-chart-help';
import ClusterMetricGrid, {
  useClusterCharts
} from '../components/cluster-metric-grid';
import ClusterMonitoringNotice from '../components/cluster-monitoring-notice';
import ClusterScopeToolbar from '../components/cluster-scope-toolbar';
import styles from '../components/detail.module.less';
import { useClusterDetailContext } from '../config/context';

export default function MonitoringTab() {
  const { detail, scope } = useClusterDetailContext();
  const intl = useIntl();
  const charts = useClusterCharts();
  const hasGpus = (detail.data?.gpus ?? 0) > 0;
  const [expanded, setExpanded] = useState<string[]>(['gpu', 'host']);
  const cancelNavigation = useRef<(() => void) | null>(null);
  useEffect(() => () => cancelNavigation.current?.(), []);

  const t = (id: string) => intl.formatMessage({ id });

  const groups = [
    ...(hasGpus
      ? [
          {
            key: 'gpu',
            label: t('resourceDetail.gpuMonitoring'),
            charts: charts.gpu,
            help: t('clusters.monitoring.gpuSectionHelp')
          }
        ]
      : []),
    {
      key: 'host',
      label: t('resourceDetail.hostMonitoring'),
      charts: charts.host,
      help: t('clusters.monitoring.hostSectionHelp')
    }
  ];

  const open = (key: string) => {
    setExpanded((values) => (values.includes(key) ? values : [...values, key]));
    cancelNavigation.current?.();
    cancelNavigation.current = scrollWhenSectionSettles(
      `cluster-monitor-${key}`
    );
  };

  const changeExpanded = (keys: string[]) => {
    cancelNavigation.current?.();
    cancelNavigation.current = null;
    setExpanded(keys);
  };

  const hasMultipleGroups = groups.length > 1;

  return (
    <Flex vertical gap={16} data-model-monitor-layout>
      <div
        className={hasMultipleGroups ? navStyles.panel : navStyles.toolbarBar}
        data-model-monitor-panel={hasMultipleGroups ? '' : undefined}
      >
        <ClusterScopeToolbar
          embedded
          extra={!hasMultipleGroups ? <ClusterChartHelp /> : undefined}
        />
        {hasMultipleGroups && (
          <SectionNavigation
            embedded
            sections={groups}
            expanded={expanded}
            onOpen={open}
            onChange={changeExpanded}
            sectionIdPrefix="cluster-monitor"
            help={<ClusterChartHelp />}
          />
        )}
      </div>
      <ClusterMonitoringNotice />
      {groups.map((group) => (
        <MonitoringSectionCard
          key={group.key}
          sectionKey={group.key}
          id={`cluster-monitor-${group.key}`}
          className={styles.section}
          title={group.label}
          help={group.help}
          expanded={expanded.includes(group.key)}
          onToggle={(isOpen) =>
            setExpanded((values) =>
              isOpen
                ? [...new Set([...values, group.key])]
                : values.filter((key) => key !== group.key)
            )
          }
          extra={
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {scopeTimeLabel(scope)}
            </Typography.Text>
          }
        >
          <ClusterMetricGrid charts={group.charts} compactEmpty />
        </MonitoringSectionCard>
      ))}
    </Flex>
  );
}
