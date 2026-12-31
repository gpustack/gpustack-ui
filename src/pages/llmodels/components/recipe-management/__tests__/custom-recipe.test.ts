import assert from 'node:assert/strict';
import test from 'node:test';
import type { RecipeVariant } from '../../../config/recipes';
import {
  copyName,
  customRecipeName,
  deploymentToForm,
  formToVariant,
  gpuModel,
  gpuModelOptions,
  hasOmittedRoleSettings,
  managementId,
  parseVersionSpec,
  speculativeParams,
  variantToForm,
  versionSpec,
  withVariant,
  withoutDeploymentEnv,
  withoutVariant
} from '../custom-recipe';

const variant = (overrides: Partial<RecipeVariant> = {}) =>
  ({
    name: 'mine:h200',
    backend: 'vLLM',
    backend_version: '>=0.30.0',
    repo_id: 'org/New-8B',
    source: 'huggingface',
    label: '',
    description: '',
    hardware: {
      id: 'h200',
      label: 'H200',
      vendor: 'nvidia',
      gpu_names: ['H200', 'H200 *', 'H200-*'],
      gpu_count: 2
    },
    backend_parameters: ['--max-num-seqs=64'],
    env: { A: '1' },
    deployment: {},
    features: ['tool_calling', 'spec_decoding'],
    default_features: ['tool_calling'],
    default_modes: {},
    requires_hf_access: false,
    verification: 'custom-provided',
    origin: { source: 'custom' },
    ...overrides
  }) as RecipeVariant;

test('a version requirement reads back as it is written', () => {
  for (const spec of ['>=0.30.0', '==0.33.0', '>=0.30,<0.32', null]) {
    const { version_rule, version } = parseVersionSpec(spec);
    assert.equal(versionSpec(version_rule, version), spec);
  }
  assert.equal(versionSpec('atLeast', '  '), null);
});

test('a configuration survives the drawer unchanged', () => {
  const form = variantToForm(variant());
  assert.deepEqual(formToVariant(form, ['tool_calling', 'spec_decoding']), {
    name: 'mine:h200',
    label: '',
    backend: 'vLLM',
    backend_version: '>=0.30.0',
    repo_id: 'org/New-8B',
    source: 'huggingface',
    hardware: {
      id: 'h200',
      label: 'H200',
      vendor: 'nvidia',
      gpu_names: ['H200', 'H200 *', 'H200-*'],
      gpu_count: 2
    },
    backend_parameters: ['--max-num-seqs=64'],
    env: { A: '1' },
    disaggregation: null,
    features: ['tool_calling', 'spec_decoding'],
    default_features: ['tool_calling'],
    default_modes: {}
  });
});

test('a disaggregated configuration takes the workers of both roles', () => {
  const form = variantToForm(variant());
  const stored = formToVariant(
    {
      ...form,
      pd_enabled: true,
      pd_mode: 'vllm-nixl',
      prefill: {
        gpu_count: 8,
        worker_count: 1,
        backend_parameters: ['--max-num-batched-tokens=16384'],
        env: {}
      },
      decode: { gpu_count: 8, worker_count: 2, backend_parameters: [], env: {} }
    },
    []
  );
  assert.equal(stored.disaggregation?.mode, 'vllm-nixl');
  assert.deepEqual(
    stored.disaggregation?.roles.map((r) => [r.name, r.worker_count]),
    [
      ['prefill', undefined],
      ['decode', 2]
    ]
  );
  assert.equal(stored.hardware?.gpu_count, 8);
  assert.equal(stored.hardware?.worker_count, 3);
});

test('a configuration for any hardware names none', () => {
  const form = { ...variantToForm(variant()), hardware_mode: 'any' as const };
  assert.equal(formToVariant(form, []).hardware, null);
});

test('a custom recipe is named by the recipe it joins', () => {
  const catalog = { name: 'Qwen3-8B' } as any;
  const upstream = { name: 'moonshotai/Kimi-K2.6' } as any;
  assert.equal(customRecipeName(catalog, 'Qwen/Qwen3-8B'), 'Qwen3-8B');
  assert.equal(
    customRecipeName(upstream, 'RedHatAI/Kimi-K2.6-FP8'),
    'moonshotai/Kimi-K2.6'
  );
  assert.equal(customRecipeName(undefined, 'org/New'), 'org/New');
});

