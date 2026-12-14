import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';

const error = mock.fn();
const saveAs = mock.fn();
const exportBenchmarkConfigs = mock.fn(async (_ids: number[]) => [
  { name: 'test' }
]);
mock.module('antd', {
  namedExports: { App: { useApp: () => ({ message: { error } }) } }
});
mock.module('file-saver', { namedExports: { saveAs } });
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module(new URL('../../../../config/settings.ts', import.meta.url).href, {
  namedExports: { GPUSTACK_API_BASE_URL: '/v2' }
});
mock.module(new URL('../../apis/index.ts', import.meta.url).href, {
  namedExports: {
    EXPORT_BENCHMARK_LIST: '/benchmarks/export',
    exportBenchmarkConfigs
  }
});

const { useExportBenchmark } = await import('../use-export-benchmark.ts');

beforeEach(() => {
  error.mock.resetCalls();
  saveAs.mock.resetCalls();
});

test('an empty export shows an error and skips the JSON download', async () => {
  exportBenchmarkConfigs.mock.mockImplementationOnce(async () => []);
  await useExportBenchmark().exportConfig([1]);
  assert.equal(error.mock.callCount(), 1);
  assert.deepEqual(error.mock.calls[0].arguments, ['common.data.empty']);
  assert.equal(saveAs.mock.callCount(), 0);
});

test('a failed results export shows the translated download error', async (t) => {
  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(null, { status: 500 })
  );
  await useExportBenchmark().exportData([1]);
  assert.equal(error.mock.callCount(), 1);
  assert.deepEqual(error.mock.calls[0].arguments, [
    'common.message.downloadFailed'
  ]);
  assert.equal(saveAs.mock.callCount(), 0);
});

test('a failed bulk request shows the server reason and skips download', async () => {
  exportBenchmarkConfigs.mock.mockImplementationOnce(async () => {
    throw Object.assign(new Error('Bad request'), {
      response: { data: { message: 'Too many benchmarks' } }
    });
  });
  await useExportBenchmark().exportConfig([1, 2]);
  assert.deepEqual(
    error.mock.calls.map((call) => call.arguments),
    [['Too many benchmarks']]
  );
  assert.equal(saveAs.mock.callCount(), 0);
});

test('a local download failure shows the translated fallback', async () => {
  saveAs.mock.mockImplementationOnce(() => {
    throw new Error('Download blocked');
  });
  await useExportBenchmark().exportConfig([1], 'test');
  assert.deepEqual(
    error.mock.calls.map((call) => call.arguments),
    [['common.message.downloadFailed']]
  );
});
