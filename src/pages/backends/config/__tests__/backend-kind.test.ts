import assert from 'node:assert/strict';
import test from 'node:test';
import { backendDisplayName, mindieMotorBackend } from '../backend-kind';

test('backendDisplayName formats router names and preserves engine names', () => {
  assert.equal(mindieMotorBackend, 'MindIE-Motor');
  assert.equal(backendDisplayName('sgl-router', 'router'), 'SGLang Router');
  assert.equal(
    backendDisplayName(mindieMotorBackend, 'router'),
    'MindIE-Motor Coordinator'
  );
  assert.equal(backendDisplayName('vLLM Router', 'router'), 'vLLM Router');
  assert.equal(backendDisplayName('sgl-router', 'engine'), 'sgl-router');
  assert.equal(backendDisplayName('sgl-router', undefined), 'sgl-router');
  assert.equal(
    backendDisplayName(mindieMotorBackend, 'engine'),
    'MindIE-Motor'
  );
});
