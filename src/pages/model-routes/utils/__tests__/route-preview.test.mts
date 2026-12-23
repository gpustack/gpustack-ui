import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import type { RouteTargetFormItem } from '../../config/types.ts';

mock.module(new URL('../../config/index.ts', import.meta.url).href, {
  namedExports: {
    LB_GROUP_NAME_PATTERN: /^[a-z][a-z0-9-]{0,62}$/,
    LB_HEADER_MATCH_TYPE: { exact: 'exact', prefix: 'prefix' },
    LB_GROUP_CONTEXT_TYPE: { bytes: 'bytes', tokens: 'tokens' },
    LB_GROUP_AUTO_NAME: 'group-',
    LB_DEFAULT_GROUP_NAME: 'default'
  }
});

const { nextGroupName, toFormGroups, toServerGroups } =
  await import('../lb-groups.ts');
const {
  routeRules,
  memberIds,
  writeRule,
  matchesRequest,
  tryRequest,
  targetShare
} = await import('../route-preview.ts');

const [images, large, other] = toFormGroups([
  { name: 'images', match: { has_image: true } },
  { name: 'large', match: { context_tokens: { min: 1024 } } },
  { name: 'regular', match: {} }
]);

// The pending row has a position but no source. The standby and a primary
// serve the same model, so model IDs cannot be used for the selection.
const targets: RouteTargetFormItem[] = [
  {
    rowKey: 40,
    model_id: 15,
    weight: 0,
    fallback_status_codes: ['4xx', '5xx']
  },
  {
    rowKey: 41,
    model_id: 15,
    weight: 75,
    groups: ['images', 'regular'],
    max_running_requests: 4
  },
  { rowKey: 42 },
  {
    id: 3,
    provider_id: 7,
    weight: 25,
    groups: ['large', 'regular'],
    overridden_model_name: 'alias'
  }
];
const labels = ['standby', 'local', '', 'alias'];
const preview = routeRules(
  [images, large, other],
  targets,
  { rowKey: 40 },
  { labels, ready: [true, false, undefined, undefined] }
);

test('primary targets retain form indices and exclude the standby and incomplete sources', () => {
  assert.equal(preview.backup?.index, 0);
  assert.deepEqual(
    preview.primary.map((t) => t.index),
    [1, 3]
  );
  assert.deepEqual(preview.rules.map(memberIds), [[1], [3], [1, 3]]);
  assert.equal(preview.other.group.name, 'regular');
  assert.equal(preview.other.implicit, false);
});

test('an ungrouped route has one virtual catch-all, even with no targets yet', () => {
  for (const rows of [[], targets]) {
    const { rules, other } = routeRules([], rows, { rowKey: 40 }, { labels });
    assert.deepEqual(rules, [other]);
    assert.equal(other.implicit, true);
    assert.equal(other.group.name, 'default');
    assert.deepEqual(memberIds(other), rows.length ? [1, 3] : []);
  }
});

test('a legacy condition called default is not mistaken for the catch-all', () => {
  const legacy = { ...images, name: 'default' };
  const rows = [{ model_id: 42, groups: ['default'] }, { model_id: 8 }];
  const { rules, other } = routeRules([legacy], rows, null, { labels: [] });
  assert.notEqual(other.group.name, 'default');
  assert.equal(other.implicit, true);
  assert.deepEqual(rules.map(memberIds), [[0], [0, 1]]);
  const unchanged = writeRule(rules, rows, 0, legacy, [0], [0, 1]);
  assert.deepEqual(unchanged.groups, [legacy]);
  const restricted = writeRule(rules, rows, 0, legacy, [0], [1]);
  assert.deepEqual(restricted.groups, [legacy, other.group]);
  assert.deepEqual(
    restricted.targets.map((t) => t.groups),
    [['default'], [other.group.name]]
  );
});

test('new rules skip target-only references and the implicit catch-all without enrolling other targets', () => {
  const rows = [
    { model_id: 42, groups: ['default', 'group-1', 'group-3'] },
    { model_id: 8, groups: [] }
  ];
  const { rules, other } = routeRules([], rows, null, { labels: [] });
  assert.equal(other.group.name, 'group-2');
  const name = nextGroupName(
    rules.map((r) => r.group),
    rows
  );
  assert.equal(name, 'group-4');
  const edit = writeRule(rules, rows, -1, { ...images, name }, [1], [0]);
  assert.deepEqual(edit.targets[0].groups, [...rows[0].groups, 'group-2']);
  assert.deepEqual(edit.targets[1].groups, ['group-4']);
  const loaded = routeRules(edit.groups, edit.targets, null, { labels: [] });
  assert.deepEqual(loaded.rules.map(memberIds), [[1], [0]]);
});

test('adding a condition above an explicit catch-all changes only the requested memberships', () => {
  const [partner] = toFormGroups([
    { name: 'partner', match: { headers: [{ name: 'X-Org', prefix: 'org-' }] } }
  ]);
  const { groups, targets: updated } = writeRule(
    preview.rules,
    targets,
    -1,
    partner,
    [3],
    [1]
  );
  assert.deepEqual(groups, [images, large, partner, other]);
  assert.deepEqual(updated[3], { ...targets[3], groups: ['large', 'partner'] });
  assert.deepEqual(updated[1], targets[1]);
  assert.deepEqual(targets[3].groups, ['large', 'regular']);
  assert.deepEqual(updated[0].fallback_status_codes, ['4xx', '5xx']);
});