test('a configuration is added, replaced and removed by name', () => {
  const doc = { name: 'org/New-8B', title: 'New', variants: [{ name: 'a' }] };
  assert.deepEqual(
    withVariant(doc, { name: 'b' }).variants.map((v) => v.name),
    ['a', 'b']
  );
  assert.deepEqual(
    withVariant(doc, { name: 'a2' }, 'a').variants.map((v) => v.name),
    ['a2']
  );
  assert.deepEqual(withoutVariant(doc, 'a').variants, []);
});

test('only configurations managed in the UI can be edited', () => {
  const platform = variant({
    origin: { source: 'custom', custom_recipe_id: 1, revision: 1 }
  });
  const org = variant({
    origin: {
      source: 'custom',
      custom_recipe_id: 2,
      owner_principal_id: 42,
      revision: 1
    }
  });
  assert.equal(managementId(platform, null), 1);
  assert.equal(managementId(org, null), undefined);
  assert.equal(managementId(org, 42), 2);
  assert.equal(managementId(platform, 42), undefined);
  assert.equal(managementId(variant(), null), undefined);
});

test('a copy takes a name the recipe does not have', () => {
  assert.equal(copyName('long-ctx', []), 'long-ctx-copy');
  assert.equal(
    copyName('long-ctx', ['long-ctx-copy', 'long-ctx-copy-2']),
    'long-ctx-copy-3'
  );
  assert.equal(copyName('', []), 'copy');
});

test('what the drawer does not edit is kept from the configuration copied', () => {
  const upstream = variant({
    quantization: 'fp8',
    strategy: 'single_node_dep',
    strategy_label: 'Data + Expert Parallel',
    vram_gb: 640
  });
  const stored = formToVariant(variantToForm(upstream), [], upstream);
  assert.equal(stored.quantization, 'fp8');
  assert.equal(stored.strategy_label, 'Data + Expert Parallel');
  assert.equal(stored.vram_gb, 640);
  // Where it came from is the server's to write.
  assert.equal('origin' in stored, false);
  assert.equal('verification' in stored, false);
});

test("a device's model is written as the server matches it", () => {
  assert.equal(gpuModel('NVIDIA H200'), 'H200');
  assert.equal(gpuModel('AMD Instinct MI300X'), 'MI300X');
  assert.equal(gpuModel('NVIDIA GeForce RTX 4090'), 'RTX 4090');
  assert.equal(gpuModel('910B1'), '910B1');
});

test('a deployment is saved for the card and count it runs on', () => {
  const form = deploymentToForm(
    {
      source: 'huggingface',
      huggingface_repo_id: 'Qwen/Qwen3-8B',
      name: 'qwen3-8b',
      backend: 'vLLM',
      backend_version: '0.33.0',
      backend_parameters: ['--max-num-seqs=64'],
      env: {}
    },
    { '': { vendor: 'nvidia', model: 'H200', gpu_count: 2, worker_count: 1 } }
  );
  assert.equal(form.repo_id, 'Qwen/Qwen3-8B');
  assert.equal(versionSpec(form.version_rule, form.version), '==0.33.0');
  assert.deepEqual(
    [form.vendor, form.gpu_label, form.gpu_count],
    ['nvidia', 'H200', 2]
  );
  assert.equal(form.pd_enabled, false);
});

test('a deployment from a local path is saved as a checkpoint at that path', () => {
  const form = deploymentToForm(
    {
      source: 'local_path',
      local_path: '/data/models/Qwen3-8B/',
      name: 'qwen3-8b',
      backend: 'vLLM'
    },
    {}
  );
  assert.equal(form.repo_id, '');
  assert.equal(form.source, 'local_path');
  assert.equal(form.local_path, '/data/models/Qwen3-8B');
  assert.equal(form.name, 'qwen3-8b');
});

test('a checkpoint with no hub is named by its path', () => {
  const local = variant({
    repo_id: '/data/models/Qwen3-8B',
    source: 'local_path'
  });
  const form = variantToForm(local);
  assert.equal(form.repo_id, '');
  assert.equal(form.local_path, '/data/models/Qwen3-8B');

  const moved = formToVariant({ ...form, local_path: ' /data/Qwen3-8B/ ' }, []);
  assert.equal(moved.repo_id, '/data/Qwen3-8B');
  assert.equal(moved.source, 'local_path');
});

