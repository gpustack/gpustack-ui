import useUserSettings from '@/hooks/use-user-settings';
import { withDeletedMark } from '@/pages/usage/utils/deleted-label';
import { BarChartOutlined, PieChartOutlined } from '@ant-design/icons';
import { SectionTitle } from '@gpustack/core-ui';
import { Chart, type ECOption, useChartConfig } from '@gpustack/core-ui/charts';
import { useIntl } from '@umijs/max';
import { Empty, Flex, Segmented, theme, Tooltip, Typography } from 'antd';
import { useRef, useState } from 'react';
import type {
  DashboardMetric,
  DashboardMetrics,
  DashboardOverview
} from '../config/types';
import {
  cachedShare,
  compactCount,
  formatTime,
  formatTooltipTime
} from '../utils/overview';
import OverviewCard from './overview-card';
import OverviewLabel from './overview-label';
import OverviewMetricTooltip from './overview-metric-tooltip';
import css from './overview.module.less';

type ModelViewMode = 'distribution' | 'trend';

const MAX_TREND_ROUTES = 5;

const COOL_MODEL_PALETTE = {
  light: [
    '#1d74f5',
    '#14b8a6',
    '#5b6ef5',
    '#4ec992',
    '#8b5cf6',
    '#2db7f5',
    '#64748b',
    '#0f766e',
    '#818cf8',
    '#529471'
  ],
  dark: [
    '#2b7de9',
    '#179e90',
    '#6675e8',
    '#45ad82',
    '#8763e6',
    '#319ed6',
    '#6b7c93',
    '#1e7e7a',
    '#7d8de8',
    '#4c8c72'
  ]
} as const;

interface DistributionRow {
  key: string;
  name: string;
  value: number;
  metrics: DashboardMetrics;
  isOther: boolean;
}

