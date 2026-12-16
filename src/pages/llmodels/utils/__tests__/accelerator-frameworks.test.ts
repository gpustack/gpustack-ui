import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildVersionFrameworkMap,
  filterRunnableVersions,
  hasRunnableVersion,
  runsOnFrameworks,
  visibleFrameworks
} from '../accelerator-frameworks';

test('framework map merges built-in and added versions across rows', () => {
  const map = buildVersionFrameworkMap([
    {
      backend_name: 'vllm',
      built_in_version_configs: {
        'v0.11.0': { built_in_frameworks: ['cuda', 'ROCm'] }
      },
      version_configs: {
        'ascend-a3-v0.11.0-custom': { custom_framework: 'cann' },
        'no-framework-custom': { custom_framework: null }
      }
    },
    {
      backend_name: 'vllm',
      version_configs: {
        'v0.11.0': { custom_framework: 'cann' },
        'cpu-custom': { custom_framework: 'cpu' }
      }
    },
    { backend_name: 'custom', version_configs: null }
  ]);
  assert.deepEqual(map, {
    vllm: {
      'v0.11.0': ['cuda', 'rocm', 'cann'],
      'ascend-a3-v0.11.0-custom': ['cann'],
      'cpu-custom': ['cpu']
    },
    custom: {}
  });
});

test('visible frameworks come from device types and are unknown when empty', () => {
  assert.equal(visibleFrameworks([]), null);
  assert.equal(visibleFrameworks([{ type: '' }, { type: null }, {}]), null);
  assert.deepEqual(
    visibleFrameworks([{ type: 'cuda' }, { type: 'CUDA' }, { type: 'rocm' }]),
    new Set(['cuda', 'rocm'])
  );
  // A device without a type could be the one a hidden version needs.
  assert.equal(visibleFrameworks([{ type: 'cuda' }, {}]), null);
});

test('a version runs when frameworks are unknown, cpu, or overlap', () => {
  const cuda = new Set(['cuda']);
  assert.equal(runsOnFrameworks(['cann'], null), true);
  assert.equal(runsOnFrameworks(undefined, cuda), true);
  assert.equal(runsOnFrameworks([], cuda), true);
  assert.equal(runsOnFrameworks(['cpu'], cuda), true);
  assert.equal(runsOnFrameworks(['cuda', 'cann'], cuda), true);
  assert.equal(runsOnFrameworks(['cann'], cuda), false);
});

const versions = [
  { value: 'v0.11.0', frameworks: ['cuda', 'cann'] },
  { value: 'ascend-a3-custom', frameworks: ['cann'] },
  { value: 'unknown-custom' }
];

test('versions for other accelerators are dropped, the kept one stays', () => {
  const cuda = new Set(['cuda']);
  assert.deepEqual(
    filterRunnableVersions(versions, cuda).map((item) => item.value),
    ['v0.11.0', 'unknown-custom']
  );
  assert.deepEqual(
    filterRunnableVersions(versions, cuda, 'ascend-a3-custom').map(
      (item) => item.value
    ),
    ['v0.11.0', 'ascend-a3-custom', 'unknown-custom']
  );
  assert.equal(filterRunnableVersions(versions, null).length, 3);
});

test('a backend is ruled out only when every listed version is', () => {
  const cuda = new Set(['cuda']);
  assert.equal(hasRunnableVersion([], cuda), true);
  assert.equal(hasRunnableVersion(undefined, cuda), true);
  assert.equal(hasRunnableVersion(versions, cuda), true);
  assert.equal(
    hasRunnableVersion([{ value: 'a', frameworks: ['cann'] }], cuda),
    false
  );
  assert.equal(
    hasRunnableVersion([{ value: 'a', frameworks: ['cann'] }], null),
    true
  );
});
