import assert from 'node:assert/strict';
import test from 'node:test';
import { fieldConfig } from '../params-config';

test('top_n is optional, enforces integer >= 1, keeps label focused, and normalizes empty values to undefined', () => {
  const topN = fieldConfig.find((field) => field.name === 'top_n');

  assert.ok(topN);
  assert.equal(topN.attrs?.min, 1);
  assert.equal(topN.attrs?.precision, 0);
  assert.equal(topN.attrs?.alwaysFocus, true);
  assert.equal(
    topN.rules?.some((rule) => rule.required),
    false
  );
  assert.deepEqual(topN.placeholder, {
    text: 'playground.rerank.topN.placeholder',
    isLocalized: true
  });
  assert.deepEqual(topN.description, {
    text: 'playground.rerank.topN.tips',
    html: false,
    isLocalized: true
  });

  const normalize = topN.formItemAttrs?.normalize;
  assert.equal(typeof normalize, 'function');
  assert.equal(normalize(null), undefined);
  assert.equal(normalize(undefined), undefined);
  assert.equal(normalize(1), 1);
  assert.equal(normalize(3), 3);
});
