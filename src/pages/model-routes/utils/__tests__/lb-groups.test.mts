import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

// The util reads two constants from the page config, which imports the app
// shell and core-ui icons; hand it the real constants instead.
mock.module(new URL('../../config/index.ts', import.meta.url).href, {
  namedExports: {
    LB_GROUP_NAME_PATTERN: /^[a-z][a-z0-9-]{0,62}$/,
    LB_HEADER_MATCH_TYPE: { exact: 'exact', prefix: 'prefix' },
    LB_GROUP_CONTEXT_TYPE: { bytes: 'bytes', tokens: 'tokens' },
    LB_GROUP_AUTO_NAME: 'group-',
    LB_DEFAULT_GROUP_NAME: 'default'
  }
});

const {
  buildLbPayload,
  clearLbGroups,
  emptyGroupRow,
  findGroupWithoutMembers,
  groupsByModel,
  isCatchAllGroup,
  modelNameToGroupName,
  newRouteLb,
  nextGroupName,
  toFormGroups,
  toServerGroups,
  validateGroups
} = await import('../lb-groups.ts');

test('new routes submit two extra selections per tier and accept explicit overrides', () => {
  const lb = newRouteLb();
  const submitted = buildLbPayload(lb);
  assert.equal(submitted?.max_reselections, 2);
  assert.equal(submitted?.fallback_max_reselections, 2);
  assert.equal(lb.groups[0].name, 'default');
  lb.max_reselections = 0;
  lb.fallback_max_reselections = 5;
  assert.equal(buildLbPayload(lb)?.max_reselections, 0);
  assert.equal(buildLbPayload(lb)?.fallback_max_reselections, 5);
  assert.deepEqual(buildLbPayload(newRouteLb()), submitted);
});

const row = (overrides = {}) => ({
  ...emptyGroupRow(),
  ...overrides
});
const bytes = (min: number | null, max: number | null) => ({
  type: 'bytes',
  min,
  max
});
const tokens = (min: number | null, max: number | null) => ({
  type: 'tokens',
  min,
  max
});

test('nextGroupName takes the first free group-N', () => {
  assert.equal(nextGroupName([]), 'group-1');
  assert.equal(nextGroupName(undefined), 'group-1');
  // A deleted group's number is reused; unrelated names do not count.
  assert.equal(
    nextGroupName([row({ name: 'default' }), row({ name: 'group-1' })]),
    'group-2'
  );
  assert.equal(
    nextGroupName([
      row({ name: 'group-2' }),
      row({ name: 'group-1' }),
      row({ name: 'group-3' })
    ]),
    'group-4'
  );
});

test('modelNameToGroupName yields a valid DNS label', () => {
  assert.equal(modelNameToGroupName('Qwen3-32B'), 'qwen3-32b');
  assert.equal(
    modelNameToGroupName('org/Qwen3 Instruct'),
    'org-qwen3-instruct'
  );
  assert.equal(modelNameToGroupName('org/qwen3:32b'), 'org-qwen3-32b');
  // Letter-first: a leading digit gets a prefix; nothing usable falls back.
  assert.equal(modelNameToGroupName('7b-model'), 'model-7b-model');
  assert.equal(modelNameToGroupName('***'), 'model');
  assert.ok(modelNameToGroupName('a'.repeat(100)).length <= 63);
});

test('groupsByModel names one group per model and keeps the names unique', () => {
  const created = groupsByModel(
    ['Qwen3-32B', 'qwen3-32b', 'Llama 3'],
    ['default', 'llama-3']
  );
  assert.deepEqual(
    created.map((entry) => entry.group.name),
    ['qwen3-32b', 'qwen3-32b-2', 'llama-3-2']
  );
  // The model only names the group: it is an ordinary Custom group with no
  // condition, for the user to fill in. Ahead of `default` as they land,
  // they are catch-alls that shadow it until they do -- see the
  // validateGroups rule below.
  created.forEach((entry) => {
    assert.equal(entry.group.context, null);
    assert.equal(entry.group.hasImage, null);
    assert.deepEqual(entry.group.headers, []);
    assert.equal(isCatchAllGroup(entry.group), true);
  });
  assert.deepEqual(toServerGroups(created.map((entry) => entry.group)), [
    { name: 'qwen3-32b', match: {} },
    { name: 'qwen3-32b-2', match: {} },
    { name: 'llama-3-2', match: {} }
  ]);
  // `default` is the catch-all's name even when the seeded group is gone:
  // a model called "default" must not produce a read-only, shadowing row.
  assert.deepEqual(
    groupsByModel(['default', 'Default'], []).map((entry) => entry.group.name),
    ['default-2', 'default-3']
  );
});