test("a disaggregated deployment keeps each role's own parameters apart", () => {
  const form = deploymentToForm(
    {
      source: 'huggingface',
      huggingface_repo_id: 'org/Big',
      name: 'big',
      backend: 'vLLM',
      disaggregation: { mode: 'vllm-nixl' },
      roles: [
        {
          name: 'prefill',
          backend_parameters: ['--dp=8', '--max-num-batched-tokens=16384'],
          env: { A: '1', P: '1' }
        },
        {
          name: 'decode',
          backend_parameters: ['--dp=8', '--max-num-seqs=64'],
          env: { A: '1' }
        },
        {
          name: 'router',
          backend_parameters: ['--policy cache_aware'],
          env: { RUST_LOG: 'info' }
        }
      ]
    },
    {
      prefill: {
        vendor: 'nvidia',
        model: 'H200',
        gpu_count: 8,
        worker_count: 1
      },
      decode: { vendor: 'nvidia', model: 'H200', gpu_count: 8, worker_count: 2 }
    }
  );
  assert.equal(form.pd_mode, 'vllm-nixl');
  assert.deepEqual(form.backend_parameters, ['--dp=8']);
  assert.deepEqual(form.env, { A: '1' });
  assert.deepEqual(form.prefill.backend_parameters, [
    '--max-num-batched-tokens=16384'
  ]);
  assert.deepEqual(form.prefill.env, { P: '1' });
  assert.equal(form.decode.worker_count, 2);
  // What it adds to the router is kept, and stored with the configuration.
  assert.deepEqual(form.router, {
    replicas: 1,
    backend_parameters: ['--policy cache_aware'],
    env: { RUST_LOG: 'info' }
  });
  const stored = formToVariant(form, []).disaggregation?.roles || [];
  assert.deepEqual(
    stored.map((r) => r.name),
    ['prefill', 'decode', 'router']
  );
  assert.deepEqual(stored[2], {
    name: 'router',
    backend_parameters: ['--policy cache_aware'],
    env: { RUST_LOG: 'info' }
  });
  // And read back from its roles.
  assert.deepEqual(
    variantToForm(
      variant({ disaggregation: { mode: 'vllm-nixl', roles: stored } })
    ).router,
    form.router
  );
});

test('a router a deployment brings is told apart from one it only tunes', () => {
  const deployment = (router: Record<string, string>) => ({
    source: 'huggingface',
    name: 'big',
    backend: 'vLLM',
    roles: [{ name: 'router', backend_parameters: ['--x'], ...router }]
  });
  assert.equal(hasOmittedRoleSettings(deployment({})), false);
  assert.equal(
    hasOmittedRoleSettings(deployment({ image_name: 'my/router:1' })),
    true
  );
  assert.equal(
    hasOmittedRoleSettings(deployment({ run_command: 'router --p 80' })),
    true
  );
});

test('a configuration adding nothing to the router stores none', () => {
  const form = {
    ...variantToForm(variant()),
    pd_enabled: true,
    pd_mode: 'vllm-nixl'
  };
  assert.deepEqual(
    (formToVariant(form, []).disaggregation?.roles || []).map((r) => r.name),
    ['prefill', 'decode']
  );
});

test('a configuration for any model names no checkpoint or feature', () => {
  const stored = formToVariant({ ...variantToForm(variant()), scope: 'any' }, [
    'tool_calling',
    'spec_decoding'
  ]);
  assert.equal(stored.repo_id, '');
  assert.deepEqual(stored.features, []);
  assert.deepEqual(stored.default_features, []);
  assert.deepEqual(stored.backend_parameters, ['--max-num-seqs=64']);
});

test('GPU suggestions identify the vendor and filter the model independently of spacing and case', () => {
  assert.deepEqual(gpuModelOptions(undefined, 'mi300x'), [
    { vendor: 'amd', value: 'MI300X' }
  ]);
  assert.deepEqual(gpuModelOptions('nvidia', 'mi300x'), []);
  assert.deepEqual(gpuModelOptions('nvidia', 'rtx409'), [
    { vendor: 'nvidia', value: 'RTX 4090' }
  ]);
  assert.ok(
    gpuModelOptions('ascend').some((option) => option.value === '910B2')
  );
});

test('GPU suggestions and free text use the same device matching rules', () => {
  for (const label of ['RTX 4090', 'Custom GPU 123']) {
    const values = { ...variantToForm(variant()), gpu_label: label };
    const { hardware } = formToVariant(values, []);
    assert.equal(hardware?.label, label);
    assert.deepEqual(hardware?.gpu_names, [label, `${label} *`, `${label}-*`]);
  }
});

test('a GPU model typed with its vendor is written as the bare model', () => {
  const form = { ...variantToForm(variant()), gpu_label: ' NVIDIA H20 ' };
  const { hardware } = formToVariant(form, []);
  assert.equal(hardware?.label, 'H20');
  assert.deepEqual(hardware?.gpu_names, ['H20', 'H20 *', 'H20-*']);
});

