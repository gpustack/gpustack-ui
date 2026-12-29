import { Flex, theme } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import echarts, { ECharts, EChartsCoreOption } from '../echarts';
import {
  buildBenchmarkTooltipStyle,
  getStagePalette,
  type BenchmarkChartTheme
} from './chart-theme';
import {
  StagePoint,
  fmtMs,
  fmtTps,
  fmtTpsFull,
  isSloCapacityPoint,
  linearMax,
  logDomain,
  sloBreachOnset
} from './metrics';
import {
  ReportChartData,
  ReportDataToggle,
  type ReportDataLabels
} from './report-chart-data';
import { C, tooltipRows } from './stage-chart';

interface Props {
  header?: React.ReactNode;
  selectedId?: number | null;
  onSelect?: (point: StagePoint) => void;
  dataLabels?: ReportDataLabels;
  points: StagePoint[];
  latencyValue: (point: StagePoint) => number | null;
  latencyThreshold?: number;
  /** Tooltip header, e.g. "Request Rate 29" — no unit, the value carries it. */
  loadAxisName: string;
  /** x-axis title, e.g. "Request rate (req/s)" — bare ticks, so it needs one. */
  loadAxisTitle: string;
  labels: {
    concurrency: string;
    primary: string;
    peak: string;
    primaryHint?: string;
    peakHint?: string;
    /** Tooltip label for the throughput series. */
    throughput: string;
    /** Left axis title, unit included. */
    throughputAxis: string;
    ttftP99: string;
    overloaded: string;
    declining: string;
    sloBreached: string;
  };
  height?: number;
}

/**
 * The report's main chart: how much this deployment carries, and where it breaks.
 *
 * Throughput on the left (linear — a 4x span reads fine) and TTFT p99 on the
 * right (log — the same run spans three orders of magnitude, and a linear right
 * axis would flatten the whole pre-knee range onto zero). The two axes therefore
 * follow different rules while sharing one set of gridlines, which is exactly why
 * the panel carries a (?) explaining it: read the amber line as linear and you
 * underestimate the post-knee blow-up by an order of magnitude.
 *
 * SLO breaches, request overload and throughput decline have separate labels.
 * Health regions span consecutive affected measurements only; an isolated point
 * gets its own marker without implying that later measured loads share its state.
 */
