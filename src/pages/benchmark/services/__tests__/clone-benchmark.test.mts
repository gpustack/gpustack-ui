import { AxiosError } from 'axios';
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
const { modelNameReg } = await import('../../../../config/index.ts');

const createBenchmark = mock.fn(
  async ({ data }: { data: { name: string } }) => data
);
mock.module(new URL('../../apis/index.ts', import.meta.url).href, {
  namedExports: { createBenchmark }
});
const { cloneErrorMessage, createCloneSubmitter, genBenchmarkCloneName } =
  await import('../clone-benchmark');
const conflict = Object.assign(new AxiosError('Duplicate benchmark'), {
  response: { status: 409, data: { reason: 'AlreadyExists' } }
});
const rejectDuplicate = async () => {
  throw conflict;
};
beforeEach(() => createBenchmark.mock.resetCalls());

test('clone names preserve the source and fit the name field', (t) => {
  t.mock.method(Math, 'random', () => 0.0007);
  const prefix = 'a'.repeat(58);
  for (const [source, expected] of [
    ['Qwen3.5_32B-c64', 'Qwen3.5_32B-c64-0007'],
    [prefix + 'extra', prefix + '-0007'],
    [prefix + '-0007', prefix + '-0008'],
    [' /model/version', 'model-version-0007'],
    ['...', 'benchmark-0007']
  ]) {
    const name = genBenchmarkCloneName(source);
    assert.equal(name, expected);
    assert.match(name, new RegExp(modelNameReg));
  }
});

test('a duplicate suggestion retries with a distinct suffix and the same settings', async () => {
  createBenchmark.mock.mockImplementationOnce(rejectDuplicate);
  const data = { name: 'source-9999', dataset_seed: 42 };
  const created = await createCloneSubmitter(data.name)(data);
  assert.deepEqual(created, { name: 'source-0000', dataset_seed: 42 });
  assert.equal(data.name, 'source-9999');
  assert.equal(createBenchmark.mock.callCount(), 2);
  assert.deepEqual(createBenchmark.mock.calls[0].arguments, [
    { data },
    { skipErrorHandler: true }
  ]);
});

test('repeated name conflicts stop after three distinct attempts', async () => {
  for (let i = 0; i < 3; i++)
    createBenchmark.mock.mockImplementationOnce(rejectDuplicate, i);
  await assert.rejects(
    createCloneSubmitter('a-0001')({ name: 'a-0001' }),
    conflict
  );
  assert.deepEqual(
    createBenchmark.mock.calls.map((call) => call.arguments[0].data.name),
    ['a-0001', 'a-0002', 'a-0003']
  );
});

test('an edited name is never replaced on conflict', async () => {
  createBenchmark.mock.mockImplementationOnce(rejectDuplicate);
  const data = { name: 'my-test-1234' };
  await assert.rejects(createCloneSubmitter('source-1234')(data), conflict);
  assert.equal(createBenchmark.mock.callCount(), 1);
  assert.deepEqual(createBenchmark.mock.calls[0].arguments, [
    { data },
    { skipErrorHandler: true }
  ]);
});

test('unrelated conflicts and uncertain outcomes never resubmit a run', async () => {
  for (const error of [
    Object.assign(new AxiosError('Conflict'), {
      response: { status: 409, data: { reason: 'Conflict' } }
    }),
    new AxiosError('Timeout')
  ]) {
    createBenchmark.mock.resetCalls();
    createBenchmark.mock.mockImplementationOnce(async () => {
      throw error;
    });
    await assert.rejects(
      createCloneSubmitter('run-1234')({ name: 'run-1234' }),
      error
    );
    assert.equal(createBenchmark.mock.callCount(), 1);
  }
});

for (const initialConflict of [false, true]) {
  test(`a lost response pins the ${initialConflict ? 'fallback' : 'suggested'} name across submissions`, async (t) => {
    const data = { name: 'source-4821' };
    const submit = createCloneSubmitter(data.name);
    const attempted = initialConflict ? 'source-4822' : data.name;
    const runs = new Set(initialConflict ? [data.name] : []);
    createBenchmark.mock.mockImplementation(async ({ data }) => {
      if (runs.has(data.name)) throw conflict;
      runs.add(data.name);
      if (data.name === attempted) throw new AxiosError('Network Error');
      return data;
    });
    t.after(() => createBenchmark.mock.restore());

    await assert.rejects(submit(data), /Network Error/);
    await assert.rejects(submit(data), conflict);
    await assert.rejects(submit(data), conflict);
    assert.deepEqual(
      createBenchmark.mock.calls
        .slice(-3)
        .map((call) => call.arguments[0].data.name),
      [attempted, attempted, attempted]
    );
    assert.equal(runs.size, initialConflict ? 2 : 1);

    const edited = { name: 'chosen-by-user' };
    assert.deepEqual(await submit(edited), edited);
  });
}

test('edited names report network and HTTP failures locally without a global toast', async () => {
  const submit = createCloneSubmitter('source-4821');
  for (const [error, expected] of [
    [new AxiosError('Network Error'), 'Network Error'],
    [
      Object.assign(new AxiosError('HTTP 400'), {
        response: { status: 400, data: { message: 'Invalid target' } }
      }),
      'Invalid target'
    ]
  ] as const) {
    createBenchmark.mock.mockImplementationOnce(async () => {
      throw error;
    });
    await assert.rejects(submit({ name: 'edited' }), (failure) => {
      assert.equal(cloneErrorMessage(failure), expected);
      return true;
    });
    assert.deepEqual(createBenchmark.mock.calls.at(-1)?.arguments[1], {
      skipErrorHandler: true
    });
  }
});
