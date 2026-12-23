import type { ModelMetrics } from '@/pages/llmodels/detail/config/types';
import { metricStateMessageId } from '@/pages/llmodels/detail/utils/metric-state';
import { LineChartOutlined } from '@ant-design/icons';
import { request, useIntl } from '@umijs/max';
import { Button, Flex, Popover, Spin, Tooltip, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useObservation } from '../hooks/use-observation';
import {
  performanceParams,
  performanceRows
} from '../services/target-performance';

function Snapshot({ modelId, isPD }: { modelId: number; isPD: boolean }) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });
  const { data, error, load, loading } = useObservation(
    String(modelId),
    (signal) =>
      request<ModelMetrics>(`/models/${modelId}/metrics`, {
        method: 'GET',
        params: performanceParams,
        signal,
        skipErrorHandler: true
      }),
    0
  );
  if (loading) return <Spin size="small" />;
  if (error || !data || data.model_id !== modelId) {
    return (
      <Flex vertical align="start" gap="small">
        <Typography.Text type="secondary">
          {t('modelMonitoring.state.query_error')}
        </Typography.Text>
        <Button size="small" onClick={load}>
          {t('common.button.retry')}
        </Button>
      </Flex>
    );
  }
  const rows = performanceRows(data.metrics, isPD);
  const hasData = rows.some(({ value }) => value !== '—');
  return (
    <Flex vertical gap="small">
      <Typography.Text type="secondary" className="font-size-12">
        {t('routes.perf.window')} · {dayjs.unix(data.start).format('HH:mm')}–
        {dayjs.unix(data.end).format('HH:mm')}
        {isPD && ' · Decode'}
      </Typography.Text>
      {hasData ? (
        rows.map(({ label, stat, value, metric }) => (
          <Flex key={label} gap="large" justify="space-between" wrap>
            <Typography.Text type="secondary">
              {t(label)}
              {stat === 'p99' && ' · P99'}
            </Typography.Text>
            <Tooltip
              title={
                value === '—' ? t(metricStateMessageId(metric)) : undefined
              }
            >
              <Typography.Text>{value}</Typography.Text>
            </Tooltip>
          </Flex>
        ))
      ) : (
        <Typography.Text type="secondary">
          {t(data.reason ? metricStateMessageId(data) : 'routes.perf.empty')}
        </Typography.Text>
      )}
      {hasData && rows.some(({ metric }) => metric?.coverage?.partial) && (
        <Typography.Text type="secondary" className="font-size-12">
          {t('modelMonitoring.partial')}
        </Typography.Text>
      )}
    </Flex>
  );
}

export default function TargetPerformance({
  modelId,
  isPD,
  className
}: {
  modelId: number;
  isPD: boolean;
  className: string;
}) {
  const [open, setOpen] = useState(false);
  const intl = useIntl();
  const title = intl.formatMessage({ id: 'routes.perf.title' });
  return (
    <Popover
      trigger="click"
      placement="top"
      open={open}
      onOpenChange={setOpen}
      destroyOnHidden
      title={title}
      content={open && <Snapshot modelId={modelId} isPD={isPD} />}
    >
      <Button
        type="text"
        size="small"
        htmlType="button"
        className={className}
        aria-label={title}
        aria-expanded={open}
        title={title}
        icon={<LineChartOutlined />}
      />
    </Popover>
  );
}