test("a deployment's speculative decoding is saved as its backend's parameters", () => {
  const form = deploymentToForm(
    {
      source: 'huggingface',
      huggingface_repo_id: 'org/Big',
      name: 'big',
      backend: 'vLLM',
      backend_parameters: [
        '--max-num-seqs=64',
        '--speculative-config.attention_backend=FLASH_ATTN'
      ],
      speculative_config: {
        enabled: true,
        algorithm: 'dflash',
        draft_model: 'org/Draft',
        num_draft_tokens: 7
      }
    },
    {}
  );
  assert.deepEqual(form.backend_parameters, [
    '--speculative-config={"method":"dflash","num_speculative_tokens":7,"model":"org/Draft"}',
    '--max-num-seqs=64',
    '--speculative-config.attention_backend=FLASH_ATTN'
  ]);
});

test('speculative decoding is written as each backend names it', () => {
  const config = { enabled: true, algorithm: 'mtp', num_draft_tokens: 3 };
  assert.deepEqual(speculativeParams('vLLM', config), [
    '--speculative-config={"method":"mtp","num_speculative_tokens":3}'
  ]);
  assert.deepEqual(speculativeParams('SGLang', config), [
    '--speculative-algorithm=EAGLE',
    '--speculative-num-draft-tokens=3'
  ]);
  assert.deepEqual(
    speculativeParams('SGLang', { enabled: true, algorithm: 'dflash' }),
    ['--speculative-algorithm=DFLASH']
  );
  assert.deepEqual(
    speculativeParams('vLLM', { ...config, enabled: false }),
    []
  );
});

test("a disaggregated deployment keeps each role's speculative decoding", () => {
  const form = deploymentToForm(
    {
      source: 'huggingface',
      huggingface_repo_id: 'org/Big',
      name: 'big',
      backend: 'vLLM',
      disaggregation: { mode: 'vllm-nixl' },
      roles: [
        {
          name: 'prefill',
          backend_parameters: ['--dp=8'],
          speculative_config: {
            enabled: true,
            algorithm: 'mtp',
            num_draft_tokens: 1
          }
        },
        {
          name: 'decode',
          backend_parameters: ['--dp=8'],
          speculative_config: {
            enabled: true,
            algorithm: 'mtp',
            num_draft_tokens: 3
          }
        }
      ]
    },
    {}
  );
  assert.deepEqual(form.backend_parameters, ['--dp=8']);
  assert.deepEqual(form.prefill.backend_parameters, [
    '--speculative-config={"method":"mtp","num_speculative_tokens":1}'
  ]);
  assert.deepEqual(form.decode.backend_parameters, [
    '--speculative-config={"method":"mtp","num_speculative_tokens":3}'
  ]);
});

test('ordinary creation and renaming never replace a sibling', () => {
  const doc = {
    name: '*',
    title: 'Any model',
    variants: [{ name: 'a' }, { name: 'b' }]
  };
  assert.throws(() => withVariant(doc, { name: 'a' }));
  assert.throws(() => withVariant(doc, { name: 'a' }, 'b'));
});

test('editing a title keeps version and hardware constraints', () => {
  const base = variant({
    backend_version: '>=0.30,<0.32',
    hardware: {
      ...variant().hardware!,
      vendor_variant: 'a3',
      memory_gb: 80,
      gpu_names: ['H200*'],
      worker_count: 2
    }
  });
  const result = formToVariant(
    { ...variantToForm(base), name: 'new' },
    base.features,
    base
  );
  assert.equal(result.backend_version, base.backend_version);
  assert.deepEqual(result.hardware, base.hardware);
});

test('saving PD resolves role defaults and omits credentials in every environment', () => {
  const form = deploymentToForm(
    {
      name: 'my-model',
      source: 'local_path',
      local_path: '/models/a',
      backend: 'vLLM',
      backend_version: 'b5000',
      env: { A: '1', HF_TOKEN: 'fake' },
      backend_parameters: ['--tp=2'],
      disaggregation: { mode: 'vllm-nixl' },
      roles: [
        {
          name: 'prefill',
          env_mode: 'merge',
          env: { B: '2', API_KEY: 'fake' },
          replicas: 2
        },
        { name: 'decode', env: null, backend_parameters: null },
        { name: 'router', env: { PASSWORD: 'fake' } }
      ]
    },
    {}
  );
  const stored = formToVariant(form, []);
  assert.equal(stored.backend_version, '==b5000');
  assert.deepEqual(stored.env, { A: '1' });
  assert.deepEqual(stored.backend_parameters, ['--tp=2']);
  assert.deepEqual(stored.disaggregation?.roles[0].env, { B: '2' });
  assert.equal(stored.disaggregation?.roles[0].replicas, 2);
  assert.ok(!JSON.stringify(stored).includes('fake'));
  const initial = withoutDeploymentEnv(form);
  for (const part of [initial, initial.prefill, initial.decode, initial.router])
    assert.deepEqual(part.env, {});
  assert.deepEqual(form.env, { A: '1' });
});

