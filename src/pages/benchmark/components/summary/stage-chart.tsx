import HelpTooltip from '@/pages/llmodels/detail/components/help-tooltip';
import { Flex, theme } from 'antd';
import { createStyles } from 'antd-style';
import React, { useEffect, useRef, useState } from 'react';
import echarts, { ECharts, EChartsCoreOption } from '../echarts';
import {
  STAGE_PALETTE_LIGHT,
  buildBenchmarkTooltipStyle,
  getStagePalette,
  resolveStageColor,
  type BenchmarkChartTheme
} from './chart-theme';
import { StagePoint, isSloCapacityPoint, logDomain } from './metrics';
import {
  ReportChartData,
  ReportDataToggle,
  type ReportDataLabels
} from './report-chart-data';

export { getStagePalette };
export const C = STAGE_PALETTE_LIGHT;

type Getter = (p: StagePoint) => number | null;

export interface ChartSeries {
  name: string;
  value: Getter;
  color: string;
  dashed?: boolean;
}

/** An IQR-style band. Its bounds must be real quantiles. */
export interface ChartBand {
  name: string;
  lo: Getter;
  hi: Getter;
  fill: string;
  swatch: string;
  /**
   * Set false for a band whose bounds are already listed as their own series —
   * a gap band between Configured and Achieved would otherwise repeat both
   * numbers as "Shortfall 4 – 4". An IQR band is the only source of its
   * quantiles, so it keeps its row.
   */
  tooltip?: boolean;
}

export interface ChartSpec {
  key: string;
  title: string;
  note: string;
  yName: string;
  yNameOffsetX?: number;
  /** Shared by axis ticks and the tooltip — one formatter, one rendering. */
  fmt: (v: number) => string;
  log?: boolean;
  /** Linear axis upper bound; omit to let echarts fit the data. */
  max?: number;
  series: ChartSeries[];
  bands?: ChartBand[];
  /** Value x-axis (throughput / concurrency); omitted = categorical load axis. */
  x?: {
    /** Tooltip row label. */
    name: string;
    /**
     * Axis title, defaulting to `name` — the same split as
     * `loadAxisName`/`loadAxisTitle`, for the same reason: the axis ticks are
     * bare numbers and need the unit, while the tooltip prints the value right
     * next to the label, where a unit reads as "Concurrency avg (requests)  256".
     * Set it only when the two forms genuinely differ; the frontier's throughput
     * label carries its unit in both, because `fmtTps` renders "34.9k".
     */
    title?: string;
    value: Getter;
    fmt: (v: number) => string;
    log?: boolean;
  };
  /** Label the Best / Peak points on the first series. */
  marks?: boolean;
  /**
   * Right-hand axis for a RESIDUAL — the difference between two main series,
   * given its own scale because it is too small to see against them.
   *
   * Two lines 384 and 375 sit under a pixel apart on an axis wide enough for
   * both, so "is there a gap" cannot be answered by looking at the gap. Drawn as
   * a filled area rather than another line: it is a magnitude per stage, not a
   * third curve to be traced against the first two.
   */
  y2?: {
    name: string;
    fmt: (v: number) => string;
    series: Array<{ name: string; value: Getter; color: string; fill: string }>;
  };
  /**
   * Extra tooltip rows, appended after the series. For a readout that needs a
   * quantity the chart does not plot — the gap as a percentage next to the gap
   * in requests.
   */
  tooltipExtra?: (p: StagePoint) => Array<{ color: string; label: string }>;
}

const useStyles = createStyles(({ css }) => ({
  card: css`
    height: 100%;
    background: var(--ant-color-bg-container);
    border: 1px solid var(--ant-color-border);
    border-radius: var(--ant-border-radius-lg);
    padding: var(--ant-padding) 20px;
    .head .meta {
      flex: 1;
      min-width: 0;
    }
    .head .t {
      font-size: 13px;
      font-weight: 600;
      color: var(--ant-color-text);
    }
    .head .t > span {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .legend {
      max-width: 100%;
      margin-top: var(--ant-margin-xs);
      padding-top: var(--ant-padding-xs);
      border-top: 1px solid var(--ant-color-border-secondary);
    }
    .legend .li {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      color: var(--ant-color-text-tertiary);
      white-space: nowrap;
    }
    .legend .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex: none;
    }
    .legend .swatch {
      width: 14px;
      height: 9px;
      border-radius: 2px;
      flex: none;
    }
  `
}));

