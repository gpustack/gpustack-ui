import assert from 'node:assert/strict';
import test from 'node:test';
import {
  RecipeFeature,
  RecipeFit,
  RecipeRenderResult,
  RecipeVariant,
  applyAdvanced,
  capabilityLabel,
  defaultFeatureChoices,
  deploymentTitles,
  fitNotices,
  previewVariant,
  recipeRows,
  renderNotices,
  resolveSelection,
  rolePreviews,
  strategyOptions,
  titleHead,
  titleTail,
  variantFacts,
  variantKeys,
  variantTitle,
  verificationLabel,
  withAdvanced
} from '../recipes';

const feature = (
  name: string,
  overrides: Partial<RecipeFeature> = {}
): RecipeFeature => ({
  name,
  backend: 'vLLM',
  description: '',
  default: true,
  args: [],
  env: {},
  modes: [],
  default_mode: null,
  requires_hf_access: false,
  ...overrides
});

const variant = (overrides: Partial<RecipeVariant> = {}) =>
  ({
    name: 'vllm:default:h200:single_node_tp',
    backend: 'vLLM',
    features: ['tool_calling', 'spec_decoding'],
    default_features: ['tool_calling'],
    default_modes: {},
    ...overrides
  }) as RecipeVariant;

test('a variant starts with the features its upstream command carried', () => {
  const choices = defaultFeatureChoices(variant(), [
    feature('tool_calling'),
    feature('spec_decoding', { default: false })
  ]);

  assert.deepEqual(choices, {
    tool_calling: { enabled: true, mode: null },
    spec_decoding: { enabled: false, mode: null }
  });
});

test('a moded feature starts in the mode upstream ran it in', () => {
  const spec = feature('spec_decoding', {
    default_mode: 'mtp',
    modes: [
      { name: 'mtp', label: 'MTP', description: '', args: [], env: {} },
      { name: 'eagle3', label: 'EAGLE3', description: '', args: [], env: {} }
    ]
  });

  assert.equal(
    defaultFeatureChoices(
      variant({
        default_features: ['spec_decoding'],
        default_modes: { spec_decoding: 'eagle3' }
      }),
      [spec]
    ).spec_decoding.mode,
    'eagle3'
  );
  assert.equal(
    defaultFeatureChoices(variant(), [spec]).spec_decoding.mode,
    'mtp'
  );
});

test("another backend's features and ones the variant lacks are not offered", () => {
  const choices = defaultFeatureChoices(variant(), [
    feature('tool_calling', { backend: 'SGLang' }),
    feature('text_only')
  ]);

  assert.deepEqual(choices, {});
});

test('an upstream variant is described by its card, count and strategy', () => {
  const facts = variantFacts(
    variant({
      quantization: 'fp8',
      mode: 'default',
      hardware: {
        id: 'h200',
        label: 'H200',
        vendor: 'nvidia',
        gpu_names: ['H200*'],
        gpu_count: 8
      },
      strategy_label: 'Single-Node TP'
    })
  );

  assert.deepEqual(facts, {
    quantization: 'FP8',
    mode: null,
    hardware: { label: 'H200', count: 8, workers: 1 },
    filters: null,
    strategy: 'Single-Node TP'
  });
  assert.deepEqual(
    variantFacts(
      variant({
        hardware: {
          id: 'h200',
          label: 'H200',
          vendor: 'nvidia',
          gpu_names: ['H200*'],
          gpu_count: 8,
          worker_count: 2
        }
      })
    ).hardware,
    { label: 'H200', count: 8, workers: 2 }
  );
});

test('a catalog variant is described by its mode and GPU filters', () => {
  const facts = variantFacts(
    variant({
      quantization: 'BF16',
      mode: 'throughput',
      hardware: null,
      gpu_filters: { vendor: ['nvidia'], compute_capability: '>=9.0' }
    })
  );

  assert.deepEqual(facts, {
    quantization: 'BF16',
    mode: 'throughput',
    hardware: null,
    filters: 'NVIDIA Hopper+',
    strategy: null
  });
  assert.equal(variantFacts(variant({ mode: 'standard' })).filters, null);
});

