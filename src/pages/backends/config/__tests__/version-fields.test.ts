import { YamlParseError } from '@/utils/yaml';
import jsYaml from 'js-yaml';
import assert from 'node:assert/strict';
import test from 'node:test';
import { backendYamlSchema } from '../schema/backend-yaml';
import createSchema from '../schema/create.json';
import {
  backendDefaultVersion,
  backendVersionFields,
  buildBackendExportData,
  buildBackendUpdatePayload,
  buildBackendUpdateYamlContent,
  buildBackendUpdateYamlObject,
  newBackendVersion,
  normalizeCommonParameters,
  normalizeHealthCheckPath,
  parseBackendYamlForForm,
  shiftCollapseKeysOnRemove
} from '../version-fields';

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

test('normalizeCommonParameters trims string items and preserves nullish values', () => {
  assert.deepEqual(
    normalizeCommonParameters([' --log-level ', '  --policy  ']),
    ['--log-level', '--policy']
  );
  assert.equal(normalizeCommonParameters(null), null);
  assert.equal(normalizeCommonParameters(undefined), undefined);
});

test('normalizeHealthCheckPath trims whitespace and maps blank strings to null', () => {
  assert.equal(normalizeHealthCheckPath(''), null);
  assert.equal(normalizeHealthCheckPath('   '), null);
  assert.equal(normalizeHealthCheckPath(' /health '), '/health');
});

test('newBackendVersion seeds default engine version fields', () => {
  const version = newBackendVersion();
  assert.equal(version.custom_framework, undefined);
  assert.deepEqual(version.env, {});
});

test('backendVersionFields picks only standard version fields', () => {
  const fields = backendVersionFields({
    image_name: 'example/vllm:1',
    run_command: 'vllm serve',
    custom_framework: 'cuda',
    entrypoint: '/bin/vllm',
    env: { FOO: 'bar' },
    health_check_path: '/health',
    common_parameters: ['--log-level'],
    ports: [{ name: 'metrics', count: 1 }],
    pd_router: { compatible_with: 'vLLM Router', upstream_version: '0.3.2' },
    kv_conductor: { version: '0.1.0' }
  } as any);
  assert.deepEqual(fields, {
    image_name: 'example/vllm:1',
    run_command: 'vllm serve',
    custom_framework: 'cuda',
    entrypoint: '/bin/vllm',
    env: { FOO: 'bar' }
  });
});

test('shiftCollapseKeysOnRemove adjusts open indices safely when items are removed', () => {
  assert.deepEqual([...shiftCollapseKeysOnRemove(new Set([0, 2]), 0)], [1]);
  assert.deepEqual([...shiftCollapseKeysOnRemove(new Set([1]), 1)], []);
  assert.deepEqual([...shiftCollapseKeysOnRemove(new Set([0, 1]), 2)], [0, 1]);
});

test('buildBackendUpdatePayload preserves built-in health_check_path, default_run_command, and default_entrypoint when omitted', () => {
  const currentData: any = {
    id: 1,
    backend_name: 'vLLM',
    backend_source: 'built_in',
    is_built_in: true,
    default_version: 'v0.12.0',
    default_entrypoint: 'vllm serve',
    default_run_command: '{{model_path}} --port {{port}}',
    health_check_path: '/health',
    built_in_version_configs: {
      'v0.12.0': {
        image_name: 'vllm/vllm-openai:v0.12.0',
        is_default: true,
        env: {}
      }
    }
  };

  const payload = buildBackendUpdatePayload(
    {
      backend_name: 'vLLM',
      description: 'updated',
      default_version: 'mutated'
    },
    currentData
  );

  assert.equal(payload.health_check_path, '/health');
  assert.equal(payload.default_run_command, '{{model_path}} --port {{port}}');
  assert.equal(payload.default_entrypoint, 'vllm serve');
  assert.equal('default_version' in payload, false);
  assert.deepEqual(
    payload.built_in_version_configs,
    currentData.built_in_version_configs
  );

  // Built-in without an existing health_check_path should not be forced to null
  const payloadWithoutPath = buildBackendUpdatePayload(
    { backend_name: 'vLLM', description: 'updated' },
    { ...currentData, health_check_path: undefined }
  );
  assert.equal('health_check_path' in payloadWithoutPath, false);

  // Custom backend still normalizes omitted/blank health_check_path to null
  const customPayload = buildBackendUpdatePayload(
    { backend_name: 'my-custom', health_check_path: '   ' },
    {
      ...currentData,
      backend_source: 'custom',
      is_built_in: false,
      health_check_path: '/old'
    }
  );
  assert.equal(customPayload.health_check_path, null);
});