test('toFormGroups folds exact / prefix into one typed row', () => {
  const rows = toFormGroups([
    {
      name: 'vip',
      match: {
        headers: [
          { name: 'x-tenant', exact: 'acme' },
          { name: 'x-tier', prefix: 'gold' }
        ],
        context_length: { min: 1024, max: 8192 }
      }
    },
    { name: 'catch-all', match: {} }
  ]);

  assert.deepEqual(rows, [
    {
      name: 'vip',
      headers: [
        { type: 'exact', name: 'x-tenant', value: 'acme' },
        { type: 'prefix', name: 'x-tier', value: 'gold' }
      ],
      context: bytes(1024, 8192),
      hasImage: null
    },
    {
      name: 'catch-all',
      headers: [],
      context: null,
      hasImage: null
    }
  ]);
  assert.deepEqual(toFormGroups(null), []);
});

test('token bounds and the image flag round-trip, false included', () => {
  const server = [
    { name: 'long-prompt', match: { context_tokens: { min: 32000 } } },
    { name: 'vision', match: { has_image: true } },
    // false is a condition of its own, never folded into "unset".
    { name: 'text-only', match: { has_image: false } },
    { name: 'any', match: {} }
  ];
  const rows = toFormGroups(server);
  assert.deepEqual(
    rows.map((r) => [r.context, r.hasImage]),
    [
      [tokens(32000, null), null],
      [null, true],
      [null, false],
      [null, null]
    ]
  );
  assert.deepEqual(toServerGroups(rows), server);
  // The unit decides which server key the one bounds pair lands under.
  assert.deepEqual(
    toServerGroups([row({ name: 'cheap', context: tokens(null, 8000) })]),
    [{ name: 'cheap', match: { context_tokens: { max: 8000 } } }]
  );
  assert.deepEqual(
    toServerGroups([row({ name: 'big', context: bytes(65536, null) })]),
    [{ name: 'big', match: { context_length: { min: 65536 } } }]
  );
  // An added condition left open is incomplete (validateGroup flags it);
  // as a last gate it writes nothing.
  assert.deepEqual(
    toServerGroups([row({ name: 'open', context: bytes(null, null) })]),
    [{ name: 'open', match: {} }]
  );
  // Should a stored definition carry both units, the form shows bytes --
  // the only one the gateway evaluates.
  assert.deepEqual(
    toFormGroups([
      {
        name: 'both',
        match: { context_length: { min: 1 }, context_tokens: { min: 2 } }
      }
    ])[0].context,
    bytes(1, null)
  );
});

test('toServerGroups round-trips rows and keeps an empty match a catch-all', () => {
  const groups = toServerGroups([
    row({
      name: ' vip ',
      headers: [
        { type: 'exact', name: 'x-tenant', value: 'acme' },
        { type: 'prefix', name: 'x-tier', value: 'gold' }
      ],
      context: bytes(0, null)
    }),
    row({ name: 'catch-all' })
  ]);

  assert.deepEqual(groups, [
    {
      name: 'vip',
      match: {
        headers: [
          { name: 'x-tenant', exact: 'acme' },
          { name: 'x-tier', prefix: 'gold' }
        ],
        context_length: { min: 0 }
      }
    },
    { name: 'catch-all', match: {} }
  ]);
});

test('toServerGroups drops unnamed rows and half-filled header rows', () => {
  assert.deepEqual(
    toServerGroups([
      row({ name: '  ' }),
      row({
        name: 'vip',
        headers: [
          { type: 'exact', name: 'x-tenant', value: '' },
          { type: 'exact', name: '', value: 'acme' }
        ]
      })
    ]),
    [{ name: 'vip', match: {} }]
  );
  assert.equal(toServerGroups([]), undefined);
  assert.equal(toServerGroups(undefined), undefined);
});

