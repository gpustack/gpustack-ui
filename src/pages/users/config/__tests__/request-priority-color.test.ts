import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getRequestPriorityColor } from '../index';

test('a class reads by where it puts a request in the queue', () => {
  // The four built-in values: urgent stands out, elevated sits above the
  // baseline, and the baseline and below are the ordinary run.
  assert.equal(getRequestPriorityColor(40), 'red');
  assert.equal(getRequestPriorityColor(20), 'gold');
  assert.equal(getRequestPriorityColor(0), 'green');
  assert.equal(getRequestPriorityColor(-20), 'green');
  // The cut-offs are the built-in steps themselves, and hold across the range
  // the server validates a value against.
  assert.equal(getRequestPriorityColor(21), 'red');
  assert.equal(getRequestPriorityColor(100), 'red');
  assert.equal(getRequestPriorityColor(1), 'gold');
  assert.equal(getRequestPriorityColor(-100), 'green');
});
