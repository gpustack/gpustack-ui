import assert from 'node:assert/strict';
import { test } from 'node:test';

const { affectedRules, orderedTargets, sourcePath, swapRoles, targetLabels } =
  await import('../target-roles.ts');
const { formatTargets } = await import('../format-targets.ts');

const backup = {
  id: 8,
  model_id: 4,
  weight: 0,
  groups: ['old'],
  max_running_requests: 1
};
const primary = {
  id: 9,
  model_id: 3,
  weight: 70,
  groups: ['default', 'images'],
  max_running_requests: 96
};
const another = {
  rowKey: 0,
  provider_id: 1,
  overridden_model_name: 'llm',
  weight: 30,
  groups: ['default']
};
const rows = [backup, primary, another];
const groups = ['images', 'default'].map((name) => ({
  name,
  headers: [],
  context: null,
  hasImage: name === 'images' ? true : null
}));

test('the table groups by role without reindexing the rule or submission arrays', () => {
  assert.deepEqual(
    orderedTargets(rows, backup).map((row) => [row.index, row.key, row.backup]),
    [
      [1, 'id-9', false],
      [2, 'new-0', false],
      [0, 'id-8', true]
    ]
  );
  assert.deepEqual(
    orderedTargets(rows, another).map((row) => row.index),
    [0, 1, 2]
  );
  assert.deepEqual(
    rows.map((row) => row.model_id),
    [4, 3, undefined]
  );
});

test('swapping roles transfers traffic settings and keeps source identity and inflight limits', () => {
  const next = swapRoles(rows, primary, backup, true);
  const formatted = formatTargets({
    targets: next.targets,
    fallback_target: next.backup
  } as Parameters<typeof formatTargets>[0]);
  assert.deepEqual(formatted, [
    {
      ...backup,
      weight: 70,
      groups: ['default', 'images'],
      fallback_status_codes: null
    },
    {
      ...primary,
      weight: 0,
      groups: [],
      fallback_status_codes: ['4xx', '5xx']
    },
    {
      provider_id: 1,
      overridden_model_name: 'llm',
      weight: 30,
      groups: ['default'],
      max_running_requests: null,
      fallback_status_codes: null
    }
  ]);
  assert.deepEqual(backup.groups, ['old']);
  assert.deepEqual(primary.groups, ['default', 'images']);
  assert.equal(next.targets[2], another);
});

test('promotion supplies a positive weight only in weighted mode and never invents a default rule', () => {
  const source = { model_id: 8, weight: 0 };
  assert.deepEqual(
    swapRoles([backup, source], source, backup, true).targets[0],
    { ...backup, groups: [], weight: 100 }
  );
  assert.equal(
    swapRoles([backup, source], source, backup, false).targets[0].weight,
    0
  );
  const moved = swapRoles([primary, another], primary, undefined, true);
  assert.deepEqual(moved.backup.groups, []);
  assert.equal(moved.targets[1], another);
});

test('a backup or pending row does not count as a surviving primary member', () => {
  const stale = { ...backup, groups: ['images'] };
  const pending = { rowKey: 99, groups: ['images'] };
  assert.deepEqual(
    affectedRules(groups, [stale, primary, another, pending], primary, stale),
    {
      affected: groups,
      blocked: [groups[0]]
    }
  );
  assert.deepEqual(affectedRules(groups, [stale, primary], stale, stale), {
    affected: [],
    blocked: []
  });
  assert.deepEqual(
    affectedRules(groups, [primary, another], another, undefined),
    {
      affected: [groups[1]],
      blocked: []
    }
  );
});

test('source paths distinguish deployments, aliases, provider rows and pending rows', () => {
  assert.deepEqual(sourcePath(backup), ['deployments', 4]);
  assert.deepEqual(
    sourcePath({ ...primary, overridden_model_name: 'base:lora1' }),
    ['deployments', '3_lora_base:lora1']
  );
  assert.deepEqual(sourcePath(another), [1, 'llm']);
  assert.deepEqual(sourcePath({ weight: 10 }), []);
});

test('rule labels only disambiguate duplicate names and preserve the form order', () => {
  const targets = [...rows, {}, { id: 20 }];
  const sources = [
    { name: 'a', provider: 'local' },
    { name: 'b', provider: 'local' },
    { name: 'a', provider: 'cloud' },
    { name: '', provider: '' },
    { name: 'a', provider: 'local' }
  ];
  assert.deepEqual(targetLabels(targets, sources), [
    'local / a #8',
    'b',
    'cloud / a',
    '',
    'local / a #20'
  ]);
});
