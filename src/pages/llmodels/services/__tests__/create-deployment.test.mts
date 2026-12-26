import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';

const createModel = mock.fn(async (..._args: unknown[]) => ({ id: 1 }));
mock.module(new URL('../../apis/index.ts', import.meta.url).href, {
  namedExports: { createModel }
});
const { GPUStackPluginManager } = await import('../../../../plugins/manager');
const { createDeployment } = await import('../create-deployment');
const register = (plugin: any) =>
  GPUStackPluginManager.register('enterprise', plugin);
const data = { name: 'a', replicas: 0, worker_selector: null } as any;

afterEach(() => {
  register({});
  createModel.mock.resetCalls();
});

test('without a plugin the request takes the data and nothing else', async () => {
  assert.deepEqual(await createDeployment(data), { id: 1 });
  assert.deepEqual(createModel.mock.calls[0].arguments, [{ data }]);
  assert.equal((createModel.mock.calls[0].arguments[0] as any).data, data);
});

test('a plugin decides when to send it, and with which options', async () => {
  register({
    llmodels: {
      saveCreate: async ({ save }: any) =>
        save({ params: { preview_id: 'p1' } })
    }
  });
  await createDeployment(data);
  assert.deepEqual(createModel.mock.calls[0].arguments, [
    { data },
    { params: { preview_id: 'p1' } }
  ]);
});

test('nothing is created when the plugin gives up', async () => {
  register({
    llmodels: { saveCreate: () => Promise.reject(new Error('cancelled')) }
  });
  await assert.rejects(createDeployment(data), /cancelled/);
  assert.equal(createModel.mock.callCount(), 0);
});
