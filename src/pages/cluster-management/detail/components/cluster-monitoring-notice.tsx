import { AvailabilityNotice } from '@/pages/llmodels/detail/components/metric-state';
import { samplingIsStale } from '@/pages/resources/detail/utils/metrics';
import { useIntl } from '@umijs/max';
import { Alert } from 'antd';
import { useClusterDetailContext } from '../config/context';

export default function ClusterMonitoringNotice() {
  const { metrics, metricsTransitioning } = useClusterDetailContext();
  const intl = useIntl();

  if (metricsTransitioning) {
    return null;
  }

  if (metrics.stale) {
    return (
      <Alert
        showIcon
        type="warning"
        title={intl.formatMessage({ id: 'modelMonitoring.stale' })}
      />
    );
  }

  if (metrics.error && !metrics.data) {
    const restricted = (metrics.error as any)?.response?.status === 403;
    return (
      <Alert
        showIcon
        type="warning"
        title={intl.formatMessage({
          id: restricted
            ? 'modelMonitoring.state.restricted'
            : 'clusters.monitoring.loadError'
        })}
      />
    );
  }

  const unavailable = Boolean(
    metrics.data && !metrics.data.available && metrics.data.reason
  );
  const staleSampling = samplingIsStale(metrics.data?.metrics);

  if (!unavailable && !staleSampling) {
    return null;
  }

  return (
    <>
      {unavailable && metrics.data && (
        <AvailabilityNotice
          available={false}
          reason={metrics.data.reason}
          history
        />
      )}
      {staleSampling && (
        <Alert
          type="warning"
          showIcon
          title={intl.formatMessage({ id: 'resourceDetail.samplingStale' })}
        />
      )}
    </>
  );
}
