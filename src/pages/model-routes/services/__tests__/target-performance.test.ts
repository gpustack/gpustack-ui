import assert from 'node:assert/strict';
import { test } from 'node:test';
import type {
  ModelMetric,
  Statistic
} from '../../../llmodels/detail/config/types';
import { performanceRows } from '../target-performance';

const sample = (statistic: Statistic, value: number | null, role?: string) => ({
  statistic,
  dimensions: { role },
  value
});
function metric(
  unit: string,
  ...summaries: ModelMetric['summaries']
): ModelMetric {
  return {
    kind: 'gauge',
    unit,
    measurement_scope: 'engine',
    status: 'available',
    supported_statistics: [],
    series: [],
    summaries,
    reason: null
  };
}

test('the target uses interval output throughput, current load and one engine p99', () => {
  const rows = performanceRows(
    {
      output_tokens: metric('tokens_per_second', sample('rate', 32)),
      running_requests: metric('requests', sample('current', 0)),
      waiting_requests: {
        ...metric('requests', sample('current', 8)),
        status: 'stale'
      },
      ttft: metric('seconds', sample('avg', 0.1), sample('p99', 0.25))
    },
    false
  );
  assert.deepEqual(
    rows.map((r) => r.value),
    ['32 token/s', '0', '—', '250 ms']
  );
});

test('PD counts and latency stay on Decode and unavailable data never becomes zero', () => {
  const rows = performanceRows(
    {
      running_requests: metric(
        'requests',
        sample('current', 5, 'prefill'),
        sample('current', 3, 'decode')
      ),
      waiting_requests: metric('requests', sample('current', 8, 'prefill')),
      ttft: metric('seconds', sample('p99', 0.1, 'prefill'), {
        ...sample('p99', null, 'decode'),
        lower_bound: 0.3
      })
    },
    true
  );
  assert.deepEqual(
    rows.map((r) => r.value),
    ['—', '3', '—', '> 300 ms']
  );
});

test('different latency populations cannot be combined', () => {
  const rows = performanceRows(
    { ttft: metric('seconds', sample('p99', 1), sample('p99', 2)) },
    false
  );
  assert.ok(rows.every(({ value }) => value === '—'));
});
