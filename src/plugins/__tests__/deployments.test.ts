import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import PluginExtraFields from '../../components/plugin-extra-fields';
import { hasRecreateRelevantChanges } from '../../pages/llmodels/components/deployment/recreate-check';
import {
  canOpenDeploymentInPlayground,
  getDeploymentsPlugin,
  hasPluginComponent,
  isPluginFormField,
  isPluginSchedulingField,
  opensWithoutReplicas,
  withPluginActions
} from '../deployments';
import { GPUStackPluginManager } from '../manager';

const register = (plugin: any) =>
  GPUStackPluginManager.register('enterprise', plugin);

afterEach(() => register({}));

const actions = [{ key: 'edit' }, { key: 'copy' }, { key: 'delete' }];

test('a page without a plugin has nothing added', () => {
  assert.deepEqual(getDeploymentsPlugin(), {});
  assert.equal(isPluginFormField('anything'), false);
  assert.equal(isPluginSchedulingField(['anything'], {}), false);
  assert.equal(hasPluginComponent('Slot'), false);
  assert.equal(opensWithoutReplicas({ replicas: 0 }), false);
  assert.equal(canOpenDeploymentInPlayground({ replicas: 0 }), false);
  assert.equal(withPluginActions(actions, []), actions);
});

test('plugin entries follow edit or precede the destructive entry', () => {
  const keys = withPluginActions(actions, [
    { key: 'late', labelId: 'late' },
    { key: 'early', labelId: 'early', placement: 'after-edit' }
  ]).map((item) => item.key);
  assert.deepEqual(keys, ['edit', 'early', 'copy', 'late', 'delete']);
});

test('a slot renders the content of the host until a plugin fills it', () => {
  const slot = createElement(PluginExtraFields, {
    name: 'Slot',
    context: { count: 2 },
    fallback: createElement('i', null, 'host')
  });
  assert.equal(renderToStaticMarkup(slot), '<i>host</i>');

  register({
    components: {
      Slot: ({ context, fallback }: any) =>
        createElement('b', null, context.count, fallback)
    }
  });
  assert.equal(renderToStaticMarkup(slot), '<b>2<i>host</i></b>');
});

test('a change of a plugin field does not recreate instances', () => {
  const originalValues = {
    name: 'a',
    env: null,
    worker_selector: null,
    extra: { limit: 1 }
  };
  const currentValues = { ...originalValues, extra: { limit: 2 } };
  assert.equal(
    hasRecreateRelevantChanges({ currentValues, originalValues }),
    true
  );

  register({ llmodels: { form: { fields: ['extra'] } } });
  assert.equal(isPluginFormField('extra.limit'), true);
  assert.equal(
    hasRecreateRelevantChanges({ currentValues, originalValues }),
    false
  );
});

test('the scheduling panel holds the fields a plugin says it does', () => {
  register({
    llmodels: {
      form: {
        fields: ['extra'],
        isSchedulingField: (name: (string | number)[], values: any) =>
          name[0] === 'extra' && !values.extra?.scaled
      }
    }
  });
  assert.equal(isPluginSchedulingField(['extra', 'grace'], {}), true);
  assert.equal(
    isPluginSchedulingField(['extra', 'grace'], { extra: { scaled: true } }),
    false
  );
  assert.equal(isPluginSchedulingField(['name'], {}), false);
});

test('a plugin decides which rows without replicas open', () => {
  register({
    llmodels: { opensWithoutReplicas: (record: any) => record.id === 1 }
  });
  assert.equal(opensWithoutReplicas({ id: 1, replicas: 0 }), true);
  assert.equal(opensWithoutReplicas({ id: 2, replicas: 0 }), false);
});

test('a plugin decides which unservable rows can open in the Playground', () => {
  register({
    llmodels: {
      canOpenInPlayground: (record: any) => record.wakeable === true
    }
  });
  assert.equal(canOpenDeploymentInPlayground({ wakeable: true }), true);
  assert.equal(canOpenDeploymentInPlayground({ wakeable: false }), false);
});

test('a plugin entry with the key of the page replaces what it does, not the entry', () => {
  const entries = withPluginActions(actions, [
    { key: 'copy', labelId: 'other' },
    { key: 'late', labelId: 'late' }
  ]);
  assert.deepEqual(
    entries.map((item) => item.key),
    ['edit', 'copy', 'late', 'delete']
  );
  assert.equal(entries[1], actions[1]);
});

test('plugin entries survive menus without edit or delete', () => {
  const keys = withPluginActions(
    [{ key: 'copy' }],
    [
      { key: 'late', labelId: 'late' },
      { key: 'early', labelId: 'early', placement: 'after-edit' }
    ]
  ).map((item) => item.key);
  assert.deepEqual(keys, ['copy', 'early', 'late']);
});

test('after-edit entries append when edit alone is missing', () => {
  const keys = withPluginActions(
    [{ key: 'copy' }, { key: 'delete' }],
    [{ key: 'extension', labelId: 'extension', placement: 'after-edit' }]
  ).map(({ key }) => key);
  assert.deepEqual(keys, ['copy', 'delete', 'extension']);
});