const H200 = {
  id: 'h200',
  label: 'H200',
  vendor: 'nvidia',
  gpu_names: ['H200*'],
  gpu_count: 8
};
const B200 = { ...H200, id: 'b200', label: 'B200', gpu_names: ['B200*'] };

const upstream = (
  hardware: typeof H200,
  repo: string,
  strategy: string
): RecipeVariant =>
  variant({
    name: `vllm:${repo}:${hardware.id}:${strategy}`,
    repo_id: repo,
    hardware,
    strategy,
    features: [],
    default_features: []
  });

// In evaluation order: best fit first.
const VARIANTS = [
  upstream(H200, 'org/m', 'tp'),
  upstream(H200, 'org/m', 'dep'),
  upstream(B200, 'org/m-fp4', 'tp'),
  upstream(B200, 'org/m', 'tp')
];
const FITS: Record<string, RecipeFit> = {
  [VARIANTS[0].name]: 'matched',
  [VARIANTS[1].name]: 'incompatible',
  [VARIANTS[2].name]: 'compatible',
  [VARIANTS[3].name]: 'compatible'
};

test('a row offers only what the rows above it leave a configuration for', () => {
  const rows = recipeRows(VARIANTS, FITS, {
    hardware: 'h200',
    checkpoint: 'org/m'
  });

  assert.deepEqual(
    rows.hardware.map((o) => [o.key, o.fit]),
    [
      ['h200', 'matched'],
      ['b200', 'compatible']
    ]
  );
  // FP4 was written for B200 only.
  assert.deepEqual(
    rows.checkpoint.map((o) => o.key),
    ['org/m']
  );
  assert.deepEqual(
    rows.strategy.map((o) => [o.key, o.fit]),
    [
      ['tp', 'matched'],
      ['dep', 'incompatible']
    ]
  );
});

test('options only catalog specs have come after the upstream ones', () => {
  const spec = variant({
    name: 'catalog',
    repo_id: 'org/m',
    hardware: null,
    mode: 'standard',
    gpu_filters: { vendor: ['nvidia'], compute_capability: '>=9.0' },
    features: [],
    default_features: []
  });
  // The spec fits best, so evaluation order puts it first.
  const rows = recipeRows(
    [spec, ...VARIANTS],
    { ...FITS, catalog: 'matched' },
    {
      hardware: 'h200'
    }
  );

  assert.deepEqual(
    rows.hardware.map((o) => o.variant.name),
    [VARIANTS[0].name, VARIANTS[2].name, 'catalog']
  );
});

test('a selection keeps each choice the rows above still allow', () => {
  // Moving to B200 keeps TP, which B200 also has for the same checkpoint.
  assert.equal(
    resolveSelection(VARIANTS, {
      hardware: 'b200',
      checkpoint: 'org/m',
      strategy: 'tp'
    }).variant,
    VARIANTS[3]
  );
  // DEP was written for H200 only, so B200 takes its best strategy instead.
  const { keys, variant: chosen } = resolveSelection(VARIANTS, {
    hardware: 'b200',
    checkpoint: 'org/m',
    strategy: 'dep'
  });
  assert.equal(keys.strategy, 'tp');
  assert.equal(chosen, VARIANTS[3]);
});

test('the preview adds the enabled features in their mode', () => {
  const draft = feature('spec_decoding', {
    args: ['--a'],
    env: { A: '1' },
    default_mode: 'mtp',
    modes: [
      { name: 'mtp', label: '', description: '', args: ['--m'], env: {} },
      { name: 'e3', label: '', description: '', args: ['--e'], env: {} }
    ]
  });
  const preview = previewVariant(
    variant({ backend_parameters: ['--tp=8'], env: { B: '2' } }),
    [draft, feature('tool_calling', { args: ['--t'] })],
    {
      spec_decoding: { enabled: true, mode: 'e3' },
      tool_calling: { enabled: false }
    }
  );

  assert.deepEqual(preview, {
    args: ['--tp=8', '--a', '--e'],
    env: { B: '2', A: '1' }
  });
});

test('an advanced flag replaces the value the configuration had', () => {
  assert.deepEqual(
    withAdvanced(['--max-num-seqs=64', '--tp=8'], 'vLLM', ['--max-num-seqs']),
    ['--tp=8', '--max-num-seqs=256']
  );
  assert.deepEqual(withAdvanced(['--tp=8'], 'SGLang', ['--max-num-seqs']), [
    '--tp=8'
  ]);
});

