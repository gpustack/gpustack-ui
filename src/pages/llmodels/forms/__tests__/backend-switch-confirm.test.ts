import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  normalizeBackendParameters,
  normalizeEnvRecord,
  shouldConfirmBackendSwitch
} from '../backend-switch-confirm';

test('normalizes blank backend parameters and blank env keys', () => {
  assert.deepEqual(
    normalizeBackendParameters(['', '   ', '--max-model-len=8192', '\t']),
    ['--max-model-len=8192']
  );
  assert.deepEqual(normalizeBackendParameters(null), []);
  assert.deepEqual(
    normalizeEnvRecord({
      '': 'ignored',
      '   ': 'ignored',
      FOO: '',
      BAR: '1',
      BAZ: null
    }),
    { FOO: '', BAR: '1', BAZ: '' }
  );
  assert.deepEqual(normalizeEnvRecord(undefined), {});
});

test('skips confirmation for role-scoped, empty, blank-only, or unchanged backend', () => {
  assert.equal(
    shouldConfirmBackendSwitch({
      isRoleScoped: true,
      currentBackend: 'vLLM',
      nextBackend: 'SGLang',
      backendParameters: ['--max-model-len=8192']
    }),
    false
  );
  assert.equal(
    shouldConfirmBackendSwitch({
      currentBackend: 'vLLM',
      nextBackend: 'vLLM',
      backendParameters: ['--max-model-len=8192']
    }),
    false
  );
  assert.equal(
    shouldConfirmBackendSwitch({
      currentBackend: 'vLLM',
      nextBackend: null,
      backendParameters: ['--max-model-len=8192']
    }),
    false
  );
  assert.equal(
    shouldConfirmBackendSwitch({
      currentBackend: 'vLLM',
      nextBackend: 'SGLang',
      backendParameters: ['', '   '],
      env: { '': 'empty-key', '  ': '' },
      imageName: '   ',
      runCommand: '\n'
    }),
    false
  );
});

test('confirms when non-empty settings exist without an auto-seeded baseline', () => {
  assert.equal(
    shouldConfirmBackendSwitch({
      currentBackend: 'vLLM',
      nextBackend: 'SGLang',
      backendParameters: ['--max-model-len=8192']
    }),
    true
  );
  assert.equal(
    shouldConfirmBackendSwitch({
      currentBackend: 'vLLM',
      nextBackend: 'SGLang',
      env: { MY_FLAG: '' }
    }),
    true
  );
  assert.equal(
    shouldConfirmBackendSwitch({
      currentBackend: 'vLLM',
      nextBackend: 'SGLang',
      imageName: 'custom/vllm:dev'
    }),
    true
  );
  assert.equal(
    shouldConfirmBackendSwitch({
      currentBackend: 'vLLM',
      nextBackend: 'SGLang',
      runCommand: '--served-model-name foo'
    }),
    true
  );
});

test('with deploy baseline, skips untouched auto-seeded defaults and confirms user customizations', () => {
  const baseline = {
    backend_parameters: ['--max-model-len=131072'],
    env: { VLLM_USE_V1: '1' }
  };

  // Untouched auto-seeded defaults (even with an extra blank input row) stay silent.
  assert.equal(
    shouldConfirmBackendSwitch({
      currentBackend: 'vLLM',
      nextBackend: 'SGLang',
      backendParameters: ['--max-model-len=131072', ''],
      env: { VLLM_USE_V1: '1', '': '' },
      baseline
    }),
    false
  );

  // Clearing everything leaves nothing to discard.
  assert.equal(
    shouldConfirmBackendSwitch({
      currentBackend: 'vLLM',
      nextBackend: 'SGLang',
      backendParameters: [],
      env: {},
      baseline
    }),
    false
  );

  // Editing backend_parameters triggers confirmation.
  assert.equal(
    shouldConfirmBackendSwitch({
      currentBackend: 'vLLM',
      nextBackend: 'SGLang',
      backendParameters: ['--max-model-len=8192'],
      env: { VLLM_USE_V1: '1' },
      baseline
    }),
    true
  );

  // Adding or modifying env triggers confirmation.
  assert.equal(
    shouldConfirmBackendSwitch({
      currentBackend: 'vLLM',
      nextBackend: 'SGLang',
      backendParameters: ['--max-model-len=131072'],
      env: { VLLM_USE_V1: '1', CUSTOM_ENV: 'abc' },
      baseline
    }),
    true
  );

  // Setting custom image or command still triggers confirmation even when params/env match baseline.
  assert.equal(
    shouldConfirmBackendSwitch({
      currentBackend: 'vLLM',
      nextBackend: 'SGLang',
      backendParameters: ['--max-model-len=131072'],
      env: { VLLM_USE_V1: '1' },
      imageName: 'my-registry/vllm:custom',
      baseline
    }),
    true
  );
});
