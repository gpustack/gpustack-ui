import assert from 'node:assert/strict';
import test from 'node:test';
import { backendDefaultVersion } from '../version-fields';

const catalog = { cpu: { is_default: true, env: {} } };
const custom = { version_no: 'cuda-custom', is_default: true, env: {} };

test('an untouched catalog default survives a community backend edit', () => {
  assert.equal(backendDefaultVersion([], 'cpu', catalog), 'cpu');
});

test('an edited custom default uses its stored version name', () => {
  assert.equal(backendDefaultVersion([custom], 'cpu', catalog), 'cuda-custom');
});

test('a cleared or removed default does not carry forward to a save', () => {
  assert.equal(backendDefaultVersion([], undefined, catalog), '');
  assert.equal(backendDefaultVersion([], 'cuda-custom', catalog), '');
});
