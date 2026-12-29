import useCoolColors from '@/hooks/use-cool-colors';
import useUserSettings from '@/hooks/use-user-settings';
import BarChart from '@/pages/_components/bar-chart';
import { BaseSelect, CardWrapper } from '@gpustack/core-ui';
import { formatLargeNumber } from '@gpustack/core-ui/utils';
import { useAccess, useIntl } from '@umijs/max';
import { Divider, Segmented } from 'antd';
import dayjs from 'dayjs';
import React, { useCallback, useMemo, useState } from 'react';
import styled from 'styled-components';
import { granularities, groupByOptions, metricOptions } from '../config';
import {
  BreakdownItem,
  UsageBreakdownResponse,
  UsageFilterItem
} from '../config/types';
import { withDeletedMark } from '../utils/deleted-label';
import {
  AUDIO_SECONDS_METRIC,
  formatUsageMetricValue,
  getMediaOperationLabel,
  IMAGE_PIXELS_METRIC,
  MEDIA_OPERATION_COLORS,
  MEDIA_OPERATION_ORDER,
  VIDEO_SECONDS_METRIC
} from '../utils/media-usage';
import GroupedUsageDetailsModal, {
  UsageGroupBy
} from './grouped-usage-details-modal';

// group dimension → the id field inside ``identity.current`` (the backend nulls
// it for deleted entities, so the marker falls back to just "[Deleted]").
const GROUP_ID_KEY: Record<string, 'route_id' | 'user_id' | 'api_key_id'> = {
  route: 'route_id',
  user: 'user_id',
  api_key: 'api_key_id'
};

const ControlsWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  .group {
    display: flex;
    gap: 12px;
    align-items: center;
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

const ChartTitle = styled.span`
  font-size: 14px;
  font-weight: var(--font-weight-medium, 500);
  color: var(--ant-color-text);
  padding-inline: 4px;
`;

const tooltipNameMap: Record<string, string> = {
  input_cached_tokens: 'usage.filter.inputTokens'
};

interface DailyUsageProps {
  timeSeriesData: UsageBreakdownResponse | null;
  /** Optional static title shown instead of the Metric dropdown when the chart has a single fixed metric (e.g. Media All overview). */
  chartTitle?: string;
  metric: string;
  metricOptions?: { value: string; label: string }[];
  groupBy: string | null;
  groupByOptions?: { value: string; label: string }[];
  granularity: string;
  startDate: string;
  endDate: string;
  onMetricChange: (value: string) => void;
  onGroupByChange: (value: string | null) => void;
  onGranularityChange: (value: string) => void;
}

const generateDateRange = (
  start: string,
  end: string,
  granularity: string
): string[] => {
  if (!start || !end) return [];
  const unit = granularity as 'day' | 'week' | 'month';
  const dates: string[] = [];
  let cursor = dayjs(start);
  const endDay = dayjs(end);
  while (cursor.isSame(endDay, 'day') || cursor.isBefore(endDay, 'day')) {
    dates.push(cursor.format('YYYY-MM-DD'));
    cursor = cursor.add(1, unit);
  }
  return dates;
};

const CACHED_METRIC = 'input_cached_tokens';
const TOOLTIP_MAX_ITEMS = 10;

const DailyUsage: React.FC<DailyUsageProps> = (props) => {
  const intl = useIntl();
  const {
    timeSeriesData,
    chartTitle,
    metric,
    metricOptions: customMetricOptions,
    groupBy,
    groupByOptions: customGroupByOptions,
    granularity,
    startDate,
    endDate,
    onMetricChange,
    onGroupByChange,
    onGranularityChange
  } = props;
  const activeMetricOptions = customMetricOptions ?? metricOptions;
  const generateCoolColors = useCoolColors();
  const { isDarkTheme } = useUserSettings();
  // ``canSeeOrgAdmin`` widens to Org owners of the selected Org
  // (Personal Org excluded). Mirrors the BE's
  // ``_can_use_all_scope`` gate for the per-user breakdown
  // dimension.
  const access = useAccess();
  const canGroupByUser = !!access.canSeeOrgAdmin;
  const [detailDate, setDetailDate] = useState<string | null>(null);
  const detailGroupBy: UsageGroupBy | null =
    metric === 'total_tokens' &&
    (groupBy === 'route' || groupBy === 'user' || groupBy === 'api_key')
      ? groupBy
      : null;
  const showGroupPreview = !!detailGroupBy;
  const handleBarClick = useCallback((date: string) => {
    setDetailDate(date);
  }, []);
  const formatTooltipOverflow = useCallback(
    (count: number, value: number) =>
      intl.formatMessage(
        { id: 'usage.chart.moreGroups' },
        { count, value: formatLargeNumber(value) }
      ),
    [intl]
  );

  const labelFormatter = (v: any) => {
    if (granularity === 'month') {
      return dayjs(v).format('YYYY-MM');
    }
    return dayjs(v).format('MM-DD');
  };

  // Recompute only when data (or locale) changes, NOT when metric/groupBy/granularity change.
  // Filter changes already trigger a refetch; deriving on stale data with new filters
  // produces an inconsistent intermediate frame (e.g. grouped data flattened to total),
  // which is the visible flicker.
  const { seriesData, xAxisData, legendData } = useMemo(() => {
    const items = timeSeriesData?.items || [];
    if (items.length === 0) {
      return {
        seriesData: [],
        xAxisData: [],
        legendData: []
      };
    }

    const groupDim = groupBy as
      | 'user'
      | 'route'
      | 'api_key'
      | 'operation'
      | null;
    const isCached = metric === CACHED_METRIC;

    const dateSet = new Set<string>(
      generateDateRange(startDate, endDate, granularity)
    );
    items.forEach((item) => {
      if (item.date?.value) {
        dateSet.add(item.date.value);
      }
    });

    const xAxis = Array.from(dateSet).sort(
      (a, b) => dayjs(a).valueOf() - dayjs(b).valueOf()
    );

    const deletedWord = intl.formatMessage({ id: 'usage.table.deleted' });

    const groupOrder: string[] = [];
    const groupItemsMap = new Map<string, Map<string, BreakdownItem>>();
    const groupOperationKeyMap = new Map<string, string>();

    const orderedItems =
      groupDim === 'operation'
        ? [...items].sort((a, b) => {
            const ai = MEDIA_OPERATION_ORDER.indexOf(
              (a.operation?.value ||
                '') as (typeof MEDIA_OPERATION_ORDER)[number]
            );
            const bi = MEDIA_OPERATION_ORDER.indexOf(
              (b.operation?.value ||
                '') as (typeof MEDIA_OPERATION_ORDER)[number]
            );
            return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
          })
        : items;

    orderedItems.forEach((item) => {
      let groupLabel = '__total__';
      if (groupDim === 'operation') {
        const opKey = item.operation?.value || '';
        groupLabel = getMediaOperationLabel(opKey, item.operation?.label);
        if (opKey) {
          groupOperationKeyMap.set(groupLabel, opKey);
        }
      } else if (groupDim) {
        const groupEntity = item[groupDim] as UsageFilterItem;
        groupLabel = withDeletedMark(
          groupEntity?.label ?? '-',
          groupEntity?.deleted,
          deletedWord,
          groupEntity?.identity?.current?.[GROUP_ID_KEY[groupDim]]
        );
      }

      if (!groupItemsMap.has(groupLabel)) {
        groupItemsMap.set(groupLabel, new Map());
        groupOrder.push(groupLabel);
      }

      const dateKey = item.date?.value;
      if (dateKey) {
        groupItemsMap.get(groupLabel)!.set(dateKey, item);
      }
    });

    const metricOption = activeMetricOptions.find((m) => m.value === metric);
    const metricLabel = metricOption?.label
      ? intl.formatMessage({ id: metricOption.label })
      : metric;

    const tooltipNameId = tooltipNameMap[metric];
    const tooltipName = tooltipNameId
      ? intl.formatMessage({ id: tooltipNameId })
      : null;

    const barSeries: any[] = [];
    const groupColors = generateCoolColors(groupOrder.length);
    const operationPalette = isDarkTheme
      ? MEDIA_OPERATION_COLORS.dark
      : MEDIA_OPERATION_COLORS.light;

    groupOrder.forEach((groupLabel, groupIdx) => {
      const dateMap = groupItemsMap.get(groupLabel)!;
      const isTotal = groupLabel === '__total__';
      const baseName = isTotal ? metricLabel : groupLabel;
      const opKey = groupOperationKeyMap.get(groupLabel);
      const groupColor =
        (groupDim === 'operation' &&
          opKey &&
          operationPalette[opKey as keyof typeof operationPalette]) ||
        groupColors[groupIdx];
      const seriesTooltipName = isTotal ? tooltipName : null;

      if (isCached) {
        const uncachedLabel = intl.formatMessage({
          id: 'usage.chart.uncached'
        });
        const cachedLabel = intl.formatMessage({
          id: 'usage.chart.cached'
        });

        const uncachedData = xAxis.map((date) => {
          const item = dateMap.get(date);
          return {
            time: date,
            value: item
              ? (item.input_tokens || 0) - (item.input_cached_tokens || 0)
              : 0,
            stackLabel: uncachedLabel,
            tooltipName: seriesTooltipName
          };
        });
        const cachedData = xAxis.map((date) => {
          const item = dateMap.get(date);
          return {
            time: date,
            value: item ? item.input_cached_tokens || 0 : 0,
            stackLabel: cachedLabel,
            tooltipName: seriesTooltipName
          };
        });

        const seriesName =
          groupLabel === '__total__' ? metricLabel : groupLabel;

        barSeries.push({
          name: seriesName,
          data: uncachedData,
          color: groupColor,
          stack: 'uncached'
        });
        barSeries.push({
          name: seriesName,
          data: cachedData,
          color: groupColor,
          stack: 'cached'
        });
      } else {
        const data = xAxis.map((date) => {
          const item = dateMap.get(date);
          return {
            time: date,
            value: item
              ? (item[metric as keyof BreakdownItem] as number) || 0
              : 0,
            tooltipName: seriesTooltipName
          };
        });

        barSeries.push({
          name: baseName,
          data,
          color: groupColor,
          stack: 'total'
        });
      }
    });

    const seenNames = new Set<string>();
    const dedupedLegend = barSeries
      .filter((s) => {
        if (seenNames.has(s.name)) return false;
        seenNames.add(s.name);
        return true;
      })
      .map((s) => ({
        name: s.name,
        icon: metric === 'api_requests' ? 'circle' : 'roundRect'
      }));

    return {
      seriesData: barSeries,
      xAxisData: xAxis,
      legendData: dedupedLegend
    };
  }, [
    activeMetricOptions,
    generateCoolColors,
    intl,
    isDarkTheme,
    timeSeriesData
  ]);

  const detailRows = useMemo(() => {
    const dateIndex = xAxisData.indexOf(detailDate ?? '');
    if (dateIndex < 0) return [];

    return seriesData
      .map((series, key) => ({
        key,
        name: series.name as string,
        value: Number(series.data[dateIndex]?.value ?? 0)
      }))
      .filter((row) => row.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [detailDate, seriesData, xAxisData]);

  const handleOnGroupByChange = (value: string) => {
    setDetailDate(null);
    onGroupByChange(value || null);
  };
  const handleOnMetricChange = (value: string) => {
    setDetailDate(null);
    onMetricChange(value);
  };
  const handleOnGranularityChange = (value: string) => {
    setDetailDate(null);
    onGranularityChange(value);
  };

  const groupByOptionsFiltered = (customGroupByOptions ?? groupByOptions)
    .map((item) => ({
      label: intl.formatMessage({ id: item.label }),
      value: item.value
    }))
    .filter((option) => {
      if (canGroupByUser) {
        return true;
      }
      return option.value !== 'user';
    });

  const tooltipValueFormatter = useMemo(() => {
    if (
      metric !== IMAGE_PIXELS_METRIC &&
      metric !== VIDEO_SECONDS_METRIC &&
      metric !== AUDIO_SECONDS_METRIC
    ) {
      return undefined;
    }
    return (value: any) => formatUsageMetricValue(metric, Number(value) || 0);
  }, [metric]);

  return (
    <div>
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
            {chartTitle && activeMetricOptions.length <= 1 ? (
              <ChartTitle>{chartTitle}</ChartTitle>
            ) : (
              <BaseSelect
                size="middle"
                variant="borderless"
                prefix={
                  <ControlLabel>
                    {intl.formatMessage({ id: 'usage.filter.metric' })}
                  </ControlLabel>
                }
                options={activeMetricOptions.map((item) => ({
                  label: intl.formatMessage({ id: item.label }),
                  value: item.value
                }))}
                value={metric}
                popupMatchSelectWidth={false}
                onChange={handleOnMetricChange}
                style={{ width: 'max-content' }}
              />
            )}

            <Divider orientation="vertical" style={{ margin: 0 }} />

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
              options={groupByOptionsFiltered}
              value={groupBy ?? undefined}
              popupMatchSelectWidth={false}
              onChange={handleOnGroupByChange}
              style={{ width: 'max-content' }}
            />
          </div>
          <Segmented
            size="small"
            options={granularities.map((item) => ({
              label: intl.formatMessage({ id: item.label }),
              value: item.value
            }))}
            value={granularity}
            onChange={handleOnGranularityChange}
          ></Segmented>
        </ControlsWrapper>
        <BarChart
          seriesData={seriesData}
          xAxisData={xAxisData}
          height={280}
          grid={{
            bottom: 28
          }}
          legendData={legendData}
          labelFormatter={labelFormatter}
          tooltipValueFormatter={tooltipValueFormatter}
          legendIsolate={metric === CACHED_METRIC}
          hideZeroValuesInTooltip
          scrollableTooltip={!showGroupPreview}
          tooltipMaxItems={showGroupPreview ? TOOLTIP_MAX_ITEMS : undefined}
          tooltipTotalLabel={
            showGroupPreview
              ? intl.formatMessage({ id: 'usage.filter.totalTokens' })
              : undefined
          }
          tooltipOverflowFormatter={
            showGroupPreview ? formatTooltipOverflow : undefined
          }
          onBarClick={showGroupPreview ? handleBarClick : undefined}
        />
      </CardWrapper>
      <GroupedUsageDetailsModal
        detail={{
          date: detailDate ?? '',
          groupBy: detailGroupBy ?? 'api_key',
          rows: detailRows
        }}
        open={!!detailGroupBy && !!detailDate}
        onClose={() => setDetailDate(null)}
      />
    </div>
  );
};

export default DailyUsage;