test('renaming and deleting a rule preserves other memberships and unrelated target fields', () => {
  const rows = [
    {
      ...targets[1],
      groups: ['images', 'custom', 'regular'],
      vendorHint: { id: 42 }
    },
    targets[3]
  ];
  const rules = routeRules([images, large, other], rows, null, {
    labels: []
  }).rules;
  const renamed = { ...images, name: 'vision' };
  const edit = writeRule(rules, rows, 0, renamed, [0, 1], [0, 1]);
  assert.deepEqual(edit.groups, [renamed, large, other]);
  assert.deepEqual(edit.targets[0], {
    ...rows[0],
    groups: ['vision', 'custom', 'regular']
  });
  assert.deepEqual(edit.targets[1], {
    ...rows[1],
    groups: ['large', 'regular', 'vision']
  });
  const next = routeRules(edit.groups, edit.targets, null, { labels: [] });
  const removed = writeRule(next.rules, edit.targets, 0, null);
  assert.deepEqual(removed.groups, [large, other]);
  assert.deepEqual(removed.targets[0], {
    ...rows[0],
    groups: ['custom', 'regular']
  });
  assert.deepEqual(removed.targets[1], rows[1]);
});

test('editing only the catch-all leaves conditional membership and the stored catch-all name intact', () => {
  const edit = writeRule(preview.rules, targets, 2, other, [3], [3]);
  assert.deepEqual(edit.groups, [images, large, other]);
  assert.deepEqual(edit.targets[1].groups, ['images']);
  assert.deepEqual(edit.targets[3].groups, ['large', 'regular']);
  const blank = routeRules([], targets, { rowKey: 40 }, { labels });
  const restrict = writeRule(
    blank.rules,
    targets,
    0,
    blank.other.group,
    [1],
    [1]
  );
  assert.deepEqual(toServerGroups(restrict.groups), [
    { name: 'default', match: {} }
  ]);
  assert.ok(restrict.targets[1].groups?.includes('default'));
  assert.ok(!restrict.targets[3].groups?.includes('default'));
});

test('the first matching condition wins even when its targets are all unavailable', () => {
  const sample = { hasImage: true, tokens: 1024, headers: [] };
  const first = tryRequest(preview.rules, sample, false);
  assert.equal(first.index, 0);
  assert.deepEqual(first.ready, []);
  const reordered = [preview.rules[1], preview.rules[0], preview.other];
  const next = tryRequest(reordered, sample, false);
  assert.equal(next.matched.group.name, 'large');
  assert.deepEqual(
    next.ready.map((t) => t.index),
    [3]
  );
  assert.deepEqual(tryRequest(reordered, sample, true).ready, []);
  assert.equal(
    tryRequest(preview.rules, { headers: [] }, false).matched,
    preview.other
  );
});

test('every predicate must match: a missing value differs from zero or a negative image flag', () => {
  const [rule] = toFormGroups([
    {
      name: 'small',
      match: {
        has_image: false,
        context_length: { min: 0, max: 256 },
        headers: [
          { name: 'X-Org', prefix: 'acme-' },
          { name: 'X-Plan', exact: 'Pro' }
        ]
      }
    }
  ]);
  const sample = {
    hasImage: false,
    bytes: 0,
    headers: [
      { name: 'x-plan', value: 'Pro' },
      { name: 'X-ORG', value: 'acme-42' }
    ]
  };
  for (const bytes of [0, 1, 256])
    assert.ok(matchesRequest(rule, { ...sample, bytes }));
  for (const values of [
    { hasImage: undefined },
    { hasImage: true },
    { bytes: undefined, tokens: 0 },
    { bytes: 257 },
    { headers: sample.headers.slice(0, 1) },
    { headers: [{ name: 'x-plan', value: 'pro' }, sample.headers[1]] },
    { headers: [sample.headers[0], { name: 'X-ORG', value: 'other-acme-42' }] }
  ])
    assert.equal(matchesRequest(rule, { ...sample, ...values }), false);
  assert.equal(matchesRequest(large, { headers: [], bytes: 8192 }), false);
});

test('shares normalize over this group only and exclude only explicitly unready members', () => {
  const members = [
    { weight: 75, ready: true },
    { weight: 25 },
    { weight: 100, ready: false }
  ];
  assert.deepEqual(
    members.map((t) => targetShare(t, members)),
    ['75%', '25%', '—']
  );
  assert.equal(targetShare(members[0], members.slice(0, 1)), '100%');
  assert.equal(targetShare({ weight: 0 }, [{ weight: 0 }]), '—');
  assert.equal(
    targetShare({ weight: 1 }, [{ weight: 1 }, { weight: 2 }]),
    '33.3%'
  );
  assert.equal(
    targetShare({ weight: 1 }, [{ weight: 1 }, { weight: 9999 }]),
    '<0.1%'
  );
  assert.equal(
    targetShare({ weight: 9999 }, [{ weight: 1 }, { weight: 9999 }]),
    '>99.9%'
  );
});