test('a compute capability range reads as the architectures it admits', () => {
  assert.equal(capabilityLabel('>=9.0,<11.0'), 'Hopper ~ Blackwell');
  assert.equal(capabilityLabel('>=9.0,<10.0'), 'Hopper');
  assert.equal(capabilityLabel('>=8.9'), 'Ada+');
  assert.equal(capabilityLabel('<9.0'), '≤ Ada');
  assert.equal(capabilityLabel(null), null);
});

test('a rendered configuration says what the cluster does not give it', () => {
  assert.deepEqual(
    renderNotices({ backend: 'vLLM', missing_version: '>=0.34.0' }),
    [
      {
        id: 'models.recipe.needsVersion',
        values: { backend: 'vLLM', version: '>=0.34.0' }
      }
    ]
  );
  assert.deepEqual(renderNotices({ backend: 'vLLM' }), []);
  assert.deepEqual(
    renderNotices({
      backend: 'vLLM',
      required_vram_gb: 1786,
      available_vram_gb: 1128
    }),
    [
      {
        id: 'models.recipe.needsMemory',
        values: { required: 1786, available: 1128, workers: 1 }
      }
    ]
  );
  // A configuration spanning workers is sized against as many of them.
  assert.deepEqual(
    renderNotices(
      { backend: 'vLLM', required_vram_gb: 4096, available_vram_gb: 2257 },
      2
    ),
    [
      {
        id: 'models.recipe.needsMemoryWorkers',
        values: { required: 4096, available: 2257, workers: 2 }
      }
    ]
  );
  assert.deepEqual(
    renderNotices({
      backend: 'vLLM',
      required_workers: 2,
      available_workers: 1
    }),
    [
      {
        id: 'models.recipe.needsWorkers',
        values: { required: 2, available: 1, gpus: undefined }
      }
    ]
  );
  // Written for a card count, it says how many it takes on each worker.
  assert.deepEqual(
    renderNotices({
      backend: 'vLLM',
      required_workers: 1,
      available_workers: 0,
      gpus_per_worker: 8
    }),
    [
      {
        id: 'models.recipe.needsGpusOnWorker',
        values: { required: 1, available: 0, gpus: 8 }
      }
    ]
  );
  assert.deepEqual(
    renderNotices({
      backend: 'vLLM',
      required_workers: 2,
      available_workers: 1,
      gpus_per_worker: 8
    })[0].id,
    'models.recipe.needsGpusOnWorkers'
  );
  assert.deepEqual(
    renderNotices({ backend: 'SGLang', missing_modelscope: ['org/Draft'] }),
    [{ id: 'models.recipe.needsModelScope', values: { repos: 'org/Draft' } }]
  );
  // Lacking the vendor's cards, the version they would run is beside the point.
  assert.deepEqual(
    renderNotices({
      backend: 'vLLM',
      missing_vendors: ['amd'],
      missing_version: '>=0.33.0'
    }),
    [{ id: 'models.recipe.needsVendor', values: { vendor: 'AMD' } }]
  );
});

test('VRAM notices count only the GPUs used on each worker', () => {
  const fit = {
    backend: 'vLLM',
    required_vram_gb: 614,
    available_vram_gb: 282,
    gpus_per_worker: 2
  };
  assert.deepEqual(renderNotices(fit), [
    {
      id: 'models.recipe.needsMemoryForGpus',
      values: { required: 614, available: 282, workers: 1, gpus: 2 }
    }
  ]);
  assert.deepEqual(
    renderNotices(
      { ...fit, required_vram_gb: 1228, available_vram_gb: 564 },
      2
    ),
    [
      {
        id: 'models.recipe.needsMemoryForGpusOnWorkers',
        values: { required: 1228, available: 564, workers: 2, gpus: 2 }
      }
    ]
  );
});

