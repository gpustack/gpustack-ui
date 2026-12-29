import { mindieMotorBackend } from '@/pages/backends/config/backend-kind';
import { useIntl } from '@umijs/max';
import { Col, Flex, Row, Typography } from 'antd';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState
} from 'react';
import { HardwareContent } from '../../components/hardware-content';
import MetricChart from '../../components/metric-chart';
import {
  AvailabilityNotice,
  RequestNotice
} from '../../components/metric-state';
import ObservationNotes from '../../components/observation-notes';
import PDMonitoringContent, {
  type PDChartSpec
} from '../../components/pd-monitoring-content';
import PDRoleOverview from '../../components/pd-role-overview';
import ResourceTable from '../../components/resource-table';
import ScopeToolbar from '../../components/scope-toolbar';
import { useDetail } from '../../config/context';
import { useMonitoringExpansion } from '../../hooks/use-monitoring-expansion';
import {
  useStableAvailability,
  useStableVisibilityMetrics
} from '../../hooks/use-stable-visibility-metrics';
import type { ChartCursor } from '../../utils/chart-context';
import {
  canOmitMetric,
  canOmitMetricGroup,
  compactMetricEmpty
} from '../../utils/metric-state';
import {
  encoderMetricKeys,
  hasMonitoringRole
} from '../../utils/monitoring-roles';
import { orderMonitoringSections } from '../../utils/monitoring-sections';
import { monitoringObservationGroups } from '../../utils/observation-visibility';
import { pdCacheFeaturesFromModel } from '../../utils/pd-cache-features';
import { pdRoleMetric } from '../../utils/pd-metrics';
import { scrollWhenSectionSettles } from '../../utils/section-navigation';
import type { MonitoringTabHandle } from '../index';
import KVConductorMonitoring from './kv-conductor-monitoring';
import MonitoringSectionCard from './monitoring-section-card';
import styles from './pd-monitoring.module.less';
import SectionNavigation from './section-navigation';
import navStyles from './section-navigation.module.less';

