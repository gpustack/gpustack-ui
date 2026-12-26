import assert from 'node:assert/strict';
import { test } from 'node:test';
import { writesNothingNew } from '../../../utils/pd-write-intent';
import {
  ROLE_UI_ONLY_KEYS,
  rolesFormToPayload,
  rolesSpecToForm
} from '../transform';
// PD deployments written through the API, as the server returns them.
import saved from './fixtures/saved-pd-roles.json';

type Name = keyof typeof saved;

const submit = (
  name: Name,
  edit: (roles: any[]) => any[] = (roles) => roles,
  stored: any = saved[name]
) => {
  const opened = rolesSpecToForm(stored.roles);
  return rolesFormToPayload(
    edit(structuredClone(opened)),
    {
      ...stored,
      backend_parameters: stored.backend_parameters ?? [],
      worker_selector: {}
    },
    opened
  )!;
};
const names = (roles: any[]) => roles.map(({ name }) => name);

for (const name of Object.keys(saved) as Name[]) {
  test(`an untouched save writes the stored roles: ${name}`, () => {
    const roles = submit(name);
    assert.ok(
      writesNothingNew({ roles }, saved[name]),
      JSON.stringify(roles.map((r) => [r.name, r.backend_parameters]))
    );
    assert.deepEqual(names(roles), names(saved[name].roles));
    for (const role of roles) {
      for (const key of ROLE_UI_ONLY_KEYS) assert.equal(key in role, false);
    }
  });
}

test('rows the recipe has put into the form are no change', () => {
  const roles = submit('split_argv', ([prefill, ...others]) => [
    {
      ...prefill,
      backend_parameters: ['--connector nixl', ...prefill.backend_parameters],
      __injected: { params: ['--connector nixl'] }
    },
    ...others
  ]);
  assert.ok(writesNothingNew({ roles }, saved.split_argv));
});

test('every change of a parameter is sent', () => {
  const lines = ['--max-model-len 16384', '--trust-remote-code'];
  for (const changed of [
    ['--max-model-len 8192', lines[1]],
    ['--max-model-len=16384', lines[1]],
    [lines[1], lines[0]],
    [lines[0]],
    [...lines, '--enforce-eager'],
    []
  ]) {
    const roles = submit('split_argv', ([prefill, ...others]) => {
      assert.deepEqual(prefill.backend_parameters, lines);
      return [{ ...prefill, backend_parameters: changed }, ...others];
    });
    assert.deepEqual(
      roles[0].backend_parameters,
      changed.length ? changed : null
    );
    assert.equal(writesNothingNew({ roles }, saved.split_argv), false);
  }
});

test('a changed count leaves the parameters and the order as they are stored', () => {
  const roles = submit('split_argv', (items) =>
    items.map((role) =>
      role.name === 'decode' ? { ...role, replicas: 3 } : role
    )
  );
  assert.equal(writesNothingNew({ roles }, saved.split_argv), false);
  assert.deepEqual(roles[0].backend_parameters, [
    '--max-model-len',
    '16384',
    '--trust-remote-code'
  ]);
  const reordered = submit('role_order', (items) =>
    items.map((role) => ({ ...role, replicas: 1 }))
  );
  assert.deepEqual(names(reordered), ['router', 'decode', 'prefill']);
});

test('a role that is added or removed is sent, in the usual order', () => {
  const without = submit('role_order', (roles) =>
    roles.filter(({ name }) => name !== 'router')
  );
  assert.deepEqual(names(without), ['prefill', 'decode']);
  const added = submit('role_order', (roles) => [
    ...roles,
    { name: 'encoder', replicas: 1 }
  ]);
  assert.deepEqual(names(added), ['encoder', 'prefill', 'decode', 'router']);
});
