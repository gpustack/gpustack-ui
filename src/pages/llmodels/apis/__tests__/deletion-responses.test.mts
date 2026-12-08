import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

const request = mock.fn(
  async (
    _url: string,
    options: { getResponse?: boolean; method?: string; data?: unknown }
  ) =>
    options.getResponse
      ? { status: 202, data: null }
      : { id: 7, replicas: 0, deleted_at: '2026-12-03T10:45:22Z' }
);
mock.module('@umijs/max', { namedExports: { request } });
const { deleteModel, deleteModelInstance, updateModelLifecycle } =
  await import('../index.ts');

test('deployment and instance DELETE preserve a pending cleanup status', async () => {
  for (const [remove, url] of [
    [deleteModel, '/models/7'],
    [deleteModelInstance, '/model-instances/7']
  ] as const) {
    const response = await remove(7);
    assert.deepEqual(request.mock.calls.at(-1)?.arguments, [
      url,
      { method: 'DELETE', getResponse: true }
    ]);
    assert.equal(response?.status, 202);
  }
});

test('lifecycle sends only the operation and never reads a model snapshot', async () => {
  request.mock.resetCalls();
  const operations = [
    { action: 'start' },
    { action: 'stop' },
    { action: 'scale', replicas: 3 },
    { action: 'scale_roles', replicas_by_role: { prefill: 2 } }
  ] as const;
  for (const operation of operations) await updateModelLifecycle(7, operation);
  assert.deepEqual(
    request.mock.calls.map((call) => call.arguments),
    operations.map((data) => ['/models/7/lifecycle', { method: 'PATCH', data }])
  );
});
