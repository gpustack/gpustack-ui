import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  rolesFormToPayload,
  rolesSpecToForm
} from '../../forms/roles/transform';
import { writesNothingNew } from '../pd-write-intent';

// A deployment created through the API without a plan.
const params = ['--max-model-len=16384', '--gpu-memory-utilization=0.7'];
const storedRoles = ['prefill', 'decode', 'router'].map((name) => ({
  name,
  replicas: 1,
  backend: null,
  backend_parameters: null,
  env: null,
  env_mode: null,
  gpu_selector: null
}));

test('a role stored without env_mode goes back without one', () => {
  const form = rolesSpecToForm(storedRoles as any);
  assert.equal(form[0].env_mode, 'merge', 'the form still shows a mode');
  const payload = rolesFormToPayload(form, { backend_parameters: params })!;
  assert.deepEqual(
    payload.map((role) => Object.hasOwn(role, 'env_mode')),
    [false, false, false]
  );
});

test('an untouched role seeded with the deployment parameters inherits them', () => {
  const form = rolesSpecToForm(storedRoles as any).map((role) =>
    role.name === 'router' ? role : { ...role, backend_parameters: [...params] }
  );
  const payload = rolesFormToPayload(form, { backend_parameters: params })!;
  assert.deepEqual(
    payload.map((role) => role.backend_parameters),
    [null, null, null]
  );
});

test('an edited role keeps its own parameters, the others still inherit', () => {
  const form = rolesSpecToForm(storedRoles as any).map((role) =>
    role.name === 'router' ? role : { ...role, backend_parameters: [...params] }
  );
  form[1].backend_parameters = [...params, '--max-num-seqs=64'];
  const payload = rolesFormToPayload(form, { backend_parameters: params })!;
  assert.deepEqual(payload[0].backend_parameters, null);
  assert.deepEqual(payload[1].backend_parameters, [
    ...params,
    '--max-num-seqs=64'
  ]);
});

test('a legacy merge that gains role variables states its mode', () => {
  const [prefill] = rolesSpecToForm(storedRoles as any);
  const payload = rolesFormToPayload([{ ...prefill, env: { EXTRA: '1' } }], {
    env: { SHARED: 'a' }
  })!;
  assert.equal(payload[0].env_mode, 'merge');
  assert.deepEqual(payload[0].env, { EXTRA: '1' });
});

test('a role that chose a mode keeps it', () => {
  const [prefill] = rolesSpecToForm([
    { ...storedRoles[0], env_mode: 'merge' }
  ] as any);
  const payload = rolesFormToPayload([prefill], {})!;
  assert.equal(payload[0].env_mode, 'merge');
});

test('a save that writes what is stored is recognized as writing nothing', () => {
  const saved = {
    name: 'pd',
    backend_parameters: params,
    roles: storedRoles,
    env: null,
    worker_selector: null,
    autoscaling_policy: { enabled: true, triggers: [] }
  };
  const payload = {
    name: 'pd',
    backend_parameters: [...params],
    roles: storedRoles.map(({ env_mode: _mode, ...role }) => role),
    env: {},
    worker_selector: {},
    autoscaling_policy: { triggers: [], enabled: true },
    pd_plan_commit: { preview_token: 'x' }
  };
  assert.equal(writesNothingNew(payload, saved), true);
  assert.equal(
    writesNothingNew({ ...payload, backend_parameters: [] }, saved),
    false,
    'moving the parameters off the deployment is a change'
  );
  assert.equal(
    writesNothingNew(
      {
        ...payload,
        roles: payload.roles.map((role) => ({ ...role, env_mode: 'merge' }))
      },
      saved
    ),
    false
  );
});

test('a role that gives up the mounts of the deployment is a change', () => {
  const mounts = [
    { type: 'host_path', host_path: '/mnt/a', mount_path: '/data' }
  ];
  const saved = {
    volume_mounts: mounts,
    roles: storedRoles.map((role) => ({ ...role, volume_mounts: null }))
  };
  const save = (change: Record<string, any>) => {
    const form = rolesSpecToForm(saved.roles as any);
    return {
      volume_mounts: mounts,
      roles: rolesFormToPayload(
        [{ ...form[0], ...change }, ...form.slice(1)] as any,
        saved
      )
    };
  };
  assert.equal(writesNothingNew(save({}), saved), true);
  const without = save({ volume_mounts_override: true, volume_mounts: [] });
  assert.deepEqual(without.roles![0].volume_mounts, []);
  assert.equal(writesNothingNew(without, saved), false);
  assert.equal(writesNothingNew(without, without), true);
});

for (const [before, mode, after] of [
  [null, 'replace', {}],
  [{}, 'merge', null]
] as const) {
  test(`changing an empty legacy role to ${mode} survives save`, () => {
    const saved = { roles: [{ ...storedRoles[0], env: before }] };
    const [role] = rolesSpecToForm(saved.roles as any);
    const unchanged = rolesFormToPayload([role], {})!;
    assert.equal(writesNothingNew({ roles: unchanged }, saved), true);
    const roles = rolesFormToPayload([{ ...role, env_mode: mode }], {})!;
    assert.equal(roles[0].env_mode, mode);
    assert.deepEqual(roles[0].env, after);
    assert.equal(writesNothingNew({ roles }, saved), false);
    assert.equal(
      writesNothingNew({ roles: [{ ...saved.roles[0], env: after }] }, saved),
      false,
      'an empty environment and inheritance also differ without a mode'
    );
  });
}