export default function OverviewModels({ data }: { data: DashboardOverview }) {
  const intl = useIntl();
  const { token } = theme.useToken();
  const sharedChart = useChartConfig();
  const { isDarkTheme } = useUserSettings();
  const t = (key: string, values?: Record<string, any>) =>
    intl.formatMessage({ id: `dashboard.overview.${key}` }, values);
  const [metric, setMetric] = useState<DashboardMetric>('total_tokens');
  const [view, setView] = useState<ModelViewMode>('distribution');
  const donutRef = useRef<{
    chart?: { dispatchAction?: (payload: Record<string, unknown>) => void };
  }>(null);
  const highlightSlice = (dataIndex: number) => {
    donutRef.current?.chart?.dispatchAction?.({
      type: 'highlight',
      seriesIndex: 0,
      dataIndex
    });
  };
  const downplaySlice = (dataIndex: number) => {
    donutRef.current?.chart?.dispatchAction?.({
      type: 'downplay',
      seriesIndex: 0,
      dataIndex
    });
  };
  const routes =
    metric === 'total_tokens' ? data.routes_by_tokens : data.routes_by_requests;
  const palette: readonly string[] = isDarkTheme
    ? COOL_MODEL_PALETTE.dark
    : COOL_MODEL_PALETTE.light;
  const otherColor = isDarkTheme ? '#475569' : '#cbd5e1';
  const total = data.current[metric];
  const deletedLabel = intl.formatMessage({ id: 'usage.table.deleted' });
  const namedRoutes = routes.map((route) => ({
    ...route,
    name: withDeletedMark(route.name, route.deleted, deletedLabel, route.id)
  }));

  const rows: DistributionRow[] = namedRoutes.map((route) => ({
    key: route.key,
    name: route.name,
    value: route[metric],
    metrics: route,
    isOther: false
  }));
  const remainingValue = Math.max(
    0,
    total - rows.reduce((sum, row) => sum + row.value, 0)
  );
  if (data.route_count > routes.length || remainingValue > 0) {
    const othersCount = Math.max(0, data.route_count - routes.length);
    const sumField = (field: keyof DashboardMetrics) =>
      namedRoutes.reduce((sum, r) => sum + r[field], 0);
    const otherInput = Math.max(
      0,
      data.current.input_tokens - sumField('input_tokens')
    );
    const otherCached = Math.max(
      0,
      data.current.input_cached_tokens - sumField('input_cached_tokens')
    );
    const otherOutput = Math.max(
      0,
      data.current.output_tokens - sumField('output_tokens')
    );
    const otherTokens = Math.max(
      0,
      data.current.total_tokens - sumField('total_tokens')
    );
    const otherRequests = Math.max(
      0,
      data.current.api_requests - sumField('api_requests')
    );
    rows.push({
      key: 'other',
      name: t('otherModels', { count: othersCount }),
      value: remainingValue,
      metrics: {
        input_tokens: otherInput,
        input_cached_tokens: otherCached,
        output_tokens: otherOutput,
        total_tokens: otherTokens,
        api_requests: otherRequests,
        active_users: 0
      },
      isOther: true
    });
  }

  const rowColors = rows.map((row, index) =>
    row.isOther ? otherColor : palette[index % palette.length]
  );

  const isTokens = metric === 'total_tokens';
  const primaryLabel = t(isTokens ? 'tokens' : 'requests');
  const secondaryLabel = t(isTokens ? 'requests' : 'tokens');

  const donutOptions: ECOption = {
    color: rowColors,
    aria: { enabled: true },
    tooltip: {
      ...sharedChart.tooltip,
      trigger: 'item',
      renderMode: 'html',
      confine: true,
      formatter: (params) => {
        const p = Array.isArray(params) ? params[0] : params;
        const row = rows[p.dataIndex];
        if (!row) return '';
        const share = total ? ((row.value / total) * 100).toFixed(1) : '0.0';
        const secondaryValue = isTokens
          ? row.metrics.api_requests
          : row.metrics.total_tokens;
        const items = [
          {
            ...p,
            axisValue: row.name,
            seriesName: primaryLabel,
            data: { value: `${row.value.toLocaleString()} (${share}%)` }
          },
          {
            ...p,
            color: 'transparent',
            axisValue: row.name,
            seriesName: secondaryLabel,
            data: { value: secondaryValue.toLocaleString() }
          }
        ];
        if (row.metrics.total_tokens > 0) {
          const cached = cachedShare(
            row.metrics.input_tokens,
            row.metrics.input_cached_tokens
          );
          items.push({
            ...p,
            color: 'transparent',
            axisValue: row.name,
            seriesName: t('input'),
            data: { value: compactCount(row.metrics.input_tokens) }
          });
          if (row.metrics.input_cached_tokens > 0 && cached != null) {
            items.push({
              ...p,
              color: 'transparent',
              axisValue: row.name,
              seriesName: t('cachedInput'),
              data: {
                value: `${compactCount(row.metrics.input_cached_tokens)} (${cached.toFixed(1)}%)`
              }
            });
          }
          items.push({
            ...p,
            color: 'transparent',
            axisValue: row.name,
            seriesName: t('output'),
            data: { value: compactCount(row.metrics.output_tokens) }
          });
        }
        return sharedChart.tooltip.formatter(items, (value) => String(value));
      }
    },
    graphic: [
      {
        type: 'text',
        left: 'center',
        top: '42%',
        style: {
          text: compactCount(total),
          fill: token.colorText,
          fontSize: 22,
          fontWeight: 600
        }
      },
      {
        type: 'text',
        left: 'center',
        top: '56%',
        style: {
          text: primaryLabel,
          fill: token.colorTextTertiary ?? token.colorTextSecondary,
          fontSize: token.fontSizeSM
        }
      }
    ],
    series: [
      {
        type: 'pie',
        cursor: 'default',
        radius: ['65%', '86%'],
        center: ['50%', '50%'],
        itemStyle: {
          borderColor: token.colorBgContainer,
          borderWidth: 2
        },
        emphasis: {
          focus: 'self',
          scaleSize: 6
        },
        blur: {
          itemStyle: {
            opacity: 0.72
          }
        },
        label: { show: false },
        data: rows.map((row) => ({ name: row.key, value: row.value }))
      }
    ]
  };

  const hourly = data.period === '24h';
  const bucketLabels = data.buckets.map((b) =>
    formatTime(hourly ? b.end : b.start, data.timezone, hourly)
  );
  const bucketTooltipLabels = data.buckets.map((b) =>
    formatTooltipTime(hourly ? b.end : b.start, data.timezone, hourly)
  );
  const trendMap = new Map(
    (data.route_trends ?? []).map((item) => [item.key, item[metric]])
  );
  const topTrendRoutes = namedRoutes.slice(0, MAX_TREND_ROUTES);
  const hasTrendData =
    topTrendRoutes.length > 0 &&
    topTrendRoutes.some((route) => trendMap.has(route.key));
  const activeView: ModelViewMode = hasTrendData ? view : 'distribution';
  const trendSeriesList = topTrendRoutes.map((route, index) => ({
    key: route.key,
    name: route.name,
    color: palette[index % palette.length],
    values:
      trendMap.get(route.key) ?? new Array<number>(data.buckets.length).fill(0)
  }));
  const otherTrendValues = data.buckets.map((bucket, idx) => {
    const namedSum = trendSeriesList.reduce(
      (sum, item) => sum + (item.values[idx] ?? 0),
      0
    );
    return Math.max(0, bucket[metric] - namedSum);
  });
  if (
    data.route_count > topTrendRoutes.length ||
    otherTrendValues.some((v) => v > 0)
  ) {
    trendSeriesList.push({
      key: 'other',
      name: t('otherModels', {
        count: Math.max(0, data.route_count - topTrendRoutes.length)
      }),
      color: otherColor,
      values: otherTrendValues
    });
  }

  const topNonZeroSeriesIndex = data.buckets.map((_, bucketIdx) => {
    for (let s = trendSeriesList.length - 1; s >= 0; s -= 1) {
      if ((trendSeriesList[s].values[bucketIdx] ?? 0) > 0) {
        return s;
      }
    }
    return -1;
  });

  const trendOptions: ECOption = {
    animationDurationUpdate: 180,
    aria: { enabled: true },
    grid: { ...sharedChart.grid, top: 12, bottom: 4 },
    tooltip: {
      ...sharedChart.tooltip,
      trigger: 'axis',
      renderMode: 'html',
      confine: true,
      formatter: (params) => {
        const items = Array.isArray(params) ? params : [params];
        const nonZero = items.filter((item) => Number(item.value) > 0);
        const visible = nonZero.length ? nonZero : items;
        return sharedChart.tooltip.formatter(
          visible.map((item) => ({
            ...item,
            axisValue: bucketTooltipLabels[item.dataIndex] ?? ''
          })),
          (value) => Number(value).toLocaleString()
        );
      }
    },
    xAxis: {
      type: 'category',
      data: bucketLabels,
      boundaryGap: true,
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: { ...sharedChart.xAxis.axisLabel, hideOverlap: true }
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: {
        ...sharedChart.yAxis.axisLabel,
        formatter: (value: number) =>
          String(sharedChart.yAxis.axisLabel.formatter(value))
      },
      splitLine: {
        ...sharedChart.yAxis.splitLine,
        lineStyle: {
          ...sharedChart.yAxis.splitLine.lineStyle,
          color: token.colorSplit,
          type: 'dashed'
        }
      }
    },
    series: trendSeriesList.map((series, seriesIndex) => ({
      name: series.name,
      type: 'bar',
      stack: 'routes',
      barMaxWidth: 32,
      color: series.color,
      data: series.values.map((value, bucketIdx) => ({
        value,
        itemStyle: {
          borderRadius:
            topNonZeroSeriesIndex[bucketIdx] === seriesIndex
              ? [token.borderRadiusSM, token.borderRadiusSM, 0, 0]
              : 0
        }
      }))
    }))
  };

  return (
    <OverviewCard>
      <Flex vertical style={{ height: '100%' }}>
        <Flex
          align="center"
          justify="space-between"
          gap="small"
          wrap
          style={{ marginBottom: 16 }}
        >
          <SectionTitle role="heading" aria-level={2} className={css.title}>
            <OverviewLabel help={t('modelHelp')}>
              {t('modelDistribution')}
            </OverviewLabel>
          </SectionTitle>
          <Flex align="center" gap={8} wrap>
            <Segmented
              size="small"
              value={metric}
              onChange={(value) => setMetric(value as DashboardMetric)}
              options={[
                { label: t('tokens'), value: 'total_tokens' },
                { label: t('requests'), value: 'api_requests' }
              ]}
            />
            {hasTrendData ? (
              <Segmented
                size="small"
                aria-label={t('viewMode')}
                value={activeView}
                onChange={(value) => setView(value as ModelViewMode)}
                options={[
                  {
                    value: 'distribution',
                    icon: (
                      <Tooltip title={t('distributionView')}>
                        <PieChartOutlined />
                      </Tooltip>
                    )
                  },
                  {
                    value: 'trend',
                    icon: (
                      <Tooltip title={t('trendView')}>
                        <BarChartOutlined />
                      </Tooltip>
                    )
                  }
                ]}
              />
            ) : null}
          </Flex>
        </Flex>
        {total ? (
          activeView === 'distribution' ? (
            <div className={css.distribution}>
              <div role="img" aria-label={t('modelDistribution')}>
                <Chart
                  key="distribution"
                  ref={donutRef}
                  options={donutOptions}
                  height={250}
                  width="100%"
                />
              </div>
              <div className={css.distributionList}>
                {rows.map((row, i) => {
                  const share = total
                    ? ((row.value / total) * 100).toFixed(1)
                    : '0.0';
                  return (
                    <div
                      key={row.key}
                      className={css.distributionRow}
                      data-distribution-row={row.key}
                      onMouseEnter={() => highlightSlice(i)}
                      onMouseLeave={() => downplaySlice(i)}
                    >
                      <Flex
                        gap="small"
                        align="center"
                        style={{ minWidth: 0, flex: 1 }}
                      >
                        <span
                          className={css.marker}
                          style={{ background: rowColors[i] }}
                          aria-hidden
                        />
                        <Tooltip title={row.name}>
                          <Typography.Text className={css.distributionName}>
                            {row.name}
                          </Typography.Text>
                        </Tooltip>
                      </Flex>
                      <Tooltip
                        title={
                          <OverviewMetricTooltip
                            row={row.metrics}
                            metric={metric}
                            share={share}
                          />
                        }
                        placement="topRight"
                        mouseEnterDelay={0.15}
                        trigger={['hover', 'focus']}
                      >
                        <span className={css.distributionNumbers} tabIndex={0}>
                          <span className={css.distributionCount}>
                            {compactCount(row.value)}
                          </span>
                          <span className={css.distributionShare}>
                            {share}%
                          </span>
                        </span>
                      </Tooltip>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className={css.distributionTrend}>
              <div className={css.distributionTrendLegend}>
                {trendSeriesList.map((series) => (
                  <Tooltip key={series.key} title={series.name}>
                    <span className={css.distributionTrendLegendItem}>
                      <span
                        className={css.marker}
                        style={{ background: series.color }}
                        aria-hidden
                      />
                      <span className={css.name}>{series.name}</span>
                    </span>
                  </Tooltip>
                ))}
              </div>
              <div
                role="img"
                aria-label={t('trendView')}
                style={{ flex: 1, minHeight: 220 }}
              >
                <Chart
                  key="trend"
                  options={trendOptions}
                  height="100%"
                  width="100%"
                />
              </div>
            </div>
          )
        ) : (
          <div className={css.emptyBox}>
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={t('empty')}
            />
          </div>
        )}
      </Flex>
    </OverviewCard>
  );
}