test('a deployable variant off its declared hardware says what it was written for', () => {
  const gb200 = variant({
    hardware: {
      id: 'gb200',
      label: 'GB200',
      vendor: 'nvidia',
      gpu_count: 1
    } as RecipeVariant['hardware']
  });
  assert.deepEqual(fitNotices(gb200, 'compatible'), [
    { id: 'models.recipe.offHardware', values: { hardware: 'GB200 × 1' } }
  ]);
  assert.deepEqual(
    fitNotices(
      variant({
        hardware: {
          id: 'h200',
          label: 'H200',
          vendor: 'nvidia',
          gpu_count: 8,
          worker_count: 2
        } as RecipeVariant['hardware']
      }),
      'compatible'
    ),
    [
      {
        id: 'models.recipe.offHardwareWorkers',
        values: { hardware: 'H200 × 8', workers: 2 }
      }
    ]
  );
  assert.deepEqual(fitNotices(gb200, 'matched'), []);
  assert.deepEqual(fitNotices(gb200, 'incompatible'), []);
  assert.deepEqual(
    fitNotices(
      variant({
        hardware: null,
        gpu_filters: { vendor: ['nvidia'], compute_capability: '>=9.0,<10.0' }
      } as Partial<RecipeVariant>),
      'compatible'
    ),
    [{ id: 'models.recipe.offHardware', values: { hardware: 'NVIDIA Hopper' } }]
  );
});

test('advanced flags reach each role of a disaggregated configuration', () => {
  const rendered = {
    backend: 'vLLM',
    backend_parameters: ['--tp=8'],
    fields: {
      roles: [
        { name: 'prefill', backend_parameters: ['--tp=8', '--max-num-seqs=8'] },
        { name: 'router', replicas: 1 }
      ]
    }
  } as unknown as RecipeRenderResult;

  const tuned = applyAdvanced(rendered, ['--max-num-seqs']);

  assert.deepEqual(tuned.backend_parameters, ['--tp=8', '--max-num-seqs=256']);
  assert.deepEqual(tuned.fields.roles[0].backend_parameters, [
    '--tp=8',
    '--max-num-seqs=256'
  ]);
  // The router runs no engine parameters to tune.
  assert.deepEqual(tuned.fields.roles[1], { name: 'router', replicas: 1 });
});

test('each role of a disaggregated variant is previewed whole', () => {
  const pd = variant({
    disaggregation: {
      mode: 'vllm-nixl',
      roles: [
        {
          name: 'prefill',
          gpu_count: 8,
          backend_parameters: ['--max-num-batched-tokens=16384'],
          env: {}
        },
        {
          name: 'decode',
          gpu_count: 8,
          backend_parameters: ['--max-num-seqs=64'],
          env: { NCCL_NVLS_ENABLE: '1' }
        },
        {
          name: 'router',
          backend_parameters: ['--policy cache_aware'],
          env: { RUST_LOG: 'info' }
        }
      ]
    }
  });

  const roles = rolePreviews(
    pd,
    { args: ['--dp=8', '--tool-call-parser=new'], env: { A: '1' } },
    ['--max-num-seqs']
  );

  assert.deepEqual(roles[0], {
    name: 'prefill',
    env: { A: '1' },
    args: [
      '--dp=8',
      '--tool-call-parser=new',
      '--max-num-batched-tokens=16384',
      '--max-num-seqs=256'
    ]
  });
  // The Advanced flag replaces the role's own value.
  assert.deepEqual(roles[1].args, [
    '--dp=8',
    '--tool-call-parser=new',
    '--max-num-seqs=256'
  ]);
  assert.deepEqual(roles[1].env, { A: '1', NCCL_NVLS_ENABLE: '1' });
  // The router is a proxy: its own alone, none of the model's.
  assert.deepEqual(roles[2], {
    name: 'router',
    env: { RUST_LOG: 'info' },
    args: ['--policy cache_aware']
  });
});

// Messages as their ids' last part, so a title shows which were looked up.
const format = (
  { id }: { id: string },
  values?: Record<string, any>
): string =>
  id === 'models.recipe.title.nodes'
    ? `×${values?.count} nodes`
    : id.split('.').pop() || id;