test('SGLang ngram windows are saved with the algorithm', () => {
  assert.deepEqual(
    speculativeParams('SGLang', {
      enabled: true,
      algorithm: 'ngram',
      ngram_min_match_length: 2,
      ngram_max_match_length: 7
    }),
    [
      '--speculative-algorithm=NGRAM',
      '--speculative-ngram-min-match-window-size=2',
      '--speculative-ngram-max-match-window-size=7'
    ]
  );
});

test('a remounted PD section can be previewed with missing role fields', () => {
  const form = variantToForm(variant());
  const result = formToVariant(
    {
      ...form,
      pd_enabled: true,
      pd_mode: 'vllm-nixl',
      prefill: undefined as any,
      decode: {} as any
    },
    []
  );
  assert.equal(result.hardware?.gpu_count, 1);
  assert.equal(result.hardware?.worker_count, 2);
  for (const role of result.disaggregation!.roles) {
    assert.equal(role.gpu_count, 1);
    assert.deepEqual(role.backend_parameters, []);
  }
});

test('saving PD preserves split JSON, repeated values and argument order', () => {
  const roles = ['prefill', 'decode'].map((name) => ({
    name,
    backend_parameters: [
      '--tp',
      '2',
      '--kv-transfer-config',
      JSON.stringify({ name }),
      '--pp',
      '2',
      '--flag',
      '--flag'
    ]
  }));
  const form = deploymentToForm(
    {
      source: 'huggingface',
      huggingface_repo_id: 'org/M',
      name: 'M',
      backend: 'vLLM',
      disaggregation: { mode: 'vllm-nixl' },
      roles
    },
    {}
  );
  assert.deepEqual(form.backend_parameters, ['--tp', '2']);
  for (const name of ['prefill', 'decode'] as const) {
    assert.deepEqual(
      [...form.backend_parameters, ...form[name].backend_parameters],
      roles.find((r) => r.name === name)?.backend_parameters
    );
  }
});

test('choosing a card drops filters from a catalog configuration', () => {
  const base = variant({ hardware: null, gpu_filters: { vendor: ['amd'] } });
  const values = variantToForm(base);
  assert.deepEqual(
    formToVariant(values, [], base).gpu_filters,
    base.gpu_filters
  );
  assert.equal(
    formToVariant(
      { ...values, hardware_mode: 'card', vendor: 'nvidia', gpu_label: 'H100' },
      [],
      base
    ).gpu_filters,
    undefined
  );
});

