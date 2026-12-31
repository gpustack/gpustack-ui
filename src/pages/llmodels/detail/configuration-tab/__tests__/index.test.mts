import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, Fragment } from 'react';

const dom = new JSDOM('<!doctype html><div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

let modelData: any;
const savedPlan: any = null;
let plugin: any;

const passthrough = ({ children }: any) =>
  createElement(Fragment, null, children);

mock.module('@gpustack/core-ui', {
  namedExports: {
    CardWrapper: passthrough,
    CopyButton: ({ text }: any) =>
      createElement('button', { 'data-copy': text }, 'copy'),
    icons: { Permission: null },
    SectionTitle: ({ children, extra }: any) =>
      createElement('h4', null, children, extra),
    StatusDot: ({ statusValue }: any) =>
      createElement(
        'span',
        { 'data-status': statusValue?.status },
        statusValue?.text
      ),
    TextAttribute: ({ children }: any) =>
      createElement('span', { 'data-attr': 'true' }, children),
    ThemeTag: ({ children }: any) =>
      createElement('span', { 'data-tag': 'true' }, children)
  }
});

mock.module('@umijs/max', {
  namedExports: {
    Link: ({ to, children }: any) => createElement('a', { href: to }, children),
    useIntl: () => ({
      locale: 'en-US',
      formatMessage: ({ id }: { id: string }, values?: Record<string, any>) => {
        if (!values) return id;
        return Object.entries(values).reduce(
          (acc, [k, v]) => `${acc}:${k}=${v}`,
          id
        );
      }
    })
  }
});

const Typography = Object.assign(passthrough, {
  Text: ({ children }: any) => createElement('span', null, children),
  Paragraph: ({ children, 'aria-label': ariaLabel }: any) =>
    createElement('p', { 'aria-label': ariaLabel }, children),
  Title: ({ children }: any) => createElement('h3', null, children)
});

mock.module('antd-style', {
  namedExports: {
    createStyles: () => () => ({ styles: { pluginColumn: 'plugin-column' } })
  }
});

mock.module('antd', {
  namedExports: {
    Flex: ({ children, 'aria-label': ariaLabel }: any) =>
      createElement('div', { 'aria-label': ariaLabel }, children),
    Col: ({ children, xs, className }: any) =>
      createElement('div', { 'data-xs': xs, className }, children),
    Popover: ({ children, content }: any) =>
      createElement(Fragment, null, children, content),
    Row: passthrough,
    Typography,
    Button: ({ children, onClick, 'aria-label': ariaLabel }: any) =>
      createElement(
        'button',
        { type: 'button', onClick, 'aria-label': ariaLabel },
        children || ariaLabel
      ),
    Descriptions: ({ items }: any) =>
      createElement(
        'dl',
        null,
        items.map((item: any) =>
          createElement(
            'div',
            { key: item.key, 'data-item': item.key },
            createElement('dt', null, item.label),
            createElement('dd', null, item.children)
          )
        )
      )
  }
});

mock.module(new URL('../../../../../plugins/index.ts', import.meta.url).href, {
  namedExports: { getGPUStackPlugin: () => plugin }
});
mock.module(new URL('../../config/context.ts', import.meta.url).href, {
  namedExports: { useDetail: () => ({ model: { data: modelData } }) }
});
mock.module(
  new URL('../../components/deployment-cache-summary.tsx', import.meta.url)
    .href,
  {
    defaultExport: () => createElement('span', null, 'cache-summary')
  }
);
mock.module(
  new URL('../components/read-only-revisions.tsx', import.meta.url).href,
  {
    namedExports: {
      __esModule: true,
      default: () => null,
      ReadOnlyRevisionActions: () => null
    }
  }
);
mock.module(
  new URL('../hooks/use-read-only-revisions.ts', import.meta.url).href,
  {
    defaultExport: () => ({ savedPlan })
  }
);
mock.module(
  new URL('../../../components/pd/plan-artifacts.tsx', import.meta.url).href,
  {
    defaultExport: () => null
  }
);
mock.module(new URL('../../../config/index.ts', import.meta.url).href, {
  namedExports: {
    RoleOrder: ['encoder', 'prefill', 'decode', 'router', 'kv-conductor']
  }
});

const { createRoot } = await import('react-dom/client');
const { default: ConfigurationTab } = await import('../index');

test('renders all standard deployment fields, masks sensitive env with reveal toggle, and omits dead context_length', async () => {
  modelData = {
    id: 1,
    name: 'qwen3-prod',
    source: 'huggingface',
    huggingface_repo_id: 'Qwen/Qwen3-32B',
    backend: 'vLLM',
    backend_version: '0.8.5',
    image_name: 'custom.registry/vllm:0.8.5',
    run_command: 'vllm serve {{model_path}}',
    description: 'Production chat deployment',
    cluster_id: 2,
    replicas: 2,
    placement_strategy: 'binpack',
    restart_on_error: true,
    cpu_offloading: false,
    distributed_inference_across_workers: true,
    native_anthropic_api: true,
    access_policy: 'authed',
    gpu_selector: {
      gpu_ids: ['worker-1:cuda:0', 'worker-1:cuda:1'],
      gpus_per_replica: 1
    },
    worker_selector: { pool: 'gpu-a', zone: 'us-east' },
    lora_list: [{ lora_name: 'finance', lora_repo_name: 'org/finance-lora' }],
    extended_kv_cache: {
      enabled: true,
      mode: 'local',
      ram_ratio: 1.5,
      chunk_size: 256
    },
    speculative_config: {
      enabled: true,
      algorithm: 'eagle3',
      draft_model: 'org/qwen3-eagle3',
      num_draft_tokens: 4
    },
    scaling_schedule: {
      enabled: true,
      baseline_replicas: 1,
      rules: [
        {
          name: 'Work hours',
          start_cron: '0 9 * * *',
          duration_seconds: 9 * 3600,
          replicas: 3
        }
      ]
    },
    backend_parameters: ['--max-model-len=8192'],
    env: {
      VLLM_USE_V1: '1',
      HF_TOKEN: 'hf_top_secret_123'
    },
    updated_at: '2026-12-01T10:00:00Z'
  };

  const container = document.getElementById('root')!;
  const root = createRoot(container);
  try {
    await act(async () => {
      root.render(
        createElement(ConfigurationTab, {
          deploymentMetadata: {
            routes: [],
            clusterName: 'Prod Cluster',
            target: null,
            cacheServices: {},
            gpuTypeDisplayNames: {}
          }
        })
      );
    });

    const text = container.textContent || '';
    // Dead field removed
    assert.ok(!text.includes('modelMonitoring.contextLength'));
    assert.equal(container.querySelector('[data-item="context"]'), null);

    // Core + new model-level fields present
    assert.ok(text.includes('worker-1:cuda:0'));
    assert.ok(text.includes('worker-1:cuda:1'));
    assert.ok(text.includes('pool=gpu-a'));
    assert.ok(text.includes('zone=us-east'));
    assert.ok(text.includes('finance · org/finance-lora'));
    assert.ok(text.includes('Eagle3'));
    assert.ok(text.includes('org/qwen3-eagle3'));
    assert.ok(text.includes('Work hours'));
    assert.ok(text.includes('custom.registry/vllm:0.8.5'));
    assert.ok(text.includes('vllm serve {{model_path}}'));
    assert.ok(text.includes('Production chat deployment'));
    assert.ok(text.includes('resources.form.enablePartialOffload'));
    assert.ok(
      text.includes('resources.form.enableDistributedInferenceAcrossWorkers')
    );
    assert.ok(text.includes('models.form.nativeAnthropicApi'));
    assert.ok(text.includes('models.form.ramRatio: 1.5'));

    // Non-sensitive env visible, sensitive env masked by default
    assert.ok(text.includes('VLLM_USE_V1=1'));
    assert.ok(text.includes('HF_TOKEN=••••••••'));
    assert.ok(!text.includes('hf_top_secret_123'));

    // Click reveal button exposes sensitive value and toggles back
    const revealBtn = container.querySelector(
      'button[aria-label*="revealSecretValue"]'
    ) as HTMLButtonElement | null;
    assert.ok(revealBtn, 'expected reveal toggle button for HF_TOKEN');
    await act(async () => {
      revealBtn!.click();
    });
    assert.ok(
      (container.textContent || '').includes('HF_TOKEN=hf_top_secret_123')
    );

    // Block-level copy payload keeps sensitive values masked even after reveal,
    // while the revealed row exposes a dedicated copy button for that secret.
    const envCopyValues = Array.from(
      container.querySelectorAll(
        '[aria-label="models.form.env"] button[data-copy]'
      )
    ).map((el) => el.getAttribute('data-copy'));
    assert.ok(envCopyValues.includes('HF_TOKEN=••••••••\nVLLM_USE_V1=1'));
    assert.ok(envCopyValues.includes('hf_top_secret_123'));
    assert.ok(
      !envCopyValues.some(
        (v) => v?.includes('VLLM_USE_V1=1') && v?.includes('hf_top_secret_123')
      )
    );

    const hideBtn = container.querySelector(
      'button[aria-label*="hideSecretValue"]'
    ) as HTMLButtonElement | null;
    assert.ok(hideBtn, 'expected hide toggle button after reveal');
    await act(async () => {
      hideBtn!.click();
    });
    assert.ok(!(container.textContent || '').includes('hf_top_secret_123'));
    const hiddenCopyValues = Array.from(
      container.querySelectorAll(
        '[aria-label="models.form.env"] button[data-copy]'
      )
    ).map((el) => el.getAttribute('data-copy'));
    assert.deepEqual(hiddenCopyValues, ['HF_TOKEN=••••••••\nVLLM_USE_V1=1']);
  } finally {
    await act(async () => root.unmount());
  }
});

test('renders vGPU allocation display name and full PD per-role overrides without irrelevant non-PD rows', async () => {
  modelData = {
    id: 2,
    name: 'deepseek-pd',
    source: 'huggingface',
    huggingface_repo_id: 'deepseek-ai/DeepSeek-V3',
    backend: 'vLLM',
    backend_version: '0.8.5',
    cluster_id: 3,
    replicas: 1,
    placement_strategy: 'spread',
    restart_on_error: true,
    distributed_inference_across_workers: true,
    native_anthropic_api: false,
    access_policy: 'authed',
    disaggregation: {
      mode: 'vllm-nixl',
      topology: 'pd',
      features: ['kv_event_routing']
    },
    gather: { strategy: 'MustGather', layer: 'node' },
    env: { SHARED_FLAG: 'yes', API_KEY: 'hidden-secret' },
    roles: [
      {
        name: 'prefill',
        replicas: 2,
        gpu_selector: { gpu_ids: ['p-node:cuda:0'], gpus_per_replica: 1 },
        worker_selector: { role: 'prefill-pool' },
        speculative_config: {
          enabled: true,
          algorithm: 'mtp',
          num_draft_tokens: 1
        },
        extended_kv_cache: {
          enabled: true,
          mode: 'shared',
          cache_service_id: 7
        },
        env_mode: 'merge',
        env: { PREFILL_OPT: 'on' },
        backend_parameters: ['--kv-role=kv_producer']
      },
      {
        name: 'decode',
        replicas: 1,
        gpu_type_selector: {
          type: 'h100-pool',
          accelerator_sliced_memory_percentage: 50,
          accelerator_sliced_cores_percentage: 80
        },
        speculative_config: {
          enabled: true,
          algorithm: 'mtp',
          num_draft_tokens: 3
        },
        env_mode: 'replace',
        env: { DECODE_ONLY: '1' },
        backend_parameters: ['--kv-role=kv_consumer']
      },
      {
        name: 'router',
        replicas: 1,
        backend: 'vLLM Router',
        resources: { cpu: 4, memory: 8 * 1024 ** 3 },
        worker_selector: { 'worker-name': 'router-host-1' },
        backend_parameters: ['--policy=cache_aware']
      }
    ],
    updated_at: '2026-12-01T10:00:00Z'
  };

  const container = document.getElementById('root')!;
  const root = createRoot(container);
  try {
    await act(async () => {
      root.render(
        createElement(ConfigurationTab, {
          deploymentMetadata: {
            routes: [],
            clusterName: 'PD Cluster',
            target: null,
            cacheServices: {
              7: { name: 'Shared LMCache', provider: 'LMCache' }
            },
            gpuTypeDisplayNames: {
              'h100-pool': 'NVIDIA H100'
            }
          }
        })
      );
    });

    const text = container.textContent || '';
    // PD-specific group fields rendered; non-PD fields omitted
    assert.ok(text.includes('vllm-nixl · PD'));
    assert.ok(text.includes('models.form.pd.preview.kvEvents'));
    assert.ok(text.includes('models.form.gather.target.host'));
    assert.equal(container.querySelector('[data-item="placement"]'), null);
    assert.equal(
      container.querySelector('[data-item="scalingSchedule"]'),
      null
    );
    assert.equal(container.querySelector('[data-item="lora"]'), null);

    // Role overrides rendered
    assert.ok(text.includes('modelMonitoring.roleConfiguration'));
    assert.ok(text.includes('p-node:cuda:0'));
    assert.ok(text.includes('role=prefill-pool'));
    assert.ok(text.includes('Shared LMCache · LMCache'));
    assert.ok(text.includes('NVIDIA H100'));
    assert.ok(text.includes('models.table.vgpu.slice:memory=50:cores=80'));
    assert.ok(text.includes('MTP'));
    assert.ok(text.includes('PREFILL_OPT=on'));
    assert.ok(text.includes('SHARED_FLAG=yes'));
    assert.ok(text.includes('DECODE_ONLY=1'));
    assert.ok(text.includes('worker-name=router-host-1'));
    assert.ok(text.includes('models.form.roles.resources.cpu: 4'));
    assert.ok(text.includes('models.form.roles.resources.memory: 8'));

    // Secret masked across both model and merged role env
    assert.ok(!text.includes('hidden-secret'));
  } finally {
    await act(async () => root.unmount());
  }
});

test('EnvBlock does not mask empty secret values and re-masks when a revealed secret rotates', async () => {
  modelData = {
    id: 3,
    name: 'secret-rotation',
    source: 'huggingface',
    huggingface_repo_id: 'Qwen/Qwen3-8B',
    backend: 'vLLM',
    cluster_id: 1,
    replicas: 1,
    env: {
      EMPTY_TOKEN: '',
      API_KEY: 'secret-v1'
    },
    updated_at: '2026-12-01T10:00:00Z'
  };

  const container = document.getElementById('root')!;
  const root = createRoot(container);
  try {
    await act(async () => {
      root.render(createElement(ConfigurationTab));
    });
    const initialText = container.textContent || '';
    assert.ok(initialText.includes('EMPTY_TOKEN='));
    assert.ok(!initialText.includes('EMPTY_TOKEN=••••••••'));
    assert.ok(initialText.includes('API_KEY=••••••••'));
    assert.equal(
      container.querySelectorAll('button[aria-label*="revealSecretValue"]')
        .length,
      1
    );

    const revealBtn = container.querySelector(
      'button[aria-label*="revealSecretValue"]'
    ) as HTMLButtonElement;
    await act(async () => {
      revealBtn.click();
    });
    assert.ok((container.textContent || '').includes('API_KEY=secret-v1'));

    // Polling with identical secret keeps it revealed
    modelData = { ...modelData, env: { ...modelData.env } };
    await act(async () => {
      root.render(createElement(ConfigurationTab));
    });
    assert.ok((container.textContent || '').includes('API_KEY=secret-v1'));

    // Rotating the secret value re-masks it automatically
    modelData = {
      ...modelData,
      env: { EMPTY_TOKEN: '', API_KEY: 'secret-v2' }
    };
    await act(async () => {
      root.render(createElement(ConfigurationTab));
    });
    const rotatedText = container.textContent || '';
    assert.ok(!rotatedText.includes('secret-v2'));
    assert.ok(rotatedText.includes('API_KEY=••••••••'));
  } finally {
    await act(async () => root.unmount());
  }
});

test('a plugin can add a section and word the GPU allocation, which stays as it is without one', async () => {
  modelData = {
    id: 4,
    name: 'slots',
    source: 'huggingface',
    huggingface_repo_id: 'Qwen/Qwen3-8B',
    cluster_id: 1,
    replicas: 1
  };
  const container = document.getElementById('root')!;
  const root = createRoot(container);
  const allocation = () =>
    container.querySelector('[data-item="gpuAllocation"] dd')?.textContent;
  const render = (components?: Record<string, any>) => {
    plugin = components && { components };
    return act(async () => root.render(createElement(ConfigurationTab)));
  };
  try {
    await render();
    const plain = container.innerHTML;
    const automatic = allocation();
    assert.ok(automatic);
    assert.equal(container.querySelector('.plugin-column'), null);

    // A plugin that knows neither place changes nothing.
    await render({});
    assert.equal(container.innerHTML, plain);

    await render({
      DeploymentConfigurationSection: ({ context }: any) =>
        createElement('section', null, `section of ${context.record.name}`),
      DeploymentGPUAllocation: ({ context, fallback }: any) =>
        createElement(
          Fragment,
          null,
          `allocation of ${context.record.name}, `,
          fallback
        )
    });
    assert.equal(
      container.querySelector('.plugin-column[data-xs="24"] > section')
        ?.textContent,
      'section of slots'
    );
    assert.equal(allocation(), `allocation of slots, ${automatic}`);
  } finally {
    plugin = undefined;
    await act(async () => root.unmount());
  }
});
