import type { DashboardPeriod, DashboardRoute } from '../config/types';

export const periodMessage = (period: DashboardPeriod) =>
  `dashboard.overview.period.${period}`;

export function compactCount(value: number): string {
  const units: [number, string][] = [
    [1e12, 'T'],
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'K']
  ];
  const match = units.find(([size]) => Math.abs(value) >= size);
  return match ? `${(value / match[0]).toFixed(2)}${match[1]}` : String(value);
}

export function cachedShare(input: number, cached: number): number | null {
  return input > 0 ? (cached / input) * 100 : null;
}

export function percentageChange(
  current: number,
  previous: number
): number | 'new' {
  if (!previous) return current ? 'new' : 0;
  return ((current - previous) / previous) * 100;
}

export function averageQps(
  requests: number,
  start: string,
  end: string
): number {
  const seconds = (Date.parse(end) - Date.parse(start)) / 1000;
  return seconds > 0 ? requests / seconds : 0;
}

export const modelName = (model: { name: string; provider_name?: string }) =>
  model.provider_name ? `${model.provider_name}/${model.name}` : model.name;

export function routeDistribution(
  routes: DashboardRoute[],
  total: number,
  metric: 'total_tokens' | 'api_requests',
  routeCount: number,
  others: string
) {
  const rows = routes.map((route) => ({
    key: route.key,
    name: route.name,
    value: route[metric]
  }));
  const remaining = Math.max(
    0,
    total - rows.reduce((sum, row) => sum + row.value, 0)
  );
  if (routeCount > routes.length || remaining > 0) {
    rows.push({ key: 'other', name: others, value: remaining });
  }
  return rows;
}

function dashboardDate(value: string, timezone: string) {
  const fixed = /^UTC([+-])(\d{2}):(\d{2})$/.exec(timezone);
  const shift = fixed
    ? (fixed[1] === '+' ? 1 : -1) *
      (Number(fixed[2]) * 60 + Number(fixed[3])) *
      60000
    : 0;
  return {
    date: new Date(Date.parse(value) + shift),
    timeZone: fixed ? 'UTC' : timezone
  };
}

export function formatDashboardDate(
  value: string,
  timezone: string,
  options: Intl.DateTimeFormatOptions
): string {
  if (!value || Number.isNaN(Date.parse(value))) return '—';
  const { date, timeZone } = dashboardDate(value, timezone);
  try {
    return new Intl.DateTimeFormat(undefined, { ...options, timeZone }).format(
      date
    );
  } catch {
    try {
      return new Intl.DateTimeFormat(undefined, {
        ...options,
        timeZone: 'UTC'
      }).format(date);
    } catch {
      return '—';
    }
  }
}

export function formatTooltipTime(
  value: string,
  timezone: string,
  includeTime = false
): string {
  if (!value || Number.isNaN(Date.parse(value))) return '—';
  const { date, timeZone } = dashboardDate(value, timezone);
  const formatWithZone = (tz: string) => {
    const parts = new Intl.DateTimeFormat('en', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      ...(includeTime
        ? ({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } as const)
        : {})
    }).formatToParts(date);
    const fields = Object.fromEntries(
      parts.map(({ type, value }) => [type, value])
    );
    return `${fields.year}-${fields.month}-${fields.day}${includeTime ? ` ${fields.hour}:${fields.minute}` : ''}`;
  };
  try {
    return formatWithZone(timeZone);
  } catch {
    try {
      return formatWithZone('UTC');
    } catch {
      return '—';
    }
  }
}

export function formatTime(
  value: string,
  timezone: string,
  hourOnly = false
): string {
  return formatDashboardDate(value, timezone, {
    ...(hourOnly
      ? { hour: '2-digit', minute: '2-digit', hour12: false }
      : { month: '2-digit', day: '2-digit' })
  });
}
