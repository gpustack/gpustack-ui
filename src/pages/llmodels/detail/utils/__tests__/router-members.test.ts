import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { MetricSummary, ModelMetric } from '../../config/types';
import { routerMemberRows } from '../router-members';

const summary = (value: number, rank: string): MetricSummary => ({
  statistic: 'current',
  value,
  dimensions: {
    model_instance_id: 10,
    upstream_instance_id: 1,
    endpoint_dp_rank: rank
  }
});

const gauge = (summaries: MetricSummary[]): ModelMetric => ({
  kind: 'gauge',
  unit: 'requests',
  status: 'available',
  reason: null,
  measurement_scope: 'router_member',
  supported_statistics: ['current'],
  summaries,
  series: []
});

test('groups Motor endpoint observations by Router, upstream, and DP rank', () => {
  const rows = routerMemberRows(
    gauge([summary(1, '0'), summary(0, '1')]),
    [
      { id: 1, name: 'prefill-a', role: 'prefill' },
      { id: 10, name: 'router-a', role: 'router' }
    ],
    'Unknown',
    {
      load: gauge([summary(0.2, '0')]),
      inflight: gauge([summary(0, '0'), summary(4, '1')])
    }
  );
  assert.deepEqual(
    rows.map((row) => [
      row.instance,
      row.observer,
      row.dpRank,
      row.value,
      row.inflight,
      row.load
    ]),
    [
      ['prefill-a', 'router-a', '0', 1, 0, 0.2],
      ['prefill-a', 'router-a', '1', 0, 4, null]
    ]
  );
});
