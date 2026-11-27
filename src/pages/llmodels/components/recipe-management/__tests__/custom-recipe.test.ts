import assert from 'node:assert/strict';
import test from 'node:test';
import type { RecipeVariant } from '../../../config/recipes';
import {
  copyName,
  customRecipeName,
  customVariantIndex,
  deploymentToForm,
  formToVariant,
  gpuModel,
  parseVersionSpec,
  recordOf,
  variantToForm,
  versionSpec,
  withVariant,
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
      gpu_names: ['H200*'],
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
  for (const spec of ['>=0.30.0', '==0.33.0', null]) {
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
      gpu_names: ['H200*'],
      gpu_count: 2
    },
    backend_parameters: ['--max-num-seqs=64'],
    env: { A: '1' },
    disaggregation: null,
    features: ['tool_calling', 'spec_decoding'],
    default_features: ['tool_calling']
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

test("a catalog model's custom recipe is named by the checkpoint", () => {
  const catalog = { name: 'Qwen3-8B' } as any;
  const upstream = { name: 'moonshotai/Kimi-K2.6' } as any;
  assert.equal(customRecipeName(catalog, 'Qwen/Qwen3-8B'), 'Qwen/Qwen3-8B');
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
  const record = {
    id: 1,
    name: 'org/New-8B',
    recipe: {
      name: 'org/New-8B',
      title: 'New',
      variants: [{ name: 'mine:h200', repo_id: 'org/New-8B' }]
    }
  };
  const index = customVariantIndex([record]);
  assert.equal(recordOf(index, variant()), record);
  // The same name from elsewhere is not the UI's.
  assert.equal(
    recordOf(index, variant({ origin: { source: 'vllm-recipes' } })),
    undefined
  );
});

test('a copy takes a name the recipe does not have', () => {
  assert.equal(copyName('vllm:tp', ['vllm:tp']), 'vllm:tp-copy');
  assert.equal(
    copyName('vllm:tp', ['vllm:tp', 'vllm:tp-copy']),
    'vllm:tp-copy-2'
  );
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
  assert.equal(versionSpec(form.version_rule, form.version), '>=0.33.0');
  assert.deepEqual(
    [form.vendor, form.gpu_label, form.gpu_count],
    ['nvidia', 'H200', 2]
  );
  assert.equal(form.pd_enabled, false);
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
        { name: 'router' }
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