export const tooltipRows = (
  rows: Array<{ color: string; label: string }>,
  header: string
): string => {
  const items = rows
    .map(
      (r) =>
        `<div style="display:flex;align-items:center;gap:6px;margin-top:4px">` +
        `<span style="width:7px;height:7px;border-radius:50%;background:${r.color};flex:none"></span>` +
        `<span style="font-variant-numeric:tabular-nums">${r.label}</span></div>`
    )
    .join('');
  return (
    `<div style="font-size:12px;min-width:150px">` +
    `<div style="color:var(--ant-color-text-secondary);font-weight:500;padding-bottom:5px;margin-bottom:5px;border-bottom:1px solid var(--ant-color-border-secondary)">${header}</div>` +
    `${items}</div>`
  );
};

interface Props {
  onSelect?: (point: StagePoint) => void;
  selectedId?: number | null;
  dataLabels?: ReportDataLabels;
  spec: ChartSpec;
  points: StagePoint[];
  /** Tooltip header, e.g. "Concurrency 256" — no unit, the value carries it. */
  loadAxisName: string;
  /** Categorical x-axis title, e.g. "Concurrency (requests)" — needs the unit,
   *  because the ticks are bare numbers. */
  loadAxisTitle: string;
  markerLabels: {
    primary: string;
    peak: string;
    primaryHint?: string;
    peakHint?: string;
  };
  logHint?: string;
  height?: number;
}

export { buildBenchmarkTooltipStyle, type BenchmarkChartTheme };

