import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

const request = mock.fn(async (_url: string, _options: any) => undefined);
mock.module('@umijs/max', { namedExports: { request } });
const { updateApisKey } = await import('../index.ts');

// The key's class rides the ordinary update, as one field of a partial body:
// the server writes only what the client set, so the other fields of a key
// it leaves out are left as they are.
test('a class is carried by the key update as `request_priority_class_id`', async () => {
  await updateApisKey(42, { data: { request_priority_class_id: 7 } });
  assert.equal(request.mock.callCount(), 1);
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, '/api-keys/42');
  assert.equal(options.method, 'PUT');
  assert.deepEqual(options.data, { request_priority_class_id: 7 });
});

test('clearing the class is a null in the same field, not a separate request', async () => {
  request.mock.resetCalls();
  await updateApisKey(42, { data: { request_priority_class_id: null } });
  assert.equal(request.mock.callCount(), 1);
  const [, options] = request.mock.calls[0].arguments;
  assert.equal(options.method, 'PUT');
  assert.deepEqual(options.data, { request_priority_class_id: null });
});