export const buildLoadSweepOption = (
  {
    points,
    latencyValue,
    latencyThreshold,
    selectedId,
    loadAxisName,
    loadAxisTitle,
    labels
  }: Props,
  splitLineColor: string,
  axisLineColor = C.axis,
  chartTheme?: BenchmarkChartTheme
): EChartsCoreOption => {
  const darkMode = Boolean(chartTheme?.darkMode);
  const palette = getStagePalette(darkMode);
  const textColor = chartTheme?.textColor ?? palette.text;
  const markerBg = chartTheme?.markerBg ?? '#fff';
  const rightAxisLatency = palette.amber;
  const sloLabelAmber = palette.amber;
  const cats = points.map((p) => String(p.load));
  const ttftDomain = logDomain([
    ...points.map((p) => latencyValue(p)),
    latencyThreshold
  ]);
  const firstBreach = sloBreachOnset(points);
  const throughputMax = linearMax(points.map((p) => p.tps));

  // Anchor labels close to the edges inward so they clear the y-axis ticks.
  const edgeAlign = (index: number, margin: number) => {
    if (points.length <= 1) return 'center';
    const fraction = index / (points.length - 1);
    return fraction < margin
      ? 'left'
      : fraction > 1 - margin
        ? 'right'
        : 'center';
  };

  const shadeRange = (
    from: number,
    to: number,
    text: string,
    appearance: {
      color: string;
      opacity?: number;
      labelColor: string;
      row: number;
    }
  ) => [
    {
      xAxis: from,
      itemStyle: { color: appearance.color, opacity: appearance.opacity ?? 1 },
      label: {
        show: true,
        position: 'insideBottom',
        // Leave the baseline to isolated point labels and stagger nearby runs.
        distance: 34 + 16 * appearance.row,
        align: edgeAlign((from + to) / 2, 0.15),
        color: appearance.labelColor,
        fontSize: 11,
        fontWeight: 600 as const,
        formatter: text
      }
    },
    { xAxis: to }
  ];

  const areas = [];
  const inStatusArea = points.map(() => false);
  for (let start = 0; start < points.length; ) {
    const kind = points[start].status;
    let end = start;
    while (end + 1 < points.length && points[end + 1].status === kind) end++;
    if (end > start && (kind === 'overloaded' || kind === 'declining')) {
      inStatusArea.fill(true, start, end + 1);
      areas.push(
        shadeRange(start, end, labels[kind], {
          color: kind === 'declining' ? palette.amber : palette.overloadArea,
          opacity: kind === 'declining' ? 0.06 : 1,
          labelColor: kind === 'declining' ? textColor : palette.red,
          row: areas.length % 2
        })
      );
    }
    start = end + 1;
  }
  if (firstBreach >= 0) {
    areas.unshift(
      shadeRange(firstBreach, cats.length - 1, labels.sloBreached, {
        color: palette.sloArea,
        labelColor: palette.red,
        row: Math.min(areas.length, 2)
      })
    );
  }
  const markAreas = areas.length ? { silent: true, data: areas } : undefined;
  return {
    animation: false,
    // Let the tick labels determine the side gutters.
    grid: { left: 4, right: 8, top: 48, bottom: 20, containLabel: true },
    // Anchor the name to the canvas edge so wide ticks cannot shift it.
    graphic: {
      type: 'text',
      left: 4,
      top: 4,
      silent: true,
      style: { text: labels.throughputAxis, fill: textColor, fontSize: 12 }
    },
    xAxis: {
      type: 'category',
      data: cats,
      name: loadAxisTitle,
      nameLocation: 'middle',
      nameGap: 26,
      nameTextStyle: { color: textColor, fontSize: 12 },
      axisTick: { show: false },
      axisLabel: { color: textColor, hideOverlap: true },
      axisLine: { lineStyle: { color: axisLineColor } },
      boundaryGap: false
    },
    yAxis: [
      {
        type: 'value',
        min: 0,
        max: throughputMax,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: textColor, formatter: (v: number) => fmtTps(v) },
        splitLine: {
          show: true,
          lineStyle: { type: 'dashed', color: splitLineColor }
        }
      },
      {
        type: 'log',
        name: labels.ttftP99,
        nameLocation: 'end',
        nameRotate: 0,
        nameGap: 32,
        // The right axis gets TTFT amber so the reader ties the scale to
        // the dashed TTFT p99 line it belongs to.
        nameTextStyle: {
          align: 'right',
          verticalAlign: 'bottom',
          padding: [0, -8, 0, 0],
          color: rightAxisLatency,
          fontSize: 12
        },
        ...(ttftDomain || {}),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: rightAxisLatency,
          formatter: (v: number) => fmtMs(v)
        },
        splitLine: { show: false }
      }
    ],
    tooltip: {
      trigger: 'axis',
      ...buildBenchmarkTooltipStyle(chartTheme),
      axisPointer: {
        type: 'line',
        lineStyle: { color: palette.gray, type: 'dashed' }
      },
      formatter: (params: any) => {
        const idx = Array.isArray(params)
          ? params[0]?.dataIndex
          : params?.dataIndex;
        const p = points[idx];
        if (!p) return '';
        const latency = latencyValue(p);
        const tag = [
          isSloCapacityPoint(p) ? `★ ${labels.primary}` : '',
          p.isPeak ? labels.peak : '',
          p.isOverloaded ? labels.overloaded : '',
          p.isDeclining ? labels.declining : '',
          p.sloPass === false ? labels.sloBreached : ''
        ]
          .filter(Boolean)
          .join(' · ');
        return tooltipRows(
          [
            {
              color: palette.blue,
              label: `${labels.throughput}  ${p.tps == null ? '-' : fmtTpsFull(p.tps)}`
            },
            {
              color: palette.amber,
              label: `${labels.ttftP99}  ${latency == null ? '-' : fmtMs(latency)}`
            },
            {
              color: palette.gray,
              label: `${labels.concurrency}  ${p.conc == null ? '-' : Math.round(p.conc)}`
            },
            ...(isSloCapacityPoint(p) && labels.primaryHint
              ? [{ color: palette.amber, label: labels.primaryHint }]
              : []),
            ...(p.isPeak && labels.peakHint
              ? [{ color: palette.green, label: labels.peakHint }]
              : [])
          ],
          `${loadAxisName} ${p.load}${tag ? ` · ${tag}` : ''}`
        );
      }
    },
    series: [
      {
        name: labels.throughput,
        type: 'line',
        yAxisIndex: 0,
        z: 5,
        lineStyle: { color: palette.blue, width: 1.5 },
        emphasis: { lineStyle: { width: 1.5 } },
        itemStyle: { color: palette.blue },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              {
                offset: 0,
                color: darkMode
                  ? 'rgba(59, 142, 243, 0.16)'
                  : 'rgba(29, 116, 245, 0.10)'
              },
              {
                offset: 1,
                color: darkMode
                  ? 'rgba(59, 142, 243, 0.00)'
                  : 'rgba(29, 116, 245, 0.00)'
              }
            ]
          }
        },
        symbolSize: 6,
        // ECharts otherwise drops markers (including Peak) with skipped ticks.
        showAllSymbol: true,
        labelLayout: { hideOverlap: true },
        markArea: markAreas,
        markLine:
          selectedId != null && points.some((point) => point.id === selectedId)
            ? {
                silent: true,
                symbol: 'none',
                label: { show: false },
                lineStyle: { color: palette.blue, width: 1.5, type: 'dashed' },
                data: [
                  {
                    xAxis: points.findIndex((point) => point.id === selectedId)
                  }
                ]
              }
            : undefined,
        data: points.map((p, i) => {
          if (
            !isSloCapacityPoint(p) &&
            !p.isPeak &&
            !p.isOverloaded &&
            !p.isDeclining
          )
            return p.tps;
          const color = isSloCapacityPoint(p)
            ? palette.amber
            : p.isPeak
              ? palette.green
              : p.isDeclining
                ? palette.amber
                : palette.red;
          // Shape and text distinguish peak, decline and request overload even
          // when their status colors cannot be told apart.
          const symbol = isSloCapacityPoint(p)
            ? 'circle'
            : p.isPeak
              ? 'triangle'
              : p.isDeclining
                ? 'triangle'
                : 'diamond';
          // Only the run's status is shared. Peak and SLO capacity still
          // belong to individual points, as do every marker and tooltip.
          const label = [
            isSloCapacityPoint(p) ? `★ ${labels.primary}` : '',
            p.isPeak ? labels.peak : '',
            p.isOverloaded && !inStatusArea[i] ? labels.overloaded : '',
            p.isDeclining && !inStatusArea[i] ? labels.declining : ''
          ]
            .filter(Boolean)
            // A capacity label plus a decline can span the entire plot.
            .join(p.isDeclining ? '\n' : ' · ');
          // Put capacity below a near-flat peak, with isolated statuses one
          // row farther down. Near the baseline keep all text above the axis.
          const above = p.isPeak || (p.tps ?? 0) < (throughputMax ?? 1) / 4;
          return {
            value: p.tps,
            symbol,
            symbolRotate:
              p.isDeclining && !isSloCapacityPoint(p) && !p.isPeak ? 180 : 0,
            // ECharts prioritizes labels by symbol area. Isolated status
            // labels yield to both capacity and peak when they overlap.
            symbolSize: isSloCapacityPoint(p) ? 10 : p.isPeak ? 9 : 8,
            itemStyle: {
              color: isSloCapacityPoint(p) ? palette.amber : markerBg,
              borderColor: color,
              borderWidth: 2
            },
            label: {
              show: !!label,
              formatter: label,
              position: above ? 'top' : 'bottom',
              distance: above || isSloCapacityPoint(p) ? 10 : 30,
              align: edgeAlign(i, 0.25),
              offset: [
                i === points.length - 1 && points.length > 1
                  ? -8
                  : i === 0 && points.length > 1
                    ? 8
                    : 0,
                0
              ],
              backgroundColor: isSloCapacityPoint(p)
                ? darkMode
                  ? 'rgba(240, 169, 43, 0.16)'
                  : 'rgba(217, 119, 6, 0.10)'
                : p.isPeak
                  ? darkMode
                    ? 'rgba(52, 199, 155, 0.16)'
                    : 'rgba(18, 165, 122, 0.10)'
                  : undefined,
              borderWidth: 0,
              borderRadius: 4,
              padding: isSloCapacityPoint(p) || p.isPeak ? [4, 8] : [0, 8],
              color: isSloCapacityPoint(p) ? sloLabelAmber : color,
              fontSize: 12,
              fontWeight: 600 as const
            }
          };
        })
      },
      {
        name: labels.ttftP99,
        markLine:
          latencyThreshold == null
            ? undefined
            : {
                silent: true,
                symbol: 'none',
                data: [{ yAxis: latencyThreshold, name: labels.ttftP99 }]
              },
        type: 'line',
        yAxisIndex: 1,
        z: 4,
        lineStyle: { color: palette.amber, width: 1.5, type: 'dashed' },
        emphasis: { lineStyle: { width: 1.5 } },
        itemStyle: { color: palette.amber },
        symbolSize: 5,
        data: points.map((p) => latencyValue(p))
      }
    ]
  };
};