test('saving and editing E/P/D preserves independent engines and managed routing', () => {
  const intent = {
    mode: 'vllm-nixl',
    topology: 'epd',
    vendor: 'nvidia',
    features: ['kv_event_routing'],
    readiness: 'all',
    kv_load_failure_policy: 'recompute'
  } as const;
  const shared = ['--seed', '2'];
  const pdOnly = ['--tp', '8'];
  const form = deploymentToForm(
    {
      source: 'huggingface',
      name: 'vision',
      huggingface_repo_id: 'org/Vision',
      backend: 'vLLM',
      env: { SHARED: '1', TEXT: 'yes' },
      disaggregation: { ...intent, features: [...intent.features] },
      speculative_config: { enabled: true, algorithm: 'mtp' },
      roles: [
        {
          name: 'encoder',
          replicas: 2,
          backend_parameters: [...shared, '--tp', '2'],
          env_mode: 'replace',
          env: { SHARED: '1', VISION: 'yes', API_KEY: 'secret' },
          default_suppressions: { env: ['OPTIONAL'], backend_parameters: [] }
        },
        {
          name: 'prefill',
          backend_version: '0.32.0',
          backend_parameters: [...shared, ...pdOnly]
        },
        { name: 'decode', backend_parameters: [...shared, ...pdOnly] },
        {
          name: 'router',
          backend: 'vLLM Router',
          resources: { cpu: 4, memory: 4294967296 }
        }
      ]
    },
    {
      encoder: {
        model: 'H100',
        vendor: 'nvidia',
        gpu_count: 2,
        worker_count: 2
      },
      prefill: {
        model: 'H100',
        vendor: 'nvidia',
        gpu_count: 8,
        worker_count: 1
      },
      decode: { model: 'H100', vendor: 'nvidia', gpu_count: 8, worker_count: 1 }
    }
  );
  assert.deepEqual(form.env, { SHARED: '1' });
  assert.deepEqual(form.encoder?.env, { VISION: 'yes' });
  assert.deepEqual(withoutDeploymentEnv(form).encoder?.env, {});
  assert.deepEqual(form.prefill.env, { TEXT: 'yes' });
  assert.deepEqual(form.prefill.backend_parameters, pdOnly);
  assert.deepEqual(form.encoder?.backend_parameters, ['--tp', '2']);
  assert.deepEqual(form.backend_parameters, [
    '--speculative-config={"method":"mtp"}',
    ...shared
  ]);
  const saved = formToVariant(form, []);
  assert.equal(saved.hardware?.worker_count, 6);
  assert.equal(saved.hardware?.gpu_count, 8);
  const { roles, ...settings } = saved.disaggregation!;
  assert.deepEqual(settings, intent);
  assert.deepEqual(
    roles.map((r) => r.name),
    ['encoder', 'prefill', 'decode', 'router']
  );
  assert.equal(roles[0].replicas, 2);
  assert.deepEqual(roles[0].default_suppressions?.env, ['OPTIONAL']);
  assert.equal(roles[1].backend_version, '0.32.0');
  assert.equal(roles[3].resources?.memory, 4294967296);
  const edit = variantToForm(variant(saved));
  assert.deepEqual(
    formToVariant(edit, []).disaggregation,
    saved.disaggregation
  );
  const pd = formToVariant({ ...edit, pd_options: { topology: 'pd' } }, []);
  assert.equal(pd.hardware?.worker_count, 2);
  assert.deepEqual(
    pd.disaggregation?.roles.map((r) => r.name),
    ['prefill', 'decode', 'router']
  );
});

test('KV Conductor follows Motor and KV Event Routing without consuming GPUs', () => {
  const form = deploymentToForm(
    {
      source: 'huggingface',
      name: 'motor',
      backend: 'vLLM',
      disaggregation: {
        mode: 'vllm-ascend-mooncake',
        features: ['kv_event_routing']
      },
      roles: [
        { name: 'prefill' },
        { name: 'decode' },
        { name: 'router', backend: 'MindIE-Motor' },
        {
          name: 'kv-conductor',
          env: { OMP_NUM_THREADS: '2' },
          resources: { cpu: 2 },
          backend_parameters: ['--trace']
        }
      ]
    },
    {
      prefill: {
        model: '910B',
        vendor: 'ascend',
        gpu_count: 4,
        worker_count: 1
      }
    }
  );
  const saved = formToVariant(form, []);
  assert.equal(saved.hardware?.worker_count, 2);
  assert.deepEqual(saved.disaggregation?.roles.at(-1), {
    name: 'kv-conductor',
    env: { OMP_NUM_THREADS: '2' },
    resources: { cpu: 2 },
    backend_parameters: ['--trace']
  });
  assert.deepEqual(withoutDeploymentEnv(form)['kv-conductor']?.env, {});
  for (const next of [
    { ...form, pd_options: {} },
    { ...form, router: { ...form.router, backend: 'vLLM Router' } }
  ]) {
    assert.equal(
      formToVariant(next, []).disaggregation?.roles.some(
        (r) => r.name === 'kv-conductor'
      ),
      false
    );
  }
});

test('saving role cache settings preserves local sizing and omits cluster service bindings', () => {
  const local = {
    enabled: true,
    mode: 'local',
    ram_ratio: 1.5,
    ram_size: 32,
    chunk_size: 256
  };
  const model = {
    source: 'huggingface',
    name: 'vision',
    backend: 'vLLM',
    disaggregation: { mode: 'vllm-nixl' },
    roles: [
      { name: 'prefill', extended_kv_cache: local },
      {
        name: 'decode',
        extended_kv_cache: {
          enabled: true,
          mode: 'shared',
          cache_service_id: 123
        }
      }
    ]
  };
  assert.equal(hasOmittedRoleSettings(model), true);
  const form = deploymentToForm(model, {});
  const roles = formToVariant(form, []).disaggregation!.roles;
  assert.deepEqual(roles[0].extended_kv_cache, local);
  assert.equal(roles[1].extended_kv_cache, undefined);
});