test('validateGroups mirrors the server rules', () => {
  assert.equal(validateGroups([]), null);
  assert.equal(validateGroups(undefined), null);
  assert.equal(validateGroups([row({ name: 'vip' })]), null);
  assert.equal(validateGroups([row({ name: 'a'.repeat(63) })]), null);

  assert.equal(
    validateGroups([row({ name: '' })]),
    'routes.lb.groups.nameRequired'
  );
  assert.equal(
    validateGroups([row({ name: 'Vip' })]),
    'routes.lb.groups.nameInvalid'
  );
  assert.equal(
    validateGroups([row({ name: '1vip' })]),
    'routes.lb.groups.nameInvalid'
  );
  assert.equal(
    validateGroups([row({ name: 'a'.repeat(64) })]),
    'routes.lb.groups.nameInvalid'
  );
  assert.equal(
    validateGroups([row({ name: 'vip' }), row({ name: 'vip' })]),
    'routes.lb.groups.duplicate'
  );
  assert.equal(
    validateGroups([
      row({
        name: 'vip',
        headers: [{ type: 'exact', name: '', value: 'acme' }]
      })
    ]),
    'routes.lb.groups.header.nameRequired'
  );
  assert.equal(
    validateGroups([
      row({
        name: 'vip',
        headers: [{ type: 'exact', name: 'x-tenant', value: ' ' }]
      })
    ]),
    'routes.lb.groups.header.valueRequired'
  );
  assert.equal(
    validateGroups([row({ name: 'vip', context: bytes(20, 10) })]),
    'routes.lb.groups.context.range'
  );
  assert.equal(
    validateGroups([row({ name: 'vip', context: bytes(20, null) })]),
    null
  );
  // The same bounds in tokens are reported in the unit the user chose.
  assert.equal(
    validateGroups([row({ name: 'vip', context: tokens(20, 10) })]),
    'routes.lb.groups.tokens.range'
  );
  assert.equal(
    validateGroups([row({ name: 'vip', context: tokens(32000, null) })]),
    null
  );
  // An added condition with both bounds open is incomplete, like a
  // half-filled header row: flagged, and never valid.
  assert.equal(
    validateGroups([row({ name: 'vip', context: bytes(null, null) })]),
    'routes.lb.groups.context.required'
  );
  assert.equal(
    validateGroups([row({ name: 'vip', context: tokens(null, null) })]),
    'routes.lb.groups.context.required'
  );
  // Either bound alone completes it.
  assert.equal(
    validateGroups([row({ name: 'vip', context: bytes(null, 5) })]),
    null
  );
});

test('isCatchAllGroup mirrors what toServerGroups writes', () => {
  // Nothing set, or a condition that is present but checks nothing.
  assert.equal(isCatchAllGroup(row({ name: 'any' })), true);
  assert.equal(
    isCatchAllGroup(
      row({
        name: 'half',
        headers: [{ type: 'exact', name: 'x-tenant', value: '' }]
      })
    ),
    true
  );
  assert.equal(
    isCatchAllGroup(row({ name: 'open', context: bytes(null, null) })),
    true
  );
  // Each condition on its own is a real discriminator.
  assert.equal(
    isCatchAllGroup(
      row({
        name: 'vip',
        headers: [{ type: 'prefix', name: 'x-tier', value: 'gold' }]
      })
    ),
    false
  );
  assert.equal(
    isCatchAllGroup(row({ name: 'long', context: tokens(32000, null) })),
    false
  );
  // false is a condition too.
  assert.equal(isCatchAllGroup(row({ name: 'text', hasImage: false })), false);
});

