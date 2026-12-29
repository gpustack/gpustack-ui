// Shared across Benchmark and monitoring charts. Aligned with the platform
// blue/teal/violet visual tone while keeping distinct semantic hues for
// throughput, latency, peaks, and warnings in both light and dark modes.
export const CHART_COLORS_LIGHT = {
  blue: '#1d74f5',
  amber: '#d97706',
  red: '#e5484d',
  green: '#22c55e',
  violet: '#9333ea'
} as const;

export const CHART_COLORS_DARK = {
  blue: '#4ea1ff',
  amber: '#f0a92b',
  red: '#f05d62',
  green: '#4ade80',
  violet: '#c084fc'
} as const;

// Monochromatic blue ramp shared by Benchmark Throughput Split and aggregate
// monitoring Token Throughput (lightened to stay airy alongside the page's
// primary blue).
export const TOKEN_THROUGHPUT_COLORS = {
  light: {
    total: CHART_COLORS_LIGHT.blue,
    input: '#529bff',
    output: '#93c5fd'
  },
  dark: {
    total: CHART_COLORS_DARK.blue,
    input: '#7cc4fa',
    output: '#bae6fd'
  }
} as const;

// Aggregate latency histogram statistics: cool ordered ramp where P99 always
// uses the signature violet shared across Benchmark and Monitoring charts.
export const LATENCY_STATISTIC_COLORS = {
  light: {
    avg: CHART_COLORS_LIGHT.blue,
    p50: '#60a5fa',
    p95: '#4f6ef7',
    p99: CHART_COLORS_LIGHT.violet
  },
  dark: {
    avg: CHART_COLORS_DARK.blue,
    p50: '#93c5fd',
    p95: '#6d8cff',
    p99: CHART_COLORS_DARK.violet
  }
} as const;

// Aggregate request queues: active work in cool blue, queued backlog in amber.
export const REQUEST_QUEUE_COLORS = {
  light: {
    running: CHART_COLORS_LIGHT.blue,
    waiting: CHART_COLORS_LIGHT.amber
  },
  dark: {
    running: CHART_COLORS_DARK.blue,
    waiting: CHART_COLORS_DARK.amber
  }
} as const;

// Monotonic blue ramp (deep → light) for Media category charts so adjacent
// stacked layers separate cleanly without alternating dark/light stripes.
export const MEDIA_OPERATION_COLORS = {
  light: {
    image_generation: '#0b63d6',
    video_generation: '#3b8ef5',
    audio_speech: '#7ab8fa',
    audio_transcription: '#a3cbfc'
  },
  dark: {
    image_generation: '#1d6fd8',
    video_generation: '#4091f2',
    audio_speech: '#74b3fa',
    audio_transcription: '#aed3fc'
  }
} as const;

export const CHART_COLORS = CHART_COLORS_LIGHT;

export const getChartColors = (darkMode = false) =>
  darkMode ? CHART_COLORS_DARK : CHART_COLORS_LIGHT;

// The first five hues come from Benchmark; the remaining accents extend its
// palette for instance comparisons. The order is fixed, independent of the
// number of visible curves.
export const CHART_SERIES_COLORS = {
  light: [
    CHART_COLORS_LIGHT.blue,
    CHART_COLORS_LIGHT.green,
    CHART_COLORS_LIGHT.violet,
    CHART_COLORS_LIGHT.amber,
    CHART_COLORS_LIGHT.red,
    '#0ea5c6',
    '#c026d3',
    '#db2777'
  ],
  dark: [
    CHART_COLORS_DARK.blue,
    CHART_COLORS_DARK.green,
    CHART_COLORS_DARK.violet,
    CHART_COLORS_DARK.amber,
    CHART_COLORS_DARK.red,
    '#38bdf8',
    '#e879f9',
    '#f472b6'
  ]
} as const;