test('buildBackendUpdateYamlObject protects immutable fields and only preserves default_version for built-in backends', () => {
  const builtInData: any = {
    backend_name: 'vLLM',
    backend_source: 'built_in',
    default_version: 'v0.12.0',
    built_in_version_configs: {
      'v0.12.0': { image_name: 'vllm/vllm-openai:v0.12.0' }
    }
  };

  const builtInResult = buildBackendUpdateYamlObject(
    {
      backend_name: 'hijacked-custom',
      default_version: 'hijacked',
      built_in_version_configs: { fake: { image_name: 'evil' } },
      description: 'ok'
    },
    builtInData
  );
  assert.equal(builtInResult.backend_name, 'vLLM');
  assert.equal(builtInResult.default_version, 'v0.12.0');
  assert.deepEqual(
    builtInResult.built_in_version_configs,
    builtInData.built_in_version_configs
  );
  assert.equal(builtInResult.description, 'ok');

  const communityData: any = {
    backend_name: 'Kokoro',
    backend_source: 'community',
    default_version: 'v1',
    built_in_version_configs: {
      v1: { image_name: 'kokoro:v1' }
    }
  };
  const communityClearedDefault = buildBackendUpdateYamlObject(
    {
      backend_name: 'hijacked',
      built_in_version_configs: {},
      version_configs: {}
    },
    communityData
  );
  assert.equal(communityClearedDefault.backend_name, 'Kokoro');
  assert.equal('default_version' in communityClearedDefault, false);
  assert.deepEqual(
    communityClearedDefault.built_in_version_configs,
    communityData.built_in_version_configs
  );
});

test('buildBackendExportData strips non-schema fields so exported YAML conforms to create.json', () => {
  const schema = backendYamlSchema(createSchema);
  const allowedTopLevel = new Set(Object.keys(schema.properties));
  const allowedVersionKeys = new Set(
    Object.keys(
      Object.values(schema.properties.version_configs.patternProperties)[0]
        .properties
    )
  );
  const allowedBuiltInVersionKeys = new Set(
    Object.keys(
      Object.values(
        schema.properties.built_in_version_configs.patternProperties
      )[0].properties
    )
  );

  const exported = buildBackendExportData({
    id: 42,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-02T00:00:00Z',
    backend_name: 'my-backend-custom',
    backend_family: 'vLLM',
    backend_source: 'custom',
    icon: 'https://example.com/icon.png',
    enabled: true,
    source_name: 'community-src',
    owner_principal_id: 7,
    recommend_models: ['llama3'],
    allowed_proxy_uris: ['/v1'],
    is_built_in: false,
    description: 'custom backend',
    default_version: 'v1',
    default_entrypoint: 'serve',
    default_run_command: '--port {{port}}',
    health_check_path: '/health',
    default_backend_param: ['--max-model-len'],
    parameter_format: 'space',
    common_parameters: ['--host'],
    default_env: { FOO: 'bar' },
    framework_index_map: { cuda: ['v1'] },
    version_configs: {
      v1: {
        image_name: 'example/img:v1',
        run_command: 'serve',
        entrypoint: '/bin/sh',
        custom_framework: 'cuda',
        env: { A: '1' },
        built_in_frameworks: ['cuda'],
        source_name: 'extra',
        is_default: true
      }
    },
    built_in_version_configs: {
      'v0.9': {
        image_name: 'example/img:v0.9',
        run_command: null,
        entrypoint: null,
        custom_framework: null,
        built_in_frameworks: ['cuda'],
        env: {},
        source_name: 'extra',
        is_default: false
      }
    }
  } as any);

  assert.equal(exported.backend_family, 'vLLM');
  for (const key of Object.keys(exported)) {
    assert.ok(
      allowedTopLevel.has(key),
      `Unexpected top-level exported key: ${key}`
    );
  }
  assert.equal('backend_source' in exported, false);
  assert.equal('icon' in exported, false);
  assert.equal('enabled' in exported, false);
  assert.equal('source_name' in exported, false);
  assert.equal('id' in exported, false);
  assert.equal('owner_principal_id' in exported, false);

  for (const key of Object.keys(exported.version_configs.v1)) {
    assert.ok(
      allowedVersionKeys.has(key),
      `Unexpected version_configs key: ${key}`
    );
  }
  for (const key of Object.keys(exported.built_in_version_configs['v0.9'])) {
    assert.ok(
      allowedBuiltInVersionKeys.has(key),
      `Unexpected built_in_version_configs key: ${key}`
    );
  }
});

