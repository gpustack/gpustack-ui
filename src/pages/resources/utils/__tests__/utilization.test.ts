import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  calcMemoryAllocation,
  calcMemoryUtilization,
  formatRatioPercent,
  formatUtilizationPercent
} from '../utilization';

test('formatUtilizationPercent returns null for missing or non-finite rates', () => {
  assert.equal(formatUtilizationPercent(null), null);
  assert.equal(formatUtilizationPercent(undefined), null);
  assert.equal(formatUtilizationPercent(Number.NaN), null);
  assert.equal(formatUtilizationPercent(Number.POSITIVE_INFINITY), null);
});

test('formatUtilizationPercent preserves zero and rounds finite rates', () => {
  assert.equal(formatUtilizationPercent(0), 0);
  assert.equal(formatUtilizationPercent(42.6, 0), 43);
  assert.equal(formatUtilizationPercent(42.678, 2), 42.68);
});

test('formatRatioPercent avoids NaN and Infinity when denominator is missing or zero', () => {
  assert.equal(formatRatioPercent(undefined, undefined), 0);
  assert.equal(formatRatioPercent(0, 0), 0);
  assert.equal(formatRatioPercent(1024, 0), 0);
  assert.equal(formatRatioPercent(1024, null), 0);
  assert.equal(formatRatioPercent(512, 1024), 50);
});

test('calcMemoryUtilization returns null when memory object is absent', () => {
  assert.equal(calcMemoryUtilization(null), null);
  assert.equal(calcMemoryUtilization(undefined), null);
});

test('calcMemoryUtilization uses utilization_rate when used is positive and falls back safely', () => {
  assert.equal(
    calcMemoryUtilization({
      total: 1000,
      used: 500,
      allocated: 200,
      utilization_rate: 51.6
    }),
    52
  );
  assert.equal(
    calcMemoryUtilization({
      total: 1000,
      used: 250,
      allocated: 0,
      utilization_rate: null
    }),
    25
  );
  assert.equal(
    calcMemoryUtilization({
      total: 0,
      used: 250,
      allocated: 0,
      utilization_rate: undefined
    }),
    0
  );
});

test('calcMemoryUtilization reports measured usage, never the allocation', () => {
  assert.equal(
    calcMemoryUtilization({
      total: 1000,
      used: 0,
      allocated: 300,
      utilization_rate: 0
    }),
    0
  );
  assert.equal(
    calcMemoryUtilization({ total: 1000, used: 0, allocated: 300 }),
    0
  );
  assert.equal(calcMemoryUtilization({ total: 1000, allocated: 300 }), null);
  assert.equal(calcMemoryUtilization({}), null);
});

test('calcMemoryAllocation is the allocated share, and null when it is unknown', () => {
  assert.equal(calcMemoryAllocation({ total: 1000, allocated: 0 }), 0);
  assert.equal(
    calcMemoryAllocation({ total: 1000, used: 900, allocated: 300 }),
    30
  );
  assert.equal(calcMemoryAllocation({ total: 1000, allocated: 1200 }), 120);
  for (const memory of [
    null,
    undefined,
    {},
    { total: 1000 },
    { total: 0, allocated: 512 },
    { total: null, allocated: 512 }
  ]) {
    assert.equal(calcMemoryAllocation(memory), null);
  }
});
