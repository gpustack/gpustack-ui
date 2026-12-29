import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

const request = mock.fn(async (..._args: any[]) => ({}));
mock.module('@umijs/max', { namedExports: { request } });
mock.module('antd', { namedExports: { message: {} } });
mock.module(new URL('../../../../config/settings.ts', import.meta.url).href, {
  namedExports: { GPUSTACK_API_BASE_URL: 'v2' }
});
mock.module(
  new URL('../../../../utils/download-stream.ts', import.meta.url).href,
  { namedExports: { downloadFile: () => {} } }
);

const { queryGPUAllocations } = await import('../index.ts');
const { gpuDeviceId } = await import('../../utils/gpu-device-id.ts');

test('the device id is escaped and the cancel token forwarded', async () => {
  const token = {};
  await queryGPUAllocations('worker/a:cuda:0', {
    token,
    skipErrorHandler: true
  });
  const [path, options] = request.mock.calls[0].arguments;
  assert.equal(path, '/gpu-devices/worker%2Fa%3Acuda%3A0/allocations');
  assert.equal(options.cancelToken, token);
  assert.equal(options.skipErrorHandler, true);
});

test('a device id needs both a type and an index', () => {
  assert.equal(gpuDeviceId('w', { type: 'cuda', index: 0 }), 'w:cuda:0');
  assert.equal(gpuDeviceId('w', { type: '', index: 0 }), null);
  assert.equal(gpuDeviceId('w', { index: 0 }), null);
  assert.equal(gpuDeviceId('w', { type: 'cuda', index: null as any }), null);
});
