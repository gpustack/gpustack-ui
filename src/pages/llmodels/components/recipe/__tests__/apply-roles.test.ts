import assert from 'node:assert/strict';
import test from 'node:test';
import { enterRecipeGroup, leaveRecipeGroup } from '../apply-roles';

const fakeForm = (values: Record<string, any> = {}, withSwitch = true) => {
  const switched: boolean[] = [];
  return {
    values,
    switched,
    getFieldValue: (name: string) => values[name],
    setFieldValue: (name: string, value: any) => {
      values[name] = value;
    },
    setPDEnabled: withSwitch
      ? async (
          next: boolean,
          _current?: () => boolean,
          install?: () => void
        ) => {
          install?.();
          switched.push(next);
          if (!next) {
            values.roles = null;
            values.disaggregation = null;
          }
          return true;
        }
      : undefined
  };
};

const group = {
  disaggregation: { mode: 'vllm-nixl' },
  roles: [
    { name: 'prefill', replicas: 1, backend_parameters: ['--tp=8'] },
    { name: 'decode', replicas: 1, backend_parameters: ['--tp=8'] },
    { name: 'router', replicas: 1 }
  ]
};

test('a disaggregated configuration sets up its roles and turns PD on', async () => {
  const form = fakeForm();
  await leaveRecipeGroup(form);
  await enterRecipeGroup(form, group);

  assert.deepEqual(form.values.disaggregation, { mode: 'vllm-nixl' });
  assert.deepEqual(
    form.values.roles.map((role: any) => role.name),
    ['prefill', 'decode', 'router']
  );
  // Its parameters are the role's own, not the model's.
  assert.equal(form.values.roles[0].overrides.parameters, true);
  // Through the switch, which stashes the model-level fields.
  assert.deepEqual(form.switched, [true]);
});

test("another configuration turns a previous one's PD off first", async () => {
  const form = fakeForm({ roles: [{ name: 'prefill' }], disaggregation: {} });
  await leaveRecipeGroup(form);
  await enterRecipeGroup(form, {});

  assert.deepEqual(form.switched, [false]);
  assert.equal(form.values.roles, null);
});

test('without the switch the roles are written and taken out directly', async () => {
  const on = fakeForm({}, false);
  await enterRecipeGroup(on, group);
  assert.equal(on.values.roles.length, 3);

  const off = fakeForm({ roles: [{ name: 'prefill' }] }, false);
  await leaveRecipeGroup(off);
  assert.equal(off.values.roles, null);
  assert.equal(off.values.disaggregation, null);
});

test('a form without PD is left as it is by a plain configuration', async () => {
  const form = fakeForm({ backend: 'vLLM' });
  await leaveRecipeGroup(form);
  await enterRecipeGroup(form, {});
  assert.deepEqual(form.values, { backend: 'vLLM' });
  assert.deepEqual(form.switched, []);
});

test('a superseded recipe cannot enable PD after the backend renders', async () => {
  const form = fakeForm();
  let active = true;
  const entering = enterRecipeGroup(form, group, () => active);
  active = false;
  await entering;
  assert.deepEqual(form.switched, []);
  assert.deepEqual(form.values, {});
});

test('a stale PD switch fallback leaves the replacement roles intact', async () => {
  const form = fakeForm({}, false);
  form.values.roles = group.roles;
  let active = true;
  const leaving = leaveRecipeGroup(form, () => active);
  active = false;
  form.values.roles = [{ name: 'replacement' }];
  await leaving;
  assert.deepEqual(form.values.roles, [{ name: 'replacement' }]);
});

test('switching PD recipes starts a new group with the selected mode', async () => {
  const form = fakeForm({ ...group });
  await leaveRecipeGroup(form);
  const next = { ...group, disaggregation: { mode: 'other' } };
  await enterRecipeGroup(form, next);
  assert.deepEqual(form.switched, [false, true]);
  assert.deepEqual(form.values.disaggregation, next.disaggregation);
});

test('applying E/P/D installs the full intent and switching to P/D removes the encoder', async () => {
  const form = fakeForm();
  const intent = {
    mode: 'vllm-nixl',
    topology: 'epd',
    features: ['kv_event_routing'],
    readiness: 'all'
  };
  await enterRecipeGroup(form, {
    disaggregation: intent,
    roles: [
      ...group.roles,
      { name: 'encoder', replicas: 2, backend_parameters: ['--tp=2'] }
    ]
  });
  assert.deepEqual(form.values.disaggregation, intent);
  assert.equal(
    form.values.roles.find((r: any) => r.name === 'encoder').replicas,
    2
  );
  await leaveRecipeGroup(form);
  await enterRecipeGroup(form, group);
  assert.deepEqual(form.values.disaggregation, group.disaggregation);
  assert.deepEqual(
    form.values.roles.map((r: any) => r.name),
    ['prefill', 'decode', 'router']
  );
});

test('onEnter runs inside install before PD enables and is skipped when cancelled', async () => {
  const order: string[] = [];
  const values: Record<string, any> = {};
  const form = {
    getFieldValue: (name: string) => values[name],
    setFieldValue: (name: string, value: any) => {
      values[name] = value;
    },
    setPDEnabled: async (
      next: boolean,
      _current?: () => boolean,
      install?: () => void
    ) => {
      install?.();
      order.push(`switch:${next}`);
      return true;
    }
  };
  await enterRecipeGroup(
    form,
    group,
    () => true,
    () => {
      order.push('onEnter');
    }
  );
  assert.deepEqual(order, ['onEnter', 'switch:true']);

  let active = true;
  let cancelledCalled = false;
  const cancelled = enterRecipeGroup(
    form,
    group,
    () => active,
    () => {
      cancelledCalled = true;
    }
  );
  active = false;
  await cancelled;
  assert.equal(cancelledCalled, false);
});
