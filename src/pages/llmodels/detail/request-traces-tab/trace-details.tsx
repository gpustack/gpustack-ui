import PluginExtraFields from '@/components/plugin-extra-fields';
import {
  CardWrapper,
  GSDrawer,
  OverlayScroller,
  SectionTitle,
  StatusDot
} from '@gpustack/core-ui';
import { FormattedMessage } from '@umijs/max';
import {
  Alert,
  Button,
  Col,
  Descriptions,
  Flex,
  Row,
  Skeleton,
  Typography
} from 'antd';
import type { ResourceSnapshot } from '../services/scoped-resource';
import {
  formatTraceDate,
  formatTraceDuration,
  formatTraceId,
  formatTraceTokens,
  traceDurationLabel,
  traceRecordKey,
  type TraceMessage
} from './presentation';
import RequestHttpStatus from './request-http-status';
import type { TraceDetail, TraceRecord } from './requests';
import SpanTimeline from './span-timeline';
import styles from './trace-details.module.less';

const statusTone = {
  success: 'success',
  error: 'error',
  cancelled: 'warning',
  unknown: 'inactive'
} as const;

const RequestTraceStatus = ({
  row,
  t
}: {
  row: TraceDetail['request'];
  t: TraceMessage;
}) => {
  const code = row.status_code;
  const label = t(row.outcome);
  const text = code != null && code > 0 ? `${label} ${code}` : label;

  return <StatusDot statusValue={{ status: statusTone[row.outcome], text }} />;
};

const RequestSummary = ({
  observation,
  instanceName,
  t
}: {
  observation: TraceRecord;
  instanceName: (id: number | null, recordedName?: string | null) => string;
  t: TraceMessage;
}) => {
  const requestId = observation.request_id;
  const information = [
    {
      key: 'request',
      label: t('requestId'),
      children: (
        <Typography.Text
          code
          copyable={!!requestId}
          className={styles.identifier}
        >
          {requestId || '—'}
        </Typography.Text>
      )
    },
    {
      key: 'trace',
      label: t('traceId'),
      children: (
        <Typography.Text code copyable className={styles.identifier}>
          {formatTraceId(observation.trace_id)}
        </Typography.Text>
      )
    },
    {
      key: 'time',
      label: t('startedAt'),
      children: formatTraceDate(observation.started_at_ms)
    },
    {
      key: 'instance',
      label: t('instanceColumn'),
      children: instanceName(observation.instance_id, observation.instance_name)
    }
  ];
  const metrics = [
    {
      key: 'duration',
      label: traceDurationLabel(observation, t),
      children: formatTraceDuration(observation.duration_ms)
    },
    {
      key: 'ttft',
      label: t('ttft'),
      children: formatTraceDuration(observation.request_metrics?.ttft_ms)
    },
    {
      key: 'tokens',
      label: t('tokens'),
      children: formatTraceTokens(observation.request_metrics)
    }
  ];
  const attributes = [
    {
      key: 'method',
      label: t('endpoint'),
      children: observation.path ?? '—'
    },
    {
      key: 'status',
      label: t('httpStatus'),
      children: <RequestHttpStatus observation={observation} t={t} />
    },
    {
      key: 'stream',
      label: t('streaming'),
      children:
        observation.stream == null ? (
          '—'
        ) : (
          <FormattedMessage
            id={observation.stream ? 'common.table.yes' : 'common.table.no'}
          />
        )
    }
  ];
  return (
    <Row gutter={[12, 12]} className={styles.requestSummary}>
      <Col xs={24} lg={16}>
        <CardWrapper style={{ height: '100%', boxSizing: 'border-box' }}>
          <SectionTitle>{t('requestInfo')}</SectionTitle>
          <Row gutter={[12, 12]}>
            <Col xs={24} md={15}>
              <Descriptions column={1} size="small" items={information} />
            </Col>
            <Col xs={24} md={9}>
              <Descriptions column={1} size="small" items={attributes} />
            </Col>
          </Row>
        </CardWrapper>
      </Col>
      <Col xs={24} lg={8}>
        <CardWrapper style={{ height: '100%', boxSizing: 'border-box' }}>
          <SectionTitle>{t('requestMetrics')}</SectionTitle>
          <Descriptions column={1} size="small" items={metrics} />
        </CardWrapper>
      </Col>
    </Row>
  );
};

export default function TraceDetails({
  row,
  state,
  instanceName,
  t,
  onClose,
  onRetry
}: {
  row: TraceRecord | null;
  state: ResourceSnapshot<TraceDetail>;
  instanceName: (id: number | null, recordedName?: string | null) => string;
  t: TraceMessage;
  onClose: () => void;
  onRetry: () => void;
}) {
  const detail = state.data;
  const observation = detail?.request ?? row;
  const notFound =
    (state.error as { response?: { status?: number } } | null)?.response
      ?.status === 404;

  return (
    <GSDrawer
      open={!!row}
      onClose={onClose}
      styles={{
        wrapper: { width: 'min(1120px, 100vw)' },
        body: { paddingBlock: 0, paddingInline: 0, overflowY: 'hidden' }
      }}
      destroyOnHidden
      title={
        <Flex gap={12} align="center">
          {t('requestDetail')}
          {detail && <RequestTraceStatus row={detail.request} t={t} />}
        </Flex>
      }
    >
      {observation && (
        <OverlayScroller
          maxHeight="100%"
          style={{ height: '100%', paddingInline: 0 }}
          scrollbars={{ autoHide: 'leave' }}
        >
          <Flex vertical gap={16} className={styles.drawerContent}>
            <RequestSummary
              observation={observation}
              instanceName={instanceName}
              t={t}
            />
            {detail && (
              <PluginExtraFields
                name="RequestTraceSummary"
                context={{ detail }}
              />
            )}
            {state.loading && <Skeleton active />}
            {state.error != null && (
              <Alert
                showIcon
                type={notFound ? 'info' : 'error'}
                title={t(notFound ? 'traceNotFound' : 'queryFailed')}
                action={<Button onClick={onRetry}>{t('retry')}</Button>}
              />
            )}
            {detail && (
              <SpanTimeline
                key={traceRecordKey(observation)}
                detail={detail}
                t={t}
              />
            )}
          </Flex>
        </OverlayScroller>
      )}
    </GSDrawer>
  );
}