const LoadSweep: React.FC<Props> = (props) => {
  const [table, setTable] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const inst = useRef<ECharts | null>(null);
  const { token } = theme.useToken();
  const darkMode = Boolean('darkMode' in token && token.darkMode);
  const palette = getStagePalette(darkMode);
  const axisLineColor = darkMode ? token.colorBorder : palette.axis;

  useEffect(() => {
    if (!ref.current) return;
    if (!inst.current) inst.current = echarts.init(ref.current);
    inst.current.setOption(
      buildLoadSweepOption(props, token.colorBorder, axisLineColor, {
        darkMode,
        tooltipBg: token.colorBgElevated,
        tooltipText: token.colorText,
        markerBg: token.colorBgContainer,
        textColor: token.colorTextTertiary
      }),
      true
    );
    inst.current.off('click');
    inst.current.on('click', (event: any) => {
      const point = props.points[event.dataIndex];
      if (point) props.onSelect?.(point);
    });
    inst.current.resize();
  }, [
    props,
    token.colorBorder,
    token.colorBgElevated,
    token.colorText,
    token.colorBgContainer,
    token.colorTextTertiary,
    darkMode,
    axisLineColor,
    table
  ]);

  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(() => inst.current?.resize());
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [table]);

  useEffect(
    () => () => {
      inst.current?.dispose();
      inst.current = null;
    },
    []
  );

  const hasPeak = props.points.some((point) => point.isPeak);
  const hasSloCapacity = props.points.some((point) =>
    isSloCapacityPoint(point)
  );

  return (
    <Flex
      component="section"
      aria-label={props.labels.throughput}
      vertical
      gap={8}
    >
      {(props.header || props.dataLabels) && (
        <Flex justify="space-between" align="center" gap={12} wrap>
          {props.header}
          <Flex align="center" gap={16} wrap>
            {!table && (
              <Flex
                align="center"
                gap={14}
                wrap
                style={{
                  fontSize: 12,
                  color: 'var(--ant-color-text-secondary)'
                }}
              >
                <Flex component="span" align="center" gap={6}>
                  <span
                    aria-hidden="true"
                    style={{
                      width: 12,
                      height: 1.5,
                      borderRadius: 1,
                      background: palette.blue,
                      display: 'inline-block'
                    }}
                  />
                  <span>{props.labels.throughput}</span>
                </Flex>
                <Flex component="span" align="center" gap={6}>
                  <span
                    aria-hidden="true"
                    style={{
                      width: 12,
                      height: 0,
                      borderTop: `1.5px dashed ${palette.amber}`,
                      display: 'inline-block'
                    }}
                  />
                  <span>{props.labels.ttftP99}</span>
                </Flex>
                {hasPeak && (
                  <Flex component="span" align="center" gap={5}>
                    <span
                      aria-hidden="true"
                      style={{
                        width: 0,
                        height: 0,
                        borderLeft: '4px solid transparent',
                        borderRight: '4px solid transparent',
                        borderBottom: `7px solid ${palette.green}`,
                        display: 'inline-block'
                      }}
                    />
                    <span>{props.labels.peak}</span>
                  </Flex>
                )}
                {hasSloCapacity && (
                  <Flex component="span" align="center" gap={5}>
                    <span
                      aria-hidden="true"
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        background: palette.amber,
                        display: 'inline-block'
                      }}
                    />
                    <span>{props.labels.primary}</span>
                  </Flex>
                )}
              </Flex>
            )}
            {props.dataLabels && (
              <ReportDataToggle
                table={table}
                labels={props.dataLabels}
                onToggle={() => {
                  inst.current?.dispose();
                  inst.current = null;
                  setTable(!table);
                }}
              />
            )}
          </Flex>
        </Flex>
      )}
      {table ? (
        <ReportChartData
          points={props.points}
          selectedId={props.selectedId}
          onSelect={props.onSelect}
          loadAxisName={props.loadAxisName}
          columns={[
            {
              key: 'throughput',
              title: props.labels.throughput,
              value: (point) => point.tps,
              format: fmtTpsFull
            },
            {
              key: 'latency',
              title: props.labels.ttftP99,
              value: props.latencyValue,
              format: fmtMs
            }
          ]}
        />
      ) : (
        <div ref={ref} style={{ width: '100%', height: props.height ?? 330 }} />
      )}
    </Flex>
  );
};

export default LoadSweep;