test('validateGroups lets only the last group go without conditions', () => {
  // The seeded catch-all, alone or last: the intended shape.
  assert.equal(validateGroups([row({ name: 'default' })]), null);
  assert.equal(
    validateGroups([
      row({
        name: 'vip',
        headers: [{ type: 'exact', name: 'x-tenant', value: 'acme' }]
      }),
      row({ name: 'default' })
    ]),
    null
  );
  // A catch-all ahead of another group shadows it: flagged, whichever way
  // the catch-all came to be (a "By model name" row, a blank added group).
  assert.equal(
    validateGroups([row({ name: 'qwen3-32b' }), row({ name: 'default' })]),
    'routes.lb.groups.catchAllNotLast'
  );
  assert.equal(
    validateGroups([
      row({ name: 'qwen3-32b' }),
      row({
        name: 'vip',
        headers: [{ type: 'exact', name: 'x-tenant', value: 'acme' }]
      })
    ]),
    'routes.lb.groups.catchAllNotLast'
  );
  // A conditioned group ahead, a catch-all after it and more rows behind:
  // the middle one is the offender.
  assert.equal(
    validateGroups([
      row({
        name: 'vip',
        headers: [{ type: 'exact', name: 'x-tenant', value: 'acme' }]
      }),
      row({ name: 'group-1' }),
      row({ name: 'default' })
    ]),
    'routes.lb.groups.catchAllNotLast'
  );
  // The per-row rules still come first: an unnamed row is reported as
  // unnamed, not as a catch-all -- and a duplicate name likewise, even
  // though the first of the two rows is a catch-all ahead of another row.
  assert.equal(
    validateGroups([row({ name: '' }), row({ name: 'default' })]),
    'routes.lb.groups.nameRequired'
  );
  assert.equal(
    validateGroups([row({ name: 'vip' }), row({ name: 'vip' })]),
    'routes.lb.groups.duplicate'
  );
});

test('findGroupWithoutMembers names the first group no target lists', () => {
  const vip = row({
    name: 'vip',
    headers: [{ type: 'exact', name: 'x-tenant', value: 'acme' }]
  });
  const all = [vip, row({ name: 'default' })];
  // Only vip is listed: default is the orphan, wherever it sits -- the
  // first orphan in list order, so fixing it reveals the next.
  assert.equal(
    findGroupWithoutMembers(all, [{ groups: ['vip'] }])?.name,
    'default'
  );
  assert.equal(
    findGroupWithoutMembers(
      [row({ name: 'default' }), vip],
      [{ groups: ['vip'] }]
    )?.name,
    'default'
  );
  // A row with no memberships (an ungrouped row, the fallback row) is no
  // one's member: with nothing listed, the first row is the orphan.
  assert.equal(findGroupWithoutMembers(all, [{ groups: [] }, {}])?.name, 'vip');
  // Every group referenced, by name as the target lists it (trimmed).
  assert.equal(
    findGroupWithoutMembers(
      [row({ name: ' default ' })],
      [{ groups: ['default'] }]
    ),
    undefined
  );
  assert.equal(
    findGroupWithoutMembers(all, [
      { groups: ['vip'] },
      { groups: ['default'] }
    ]),
    undefined
  );
  // Nothing to check, or nothing to be a member.
  assert.equal(findGroupWithoutMembers([], []), undefined);
  assert.equal(findGroupWithoutMembers(undefined, undefined), undefined);
  assert.equal(findGroupWithoutMembers([vip], undefined), vip);
});

test('buildLbPayload leaves a route with nothing to say untouched', () => {
  // No lb section in the form: never write the section, even when the
  // server stores one (the PUT replaces it wholesale).
  assert.equal(
    buildLbPayload(undefined, {
      enabled: true,
      health: { fail_open: true },
      groups: [{ name: 'vip', match: {} }]
    }),
    undefined
  );
  assert.equal(buildLbPayload({ groups: [] }, undefined), undefined);
  assert.equal(
    buildLbPayload({ groups: [row({ name: '  ' })] }, undefined),
    undefined
  );
  // The server materializes unset knobs as nulls; they equal an absent key.
  const stored = {
    enabled: true,
    health: { fail_open: null },
    reject: { status: 503, message: 'no healthy model instance available' },
    max_body_bytes: null,
    max_reselections: null,
    fallback_max_reselections: null,
    groups: null
  };
  assert.equal(buildLbPayload({ ...stored, groups: [] }, stored), undefined);
});

