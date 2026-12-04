import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findRouterProgramBackend,
  routerBackendYamlConfig
} from '../router-management';
import type { ListItem } from '../types';

test('Router YAML targets a concrete backend and excludes managed or legacy versions', () => {
  const data = {
    id: 25,
    backend_name: 'SGLang Model Gateway',
    backend_kind: 'router',
    is_built_in: true,
    backend_source: 'built_in',
    description: 'Local defaults',
    default_backend_param: ['--policy cache_aware'],
    default_env: null,
    default_version: '0.3.2',
    built_in_version_configs: { '0.3.2': {} },
    version_configs: {
      legacy: { image_name: 'example/gateway:legacy' },
      'catalog-custom': { built_in_frameworks: ['cpu'] },
      'test-custom': {
        image_name: 'example/gateway:test',
        run_command: null,
        ports: [{ name: 'metrics', count: 1 }]
      }
    }
  } as unknown as ListItem;

  assert.deepEqual(routerBackendYamlConfig(data), {
    backend_name: 'SGLang Model Gateway',
    description: 'Local defaults',
    default_backend_param: ['--policy cache_aware'],
    default_env: null,
    version_configs: {
      'test-custom': {
        image_name: 'example/gateway:test',
        ports: [{ name: 'metrics', count: 1 }]
      }
    }
  });
});

test('program actions target the platform row when several scopes are visible', () => {
  const global = {
    id: 25,
    backend_name: 'SGLang Model Gateway',
    backend_kind: 'router',
    is_built_in: true
  } as ListItem;
  const org = { ...global, id: 26, owner_principal_id: 1 };
  const unrelated = { ...global, id: 29, backend_name: 'sgl-router' };
  assert.equal(
    findRouterProgramBackend([org, unrelated, global], global.backend_name),
    global
  );
  assert.equal(
    findRouterProgramBackend([org, unrelated], global.backend_name),
    org
  );
  assert.equal(
    findRouterProgramBackend([unrelated], global.backend_name),
    undefined
  );
});
