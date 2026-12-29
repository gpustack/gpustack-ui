import assert from 'node:assert/strict';
import { test } from 'node:test';

// Dynamic import, as the sibling suites: the util is loaded as CommonJS
// here, and a static named import would depend on cjs-module-lexer finding
// its multi-line `export const` declarations.
const { formatTargets } = await import('../format-targets.ts');

const target = (id: number, extra: Record<string, unknown> = {}) => ({
  id,
  weight: 100,
  model_id: id * 10,
  ...extra
});

const format = (values: Record<string, unknown>) =>
  formatTargets(values as any);

test('saving keeps the fallback codes stored on the pointed row', () => {
  // The issue: a route configured with only one class through the API was
  // reset to both by an unrelated save.
  for (const codes of [['5xx'], ['4xx'], ['429', '5xx']]) {
    const fallback = target(2, { weight: 0, fallback_status_codes: codes });
    const targets = format({
      targets: [target(1), fallback],
      fallback_target: { ...fallback }
    });
    assert.deepEqual(targets[1].fallback_status_codes, codes);
    assert.equal(targets[0].fallback_status_codes, null);
  }
});

test('a row pointed at in this form keeps the codes the row stores', () => {
  // pointFallbackAt omits the codes from the pointer, so the row -- not the
  // pointer -- is where a configured route's codes live.
  const targets = format({
    targets: [
      target(1, { weight: 0, fallback_status_codes: ['5xx'] }),
      target(2)
    ],
    fallback_target: { id: 1, model_id: 10, weight: 0 }
  });
  assert.deepEqual(targets[0].fallback_status_codes, ['5xx']);
  assert.equal(targets[1].fallback_status_codes, null);
});

test('a fallback row without stored codes gets the default pair', () => {
  const targets = format({
    targets: [target(1, { weight: 0 })],
    fallback_target: { id: 1, model_id: 10 }
  });
  assert.deepEqual(targets[0].fallback_status_codes, ['4xx', '5xx']);
});

test('moving the role clears the codes on the row that lost it', () => {
  const targets = format({
    targets: [
      target(1, { weight: 0, fallback_status_codes: ['5xx'] }),
      target(2, { weight: 0 })
    ],
    fallback_target: { id: 2, model_id: 20 }
  });
  assert.equal(targets[0].fallback_status_codes, null);
  assert.deepEqual(targets[1].fallback_status_codes, ['4xx', '5xx']);
});

test('no fallback pointer clears the codes on every row', () => {
  const targets = format({
    targets: [target(1, { fallback_status_codes: ['5xx'] }), target(2)],
    fallback_target: null
  });
  assert.deepEqual(
    targets.map((row) => row.fallback_status_codes),
    [null, null]
  );
});

test('a pointer kept alive as its own row keeps the codes and weight 0', () => {
  const withCodes = format({
    targets: [target(1)],
    fallback_target: target(99, {
      weight: 100,
      fallback_status_codes: ['4xx']
    })
  });
  assert.deepEqual(withCodes[1], {
    id: 99,
    weight: 0,
    model_id: 990,
    fallback_status_codes: ['4xx'],
    max_running_requests: null
  });

  const withoutCodes = format({
    targets: [],
    fallback_target: target(99, { weight: 100 })
  });
  assert.deepEqual(withoutCodes[0].fallback_status_codes, ['4xx', '5xx']);
  assert.equal(withoutCodes[0].weight, 0);
});

test('a pointer without an identity matches by source', () => {
  const targets = format({
    targets: [
      target(1, {
        model_id: 10,
        overridden_model_name: 'qwen',
        weight: 0,
        fallback_status_codes: ['4xx']
      })
    ],
    fallback_target: { model_id: 10, overridden_model_name: 'qwen' }
  });
  assert.deepEqual(targets[0].fallback_status_codes, ['4xx']);
});

test('the form-only rowKey stays out and max inflight rides along', () => {
  const targets = format({
    targets: [
      target(1, {
        rowKey: 7,
        weight: 0,
        max_running_requests: 4,
        fallback_status_codes: ['5xx']
      })
    ],
    fallback_target: { rowKey: 7, model_id: 10 }
  });
  assert.equal(targets[0].max_running_requests, 4);
  assert.equal('rowKey' in targets[0], false);
});
