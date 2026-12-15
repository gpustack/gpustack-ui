import { Flex, theme } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import echarts, { ECharts, EChartsCoreOption } from '../echarts';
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
  axisLineColor = C.axis
): EChartsCoreOption => {
  const cats = points.map((p) => String(p.load));
  const ttftDomain = logDomain([
    ...points.map((p) => latencyValue(p)),
    latencyThreshold
  ]);
  const firstBreach = sloBreachOnset(points);
  const throughputMax = linearMax(points.map((p) => p.tps));

  // Anchor labels close to the edges inward so they clear the y-axis ticks.
  const edgeAlign = (index: number, margin: number) => {
    const fraction = index / Math.max(1, points.length - 1);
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
          color: kind === 'declining' ? C.amber : C.overloadArea,
          opacity: kind === 'declining' ? 0.06 : 1,
          labelColor: kind === 'declining' ? C.text : C.red,
          row: areas.length % 2
        })
      );
    }
    start = end + 1;
  }
  if (firstBreach >= 0) {
    areas.unshift(
      shadeRange(firstBreach, cats.length - 1, labels.sloBreached, {
        color: C.sloArea,
        labelColor: C.red,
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
      style: { text: labels.throughputAxis, fill: C.text, fontSize: 12 }
    },
    xAxis: {
      type: 'category',
      data: cats,
      name: loadAxisTitle,
      nameLocation: 'middle',
      nameGap: 26,
      nameTextStyle: { color: C.text, fontSize: 12 },
      axisTick: { show: false },
      axisLabel: { color: C.text, hideOverlap: true },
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
        axisLabel: { color: C.text, formatter: (v: number) => fmtTps(v) },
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
        // The right axis gets its own amber so the reader ties the scale to the
        // dashed line it belongs to.
        nameTextStyle: {
          align: 'right',
          verticalAlign: 'bottom',
          padding: [0, -8, 0, 0],
          color: '#b58a17',
          fontSize: 12
        },
        ...(ttftDomain || {}),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#b58a17', formatter: (v: number) => fmtMs(v) },
        splitLine: { show: false }
      }
    ],
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'line',
        lineStyle: { color: C.gray, type: 'dashed' }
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
              color: C.blue,
              label: `${labels.throughput}  ${p.tps == null ? '-' : fmtTpsFull(p.tps)}`
            },
            {
              color: C.amber,
              label: `${labels.ttftP99}  ${latency == null ? '-' : fmtMs(latency)}`
            },
            {
              color: C.gray,
              label: `${labels.concurrency}  ${p.conc == null ? '-' : Math.round(p.conc)}`
            },
            ...(isSloCapacityPoint(p) && labels.primaryHint
              ? [{ color: C.amber, label: labels.primaryHint }]
              : []),
            ...(p.isPeak && labels.peakHint
              ? [{ color: C.green, label: labels.peakHint }]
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
        // Heavier than a detail chart's 2px: this canvas is 330px tall against
        // their 200, so an identical stroke reads THINNER here, and this is the
        // one curve the page is built around.
        lineStyle: { color: C.blue, width: 2 },
        itemStyle: { color: C.blue },
        areaStyle: { color: C.blue, opacity: 0.06 },
        symbolSize: 6,
        // ECharts otherwise drops markers (including Peak) with skipped ticks.
        showAllSymbol: true,
        // A larger capacity symbol can otherwise hide the peak on a plateau.
        labelLayout: ({ dataIndex }: { dataIndex?: number }) => {
          const point = dataIndex == null ? undefined : points[dataIndex];
          return {
            hideOverlap: !!point && !point.isPeak && !isSloCapacityPoint(point)
          };
        },
        markArea: markAreas,
        markLine:
          selectedId != null && points.some((point) => point.id === selectedId)
            ? {
                silent: true,
                symbol: 'none',
                label: { show: false },
                lineStyle: { color: C.blue, width: 1.5, type: 'dashed' },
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
            ? '#f5a623'
            : p.isPeak
              ? C.green
              : p.isDeclining
                ? C.amber
                : C.red;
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
            .join(' · ');
          // Put capacity below a near-flat peak, with isolated statuses one
          // row farther down. Near the baseline keep all text above the axis.
          const above = p.isPeak || (p.tps ?? 0) < (throughputMax ?? 1) / 4;
          return {
            value: p.tps,
            symbol,
            symbolRotate:
              p.isDeclining && !isSloCapacityPoint(p) && !p.isPeak ? 180 : 0,
            // The Best marker is the page's single answer, so it outsizes both
            // the curve's own symbols and the small charts' 8px echo of it.
            symbolSize: isSloCapacityPoint(p) ? 10 : 8,
            itemStyle: {
              color: isSloCapacityPoint(p) ? '#f5a623' : '#fff',
              borderColor: color,
              borderWidth: 2
            },
            label: {
              show: !!label,
              formatter: label,
              position: above ? 'top' : 'bottom',
              distance: above || isSloCapacityPoint(p) ? 10 : 30,
              align: edgeAlign(i, 0.25),
              padding: [0, 10],
              color: isSloCapacityPoint(p) ? '#b8860b' : color,
              fontSize: 14,
              fontWeight: 'bold' as const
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
        lineStyle: { color: C.amber, width: 2, type: 'dashed' },
        itemStyle: { color: C.amber },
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
  const axisLineColor =
    'darkMode' in token && token.darkMode ? token.colorBorder : C.axis;

  useEffect(() => {
    if (!ref.current) return;
    if (!inst.current) inst.current = echarts.init(ref.current);
    inst.current.setOption(
      buildLoadSweepOption(props, token.colorBorder, axisLineColor),
      true
    );
    inst.current.off('click');
    inst.current.on('click', (event: any) => {
      const point = props.points[event.dataIndex];
      if (point) props.onSelect?.(point);
    });
    inst.current.resize();
  }, [props, token.colorBorder, axisLineColor, table]);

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

  return (
    <Flex
      component="section"
      aria-label={props.labels.throughput}
      vertical
      gap={8}
    >
      {(props.header || props.dataLabels) && (
        <Flex justify="space-between" align="flex-start" gap={8}>
          {props.header}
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
