import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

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
  availableKinds,
  buildRule,
  conditionsFromGroup,
  newCondition,
  ruleMembership
} = await import('../rule-draft.ts');
const { toFormGroups, toServerGroups } = await import('../lb-groups.ts');

test('a saved rule retains false, zero and all header predicates after editing', () => {
  const routes = [
    {
      name: 'legacy',
      match: {
        headers: [
          { name: 'X-Customer', prefix: 'corp-' },
          { name: 'X-Plan', exact: 'Premium' }
        ],
        has_image: false,
        context_tokens: { min: 0, max: 8192 }
      }
    },
    { name: 'large', match: { context_length: { min: 1024 } } },
    { name: 'short', match: { context_tokens: { max: 0 } } }
  ];
  const drafts = toFormGroups(routes).map((group) =>
    buildRule(group.name, conditionsFromGroup(group), false)
  );
  drafts.forEach(({ error }) => assert.equal(error, null));
  assert.deepEqual(toServerGroups(drafts.map((r) => r.group)), routes);
});

test('one size predicate and one image predicate may coexist with multiple headers', () => {
  const conditions = [
    newCondition('image'),
    newCondition('bytes'),
    newCondition('header')
  ];
  assert.deepEqual(availableKinds(conditions), ['header']);
  assert.deepEqual(availableKinds(conditions, 1), [
    'tokens',
    'bytes',
    'header'
  ]);
  assert.deepEqual(availableKinds(conditions, 0), ['image', 'header']);
});

test('reject missing or invalid bounds without broadening the match', () => {
  for (const min of ['', ' ', '-1', '1.2', '3e5', '9007199254740993']) {
    assert.equal(
      buildRule('r', [{ kind: 'bytes', operator: 'min', min, max: '' }], false)
        .error,
      'routes.lb.ruleEditor.invalidBound'
    );
  }
  const range = {
    kind: 'tokens',
    operator: 'range',
    min: '3',
    max: '2'
  } as const;
  assert.equal(
    buildRule('r', [range], false).error,
    'routes.lb.groups.tokens.range'
  );
  assert.equal(
    buildRule('r', [{ ...range, max: '' }], false).error,
    'routes.lb.ruleEditor.invalidBound'
  );
  assert.deepEqual(
    buildRule('r', [{ ...range, operator: 'max' }], false).group.context,
    { type: 'tokens', min: null, max: 2 }
  );
});

test('only the final default may be unconditional, with its historical name intact', () => {
  assert.equal(
    buildRule('r', [], false).error,
    'routes.lb.ruleEditor.needCondition'
  );
  assert.equal(
    buildRule('r', [newCondition('header')], false).error,
    'routes.lb.groups.header.nameRequired'
  );
  const { group, error } = buildRule('custom-default', [], true);
  assert.equal(error, null);
  assert.deepEqual(toServerGroups([group]), [
    { name: 'custom-default', match: {} }
  ]);
});

const targets = [1, 3, 6].map((index) => ({
  index,
  weight: 100,
  label: 'same-name'
}));
test('apply sharing edits by row identity and leave unrelated targets alone', () => {
  const { chosen, remaining, error } = ruleMembership(
    targets,
    [3, 6],
    [6],
    [1, 3],
    false
  );
  assert.equal(error, null);
  assert.deepEqual(
    chosen.map((t) => t.index),
    [3, 6]
  );
  assert.deepEqual(
    remaining.map((t) => t.index),
    [1, 6]
  );
});

test('do not allow an empty rule or remove the last default target', () => {
  assert.equal(
    ruleMembership(targets, [2], [], [1], false).error,
    'routes.lb.ruleEditor.needTarget'
  );
  assert.equal(
    ruleMembership(targets, [1], [], [1], false).error,
    'routes.lb.ruleEditor.emptyDefault'
  );
  const changed = ruleMembership(targets, [3], [1], [1], true);
  assert.equal(changed.error, null);
  assert.deepEqual(
    changed.remaining.map((t) => t.index),
    [3]
  );
  assert.deepEqual(changed.remaining, changed.chosen);
});
