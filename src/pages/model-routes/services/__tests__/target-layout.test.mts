import assert from 'node:assert/strict';
import { test } from 'node:test';
const { targetTableLayout } = await import('../target-layout.ts');

test('the drawer leaves room for a full model name and both role actions', () => {
  const innerWidth = 1080 - 2 * 24;
  for (const weighted of [true, false]) {
    const { minWidth, ...columns } = targetTableLayout(weighted);
    const controls = Object.values(columns).reduce(
      (sum, width) => sum + width,
      0
    );
    assert.ok(innerWidth - controls >= 620);
    assert.ok(minWidth <= innerWidth);
    assert.ok(minWidth - controls >= 420);
    assert.equal(columns.weight > 0, weighted);
    assert.ok(columns.actions >= 64);
    assert.ok(columns.maxInflight >= 156);
  }
});