test('builder translates GPUStack parallelism and keeps upstream labels', () => {
  const option = (strategy: string, short?: string) => ({
    key: strategy,
    variant: variant({
      hardware: H200,
      origin: { source: 'gpustack-recipes' },
      strategy,
      strategy_label: 'Server label',
      strategy_short: short
    })
  });
  const options = [
    option('single_gpu'),
    option('multi_stage'),
    option('single_node_tp', 'TP=4'),
    option('single_node_tp_ep', 'TP=2, EP'),
    option('single_node_unknown'),
    {
      key: 'upstream',
      variant: variant({ hardware: H200, strategy_label: 'Upstream' })
    },
    { key: 'catalog', variant: variant({ mode: 'throughput' }) }
  ];
  assert.deepEqual(
    strategyOptions(options, format).map((o) => o.label),
    [
      'single',
      'multiStage',
      'tensor (TP=4)',
      'tensor + expert (TP=2, EP)',
      'Server label',
      'Upstream',
      'throughput'
    ]
  );
});

test('builder hides a lone unlabeled strategy and keeps multiple choices selectable', () => {
  const options = ['gpustack:vllm:org/model:m890', 'other:internal:id'].map(
    (name) => ({
      key: name,
      variant: variant({ name, hardware: H200 })
    })
  );
  assert.deepEqual(strategyOptions(options.slice(0, 1), format), []);
  assert.deepEqual(
    strategyOptions(options, format).map((o) => [o.key, o.label]),
    [
      [options[0].key, 'title 1'],
      [options[1].key, 'title 2']
    ]
  );
});

test.describe('a configuration is titled in the viewer language', () => {
  const cases: [string, Partial<RecipeVariant>, string][] = [
    [
      'checkpoint, hardware, mode and strategy',
      {
        repo_id: 'deepseek-ai/DeepSeek-R1',
        hardware: H200,
        mode: 'throughput',
        strategy_short: 'DEP',
        origin: { source: 'vllm-recipes' }
      },
      'DeepSeek-R1 · H200×8 · vLLM · throughput · DEP'
    ],
    [
      'the nodes a multi-node one spans',
      {
        repo_id: 'deepseek-ai/DeepSeek-R1',
        hardware: { ...H200, worker_count: 2 },
        mode: 'throughput',
        strategy_short: 'TP+PP',
        origin: { source: 'vllm-recipes' }
      },
      'DeepSeek-R1 · H200×8×2 nodes · vLLM · throughput · TP+PP'
    ],
    [
      'the publisher, when another checkpoint goes by its name',
      {
        repo_id: 'RedHatAI/Kimi-K2.6-NVFP4',
        hardware: H200,
        mode: 'balanced',
        strategy_short: 'TEP',
        title_publisher: 'RedHatAI',
        origin: { source: 'vllm-recipes' }
      },
      'Kimi-K2.6-NVFP4 (RedHatAI) · H200×8 · vLLM · balanced · TEP'
    ],
    [
      'what else tells it apart from one named alike',
      {
        repo_id: 'Eco-Tech/MiniMax-M3-w8a8',
        hardware: H200,
        mode: 'latency',
        strategy_short: 'TP',
        title_qualifier: 'W8A8 1M (Ascend A3)',
        origin: { source: 'vllm-recipes' }
      },
      'MiniMax-M3-w8a8 · H200×8 · vLLM · latency · TP · W8A8 1M (Ascend A3)'
    ],
    [
      "a catalog spec's GPU filters",
      {
        repo_id: 'Qwen/Qwen3-8B',
        gpu_filters: { vendor: ['nvidia'], compute_capability: '>=9.0' },
        mode: 'standard',
        origin: { source: 'gpustack-catalog' }
      },
      'Qwen3-8B · NVIDIA Hopper+ · vLLM · baseline'
    ],
    [
      'any hardware, where it names none',
      {
        repo_id: 'Qwen/Qwen3-8B',
        mode: 'standard',
        origin: { source: 'gpustack-catalog' }
      },
      'Qwen3-8B · anyHardware · vLLM · baseline'
    ],
    [
      'the name one of your own is given, in place of its tuning',
      {
        name: 'Long context',
        repo_id: 'org/Model',
        hardware: H200,
        mode: 'latency',
        origin: { source: 'custom' }
      },
      'Model · H200×8 · vLLM · Long context'
    ],
    [
      'any model, for one of your own that names none',
      { name: 'qwen-tuned', repo_id: '', origin: { source: 'custom' } },
      'anyModel · anyHardware · vLLM · qwen-tuned'
    ]
  ];
  for (const [name, overrides, expected] of cases) {
    test(name, () => {
      assert.equal(variantTitle(variant(overrides), format), expected);
    });
  }
});