test('buildLbPayload sends groups and carries the knobs it does not edit', () => {
  const stored = {
    enabled: true,
    health: { fail_open: true },
    reject: { status: 503, message: 'no healthy model instance available' },
    max_body_bytes: 1048576,
    max_reselections: null,
    fallback_max_reselections: null,
    groups: null
  };

  const added = buildLbPayload(
    { ...stored, groups: [row({ name: 'vip' })] },
    stored
  );
  // A null budget (the server materializes unset knobs as null) is left
  // out rather than sent as null; 0 is the different case, see below.
  assert.deepEqual(added, {
    enabled: true,
    health: { fail_open: true },
    reject: { status: 503, message: 'no healthy model instance available' },
    max_body_bytes: 1048576,
    groups: [{ name: 'vip', match: {} }]
  });

  // Editing only the budgets keeps the definitions, and each tier rides
  // along under its own key.
  const budget = buildLbPayload(
    {
      ...stored,
      max_reselections: 3,
      fallback_max_reselections: 1,
      groups: [row({ name: 'vip' })]
    },
    {
      ...stored,
      max_reselections: 0,
      fallback_max_reselections: 0,
      groups: [{ name: 'vip', match: {} }]
    }
  );
  assert.deepEqual(budget, {
    ...stored,
    max_reselections: 3,
    fallback_max_reselections: 1,
    groups: [{ name: 'vip', match: {} }]
  });
});

test('buildLbPayload keeps an explicit 0 budget, unlike a null one', () => {
  // 0 is a configured "do not re-select", the server's own default: it is
  // compared like any other number, so an untouched section is not written.
  const stored = {
    enabled: true,
    max_reselections: 0,
    fallback_max_reselections: 0
  };
  assert.equal(buildLbPayload(stored, stored), undefined);
  // Opening the Advanced seam seeds 0 on a section that lacked the keys;
  // unlike null, the 0 is sent so the stored policy says what the form says.
  assert.deepEqual(
    buildLbPayload(
      { enabled: true, max_reselections: 0, fallback_max_reselections: 0 },
      { enabled: true }
    ),
    { enabled: true, max_reselections: 0, fallback_max_reselections: 0 }
  );
});

test('buildLbPayload clears stored groups once the last one is removed', () => {
  const stored = {
    enabled: true,
    groups: [{ name: 'vip', match: {} }]
  };
  const cleared = buildLbPayload({ ...stored, groups: [] }, stored);
  assert.deepEqual(cleared, { enabled: true });
});

test('buildLbPayload reads a stored empty header list as the absent one', () => {
  // The server materializes an unset header list as `headers: []`; the form
  // writes no key for it. The same definition, so an untouched route is not
  // written on every save.
  const stored = {
    enabled: true,
    groups: [{ name: 'default', match: { headers: [] } }]
  };
  assert.equal(
    buildLbPayload({ ...stored, groups: [row({ name: 'default' })] }, stored),
    undefined
  );
  // A real header still counts as a change.
  assert.deepEqual(
    buildLbPayload(
      {
        ...stored,
        groups: [
          row({
            name: 'default',
            headers: [{ type: 'exact', name: 'x-tenant', value: 'acme' }]
          })
        ]
      },
      stored
    )?.groups,
    [
      {
        name: 'default',
        match: { headers: [{ name: 'x-tenant', exact: 'acme' }] }
      }
    ]
  );
});

test('groups always ride along; a lingering switch flag never reaches the server', () => {
  const stored = {
    enabled: true,
    groups: [{ name: 'vip', match: {} }]
  };
  const rows = [row({ name: 'vip' })];
  // Same rows as stored: nothing to send.
  assert.deepEqual(
    buildLbPayload({ ...stored, groups: rows }, stored),
    undefined
  );
  // There is no on/off switch any more: an empty list means "no groups" and
  // is sent as such, whatever rows the store may still hold under the flag.
  assert.deepEqual(buildLbPayload({ enabled: true, groups: [] }, stored), {
    enabled: true
  });
  // A flag left by an older form is form-only and must not leak into the PUT.
  const sent = buildLbPayload({ groups: rows, groupsEnabled: true }, undefined);
  assert.deepEqual(sent, { groups: [{ name: 'vip', match: {} }] });
});

test('clearLbGroups strips the definitions of a store that never initialised', () => {
  const stored = {
    enabled: true,
    health: { fail_open: true },
    max_reselections: 3,
    fallback_max_reselections: 1,
    groups: [{ name: 'vip', match: {} }]
  };
  assert.deepEqual(clearLbGroups(stored), {
    enabled: true,
    health: { fail_open: true },
    max_reselections: 3,
    fallback_max_reselections: 1
  });
  // Nothing stored, nothing to clear: no section is written at all.
  assert.equal(clearLbGroups({ enabled: true, groups: [] }), undefined);
  assert.equal(clearLbGroups({ enabled: true, groups: null }), undefined);
  assert.equal(clearLbGroups(undefined), undefined);
});
