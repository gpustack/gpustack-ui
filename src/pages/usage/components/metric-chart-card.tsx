/**
 * Metric + granularity chart card for the resource-usage tabs.
 *
 * Mirrors ``DailyUsage`` (the Token tab's chart) so the Resource / GPU
 * Instances / Storage tabs share the exact same look — ``CardWrapper`` +
 * borderless ``BaseSelect`` with a prefix label + small ``Segmented`` for
 * Day/Week/Month — instead of inventing a new style. Decoupled from the
 * token data shape: callers pass ready-made bar series.
 */
import BarChart, { BarSeriesItem } from '@/pages/_components/bar-chart';
import { BaseSelect, CardWrapper } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Divider, Segmented } from 'antd';
import dayjs from 'dayjs';
import React from 'react';
import styled from 'styled-components';
import { granularities } from '../config';

const ControlsWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  .group {
    display: flex;
    gap: 12px;
    align-items: center;
    .ant-divider {
      margin: 0;
    }
    .ant-select-borderless {
      border-radius: 6px;
      transition: background-color 0.2s ease;
      &:hover {
        background-color: var(--ant-color-fill-tertiary);
      }
    }
  }
`;

const ControlLabel = styled.span`
  font-size: 14px;
  color: var(--ant-color-text-tertiary);
  margin-right: 8px;
`;

interface MetricOption {
  value: string;
  label: string;
}

interface MetricChartCardProps {
  loading?: boolean;
  metric: string;
  metricOptions: MetricOption[];
  granularity: string;
  onMetricChange: (value: string) => void;
  onGranularityChange: (value: string) => void;
  seriesData: BarSeriesItem[];
  xAxisData: string[];
  // Optional group-by control (mirrors the Tokens trend). When provided, a
  // clearable "Group by" select is shown; clearing passes null.
  groupBy?: string | null;
  groupByOptions?: MetricOption[];
  onGroupByChange?: (value: string | null) => void;
}

const MetricChartCard: React.FC<MetricChartCardProps> = ({
  loading,
  metric,
  metricOptions,
  granularity,
  onMetricChange,
  onGranularityChange,
  seriesData,
  xAxisData,
  groupBy,
  groupByOptions,
  onGroupByChange
}) => {
  const intl = useIntl();

  const labelFormatter = (v: any) =>
    granularity === 'hour'
      ? dayjs(v).format('MM-DD HH:00')
      : granularity === 'month'
        ? dayjs(v).format('YYYY-MM')
        : dayjs(v).format('MM-DD');

  return (
    <CardWrapper
      style={{
        width: '100%',
        marginTop: 16,
        paddingBlock: 16,
        paddingInline: 20
      }}
    >
      <ControlsWrapper>
        <div className="group">
          <BaseSelect
            size="middle"
            variant="borderless"
            prefix={
              <ControlLabel>
                {intl.formatMessage({ id: 'usage.filter.metric' })}
              </ControlLabel>
            }
            options={metricOptions}
            value={metric}
            popupMatchSelectWidth={false}
            onChange={onMetricChange}
            style={{ width: 'max-content' }}
          />
          {groupByOptions?.length && onGroupByChange ? (
            <>
              <Divider orientation="vertical" />
              <BaseSelect
                allowClear
                size="middle"
                variant="borderless"
                prefix={
                  <ControlLabel>
                    {intl.formatMessage({ id: 'usage.filter.groupBy' })}
                  </ControlLabel>
                }
                placeholder={intl.formatMessage({ id: 'common.options.none' })}
                options={groupByOptions}
                value={groupBy ?? undefined}
                popupMatchSelectWidth={false}
                onChange={(v: string) => onGroupByChange(v || null)}
                style={{ width: 'max-content' }}
              />
            </>
          ) : null}
        </div>
        <Segmented
          size="small"
          options={[
            {
              label: intl.formatMessage({
                id: 'usage.filter.granularity.hour',
                defaultMessage: 'Hour'
              }),
              value: 'hour'
            },
            ...granularities.map((item) => ({
              label: intl.formatMessage({ id: item.label }),
              value: item.value
            }))
          ]}
          value={granularity}
          onChange={onGranularityChange}
        />
      </ControlsWrapper>
      <BarChart
        loading={loading}
        seriesData={seriesData}
        xAxisData={xAxisData}
        height={280}
        labelFormatter={labelFormatter}
        // Auto-show a legend once the trend is split into multiple series, and
        // reserve room below the x-axis so it doesn't overlap the date labels.
        legendData={
          seriesData.length > 1
            ? seriesData.map((s) => ({ name: s.name }))
            : undefined
        }
        grid={seriesData.length > 1 ? { bottom: 28 } : undefined}
      />
    </CardWrapper>
  );
};

export default MetricChartCard;
