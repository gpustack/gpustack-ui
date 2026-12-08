import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

const requestMock = mock.fn<(...args: any[]) => Promise<any>>(async () => ({}));

mock.module('@umijs/max', {
  namedExports: {
    request: requestMock
  }
});

mock.module(new URL('../../../../../apis/index.ts', import.meta.url).href, {
  namedExports: {
    MODELS_API: '/models',
    restartModel: async () => ({})
  }
});

const { getRevisionModel, getRevisions, getRevision, previewRollback } =
  await import('../index.ts');

test('read-only revision services forward optional AbortSignal to request', async () => {
  requestMock.mock.resetCalls();
  const controller = new AbortController();

  await getRevisionModel(42, controller.signal);
  await getRevisions(42, controller.signal);
  await getRevision(42, 7, controller.signal);
  await previewRollback(42, 7, controller.signal);

  assert.equal(requestMock.mock.callCount(), 4);
  assert.deepEqual(requestMock.mock.calls[0].arguments, [
    '/models/42',
    { signal: controller.signal, skipErrorHandler: true }
  ]);
  assert.deepEqual(requestMock.mock.calls[1].arguments, [
    '/models/42/revisions',
    {
      params: { page: 1, perPage: 10 },
      signal: controller.signal,
      skipErrorHandler: true
    }
  ]);
  assert.deepEqual(requestMock.mock.calls[2].arguments, [
    '/models/42/revisions/7',
    { signal: controller.signal, skipErrorHandler: true }
  ]);
  assert.deepEqual(requestMock.mock.calls[3].arguments, [
    '/models/42/rollback-preview',
    {
      method: 'POST',
      data: { target_revision: 7 },
      signal: controller.signal,
      skipErrorHandler: true
    }
  ]);
});