test('deployment choices keep the workload separate from long model names', () => {
  const base = {
    repo_id: 'deepseek-ai/DeepSeek-V4.1-Flash-1017',
    hardware: H200
  };
  const choices = deploymentTitles(
    [
      variant({ ...base, mode: 'throughput', strategy_short: 'DEP' }),
      variant({ ...base, mode: 'balanced', strategy_short: 'TEP' }),
      variant({ ...base, mode: 'latency', strategy_short: 'TP' }),
      variant({ ...base, mode: 'production', strategy_short: 'PD' }),
      variant({ ...base, mode: 'standard' })
    ],
    ({ id }) => id
  );
  for (const [i, mode] of [
    'throughput',
    'balanced',
    'latency',
    'production',
    'standard'
  ].entries()) {
    const choice = choices[i];
    assert.equal(choice.checkpoint, 'DeepSeek-V4.1-Flash-1017');
    assert.equal(choice.detail, 'H200×8 · vLLM');
    assert.equal(choice.tips, `models.recipe.orientation.${mode}.tips`);
    assert.equal(
      choice.label,
      `DeepSeek-V4.1-Flash-1017 · H200×8 · vLLM · ${choice.mode}`
    );
  }
});

test('only indistinguishable deployment choices are numbered and explain their strategy', () => {
  const base = { repo_id: 'org/Model', hardware: H200, mode: 'throughput' };
  const [first, second, qualified, custom] = deploymentTitles(
    [
      variant({
        ...base,
        strategy_short: 'DEP',
        strategy_label: 'Data + Expert Parallel'
      }),
      variant({
        ...base,
        strategy_short: 'DPA+TP',
        strategy_label: 'DP Attention + Tensor Parallel'
      }),
      variant({ ...base, title_qualifier: 'W8A8' }),
      variant({ ...base, name: 'Long context', origin: { source: 'custom' } })
    ],
    format
  );
  assert.equal(first.mode, 'throughput (1)');
  assert.equal(second.mode, 'throughput (2)');
  assert.match(first.tips, /Data \+ Expert Parallel/);
  assert.match(second.tips, /DP Attention \+ Tensor Parallel/);
  assert.equal(qualified.label, 'Model · H200×8 · vLLM · W8A8 · throughput');
  assert.equal(custom.label, 'Model · H200×8 · vLLM · Long context');
  assert.equal(custom.tips, '');
});

test('a name of your own is the tail after what the form chooses', () => {
  const mine = variant({
    name: 'qwen-tuned',
    repo_id: 'Qwen/Qwen3-8B',
    hardware: H200,
    mode: 'latency',
    origin: { source: 'custom' }
  });
  assert.deepEqual(titleHead(mine, format), ['Qwen3-8B', 'H200×8', 'vLLM']);
  assert.deepEqual(titleTail(mine, format), ['qwen-tuned']);
});

test.describe('a verification mark names who gave it', () => {
  const label = ({ id }: { id: string }, values?: Record<string, any>) =>
    values ? `${id}:${values.upstream}` : id;
  const cases: [string, RecipeVariant['verification'], string, string][] = [
    [
      'the upstream project',
      'upstream-verified',
      'vllm-recipes',
      'models.recipe.verification.upstream-verified.by:vLLM'
    ],
    [
      'the omni recipes as vLLM-Omni',
      'upstream-provided',
      'vllm-omni',
      'models.recipe.verification.upstream-provided.by:vLLM-Omni'
    ],
    [
      'the SGLang cookbook as SGLang',
      'upstream-supported',
      'sgl-cookbook',
      'models.recipe.verification.upstream-supported.by:SGLang'
    ],
    [
      'the Hygon cookbook as Hygon',
      'upstream-verified',
      'hygon-cookbook',
      'models.recipe.verification.upstream-verified.by:Hygon'
    ],
    [
      'an upstream not known by name as upstream',
      'upstream-verified',
      'my-team',
      'models.recipe.verification.upstream-verified'
    ],
    [
      'GPUStack as the provider of a maintained configuration',
      'upstream-provided',
      'gpustack-recipes',
      'models.recipe.verification.upstream-provided.by:GPUStack'
    ],
    [
      'GPUStack for its own',
      'gpustack-verified',
      'gpustack-catalog',
      'models.recipe.verification.gpustack-verified'
    ]
  ];
  for (const [name, verification, source, expected] of cases) {
    test(name, () => {
      assert.equal(
        verificationLabel({ verification, origin: { source } }, label),
        expected
      );
    });
  }
});

