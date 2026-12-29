import { RequestNotice } from '@/pages/_components/monitoring';
import { AvailabilityNotice } from '@/pages/llmodels/detail/components/metric-state';
import { metricStateMessageId } from '@/pages/llmodels/detail/utils/metric-state';
import { Alert } from 'antd';
import { useResource } from '../config/context';
import { useResourceIntl } from '../hooks/use-resource-intl';
import { samplingIsStale } from '../utils/metrics';

export default function CollectionNotice() {
  const { metrics } = useResource();
  const t = useResourceIntl();
  const reason = metrics.data?.reason;
  const reasonMessageId = metricStateMessageId({ reason });
  const showAvailabilityNotice = Boolean(
    !metrics.stale &&
    metrics.data &&
    !metrics.data.available &&
    reason &&
    reasonMessageId !== 'modelMonitoring.state.no_data' &&
    reasonMessageId !== 'modelMonitoring.state.no_samples'
  );
  return (
    <>
      <RequestNotice state={metrics} showLoading={false} />
      {showAvailabilityNotice && metrics.data && (
        <AvailabilityNotice
          available={false}
          reason={metrics.data.reason}
          history
        />
      )}
      {!metrics.stale && samplingIsStale(metrics.data?.metrics) && (
        <Alert type="warning" showIcon title={t('samplingStale')} />
      )}
    </>
  );
}
