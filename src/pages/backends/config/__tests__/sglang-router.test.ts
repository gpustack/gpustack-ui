import assert from 'node:assert/strict';
import test from 'node:test';
import {
  sglangRouterFamily,
  sglangRouterVersionOptions
} from '../sglang-router';

const native = 'sgl-router';
const gateway = 'SGLang Model Gateway';
const programs = [
  { backend_name: native, versions: [{ version: '0.1.0' }] },
  {
    backend_name: gateway,
    versions: [{ version: '0.1.0' }, { version: '0.3.2' }]
  }
];

test('the grouped options distinguish programs even when version numbers match', () => {
  const options = sglangRouterVersionOptions(programs, [native, gateway]);
  assert.equal(sglangRouterFamily, 'SGLang Router');
  assert.deepEqual(
    options.map(({ backend, version }) => [backend, version]),
    [
      [native, '0.1.0'],
      [gateway, '0.1.0'],
      [gateway, '0.3.2']
    ]
  );
  assert.equal(new Set(options.map(({ value }) => value)).size, options.length);
});

test('a saved concrete Auto or unavailable pin stays visible', () => {
  for (const version of [null, '0.3.1']) {
    const options = sglangRouterVersionOptions(programs, [native], {
      backend: gateway,
      version
    });
    assert.deepEqual(
      options.map(({ backend, version }) => [backend, version]),
      [
        [native, '0.1.0'],
        [gateway, version]
      ]
    );
  }
});