test('variants sharing every builder dimension round-trip by name', () => {
  const options = ['bf16', 'fp8', 'int8'].map((name) =>
    variant({
      name,
      quantization: name,
      backend_parameters: [`--quantization=${name}`]
    })
  );
  for (const option of options) {
    const selection = resolveSelection(options, variantKeys(option));
    assert.equal(selection.variant, option);
    assert.equal(selection.candidates.length, 3);
  }
});

test('advanced tuning replaces whole arguments and never tunes a router', () => {
  const flag = '--max-num-seqs';
  for (const params of [[flag, '10'], [flag + ' 10'], [flag + '=10']]) {
    assert.deepEqual(withAdvanced([...params, '--tp', '10'], 'vLLM', [flag]), [
      '--tp',
      '10',
      flag + '=256'
    ]);
  }
  for (const backend_parameters of [[], ['--port=3000']]) {
    const roles = [{ name: 'router', backend_parameters }];
    const rendered = {
      backend: 'vLLM',
      backend_parameters: [],
      fields: { roles }
    } as unknown as RecipeRenderResult;
    assert.deepEqual(applyAdvanced(rendered, [flag]).fields.roles, roles);
  }
});

test('preview preserves argument tokens repeated across features and roles', () => {
  const pd = variant({
    backend_parameters: ['--tp', '2'],
    env: {},
    disaggregation: {
      mode: 'vllm-nixl',
      roles: [{ name: 'prefill', backend_parameters: ['--dp', '2'], env: {} }]
    }
  });
  const preview = previewVariant(
    pd,
    [feature('tool_calling', { args: ['--pp', '2'] })],
    { tool_calling: { enabled: true, mode: null } }
  );
  assert.deepEqual(rolePreviews(pd, preview, [])[0].args, [
    '--tp',
    '2',
    '--pp',
    '2',
    '--dp',
    '2'
  ]);
});

test('unmapped vendor and precise capability bounds remain visible', () => {
  assert.equal(
    variantFacts(
      variant({ hardware: null, gpu_filters: { vendor: ['newvendor'] } })
    ).filters,
    'newvendor'
  );
  assert.equal(capabilityLabel('>8.0'), 'CC >8.0');
  assert.equal(capabilityLabel('>=6.0,<9.0'), 'CC >=6.0,<9.0');
});

test('EPD preview and advanced tuning isolate encoder and CPU services', () => {
  const roles = ['encoder', 'prefill', 'decode', 'router', 'kv-conductor'].map(
    (name) => ({
      name,
      backend_parameters: ['--own'],
      env: { OWN: name }
    })
  );
  const flag = '--max-num-seqs';
  const preview = rolePreviews(
    variant({
      backend: 'vLLM',
      disaggregation: { mode: 'vllm-nixl', topology: 'epd', roles }
    }),
    {
      args: [
        '--seed=2',
        '--speculative-config',
        '{"method":"mtp"}',
        '--speculative_num_steps=3'
      ],
      env: { SHARED: '1' }
    },
    [flag]
  );
  assert.deepEqual(preview[0].args, ['--seed=2', '--own']);
  assert.deepEqual(preview[0].env, { SHARED: '1', OWN: 'encoder' });
  const tuned = applyAdvanced(
    {
      backend: 'vLLM',
      backend_parameters: [],
      fields: { roles }
    } as unknown as RecipeRenderResult,
    [flag]
  );
  for (const [i, role] of roles.entries()) {
    const engine = ['prefill', 'decode'].includes(role.name);
    assert.equal(preview[i].args.includes('--max-num-seqs=256'), engine);
    assert.equal(
      tuned.fields.roles[i].backend_parameters.includes('--max-num-seqs=256'),
      engine
    );
    if (i >= 3) assert.deepEqual(preview[i].env, role.env);
  }
});
