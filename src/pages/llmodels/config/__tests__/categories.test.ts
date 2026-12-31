import assert from 'node:assert/strict';
import test from 'node:test';
import {
  categoriesToSelectValue,
  isLlmDecisionCategories,
  LLM_DECISION_CATEGORY_VALUE,
  normalizeModelCategories,
  selectValueToCategories
} from '../categories';

test('normalizeModelCategories coerces scalars, removes empty values, and deduplicates while keeping order', () => {
  assert.deepEqual(normalizeModelCategories(null), []);
  assert.deepEqual(normalizeModelCategories(undefined), []);
  assert.deepEqual(normalizeModelCategories(''), []);
  assert.deepEqual(normalizeModelCategories([]), []);
  assert.deepEqual(normalizeModelCategories('llm'), ['llm']);
  assert.deepEqual(normalizeModelCategories(['llm', 'decision']), [
    'llm',
    'decision'
  ]);
  assert.deepEqual(normalizeModelCategories(['decision', 'llm', 'decision']), [
    'decision',
    'llm'
  ]);
  assert.deepEqual(normalizeModelCategories(['', 'llm', null as any]), ['llm']);
});

test('categoriesToSelectValue and selectValueToCategories round-trip single, empty, and llm + decision values', () => {
  assert.equal(isLlmDecisionCategories(['llm', 'decision']), true);
  assert.equal(isLlmDecisionCategories(['decision', 'llm']), true);
  assert.equal(isLlmDecisionCategories(['llm']), false);
  assert.equal(isLlmDecisionCategories(['llm', 'embedding']), false);

  assert.equal(categoriesToSelectValue([]), null);
  assert.equal(categoriesToSelectValue(null), null);
  assert.equal(categoriesToSelectValue(['llm']), 'llm');
  assert.equal(categoriesToSelectValue(['decision']), 'decision');
  assert.equal(
    categoriesToSelectValue(['llm', 'decision']),
    LLM_DECISION_CATEGORY_VALUE
  );
  assert.equal(
    categoriesToSelectValue(['decision', 'llm']),
    LLM_DECISION_CATEGORY_VALUE
  );
  assert.equal(categoriesToSelectValue(['llm', 'embedding']), 'llm+embedding');

  assert.deepEqual(selectValueToCategories(null), []);
  assert.deepEqual(selectValueToCategories(undefined), []);
  assert.deepEqual(selectValueToCategories('llm'), ['llm']);
  assert.deepEqual(selectValueToCategories('decision'), ['decision']);
  assert.deepEqual(selectValueToCategories(LLM_DECISION_CATEGORY_VALUE), [
    'llm',
    'decision'
  ]);
  assert.deepEqual(selectValueToCategories('llm+embedding'), [
    'llm',
    'embedding'
  ]);
});