export const buildStageChartOption = (
  {
    spec,
    points,
    loadAxisName,
    loadAxisTitle,
    markerLabels,
    selectedId
  }: Props,
  splitLineColor: string,
  axisLineColor = C.axis,
  chartTheme?: BenchmarkChartTheme
): EChartsCoreOption => {
  const darkMode = Boolean(chartTheme?.darkMode);
  const palette = getStagePalette(darkMode);
  const textColor = chartTheme?.textColor ?? palette.text;
  const amberLabelColor = palette.amber;
  const isValueX = !!spec.x;
  const num = (v: number | null) => (v == null ? null : v);

  // Bands render as two stacked areas: an invisible base at the lower bound and
  // the visible band on top of it. Stacking is arithmetic, so the top edge lands
  // exactly on the upper quantile even on a log axis.
  //
  // Only on the categorical load axis: echarts stacks by category, so on a value
  // x-axis the two series would not line up and the band would be drawn in the
  // wrong place. No current spec pairs a band with a value x-axis; this guard is
  // here so adding one fails visibly (no band) instead of quietly lying.
  const bands = isValueX ? [] : spec.bands || [];
  const bandSeries = bands.flatMap((b, bi) => {
    const lo = points.map((p) => b.lo(p));
    const hi = points.map((p) => b.hi(p));
    // A band whose quantiles were never recorded is dropped, not faked.
    if (lo.every((v) => v == null) || hi.every((v) => v == null)) return [];
    const xy = (vals: Array<number | null>) => vals.map((v) => num(v));
    const base = {
      name: `__band${bi}_base`,
      type: 'line' as const,
      stack: `band${bi}`,
      symbol: 'none' as const,
      lineStyle: { opacity: 0 },
      areaStyle: { opacity: 0 },
      silent: true,
      data: xy(lo)
    };
    const span = {
      name: `__band${bi}`,
      type: 'line' as const,
      stack: `band${bi}`,
      symbol: 'none' as const,
      lineStyle: { opacity: 0 },
      areaStyle: { color: resolveStageColor(b.fill, darkMode) },
      silent: true,
      data: xy(
        hi.map((v, i) => (v == null || lo[i] == null ? null : v - lo[i]!))
      )
    };
    return [base, span];
  });

  const bestIdx = points.findIndex(isSloCapacityPoint);
  const peakIdx = points.findIndex((p) => p.isPeak);

  // A label centred on a mark that sits against an edge hangs half of itself off
  // the canvas, so anchor it inward instead. Shared by the guide line and the
  // point markers — they clip for the same reason and used to answer it twice.
  const edgeAlign = (frac: number): 'right' | 'left' | 'center' =>
    frac > 0.85 ? 'right' : frac < 0.15 ? 'left' : 'center';

  // Where the recommended operating point sits — on EVERY chart. Each one is read
  // as "what does this look like at the load we recommend", and that question has
  // no answer if the reader has to hold the number in their head and find it.
  //
  // Two forms, picked by what the x-axis already tells you:
  //   * categorical (the load axis) — a vertical guide. The position is already ON
  //     the axis, so a label on the point would only add clutter; a plain line
  //     also lets the eye run across a row of charts at the same x.
  //   * value axis (throughput / concurrency) — the marker on the point (below).
  //     The load is not on the axis at all, so nothing else can locate it.
  const bestGuide =
    !isValueX && bestIdx >= 0
      ? {
          silent: true,
          symbol: 'none' as const,
          lineStyle: {
            color: palette.amber,
            type: 'dashed' as const,
            width: 1.5
          },
          label: {
            show: true,
            position: 'end' as const,
            formatter: `★ ${markerLabels.primary}${points[bestIdx]?.isPeak ? ` · ${markerLabels.peak}` : ''}`,
            color: amberLabelColor,
            fontSize: 11,
            fontWeight: 'bold' as const,
            // Anchor away from the edge the guide sits against, exactly as the
            // point markers below do. The label is centred on the line by
            // default, and the guide is at its most useful precisely where that
            // clips: an auto-tune run that never breaks its SLO recommends the
            // highest load it measured, so the line lands on the LAST category
            // and half the text falls off the canvas ("★ Bes").
            align: edgeAlign(bestIdx / Math.max(points.length - 1, 1))
          },
          data: [
            {
              xAxis: bestIdx
            }
          ]
        }
      : undefined;

  // Horizontal extent of a value x-axis, for keeping an edge marker's label
  // inside the canvas. On the frontier the Best point is by definition at the
  // maximum throughput — i.e. always against the right edge — so a centered label
  // there is always half clipped ("★ Bes").
  const xValues = isValueX ? points.map((p) => spec.x!.value(p) ?? 0) : [];
  const xMin = xValues.length ? Math.min(...xValues) : 0;
  const xSpan = (xValues.length ? Math.max(...xValues) : 0) - xMin || 1;

  const lineSeries = spec.series.map((s, si) => ({
    name: s.name,
    type: 'line' as const,
    // One guide per chart, not one per line.
    markLine:
      si === 0
        ? selectedId != null && points.some((point) => point.id === selectedId)
          ? {
              silent: true,
              symbol: 'none',
              label: { show: false },
              lineStyle: { color: palette.blue, width: 1.5, type: 'dashed' },
              data: [
                {
                  xAxis: isValueX
                    ? spec.x!.value(
                        points.find((point) => point.id === selectedId)!
                      )
                    : points.findIndex((point) => point.id === selectedId)
                }
              ]
            }
          : bestGuide
        : undefined,
    symbolSize: 5,
    // Dashed = a reference line (configured target, p99 tail). Drawn ABOVE the
    // solid measured lines: on a closed-loop run the actual value tracks its
    // target to within a few percent, so at chart scale the two coincide and
    // whichever is painted last is the only one the reader sees. A dashed line
    // on top still lets the solid one show through its gaps; the reverse hides
    // the reference entirely and reads as "never drawn".
    z: s.dashed ? 7 : 5,
    lineStyle: {
      color: resolveStageColor(s.color, darkMode),
      width: 1.5,
      type: s.dashed ? ('dashed' as const) : ('solid' as const)
    },
    emphasis: {
      lineStyle: { width: 1.5 }
    },
    itemStyle: { color: resolveStageColor(s.color, darkMode) },
    data: points.map((p, i) => {
      const v = s.value(p);
      const value = isValueX ? [spec.x!.value(p), v] : v;
      // Best / Peak are called out on the leading series only — two labels on
      // the same point in a small canvas is unreadable.
      const marked = spec.marks && si === 0 && (i === bestIdx || i === peakIdx);
      if (!marked) return value;
      const isBest = i === bestIdx;
      // On a categorical x-axis the Best guide line already carries the "★ Best"
      // text at its end, on the same x as this point — printing it here too put
      // two overlapping labels on the throughput-split chart. Keep the marker
      // (the highlighted symbol is what ties the guide line to the curve) and let
      // the line do the talking. Peak has no guide line, so it keeps its label,
      // and on a value x-axis there is no guide line at all.
      const labelled = isValueX || !isBest;
      // Anchor away from whichever edge the point is against, instead of letting
      // the label overhang the canvas.
      const frac = isValueX
        ? ((spec.x!.value(p) ?? 0) - xMin) / xSpan
        : i / Math.max(points.length - 1, 1);
      const align = edgeAlign(frac);
      const atRight = align === 'right';
      const atLeft = align === 'left';
      return {
        value,
        symbol: isBest ? 'circle' : 'triangle',
        symbolSize: 8,
        itemStyle: { color: isBest ? palette.amber : palette.green },
        label: {
          show: labelled,
          formatter: [
            isSloCapacityPoint(p) ? `★ ${markerLabels.primary}` : '',
            p.isPeak ? markerLabels.peak : ''
          ]
            .filter(Boolean)
            .join(' · '),
          color: isBest ? amberLabelColor : palette.green,
          fontSize: 11,
          fontWeight: 'bold' as const,
          backgroundColor: darkMode
            ? 'rgba(20, 20, 20, 0.85)'
            : 'rgba(255, 255, 255, 0.9)',
          borderRadius: 3,
          padding: [2, 4],
          // Place peak above the top curve on multi-series charts (e.g.
          // Throughput split) so the label does not cross lower series lines;
          // stagger single-series Best/Peak vertically when they sit close.
          position: (isBest || (!isValueX && spec.series.length > 1)
            ? 'top'
            : 'bottom') as 'top' | 'bottom',
          distance: 8,
          align,
          offset: [atRight ? -6 : atLeft ? 6 : 0, 0] as [number, number]
        }
      };
    })
  }));

  const yAxis: Record<string, unknown> = {
    type: spec.log ? 'log' : 'value',
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: textColor, formatter: (v: number) => spec.fmt(v) },
    splitLine: {
      show: true,
      lineStyle: { type: 'dashed', color: splitLineColor }
    }
  };
  if (spec.log) {
    const d = logDomain(
      points.flatMap((p) => [
        ...spec.series.map((s) => s.value(p)),
        ...bands.flatMap((b) => [b.lo(p), b.hi(p)])
      ])
    );
    if (d) {
      yAxis.min = d.min;
      yAxis.max = d.max;
    }
  } else if (spec.max != null) {
    yAxis.max = spec.max;
  }

  // The residual axis always starts at zero: its whole job is "how big is the
  // gap", and a fitted floor would turn a 9-request shortfall that never changes
  // into a dramatic-looking curve.
  const residualSeries = spec.y2?.series ?? [];
  const yAxis2 = spec.y2 && {
    type: 'value',
    name: spec.y2.name,
    nameLocation: 'end',
    nameRotate: 0,
    nameGap: 28,
    nameTextStyle: {
      align: 'right',
      verticalAlign: 'bottom',
      padding: [0, -8, 0, 0],
      color: palette.red,
      fontSize: 12
    },
    min: 0,
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: {
      color: palette.red,
      formatter: (v: number) => spec.y2!.fmt(v)
    },
    splitLine: { show: false }
  };
  const residualDrawn = residualSeries.map((s) => ({
    name: s.name,
    type: 'line' as const,
    yAxisIndex: 1,
    // Under the main lines: it is context for them, not a curve competing with
    // them for the reader's eye.
    z: 2,
    symbol: 'none' as const,
    lineStyle: { color: resolveStageColor(s.color, darkMode), width: 1 },
    emphasis: { lineStyle: { width: 1 } },
    areaStyle: { color: resolveStageColor(s.fill, darkMode) },
    data: points.map((p) => s.value(p))
  }));

  const xAxis: Record<string, unknown> = isValueX
    ? {
        type: spec.x!.log ? 'log' : 'value',
        name: spec.x!.title ?? spec.x!.name,
        axisTick: { show: false },
        axisLabel: {
          color: textColor,
          formatter: (v: number) => spec.x!.fmt(v)
        },
        axisLine: { lineStyle: { color: axisLineColor } },
        splitLine: { show: false },
        ...(spec.x!.log
          ? logDomain(points.map((p) => spec.x!.value(p))) || {}
          : {})
      }
    : {
        type: 'category' as const,
        data: points.map((p) => String(p.load)),
        name: loadAxisTitle,
        axisTick: { show: false },
        axisLabel: { color: textColor },
        axisLine: { lineStyle: { color: axisLineColor } },
        boundaryGap: false
      };

  return {
    animation: false,
    grid: {
      left: 4,
      right: spec.y2 ? 4 : 14,
      top: 44,
      bottom: 32,
      containLabel: true
    },
    // Anchor the name to the canvas edge so wide ticks cannot shift it.
    graphic: {
      type: 'text',
      left: 4 + (spec.yNameOffsetX ?? 0),
      top: 4,
      silent: true,
      style: { text: spec.yName, fill: textColor, fontSize: 12 }
    },
    xAxis: {
      ...xAxis,
      nameLocation: 'middle',
      nameGap: 34,
      nameTextStyle: { color: textColor, fontSize: 12 }
    },
    yAxis: yAxis2 ? [yAxis, yAxis2] : yAxis,
    tooltip: {
      trigger: 'axis',
      ...buildBenchmarkTooltipStyle(chartTheme),
      axisPointer: {
        type: 'line',
        lineStyle: { color: palette.gray, type: 'dashed' }
      },
      // Log scaling is a drawing choice; the readout must be the real value —
      // built from the point itself so band bounds are listed too.
      formatter: (params: any) => {
        const idx = Array.isArray(params)
          ? params[0]?.dataIndex
          : params?.dataIndex;
        const p = points[idx];
        if (!p) return '';
        // The load stage IS the point's identity, so it heads every tooltip —
        // including the value-x charts, where the axis is throughput or
        // concurrency and the reader otherwise has no way back to "which stage is
        // this?". Naming only the x metric there left the frontier unreadable: a
        // dot at 34.95k tok/s could be any rate in the sweep.
        const tag = spec.marks
          ? [
              isSloCapacityPoint(p) ? `★ ${markerLabels.primary}` : '',
              p.isPeak ? markerLabels.peak : ''
            ]
              .filter(Boolean)
              .join(' · ')
          : '';
        const header = `${loadAxisName} ${p.load}${tag ? ` · ${tag}` : ''}`;
        const rows: Array<{ color: string; label: string }> = [];
        if (isValueX) {
          // Moved out of the header rather than dropped: it is still the position
          // on screen, just no longer the label that identifies the point.
          rows.push({
            color: palette.gray,
            label: `${spec.x!.name}  ${spec.x!.fmt(spec.x!.value(p) ?? 0)}`
          });
        }
        bands.forEach((b) => {
          if (b.tooltip === false) return;
          const lo = b.lo(p);
          const hi = b.hi(p);
          if (lo == null || hi == null) return;
          rows.push({
            color: resolveStageColor(b.swatch, darkMode),
            label: `${b.name}  ${spec.fmt(lo)} – ${spec.fmt(hi)}`
          });
        });
        spec.series.forEach((s) => {
          const v = s.value(p);
          rows.push({
            color: resolveStageColor(s.color, darkMode),
            label: `${s.name}  ${v == null ? '-' : spec.fmt(v)}`
          });
        });
        residualSeries.forEach((s) => {
          const v = s.value(p);
          rows.push({
            color: resolveStageColor(s.color, darkMode),
            label: `${s.name}  ${v == null ? '-' : spec.y2!.fmt(v)}`
          });
        });
        rows.push(
          ...(spec.tooltipExtra?.(p) ?? []).map((row) => ({
            ...row,
            color: resolveStageColor(row.color, darkMode)
          }))
        );
        if (spec.marks && isSloCapacityPoint(p) && markerLabels.primaryHint) {
          rows.push({ color: palette.amber, label: markerLabels.primaryHint });
        }
        if (spec.marks && p.isPeak && markerLabels.peakHint) {
          rows.push({ color: palette.green, label: markerLabels.peakHint });
        }
        return tooltipRows(rows, header);
      }
    },
    series: [...bandSeries, ...residualDrawn, ...lineSeries]
  };
};

