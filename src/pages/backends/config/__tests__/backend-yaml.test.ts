import assert from 'node:assert/strict';
import test from 'node:test';
import { backendYamlSchema, communityYamlSchema } from '../schema/backend-yaml';
import createSchema from '../schema/create.json';
import updateBuiltinSchema from '../schema/update-builtin.json';
import updateSchema from '../schema/update-custom.json';
import { backendVersionFields, commonParameterHints } from '../version-fields';

test('editing preserves standard version configuration fields', () => {
  const definition = {
    image_name: 'registry.example/vllm:1',
    run_command: 'vllm serve {{model_path}}',
    custom_framework: 'cuda',
    entrypoint: '/bin/vllm',
    env: { VLLM_LOGGING_LEVEL: 'INFO' }
  };
  assert.deepEqual(backendVersionFields(definition), definition);
});

test('commonParameterHints maps plain string parameters to label/value options', () => {
  assert.deepEqual(commonParameterHints(['--log-level', '--policy']), [
    { label: '--log-level', value: '--log-level' },
    { label: '--policy', value: '--policy' }
  ]);
  assert.deepEqual(commonParameterHints(null), []);
  assert.deepEqual(commonParameterHints(undefined), []);
});

test('create and update YAML schemas expose nullable entrypoints and string common_parameters', () => {
  for (const raw of [createSchema, updateBuiltinSchema, updateSchema]) {
    const schema = backendYamlSchema(raw);
    const versions = schema.properties.version_configs.patternProperties;
    const version: any = Object.values(versions)[0];
    assert.deepEqual(version.required, ['image_name']);
    assert.deepEqual(version.properties.entrypoint, {
      type: ['string', 'null']
    });
    assert.equal('pd_router' in version.properties, false);
    assert.equal('kv_conductor' in version.properties, false);
    assert.equal('ports' in version.properties, false);
    assert.equal('capabilities' in version.properties, false);
    assert.equal('bundles' in version.properties, false);
    assert.equal('health_check_path' in version.properties, false);
    assert.equal('default_backend_param' in version.properties, false);
    assert.equal('common_parameters' in version.properties, false);

    assert.deepEqual(schema.properties.default_entrypoint, {
      type: ['string', 'null']
    });
    assert.deepEqual(schema.properties.common_parameters, {
      type: ['array', 'null'],
      items: { type: 'string' }
    });
    assert.deepEqual(schema.properties.default_env.type, ['object', 'null']);
    assert.deepEqual(schema.properties.default_backend_param.type, [
      'array',
      'null'
    ]);
    assert.deepEqual(version.properties.env.type, ['object', 'null']);
    if ('default_version' in schema.properties) {
      assert.deepEqual((schema.properties as any).default_version.type, [
        'string',
        'null'
      ]);
    }
  }
});

test('custom YAML accepts the supported engine families and explicit clearing', () => {
  for (const schema of [createSchema, updateSchema]) {
    assert.deepEqual(schema.properties.backend_family.enum, [
      'vLLM',
      'SGLang',
      null
    ]);
    assert.equal(schema.required.includes('backend_family'), false);
  }
  assert.equal('backend_family' in updateBuiltinSchema.properties, false);
});

test('create and update-custom schemas do not require default_version', () => {
  assert.equal(createSchema.required.includes('default_version'), false);
  assert.equal(updateSchema.required.includes('default_version'), false);
});

test('community YAML schema enforces non-empty -custom version suffix while allowing default_version', () => {
  const builtin = backendYamlSchema(updateBuiltinSchema);
  const custom = backendYamlSchema(updateSchema);
  const community = communityYamlSchema(custom, builtin);
  const patterns = Object.keys(
    community.properties.version_configs.patternProperties
  );
  assert.deepEqual(patterns, ['^.+-custom$']);
  const regex = new RegExp(patterns[0]);
  assert.equal(regex.test('-custom'), false);
  assert.equal(regex.test('v1-custom'), true);
  assert.equal(regex.test('v1'), false);
  assert.deepEqual(community.properties.default_version.type, [
    'string',
    'null'
  ]);
});