test('service defaults, empty placement and cleared numeric settings are omitted', () => {
  const model = {
    source: 'huggingface',
    name: 'vision',
    backend: 'vLLM',
    disaggregation: { mode: 'vllm-nixl' },
    roles: [
      {
        name: 'prefill',
        gpu_selector: {},
        gpu_type_selector: {},
        worker_selector: {},
        extended_kv_cache: {
          enabled: true,
          mode: 'local',
          chunk_size: '',
          ram_ratio: null,
          ram_size: 24
        }
      },
      { name: 'decode' },
      {
        name: 'router',
        default_suppressions: { env: [], backend_parameters: [] },
        resources: { cpu: null, memory: 0 }
      }
    ]
  };
  assert.equal(hasOmittedRoleSettings(model), false);
  const values = deploymentToForm(model, {});
  const saved = () => formToVariant(values, []).disaggregation!.roles;
  assert.deepEqual(
    saved().map((r) => r.name),
    ['prefill', 'decode']
  );
  assert.deepEqual(saved()[0].extended_kv_cache, {
    enabled: true,
    mode: 'local',
    ram_size: 24
  });
  values.router.resources = { cpu: 2, memory: 0 };
  assert.deepEqual(saved()[2].resources, { cpu: 2 });
  values.router.resources = { memory: 2 ** 31, cpu: null };
  assert.deepEqual(saved()[2].resources, { memory: 2 ** 31 });
  values.router.resources = undefined;
  values.router.default_suppressions = {
    env: ['KEEP'],
    backend_parameters: []
  };
  assert.deepEqual(saved()[2].default_suppressions?.env, ['KEEP']);
});

test('a managed router does not inherit a custom image launch configuration', () => {
  const model = {
    source: 'huggingface',
    name: 'vision',
    backend: 'vLLM',
    disaggregation: { mode: 'vllm-nixl' },
    roles: [
      { name: 'prefill' },
      { name: 'decode' },
      {
        name: 'router',
        backend: 'Custom',
        backend_version: '1',
        backend_parameters: ['--custom-only'],
        env: { FOO: '1' },
        default_suppressions: { env: ['BAR'], backend_parameters: [] }
      }
    ]
  };
  assert.equal(hasOmittedRoleSettings(model), true);
  const values = deploymentToForm(model, {});
  assert.deepEqual(values.router.env, {});
  assert.deepEqual(
    formToVariant(values, []).disaggregation!.roles.map((r) => r.name),
    ['prefill', 'decode']
  );
});

test('Custom backend and custom image variants round-trip through the drawer and deployment save', () => {
  const customDeployment = {
    source: 'huggingface',
    huggingface_repo_id: 'org/Model',
    name: 'custom-run',
    backend: 'Custom',
    image_name: 'registry.example.com/custom:v1',
    run_command: 'serve {{model_path}} --port {{port}}',
    backend_parameters: ['--max-len=4096']
  };
  const customForm = deploymentToForm(customDeployment, {});
  assert.equal(customForm.backend, 'Custom');
  assert.equal(customForm.image_name, 'registry.example.com/custom:v1');
  assert.equal(customForm.run_command, 'serve {{model_path}} --port {{port}}');
  const savedCustom = formToVariant(customForm, []);
  assert.equal(savedCustom.backend, 'Custom');
  assert.equal(savedCustom.backend_version, null);
  assert.deepEqual(savedCustom.deployment, {
    image_name: 'registry.example.com/custom:v1',
    run_command: 'serve {{model_path}} --port {{port}}'
  });
  const editCustom = variantToForm(variant(savedCustom));
  assert.equal(editCustom.backend, 'Custom');
  assert.equal(editCustom.image_name, 'registry.example.com/custom:v1');
  assert.equal(editCustom.run_command, 'serve {{model_path}} --port {{port}}');

  const imageDeployment = {
    source: 'huggingface',
    huggingface_repo_id: 'org/Model',
    name: 'vllm-nightly',
    backend: 'vLLM',
    backend_version: '0.12.0',
    image_name: 'vllm/vllm-openai:nightly',
    run_command: 'vllm serve {{model_path}}'
  };
  const imageForm = deploymentToForm(imageDeployment, {});
  assert.equal(imageForm.version_rule, 'image');
  assert.equal(imageForm.version, undefined);
  assert.equal(imageForm.image_name, 'vllm/vllm-openai:nightly');
  const savedImage = formToVariant(imageForm, []);
  assert.equal(savedImage.backend_version, null);
  assert.deepEqual(savedImage.deployment, {
    image_name: 'vllm/vllm-openai:nightly',
    run_command: 'vllm serve {{model_path}}'
  });
  const editImage = variantToForm(variant(savedImage));
  assert.equal(editImage.version_rule, 'image');
  assert.equal(editImage.image_name, 'vllm/vllm-openai:nightly');
  assert.equal(editImage.run_command, 'vllm serve {{model_path}}');

  // Switching back from custom image to a version requirement clears deployment image fields.
  const backToVersion = formToVariant(
    { ...editImage, version_rule: 'atLeast', version: '0.13.0' },
    [],
    variant(savedImage)
  );
  assert.equal(backToVersion.backend_version, '>=0.13.0');
  assert.deepEqual(backToVersion.deployment, {});
});