/**
 * One detail chart: DOM header (title, log hint, note, legend) plus an echarts
 * canvas. The legend is built here so a band gets its own entry and the colors
 * stay one-to-one with the series — sharing one palette array between bands and
 * lines by index offset silently drops the last line.
 */
const StageChart: React.FC<Props> = (props) => {
  const { styles } = useStyles();
  const { spec, points, logHint, height = 228 } = props;
  const [table, setTable] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const inst = useRef<ECharts | null>(null);
  const { token } = theme.useToken();
  const darkMode = Boolean('darkMode' in token && token.darkMode);
  const axisLineColor = darkMode ? token.colorBorder : C.axis;

  useEffect(() => {
    if (!ref.current) return;
    if (!inst.current) inst.current = echarts.init(ref.current);
    inst.current.setOption(
      buildStageChartOption(props, token.colorBorder, axisLineColor, {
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
      const point = points[event.dataIndex];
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

  const legend = [
    // Same rule as the renderer: no band drawn on a value x-axis, so no entry.
    ...(spec.x ? [] : spec.bands || []).map((b) => ({
      name: b.name,
      node: (
        <span
          className="swatch"
          style={{ background: resolveStageColor(b.swatch, darkMode) }}
        />
      )
    })),
    ...spec.series.map((s) => ({
      name: s.name,
      node: (
        <span
          className="dot"
          style={{ background: resolveStageColor(s.color, darkMode) }}
        />
      )
    })),
    // The residual is an area, so it gets a band's swatch rather than a line's
    // dot — the legend has to say "this one is read off the other axis".
    ...(spec.y2?.series || []).map((s) => ({
      name: s.name,
      node: (
        <span
          className="swatch"
          style={{ background: resolveStageColor(s.fill, darkMode) }}
        />
      )
    }))
  ];

  return (
    <Flex
      component="section"
      aria-label={spec.title}
      vertical
      gap={8}
      className={styles.card}
    >
      <Flex align="flex-start" justify="space-between" gap={8} className="head">
        <div className="meta">
          <Flex align="baseline" gap={4} className="t">
            <span>{spec.title}</span>
            {(spec.note || (spec.log && logHint)) && (
              <HelpTooltip
                label={spec.title}
                content={
                  <Flex vertical gap={8}>
                    {spec.note && <span>{spec.note}</span>}
                    {spec.log && logHint && <span>{logHint}</span>}
                  </Flex>
                }
              />
            )}
          </Flex>
        </div>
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
      {table ? (
        <ReportChartData
          points={points}
          selectedId={props.selectedId}
          onSelect={props.onSelect}
          loadAxisName={props.loadAxisName}
          columns={[
            ...spec.series.map((series) => ({
              key: series.name,
              title: series.name,
              value: series.value,
              format: spec.fmt
            })),
            ...(spec.bands || []).flatMap((band) => [
              {
                key: `${band.name}-lo`,
                title: `${band.name} · ${props.dataLabels?.lower || 'Lower bound'}`,
                value: band.lo,
                format: spec.fmt
              },
              {
                key: `${band.name}-hi`,
                title: `${band.name} · ${props.dataLabels?.upper || 'Upper bound'}`,
                value: band.hi,
                format: spec.fmt
              }
            ]),
            ...(spec.y2?.series || []).map((series) => ({
              key: series.name,
              title: series.name,
              value: series.value,
              format: spec.y2!.fmt
            }))
          ]}
        />
      ) : (
        <div ref={ref} style={{ width: '100%', height, marginTop: 'auto' }} />
      )}
      {!table && (
        <Flex gap={12} wrap align="center" className="legend">
          {legend.map((l) => (
            <span className="li" key={l.name}>
              {l.node}
              {l.name}
            </span>
          ))}
        </Flex>
      )}
    </Flex>
  );
};

export default StageChart;