test('buildBackendUpdateYamlContent preserves unquoted dates, numeric version names, and quoted values verbatim while supplying immutable fields', () => {
  const currentData: any = {
    backend_name: 'qa-valid-date-custom',
    backend_source: 'custom',
    built_in_version_configs: {}
  };

  for (const rawInput of [
    'description: 2024-02-30\nversion_configs:\n  v1-custom:\n    image_name: engine:1\n',
    'description: 2024-13-45\nversion_configs:\n  v1-custom:\n    image_name: engine:1\n',
    'description: 2024-02-28\nversion_configs:\n  v1-custom:\n    image_name: engine:1\n',
    'description: "2024-02-30"\nversion_configs:\n  "24.10":\n    image_name: engine:1\n',
    'description: original\nversion_configs:\n  24.10:\n    image_name: engine:1\n',
    'description: original\nversion_configs:\n  1e3:\n    image_name: engine:1\n'
  ]) {
    const output = buildBackendUpdateYamlContent(rawInput, currentData);
    assert.ok(
      output.includes(rawInput.trimEnd()),
      `Expected raw YAML to be preserved verbatim:\n${output}`
    );
    assert.equal(output.includes('T00:00:00.000Z'), false);
    assert.match(output, /^backend_name: qa-valid-date-custom$/m);
    assert.match(output, /^built_in_version_configs: \{\}$/m);
  }
});

