import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  hasUserEditedBackendParams,
  isPDEnabled,
  prepareEvaluationValuesForDefaultParams,
  resolveAutoSeededBackendParams,
  shouldRequestServerDefaultBackendParams
} from '../default-backend-parameters';

test('requests server defaults on local_path entry when backend_parameters is empty', () => {
  assert.equal(
    shouldRequestServerDefaultBackendParams({
      changedValues: { local_path: '/models/qwen3' },
      allValues: { local_path: '/models/qwen3', backend_parameters: [] },
      userEditedBackendParams: false,
      seededBackendParams: []
    }),
    true
  );
});

test('refreshes server defaults when cluster changes and params still match auto-seeded value', () => {
  assert.equal(
    shouldRequestServerDefaultBackendParams({
      changedValues: { cluster_id: 2 },
      allValues: {
        cluster_id: 2,
        backend_parameters: ['--max-model-len=131072']
      },
      userEditedBackendParams: false,
      seededBackendParams: ['--max-model-len=131072']
    }),
    true
  );
});

test('never requests server defaults after user manually edits or clears backend_parameters', () => {
  assert.equal(
    shouldRequestServerDefaultBackendParams({
      changedValues: { cluster_id: 2 },
      allValues: { cluster_id: 2, backend_parameters: [] },
      userEditedBackendParams: true,
      seededBackendParams: []
    }),
    false
  );
  assert.equal(
    shouldRequestServerDefaultBackendParams({
      changedValues: { local_path: '/models/other' },
      allValues: {
        local_path: '/models/other',
        backend_parameters: ['--max-model-len=65536']
      },
      userEditedBackendParams: true,
      seededBackendParams: []
    }),
    false
  );
});

test('does not re-request server defaults on unrelated fields like name', () => {
  assert.equal(
    shouldRequestServerDefaultBackendParams({
      changedValues: { name: 'my-model' },
      allValues: {
        name: 'my-model',
        backend_parameters: ['--max-model-len=131072']
      },
      userEditedBackendParams: false,
      seededBackendParams: ['--max-model-len=131072']
    }),
    false
  );
});

test('omits backend_parameters on evaluation payload only when requesting server defaults', () => {
  const input = {
    cluster_id: 1,
    backend: 'vLLM',
    backend_parameters: ['--max-model-len=131072']
  };
  const withDefaults = prepareEvaluationValuesForDefaultParams(input, true);
  assert.equal(withDefaults.backend_parameters, undefined);
  assert.deepEqual(input.backend_parameters, ['--max-model-len=131072']);

  const preserved = prepareEvaluationValuesForDefaultParams(
    { cluster_id: 1, backend_parameters: [] },
    false
  );
  assert.deepEqual(preserved.backend_parameters, []);
});

test('merges server default_spec params with backend base params and clears stale auto params when absent', () => {
  assert.deepEqual(
    resolveAutoSeededBackendParams({
      evaluateResult: {
        compatible: true,
        default_spec: { backend_parameters: ['--context-length=65536'] }
      } as any,
      fallbackParams: []
    }),
    ['--context-length=65536']
  );

  // Switching to a backend or model with no server default_spec drops stale auto-seeded context length.
  assert.deepEqual(
    resolveAutoSeededBackendParams({
      evaluateResult: { compatible: true } as any,
      fallbackParams: ['--custom-flag=1']
    }),
    ['--custom-flag=1']
  );
});

test('supports committed section notifications with empty changedValues ({})', () => {
  // Committed blur/select handlers pass changedValues={} to bypass DO_NOT_TRIGGER filters.
  assert.equal(
    shouldRequestServerDefaultBackendParams({
      changedValues: {},
      allValues: { local_path: '/models/qwen3', backend_parameters: [] },
      userEditedBackendParams: false,
      seededBackendParams: []
    }),
    true
  );

  // Deleting or editing seeded params via changedValues={} is detected by comparing against seededBackendParams.
  assert.equal(
    hasUserEditedBackendParams({
      changedValues: {},
      allValues: { backend_parameters: [] },
      seededBackendParams: ['--max-model-len=40960']
    }),
    true
  );
  assert.equal(
    hasUserEditedBackendParams({
      changedValues: {},
      allValues: { backend_parameters: ['--max-model-len=40960'] },
      seededBackendParams: ['--max-model-len=40960']
    }),
    false
  );
});

test('skips model-level edit tracking and default requests while PD roles are active', () => {
  const pdValues = {
    roles: [{ name: 'prefill', replicas: 1 }],
    backend_parameters: []
  };
  assert.equal(isPDEnabled(pdValues), true);
  assert.equal(isPDEnabled({ roles: [] }), false);
  assert.equal(isPDEnabled({ roles: null }), false);

  // Enabling PD clears model-level backend_parameters to []; must not flag manual edit.
  assert.equal(
    hasUserEditedBackendParams({
      changedValues: {},
      allValues: pdValues,
      seededBackendParams: ['--max-model-len=131072']
    }),
    false
  );
  // While PD is active, never request or write model-level default backend_parameters.
  assert.equal(
    shouldRequestServerDefaultBackendParams({
      changedValues: { cluster_id: 2 },
      allValues: { ...pdValues, cluster_id: 2 },
      userEditedBackendParams: false,
      seededBackendParams: ['--max-model-len=131072'],
      forceRefresh: true
    }),
    false
  );
});
