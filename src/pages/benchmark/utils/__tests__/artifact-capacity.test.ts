import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MAX_CAPACITY_GIB,
  MIN_CAPACITY_GIB,
  capacityGiBValue,
  capacityLimitBytes,
  formatCapacityBytes
} from '../artifact-capacity';

test('unlimited is explicit zero, independent of a retained finite input', () => {
  assert.equal(capacityLimitBytes(true, null), 0);
  assert.equal(capacityLimitBytes(true, '100'), 0);
});

test('GiB editing echoes the shortest round-trippable decimal without float rounding', () => {
  const cases: Array<[number, string]> = [
    [0, '0'],
    [1, '0.000000001'],
    [7, '0.0000000065'],
    [37, '0.000000034'],
    [107374182, '0.1'],
    [268435456, '0.25'],
    [536870912, '0.5'],
    [1073741823, '0.999999999'],
    [1073741824, '1'],
    [1073741832, '1.000000007'],
    [1181116006, '1.1'],
    [2 ** 40, '1024'],
    [Number.MAX_SAFE_INTEGER, '8388607.999999999']
  ];
  for (const [bytes, expected] of cases) {
    const echoed = capacityGiBValue(bytes);
    assert.equal(echoed, expected, String(bytes));
    if (bytes > 0) {
      assert.equal(capacityLimitBytes(false, echoed), bytes, String(bytes));
    }
  }
  // 7 bytes has no 9-decimal representation (0.000000006 -> 6, 0.000000007 -> 8).
  assert.equal(capacityLimitBytes(false, '0.000000006'), 6);
  assert.equal(capacityLimitBytes(false, '0.000000007'), 8);
  assert.equal(capacityLimitBytes(false, '0.1'), 107374182);
  assert.equal(capacityLimitBytes(false, '1024'), 1099511627776);
});

test('shortest GiB echo round-trips cleanly across byte boundaries without scientific notation', () => {
  const ranges: Array<[number, number]> = [
    [1, 100],
    [1073741824 - 20, 1073741824 + 20],
    [Number.MAX_SAFE_INTEGER - 20, Number.MAX_SAFE_INTEGER]
  ];
  for (const [start, end] of ranges) {
    for (let bytes = start; bytes <= end; bytes++) {
      const echoed = capacityGiBValue(bytes);
      assert.match(echoed, /^\d+(\.\d{1,10})?$/, String(bytes));
      assert.equal(capacityLimitBytes(false, echoed), bytes, String(bytes));
    }
  }
});

test('normalized min and max GiB bounds round-trip to the exact safe byte limits', () => {
  assert.equal(MIN_CAPACITY_GIB, '0.000000001');
  assert.equal(MAX_CAPACITY_GIB, '8388607.999999999');
  assert.equal(capacityLimitBytes(false, MIN_CAPACITY_GIB), 1);
  assert.equal(
    capacityLimitBytes(false, MAX_CAPACITY_GIB),
    Number.MAX_SAFE_INTEGER
  );
});

test('finite limits reject zero, negative, malformed and unsafe values', () => {
  for (const value of [
    null,
    '',
    '0',
    '0.0000000004',
    '-1',
    'Infinity',
    '1e6',
    'NaN',
    '8388607.9999999996',
    '8388608'
  ]) {
    assert.equal(capacityLimitBytes(false, value), null, String(value));
  }
});

test('capacity labels preserve zero and use binary units', () => {
  assert.equal(formatCapacityBytes(0), '0 B');
  assert.equal(formatCapacityBytes(1024), '1 KiB');
  assert.equal(formatCapacityBytes(2 ** 40), '1 TiB');
});
