import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { DashboardRoute } from '../../config/types';
import {
  averageQps,
  cachedShare,
  compactCount,
  formatDashboardDate,
  formatTooltipTime,
  percentageChange,
  routeDistribution
} from '../overview';

test('cached input is a subset of input and an empty denominator is absent', () => {
  assert.equal(cachedShare(100, 60), 60);
  assert.equal(cachedShare(0, 0), null);
});

test('QPS uses elapsed time including only the elapsed part of today', () => {
  const start = '2026-10-21T00:00:00+08:00';
  const end = '2026-10-27T14:32:00+08:00';
  const actualSeconds = 6 * 86400 + 14 * 3600 + 32 * 60;
  assert.equal(averageQps(actualSeconds * 2, start, end), 2);
  assert.equal(averageQps(1, end, end), 0);
});

test('percentage changes handle new usage, zero and decreases', () => {
  assert.equal(percentageChange(100, 0), 'new');
  assert.equal(percentageChange(0, 0), 0);
  assert.equal(percentageChange(80, 100), -20);
});

test('other routes include the entire metric remainder, not just the ranked subset denominator', () => {
  const model = {
    key: 'route:1:m',
    id: 1,
    name: 'm',
    total_tokens: 60,
    api_requests: 20
  } as DashboardRoute;
  const rows = routeDistribution([model], 100, 'total_tokens', 3, 'Others');
  assert.equal(rows.length, 2);
  assert.deepEqual(
    rows.map((row) => row.value),
    [60, 40]
  );
  assert.equal(
    routeDistribution([model], 60, 'total_tokens', 1, 'Others').length,
    1
  );
});

test('equal route names retain distinct usage identities', () => {
  const routes = [
    { key: 'route:1:m', id: 1, name: 'm', api_requests: 1 },
    { key: 'route:2:m', id: 2, name: 'm', api_requests: 2 }
  ] as DashboardRoute[];
  const rows = routeDistribution(routes, 3, 'api_requests', 2, 'Others');
  assert.deepEqual(
    rows.map((row) => row.key),
    ['route:1:m', 'route:2:m']
  );
  assert.deepEqual(
    rows.map((row) => row.name),
    ['m', 'm']
  );
});

test('fixed-offset timezone labels preserve the same clock as an IANA zone', () => {
  const instant = '2026-10-27T06:32:00Z';
  const options: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  };
  assert.equal(
    formatDashboardDate(instant, 'UTC+08:00', options),
    formatDashboardDate(instant, 'Asia/Shanghai', options)
  );
  assert.equal(compactCount(2008800000), '2.01B');
});

test('tooltip dates include the local year and preserve midnight across timezone formats', () => {
  const instant = '2025-12-31T16:05:00Z';
  assert.equal(formatTooltipTime(instant, 'Asia/Shanghai'), '2026-01-01');
  assert.equal(
    formatTooltipTime(instant, 'Asia/Shanghai', true),
    '2026-01-01 00:05'
  );
  assert.equal(
    formatTooltipTime(instant, 'UTC+08:00', true),
    '2026-01-01 00:05'
  );
  assert.equal(
    formatTooltipTime('2026-01-01T02:05:00Z', 'UTC-05:00', true),
    '2025-12-31 21:05'
  );
});

test('date formatters fall back gracefully on invalid timestamps or unsupported timezones', () => {
  assert.equal(
    formatDashboardDate('not-a-date', 'UTC', {
      hour: '2-digit',
      minute: '2-digit'
    }),
    '—'
  );
  assert.equal(formatTooltipTime('not-a-date', 'UTC', true), '—');
  assert.equal(
    formatTooltipTime('2026-01-01T02:05:00Z', 'Invalid/Zone', true),
    '2026-01-01 02:05'
  );
  assert.equal(
    formatDashboardDate('2026-01-01T02:05:00Z', 'Invalid/Zone', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }),
    '02:05'
  );
});
