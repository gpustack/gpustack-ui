import assert from 'node:assert/strict';
import test from 'node:test';
import { parseBenchmarkConfigs, prepareBenchmarkImport } from '../transfer';

const config = {
  name: 'original',
  source: {
    model_name: 'old-model',
    model_instance_name: 'old-instance',
    route_name: 'old-route'
  },
  target_mode: 'model_instance',
  dataset_name: 'Random',
  dataset_seed: 42,
  dataset_seed_random: false,
  dataset_seed_increment: false,
  stages: [{ rate: 1, max_seconds: 20 }],
  env: { TIMEOUT: '120' }
};

test('a JSON object or array keeps the workload intact', () => {
  for (const value of [config, [config], [config, config]]) {
    assert.deepEqual(
      parseBenchmarkConfigs(JSON.stringify(value)),
      Array.isArray(value) ? value : [config]
    );
  }
});

test('missing and null target modes default to instance without changing routes', () => {
  const configs = parseBenchmarkConfigs(
    JSON.stringify([
      { ...config, target_mode: undefined },
      { ...config, target_mode: null },
      { ...config, target_mode: 'route' }
    ])
  );
  assert.deepEqual(
    configs.map((item) => item.target_mode),
    ['model_instance', 'model_instance', 'route']
  );
});

test('rejects result exports, partial batches and files with embedded targets', () => {
  for (const value of [
    { benchmarks: [config] },
    [],
    [config, null],
    Array(21).fill(config),
    { ...config, target_mode: '' },
    { ...config, target_mode: 'unknown' },
    { ...config, snapshot: {} },
    { ...config, model_id: 1 },
    { ...config, target: { model_id: 1 } },
    { ...config, name: {} }
  ]) {
    assert.throws(() => parseBenchmarkConfigs(JSON.stringify(value)));
  }
  assert.throws(() => parseBenchmarkConfigs('invalid'));
});

test('only the active picker supplies the destination, even with stale form fields', () => {
  const values = {
    name: 'replay',
    description: 'copy',
    model_id: 7,
    route_name: 'new-route',
    model_instance_name: 'new-instance'
  };
  const instance = prepareBenchmarkImport(config, {
    ...values,
    target_mode: 'model_instance'
  });
  assert.deepEqual(instance, {
    ...config,
    name: 'replay',
    description: 'copy',
    target: { model_id: 7, model_instance_name: 'new-instance' }
  });
  const route = prepareBenchmarkImport(config, {
    ...values,
    target_mode: 'route'
  });
  assert.deepEqual(route.target, { model_id: 7, route_name: 'new-route' });
  assert.equal(route.target_mode, 'route');
});