test('buildBackendUpdateYamlContent protects immutable fields for built-in and community backends and handles document end markers and flow mappings', () => {
  const builtInData: any = {
    backend_name: 'vLLM',
    backend_source: 'built_in',
    default_version: 'v0.12.0',
    built_in_version_configs: {
      'v0.12.0': { image_name: 'vllm/vllm-openai:v0.12.0' }
    }
  };

  const builtInYaml = buildBackendUpdateYamlContent(
    [
      'backend_name: hijacked-custom',
      'default_version: hijacked',
      'built_in_version_configs:',
      '  fake:',
      '    image_name: evil',
      'description: 2024-02-30',
      'version_configs: {}',
      '...'
    ].join('\n'),
    builtInData
  );
  assert.ok(builtInYaml.includes('description: 2024-02-30'));
  assert.equal(builtInYaml.includes('hijacked'), false);
  assert.equal(builtInYaml.includes('evil'), false);
  const parsedBuiltIn = jsYaml.load(builtInYaml) as Record<string, any>;
  assert.equal(parsedBuiltIn.backend_name, 'vLLM');
  assert.equal(parsedBuiltIn.default_version, 'v0.12.0');
  assert.deepEqual(
    parsedBuiltIn.built_in_version_configs,
    builtInData.built_in_version_configs
  );

  // Flow mapping support (including braces in strings/comments and trailing comments)
  const flowMeta: any = {
    backend_name: 'flow-custom',
    backend_source: 'custom',
    built_in_version_configs: {}
  };
  const flowYaml = buildBackendUpdateYamlContent(
    '{ description: "see } here", date: 2024-02-30, version_configs: { v1: { image_name: "{{model_path}}" } } } # trailing } note',
    flowMeta
  );
  assert.ok(flowYaml.includes('date: 2024-02-30'));
  assert.ok(flowYaml.includes('# trailing } note'));
  const parsedFlow = jsYaml.load(flowYaml) as Record<string, any>;
  assert.equal(parsedFlow.backend_name, 'flow-custom');
  assert.equal(parsedFlow.description, 'see } here');

  const multilineCommentFlow = buildBackendUpdateYamlContent(
    '# leading { comment }\n{\n  description: "line1\n  # not a comment",\n  date: 2024-02-30 # inline note\n}',
    flowMeta
  );
  assert.ok(multilineCommentFlow.includes('# leading { comment }'));
  assert.ok(multilineCommentFlow.includes('date: 2024-02-30'));
  const parsedMultilineFlow = jsYaml.load(multilineCommentFlow) as Record<
    string,
    any
  >;
  assert.equal(parsedMultilineFlow.backend_name, 'flow-custom');
  assert.equal(parsedMultilineFlow.description, 'line1 # not a comment');

  const multilineQuotedEndingFlow = buildBackendUpdateYamlContent(
    '{\n  description: "line1\n  # hash inside multiline string"\n}',
    flowMeta
  );
  const parsedMultilineQuoted = jsYaml.load(
    multilineQuotedEndingFlow
  ) as Record<string, any>;
  assert.equal(parsedMultilineQuoted.backend_name, 'flow-custom');
  assert.equal(
    parsedMultilineQuoted.description,
    'line1 # hash inside multiline string'
  );

  assert.throws(
    () => buildBackendUpdateYamlContent('{ description: unclosed', flowMeta),
    (err: unknown) => {
      assert.ok(err instanceof YamlParseError);
      assert.equal(err.code, 'syntax');
      return true;
    }
  );
});

test('parseBackendYamlForForm rejects unquoted dates and numeric version names while preserving quoted values', () => {
  for (const badDate of ['2024-02-30', '2024-13-45', '2024-02-28']) {
    assert.throws(
      () =>
        parseBackendYamlForForm(
          `description: ${badDate}\nversion_configs:\n  v1:\n    image_name: engine:1`
        ),
      (err: unknown) => {
        assert.ok(err instanceof YamlParseError);
        assert.equal(err.code, 'unquotedDate');
        return true;
      }
    );
  }

  for (const badVersion of ['24.10', '1e3', '123']) {
    assert.throws(
      () =>
        parseBackendYamlForForm(
          `version_configs:\n  ${badVersion}:\n    image_name: engine:1`
        ),
      (err: unknown) => {
        assert.ok(err instanceof YamlParseError);
        assert.equal(err.code, 'numericVersionName');
        return true;
      }
    );
    assert.throws(
      () =>
        parseBackendYamlForForm(
          `built_in_version_configs:\n  ${badVersion}:\n    image_name: engine:1`
        ),
      (err: unknown) => {
        assert.ok(err instanceof YamlParseError);
        assert.equal(err.code, 'numericVersionName');
        return true;
      }
    );
  }

  assert.throws(
    () =>
      parseBackendYamlForForm(
        `default_version: 24.10\nversion_configs:\n  "24.10":\n    image_name: engine:1`
      ),
    (err: unknown) => {
      assert.ok(err instanceof YamlParseError);
      assert.equal(err.code, 'numericVersionName');
      return true;
    }
  );

  // Quoted dates and quoted numeric version names are accepted and preserved verbatim
  const valid = parseBackendYamlForForm(
    [
      'description: "2024-02-30"',
      'default_version: "24.10"',
      'version_configs:',
      '  "24.10":',
      '    image_name: engine:1',
      "  '1e3':",
      '    image_name: engine:2'
    ].join('\n')
  );
  assert.equal(valid.description, '2024-02-30');
  assert.equal(valid.default_version, '24.10');
  assert.deepEqual(Object.keys(valid.version_configs), ['24.10', '1e3']);
});
