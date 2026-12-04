import assert from 'node:assert/strict';
import test from 'node:test';
import { backendYamlSchema } from '../schema/backend-yaml';
import createSchema from '../schema/create.json';
import updateSchema from '../schema/update-custom.json';
import { backendVersionFields, commonParameterHints } from '../version-fields';

test('editing preserves version configuration used by Router candidates', () => {
  const definition = {
    image_name: 'registry.example/router:1',
    entrypoint: '/bin/router',
    ports: [{ name: 'prometheus', count: 1 }],
    capabilities: ['metrics', 'future_feature'],
    pd_router: { compatible_with: null },
    default_backend_param: [],
    common_parameters: ['--log-level', { flag: '--policy', options: ['rr'] }],
    health_check_path: '/health',
    bundles: { router: { version: '1' } }
  };
  assert.deepEqual(backendVersionFields(definition), definition);
});

test('both legacy and structured parameter hints are usable in deployment', () => {
  assert.deepEqual(
    commonParameterHints([
      '--log-level',
      { flag: '--policy', options: ['rr'] }
    ]),
    [
      { label: '--log-level', value: '--log-level' },
      {
        label: '--policy',
        value: '--policy',
        opts: [{ label: 'rr', value: 'rr' }]
      }
    ]
  );
});

test('create and update YAML accept router versions without duplicating inherited commands', () => {
  for (const raw of [createSchema, updateSchema]) {
    const schema = backendYamlSchema(raw);
    const versions = schema.properties.version_configs.patternProperties;
    const version: any = Object.values(versions)[0];
    assert.deepEqual(version.required, ['image_name']);
    assert.equal(
      version.properties.pd_router.properties.compatible_with.type[1],
      'null'
    );
    assert.equal(
      version.properties.ports.items.anyOf[1].properties.count.anyOf[0].minimum,
      1
    );
    assert.equal(
      schema.properties.common_parameters.items.anyOf[0].type,
      'string'
    );
  }
});
