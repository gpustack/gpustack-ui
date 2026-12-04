import assert from 'node:assert/strict';
import test from 'node:test';
import {
  backendDisplayName,
  engineBackendGroups,
  isBuiltInRouter
} from '../backend-kind';

const routers = [
  'vLLM Router',
  'sgl-router',
  'SGLang Model Gateway',
  'MindIE-Motor'
];

test('built-in Router records have a Router label and never enter engine groups', () => {
  const catalog = [
    ...routers.map((value) => ({ value, backend_kind: 'router' as const })),
    { value: 'vLLM' }
  ];
  assert.deepEqual(
    engineBackendGroups([{ value: 'built_in', options: catalog }]),
    [{ value: 'built_in', options: [{ value: 'vLLM' }] }]
  );
  assert.equal(backendDisplayName('sgl-router', 'router'), 'SGLang Router');
  assert.equal(backendDisplayName('sgl-router', undefined), 'sgl-router');
  assert.equal(
    backendDisplayName('MindIE-Motor', 'router'),
    'MindIE-Motor Coordinator'
  );
});

test('only built-in Router cards use the built-in Router presentation', () => {
  assert.equal(
    isBuiltInRouter({ is_built_in: true, backend_kind: 'router' }),
    true
  );
  assert.equal(isBuiltInRouter({ is_built_in: true }), false);
  assert.equal(isBuiltInRouter({ backend_kind: 'router' }), false);
});
