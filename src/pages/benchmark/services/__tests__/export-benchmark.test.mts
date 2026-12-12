import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';

const error = mock.fn();
const saveAs = mock.fn();
const exportBenchmarkConfigs = mock.fn(async (_ids: number[]) => [
  { name: 'test' }
]);
mock.module('antd', { namedExports: { message: { error } } });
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
