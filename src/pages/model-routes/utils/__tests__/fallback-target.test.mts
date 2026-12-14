import assert from 'node:assert/strict';
import { test } from 'node:test';

// Dynamic import, as the sibling suites: the util is loaded as CommonJS
// here, and a static named import would depend on cjs-module-lexer finding
// its multi-line `export const` declarations.
const { findFallbackRow, isFallbackTarget, isSameTarget } =
  await import('../fallback-target.ts');

const deployment = (id: number, extra = {}) => ({
  model_id: id,
  overridden_model_name: 'qwen3-32b',
  ...extra
});

test('isSameTarget tells rows apart by source and LoRA override', () => {
  const a = deployment(1);
  const b = deployment(1);
  assert.equal(isSameTarget(a, b), true);
  // Same deployment, another alias: another target.
  assert.equal(
    isSameTarget(a, deployment(1, { overridden_model_name: 'x' })),
    false
  );
  assert.equal(isSameTarget(a, deployment(2)), false);
  // A provider row by provider id.
  assert.equal(
    isSameTarget(
      { provider_id: 7, overridden_model_name: 'm' },
      { provider_id: 7, overridden_model_name: 'm' }
    ),
    true
  );
  assert.equal(isSameTarget(a, null), false);
  assert.equal(isSameTarget(undefined, a), false);
});

test('a pointer with an identity names its row by that identity alone', () => {
  const rows = [deployment(1, { id: 11 }), deployment(1, { id: 12 })];
  // Two stored rows with the same source: the id picks the second.
  assert.equal(findFallbackRow({ id: 12, model_id: 1 }, rows), rows[1]);
  // A stored id that matches no row is not reassigned to a look-alike.
  assert.equal(findFallbackRow({ id: 99, model_id: 1 }, rows), undefined);
  assert.equal(isFallbackTarget({ id: 99 }, rows[0]), false);
  // Rows added in this form: the form-only rowKey, ahead of any id.
  const fresh = [
    { rowKey: 0, model_id: 1 },
    { rowKey: 1, model_id: 1 }
  ];
  assert.equal(findFallbackRow({ rowKey: 1, model_id: 1 }, fresh), fresh[1]);
  assert.equal(isFallbackTarget({ rowKey: 1 }, fresh[0]), false);
  // A pointer without an identity, for a route whose rows carry no id:
  // the first row with that source.
  assert.equal(findFallbackRow(deployment(1), rows), rows[0]);
  assert.equal(findFallbackRow(null, rows), undefined);
});
