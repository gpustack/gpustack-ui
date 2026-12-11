import assert from 'node:assert/strict';
import test from 'node:test';
import { fieldConfig } from '../params-config';

test('top_n accepts zero while remaining required', () => {
  const topN = fieldConfig.find((field) => field.name === 'top_n');

  assert.ok(topN);
  assert.equal(topN.attrs?.min, 0);
  assert.equal(
    topN.rules?.some((rule) => rule.required),
    true
  );
});
