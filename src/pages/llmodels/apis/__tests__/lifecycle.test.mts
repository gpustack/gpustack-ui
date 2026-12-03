import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';

const responses = new Map<string, unknown>();
const request = mock.fn(async (url: string, options: { method: string }) => {
  const key = `${options.method} ${url}`;
  assert.ok(responses.has(key), `Unexpected request: ${key}`);
  const reply = responses.get(key);
  if (reply instanceof Error) throw reply;
  return structuredClone(reply);
});
mock.module('@umijs/max', { namedExports: { request } });
const { updateModel, updateModelLifecycle } = await import('../index.ts');
const { handleBatchRequest } = await import('../../../../utils/index.ts');

const plan = {
  enabled: true,
  baseline_replicas: 2,
  rules: [{ start_cron: '0 9 * * *', duration_seconds: 3600, replicas: 4 }]
};

const mockLifecycleResponse = (id: number, response: unknown) =>
  responses.set(`PATCH /models/${id}/lifecycle`, response);

const batch = (ids: number[], action: 'start' | 'stop') =>
  handleBatchRequest(ids, (id) => updateModelLifecycle(id, { action }));

const assertOperations = (ids: number[], action: 'start' | 'stop') =>
  assert.deepEqual(
    request.mock.calls.map((call) => call.arguments),
    ids.map((id) => [
      `/models/${id}/lifecycle`,
      { method: 'PATCH', data: { action } }
    ])
  );

beforeEach(() => {
  request.mock.resetCalls();
  responses.clear();
});

test('configuration edits still use the model PUT endpoint', async () => {
  const data = { name: 'edited', description: 'latest edit' } as Parameters<
    typeof updateModel
  >[0]['data'];
  responses.set('PUT /models/7', { id: 7, ...data });
  const result = await updateModel({ id: 7, data });
  assert.equal(result.name, 'edited');
  assert.deepEqual(
    request.mock.calls.map((call) => call.arguments),
    [['/models/7', { method: 'PUT', data }]]
  );
});

test('batch start includes selections on other pages and accepts server no-ops', async () => {
  const stopped = { id: 1, name: 'stopped', replicas: 1 };
  const resumed = {
    id: 3,
    name: 'paused-on-another-page',
    replicas: 2,
    scaling_schedule: { ...plan, paused: false }
  };
  mockLifecycleResponse(1, stopped);
  mockLifecycleResponse(2, null);
  mockLifecycleResponse(3, resumed);
  mockLifecycleResponse(4, null);

  assert.deepEqual(await batch([1, 2, 3, 4], 'start'), [
    { status: 'fulfilled', value: stopped },
    { status: 'fulfilled', value: null },
    { status: 'fulfilled', value: resumed },
    { status: 'fulfilled', value: null }
  ]);
  assertOperations([1, 2, 3, 4], 'start');
});

test('batch stop keeps the live schedule and GPU configuration off the wire', async () => {
  const stopped = {
    id: 5,
    name: 'changed-since-selection',
    replicas: 0,
    scaling_schedule: { ...plan, enabled: false },
    description: 'latest edit',
    gpu_selector: {
      gpu_ids: ['worker:cuda:1'],
      docker_slice: {
        gpu_uuid: 'GPU-new',
        memory_percent: 40,
        compute_percent: 25
      }
    }
  };
  const paused = {
    id: 7,
    name: 'waiting-on-another-page',
    replicas: 0,
    scaling_schedule: { ...plan, paused: true }
  };
  mockLifecycleResponse(5, stopped);
  mockLifecycleResponse(6, null);
  mockLifecycleResponse(7, paused);
  mockLifecycleResponse(8, null);

  assert.deepEqual(await batch([5, 6, 7, 8], 'stop'), [
    { status: 'fulfilled', value: stopped },
    { status: 'fulfilled', value: null },
    { status: 'fulfilled', value: paused },
    { status: 'fulfilled', value: null }
  ]);
  assertOperations([5, 6, 7, 8], 'stop');
});

test('batch lifecycle reports deleted and retiring rows independently of other selections', async () => {
  const missing = Object.assign(new Error('Model not found'), {
    response: { status: 404 }
  });
  const retiring = Object.assign(new Error('The model is being deleted'), {
    response: { status: 409 }
  });
  const stopped = { id: 5, name: 'running', replicas: 0 };
  mockLifecycleResponse(99, missing);
  mockLifecycleResponse(98, retiring);
  mockLifecycleResponse(6, null);
  mockLifecycleResponse(5, stopped);

  assert.deepEqual(await batch([99, 98, 6, 5], 'stop'), [
    { status: 'rejected', reason: missing },
    { status: 'rejected', reason: retiring },
    { status: 'fulfilled', value: null },
    { status: 'fulfilled', value: stopped }
  ]);
  assertOperations([99, 98, 6, 5], 'stop');
});
