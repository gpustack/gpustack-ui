import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ModelMetric } from '../../config/types';
import { kvConductorIndexHistory, observedCount } from '../kv-conductor';

const conductorMetric = (
  overrides: Partial<ModelMetric> = {}
): ModelMetric => ({
  kind: 'gauge',
  unit: 'blocks',
  measurement_scope: 'kv_conductor_index',
  status: 'available',
  reason: null,
  supported_statistics: ['current'],
  series: [
    {
      name: 'conductor-0',
      statistic: 'current',
      dimensions: { role: 'kv-conductor', model_instance_id: 10 },
      points: [
        [100, 12],
        [120, 18]
      ]
    },
    {
      name: 'prefill-0',
      statistic: 'current',
      dimensions: { role: 'prefill', model_instance_id: 1 },
      points: [[100, 999]]
    }
  ],
  summaries: [
    {
      statistic: 'current',
      dimensions: { role: 'kv-conductor', model_instance_id: 10 },
      value: 18
    },
    {
      statistic: 'current',
      dimensions: { role: 'prefill', model_instance_id: 1 },
      value: 999
    }
  ],
  ...overrides
});

test('observedCount accepts non-negative safe integers and rejects missing or invalid values', () => {
  assert.equal(observedCount(0), 0);
  assert.equal(observedCount(42), 42);
  assert.equal(observedCount(null), null);
  assert.equal(observedCount(undefined), null);
  assert.equal(observedCount(-1), null);
  assert.equal(observedCount(1.5), null);
  assert.equal(observedCount(Number.NaN), null);
  assert.equal(observedCount(Number.POSITIVE_INFINITY), null);
});

test('kvConductorIndexHistory isolates kv-conductor series, strips deployment coverage, and inserts step gaps', () => {
  const result = kvConductorIndexHistory(
    conductorMetric({
      coverage: {
        expected_instances: 4,
        observed_instances: 2,
        partial: true
      }
    }),
    10
  );
  assert.equal(result.status, 'available');
  assert.equal(result.coverage, undefined);
  assert.equal(result.reason, 'partial_source_observations');
  assert.equal(result.series.length, 1);
  assert.equal(result.series[0].dimensions.role, 'kv-conductor');
  assert.deepEqual(result.series[0].points, [
    [100, 12],
    [110, null],
    [120, 18]
  ]);
  assert.equal(result.summaries.length, 1);
  assert.equal(result.summaries[0].value, 18);
});

test('kvConductorIndexHistory preserves query_error and restricted states even when metadata differs', () => {
  for (const [status, reason] of [
    ['query_error', 'query_failed'],
    ['restricted', 'resource_not_visible']
  ] as const) {
    const matching = kvConductorIndexHistory(
      conductorMetric({
        status,
        reason,
        series: [],
        summaries: []
      })
    );
    assert.equal(matching.status, status);
    assert.equal(matching.reason, reason);
    assert.equal(matching.coverage, undefined);

    const mismatched = kvConductorIndexHistory(
      conductorMetric({
        measurement_scope: 'engine_local',
        kind: 'histogram',
        unit: 'seconds',
        status,
        reason,
        series: [],
        summaries: []
      })
    );
    assert.equal(mismatched.status, status);
    assert.equal(mismatched.reason, reason);
    assert.deepEqual(mismatched.series, []);
    assert.deepEqual(mismatched.summaries, []);
  }
});

test('kvConductorIndexHistory returns unsupported for missing or incompatible available metrics', () => {
  assert.equal(kvConductorIndexHistory(undefined).status, 'unsupported');
  assert.equal(
    kvConductorIndexHistory(
      conductorMetric({ measurement_scope: 'engine_local' })
    ).status,
    'unsupported'
  );
  assert.equal(
    kvConductorIndexHistory(conductorMetric({ unit: 'bytes' })).status,
    'unsupported'
  );
});