test('editing a managed version recipe preserves a standalone run_command', () => {
  const original = variant({
    name: 'vllm-with-cmd',
    backend: 'vLLM',
    backend_version: '>=0.12.0',
    deployment: { run_command: 'vllm serve {{model_path}} --port {{port}}' }
  });
  const form = variantToForm(original);
  assert.equal(form.version_rule, 'atLeast');
  const saved = formToVariant({ ...form, name: 'renamed' }, [], original);
  assert.equal(saved.backend_version, '>=0.12.0');
  assert.deepEqual(saved.deployment, {
    run_command: 'vllm serve {{model_path}} --port {{port}}'
  });
});

test('editing a PD recipe preserves role-specific image_name and run_command', () => {
  const original = variant({
    name: 'pd-role-images',
    backend: 'vLLM',
    disaggregation: {
      mode: 'vllm-nixl',
      roles: [
        {
          name: 'prefill',
          gpu_count: 4,
          backend: 'vLLM',
          image_name: 'registry.example.com/vllm-prefill:custom',
          run_command: 'vllm serve {{model_path}} --prefill',
          backend_parameters: ['--tp=4'],
          env: {}
        },
        {
          name: 'decode',
          gpu_count: 4,
          backend_version: '0.12.0',
          backend_parameters: ['--tp=4'],
          env: {}
        }
      ]
    }
  });
  const form = variantToForm(original);
  const saved = formToVariant(form, [], original);
  const prefill = saved.disaggregation!.roles.find((r) => r.name === 'prefill');
  const decode = saved.disaggregation!.roles.find((r) => r.name === 'decode');
  assert.equal(prefill?.image_name, 'registry.example.com/vllm-prefill:custom');
  assert.equal(prefill?.run_command, 'vllm serve {{model_path}} --prefill');
  assert.equal(prefill?.backend_version, undefined);
  assert.equal(decode?.backend_version, '0.12.0');
});

test('saving a deployment without base preserves standalone run_command and matches omitted role warnings', () => {
  const versionWithCmd = {
    source: 'huggingface',
    huggingface_repo_id: 'org/Model',
    name: 'vllm-cmd',
    backend: 'vLLM',
    backend_version: '0.12.0',
    run_command: 'vllm serve {{model_path}} --port {{port}}'
  };
  const form = deploymentToForm(versionWithCmd, {});
  assert.equal(form.version_rule, 'exactly');
  assert.equal(form.run_command, 'vllm serve {{model_path}} --port {{port}}');
  const saved = formToVariant(form, []);
  assert.equal(saved.backend_version, '==0.12.0');
  assert.deepEqual(saved.deployment, {
    run_command: 'vllm serve {{model_path}} --port {{port}}'
  });

  // Engine role images/commands are saved, so they do not trigger the omitted warning;
  // CPU service roles (router / kv-conductor) still omit them and trigger the warning.
  assert.equal(
    hasOmittedRoleSettings({
      source: 'huggingface',
      name: 'pd-engine-img',
      backend: 'vLLM',
      disaggregation: { mode: 'vllm-nixl' },
      roles: [
        {
          name: 'prefill',
          image_name: 'registry.example.com/vllm:p1',
          run_command: 'vllm serve {{model_path}}'
        },
        { name: 'decode' }
      ]
    }),
    false
  );
  assert.equal(
    hasOmittedRoleSettings({
      source: 'huggingface',
      name: 'pd-conductor-img',
      backend: 'vLLM',
      disaggregation: { mode: 'vllm-ascend-mooncake' },
      roles: [
        { name: 'prefill' },
        { name: 'decode' },
        { name: 'kv-conductor', image_name: 'registry.example.com/cond:v1' }
      ]
    }),
    true
  );
});
