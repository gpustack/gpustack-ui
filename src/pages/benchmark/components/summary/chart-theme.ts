import { TOKEN_THROUGHPUT_COLORS, getChartColors } from '@/config/chart-colors';

export interface BenchmarkChartTheme {
  darkMode?: boolean;
  tooltipBg?: string;
  tooltipText?: string;
  markerBg?: string;
  textColor?: string;
}

// ECharts can't read CSS variables, so the benchmark chart palette lives here
// as explicit light/dark hex and rgba values aligned with Dashboard's cool
// blue -> violet family. Semantic green/amber/red stay reserved for peaks,
// SLO markers, and failure/shortfall regions rather than routine curves.
export const getStagePalette = (darkMode = false) => ({
  ...getChartColors(darkMode),
  // Monochromatic blue ramp for throughput total / input / output and cool
  // ordered percentiles (p50 -> p90 -> p99).
  blueMid: TOKEN_THROUGHPUT_COLORS[darkMode ? 'dark' : 'light'].input,
  blueLight: TOKEN_THROUGHPUT_COLORS[darkMode ? 'dark' : 'light'].output,
  blueSky: darkMode ? '#93c5fd' : '#60a5fa',
  gray: darkMode ? '#4b5563' : '#c8cfd8',
  // Reference lines (a configured target the measured line is compared against).
  // C.gray is an axis-pointer / hairline value — at 1.5:1 on white a data line
  // drawn in it reads as absent, which is exactly how a configured-concurrency
  // line the client tracked to within a few percent used to disappear.
  slate: '#94a3b8',
  // Band fills, and the swatch shown for them in the legend.
  blueBand: darkMode ? 'rgba(78, 161, 255, 0.16)' : 'rgba(29, 116, 245, 0.12)',
  blueSwatch: darkMode ? 'rgba(78, 161, 255, 0.34)' : '#bfd8fc',
  amberBand: darkMode ? 'rgba(240, 169, 43, 0.16)' : 'rgba(217, 119, 6, 0.11)',
  amberSwatch: darkMode ? 'rgba(240, 169, 43, 0.34)' : '#f8ddb0',
  violetBand: darkMode
    ? 'rgba(192, 132, 252, 0.16)'
    : 'rgba(147, 51, 234, 0.11)',
  violetSwatch: darkMode ? 'rgba(192, 132, 252, 0.34)' : '#e3c8fb',
  redBand: darkMode ? 'rgba(240, 93, 98, 0.16)' : 'rgba(229, 72, 77, 0.11)',
  redSwatch: darkMode ? 'rgba(240, 93, 98, 0.34)' : '#f5c6c7',
  // Resting fill of an overloaded row's bar; C.red is its emphasized form.
  redSoft: darkMode ? 'rgba(240, 93, 98, 0.45)' : '#f0a8aa',
  overloadArea: darkMode
    ? 'rgba(240, 93, 98, 0.08)'
    : 'rgba(229, 72, 77, 0.05)',
  // Same red, same weight: an SLO breach and an overload are both "past here the
  // numbers are not an answer". Where they overlap the two tints compound, and
  // the labels say which is which.
  sloArea: darkMode ? 'rgba(240, 93, 98, 0.08)' : 'rgba(229, 72, 77, 0.05)',
  // Text: the stroke greys are unreadable as type (1.6–2.2:1 on white), so
  // secondary text gets its own value.
  text: '#8b939e',
  axis: '#e5e8ec'
});

export const STAGE_PALETTE_LIGHT = getStagePalette(false);

const STAGE_PALETTE_DARK = getStagePalette(true);
const LIGHT_TO_DARK_STAGE_COLOR = new Map<string, string>(
  (
    Object.keys(STAGE_PALETTE_LIGHT) as Array<keyof typeof STAGE_PALETTE_LIGHT>
  ).map((key) => [STAGE_PALETTE_LIGHT[key], STAGE_PALETTE_DARK[key]])
);

export const resolveStageColor = (color: string, darkMode: boolean) =>
  darkMode ? (LIGHT_TO_DARK_STAGE_COLOR.get(color) ?? color) : color;

export const buildBenchmarkTooltipStyle = (
  chartTheme?: BenchmarkChartTheme
) => {
  const darkMode = Boolean(chartTheme?.darkMode);
  return {
    backgroundColor:
      chartTheme?.tooltipBg ?? (darkMode ? '#1f1f1f' : '#ffffff'),
    borderColor: darkMode ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
    borderWidth: darkMode ? 1 : 0,
    padding: [8, 10],
    textStyle: {
      color:
        chartTheme?.tooltipText ??
        (darkMode ? 'rgba(255, 255, 255, 0.85)' : 'rgba(0, 0, 0, 0.88)'),
      fontSize: 12
    },
    extraCssText: darkMode
      ? 'border: 1px solid var(--color-border-overlay, rgba(255, 255, 255, 0.12)); background-clip: border-box; box-shadow: var(--ant-box-shadow-secondary); border-radius: var(--ant-border-radius-lg);'
      : 'box-shadow: var(--ant-box-shadow-secondary); border-radius: var(--ant-border-radius-lg);'
  };
};