const PDMonitoringTab = forwardRef<MonitoringTabHandle>((_props, ref) => {
  const {
    id,
    model,
    instances,
    kvConductor,
    runtime,
    resources,
    scope,
    changeScope
  } = useDetail();
  const intl = useIntl();
  const t = (key: string) =>
    intl.formatMessage({ id: `modelMonitoring.${key}` });
  const { expanded, setExpanded, details, setDetails } = useMonitoringExpansion(
    {
      identity: id,
      mode: 'deployment',
      pd: true,
      metrics: runtime.data?.metrics
    }
  );
  const scopeKey = JSON.stringify([
    scope.window,
    scope.start,
    scope.end,
    scope.view
  ]);
  const [inspection, setInspection] = useState<ChartCursor & { scope: string }>(
    {
      scope: scopeKey,
      timestamp: null,
      pinned: false
    }
  );
  const interaction = {
    ...(inspection.scope === scopeKey
      ? inspection
      : { timestamp: null, pinned: false }),
    onChange: (next: ChartCursor) => setInspection({ ...next, scope: scopeKey })
  };
  const rootRef = useRef<HTMLDivElement>(null);
  const cancelNavigation = useRef<(() => void) | null>(null);
  useEffect(() => () => cancelNavigation.current?.(), []);
  const openSection = (section: string) => {
    const target =
      (
        {
          llm: 'pools',
          stages: 'pools',
          cache: 'pools',
          router: 'pools'
        } as Record<string, string>
      )[section] || section;
    if (!visible(target)) return;
    setExpanded((keys) => [...new Set([...keys, target])]);
    cancelNavigation.current?.();
    cancelNavigation.current = scrollWhenSectionSettles(
      `model-monitor-${target}`
    );
  };
  const changeExpanded = (next: string[] | ((keys: string[]) => string[])) => {
    cancelNavigation.current?.();
    cancelNavigation.current = null;
    setExpanded(next);
  };
  useImperativeHandle(ref, () => ({ openSection }));
  const changeView = (view: 'aggregate' | 'instances') => {
    changeScope({ view });
  };
  const metrics = runtime.data?.metrics || {};
  const visibilityIdentity = `${model.key ?? ''}:${id}:${model.data?.cluster_id ?? ''}:${model.data?.owner_principal_id ?? ''}`;
  const visibilityRuntimeMetrics = useStableVisibilityMetrics(
    visibilityIdentity,
    runtime
  );
  const visibilityResourceMetrics = useStableVisibilityMetrics(
    visibilityIdentity,
    resources
  );
  const runtimeAvailability = useStableAvailability(
    visibilityIdentity,
    runtime
  );
  const cacheFeatures = pdCacheFeaturesFromModel(model.data);
  const allMetrics = {
    ...visibilityRuntimeMetrics,
    ...visibilityResourceMetrics
  };
  const configuredRouter = model.data?.roles?.find(
    (role) => role.name === 'router'
  );
  const router =
    model.data?.pd_running_plan?.roles?.router?.backend ||
    model.data?.pd_running_plan?.router ||
    configuredRouter?.backend ||
    (instances.data || []).find((instance) => instance.role === 'router')
      ?.backend;
  const showRouterTiming =
    router?.trim().toLowerCase() !== mindieMotorBackend.toLowerCase();
  const groups = monitoringObservationGroups(
    visibilityRuntimeMetrics,
    true,
    model.data?.backend,
    cacheFeatures,
    showRouterTiming
  );
  const showEncoder = hasMonitoringRole('encoder', model.data, instances.data);
  const showKVConductor = hasMonitoringRole(
    'kv-conductor',
    model.data,
    instances.data
  );
  if (showEncoder) groups.encoder = [...encoderMetricKeys];
  if (showKVConductor) groups['kv-conductor'] = ['kv_conductor_index_blocks'];
  const encoderMetrics = encoderMetricKeys.flatMap((key) => {
    const metric = pdRoleMetric(metrics[key], 'encoder');
    return metric && !canOmitMetric(metric) ? [{ key, metric }] : [];
  });
  const visible = (key: string) => {
    if (key === 'encoder') return showEncoder && Boolean(runtime.data);
    if (key === 'kv-conductor') return showKVConductor;
    return !canOmitMetricGroup(groups[key] || [], allMetrics);
  };
  const sections = orderMonitoringSections(
    [
      { key: 'service', label: t('pd.serviceExperience') },
      { key: 'pools', label: t('pd.rolePools') },
      { key: 'encoder', label: t('encoder.title') },
      { key: 'pd', label: t('pd.handoff') },
      { key: 'kv-conductor', label: t('kvConductor.title') },
      { key: 'gpu', label: t('section.gpu') },
      { key: 'host', label: t('section.host') }
    ].filter((section) => visible(section.key))
  );
  const colorDomain = (instances.data || [])
    .map((instance) => `instance:${instance.id}`)
    .concat(
      (resources.data?.devices || []).map((device) => `device:${device.id}`),
      (resources.data?.workers || []).map((worker) => `worker:${worker.id}`)
    );
  const renderChart = (spec: PDChartSpec) => (
    <MetricChart
      key={spec.key}
      metricKey={spec.metricKey}
      title={spec.title}
      metric={spec.metric}
      note={spec.help}
      source={spec.source}
      measures={spec.measures}
      extra={spec.extra}
      colorDomain={colorDomain}
      rateWindowSeconds={runtime.data?.rate_window_seconds}
      showSummary={false}
      compactEmpty={compactMetricEmpty(
        spec.metric ?? allMetrics[spec.metricKey]
      )}
      interaction={interaction}
    />
  );
  const encoderSection = showEncoder && (
    <MonitoringSectionCard
      sectionKey="encoder"
      id="model-monitor-encoder"
      title={t('encoder.title')}
      help={t('encoder.help')}
      expanded={expanded.includes('encoder')}
      onToggle={(open) =>
        changeExpanded((keys) =>
          open
            ? [...new Set([...keys, 'encoder'])]
            : keys.filter((key) => key !== 'encoder')
        )
      }
    >
      {encoderMetrics.length ? (
        <Row gutter={[16, 16]}>
          {encoderMetrics.map(({ key, metric }) => (
            <Col key={key} xs={24} xl={12}>
              {renderChart({
                key,
                metricKey: key,
                title: t(`metric.${key}`),
                help: '',
                source: t('encoder.title'),
                metric
              })}
            </Col>
          ))}
        </Row>
      ) : (
        <Typography.Text type="secondary">
          {t('encoder.noMetrics')}
        </Typography.Text>
      )}
    </MonitoringSectionCard>
  );
  return (
    <Flex
      ref={rootRef}
      className={styles.root}
      vertical
      gap={16}
      aria-busy={runtime.loading}
      data-model-monitor-layout
      data-pd-model-monitoring
    >
      <div className={navStyles.toolbarBar}>
        <ScopeToolbar
          embedded
          showViewControl
          onViewChange={changeView}
          extra={
            <ObservationNotes
              metrics={allMetrics}
              groups={groups}
              size="middle"
              iconOnly
            />
          }
        />
      </div>
      <RequestNotice state={runtime} showLoading={false} />
      <AvailabilityNotice
        available={runtimeAvailability.available}
        reason={runtimeAvailability.reason}
      />
      <PDRoleOverview variant="monitoring" />
      <SectionNavigation
        sections={sections}
        expanded={expanded}
        onOpen={openSection}
        onChange={changeExpanded}
        contextNote={t('runtimeHistory') + ' ' + t('hardwareHistory')}
      />
      {runtime.data && (
        <PDMonitoringContent
          sectionComponent={MonitoringSectionCard}
          expandedSections={expanded}
          onExpandedSectionsChange={changeExpanded}
          expandedDetails={details}
          onExpandedDetailsChange={setDetails}
          metrics={runtime.data?.metrics || {}}
          instances={instances.data || []}
          backend={model.data?.backend}
          cacheFeatures={cacheFeatures}
          mode={model.data?.disaggregation?.mode}
          view={scope.view}
          onViewChange={changeView}
          showViewControl={false}
          omitUnavailable
          sectionIds={{
            service: 'model-monitor-service',
            pools: 'model-monitor-pools',
            handoff: 'model-monitor-pd'
          }}
          renderChart={renderChart}
          afterPools={encoderSection}
          showRouterTiming={showRouterTiming}
        />
      )}
      {showKVConductor && (
        <MonitoringSectionCard
          sectionKey="kv-conductor"
          id="model-monitor-kv-conductor"
          title={t('kvConductor.title')}
          help={t('kvConductor.help')}
          expanded={expanded.includes('kv-conductor')}
          onToggle={(open) =>
            changeExpanded((keys) =>
              open
                ? [...new Set([...keys, 'kv-conductor'])]
                : keys.filter((key) => key !== 'kv-conductor')
            )
          }
        >
          <KVConductorMonitoring
            snapshot={kvConductor}
            runtime={runtime.data}
            colorDomain={colorDomain}
            interaction={interaction}
          />
        </MonitoringSectionCard>
      )}
      {['gpu', 'host'].filter(visible).map((key) => (
        <MonitoringSectionCard
          key={key}
          sectionKey={key}
          id={`model-monitor-${key}`}
          title={t(`section.${key}`)}
          help={`${t('sharedHardware')} ${t('hardwareHistory')}`}
          expanded={expanded.includes(key)}
          onToggle={(open) =>
            changeExpanded((keys) =>
              open
                ? [...new Set([...keys, key])]
                : keys.filter((item) => item !== key)
            )
          }
        >
          <Flex vertical gap={16}>
            <HardwareContent host={key === 'host'} interaction={interaction} />
            {key === 'gpu' && <ResourceTable showNotices={false} />}
          </Flex>
        </MonitoringSectionCard>
      ))}
    </Flex>
  );
});

export default PDMonitoringTab;
