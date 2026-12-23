import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

const models = [
  {
    id: 179,
    replicas: 4,
    ready_replicas: 2,
    name: 'qwen3-8b',
    lora_list: [
      { lora_name: 'devops', lora_repo_name: 'AMaslovskyi/qwen-devops-lora' },
      {
        lora_name: 'qwen3-8b:medical',
        lora_repo_name: 'XinyuanWang/qwen3-8b-medical-lora'
      },
      { lora_name: '  ', lora_repo_name: '' }
    ]
  },
  {
    id: 180,
    name: 'llama3-8b',
    lora_list: [{ lora_name: 'devops', lora_repo_name: 'org/llama-devops' }]
  }
];

const providers = [
  {
    id: 7,
    name: 'openrouter',
    config: { type: 'openai' },
    models: [{ name: 'kimi/kimi-k3' }]
  }
];

const queryModelsList = mock.fn(async () => ({ items: models }));
const queryMaasProviders = mock.fn(async () => ({ items: providers }));

mock.module(new URL('../../../llmodels/apis/index.ts', import.meta.url).href, {
  namedExports: { queryModelsList }
});
mock.module(
  new URL('../../../maas-provider/apis/index.ts', import.meta.url).href,
  { namedExports: { queryMaasProviders } }
);
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: { id: string }) => id })
  }
});

const dom = new JSDOM('<!doctype html><div id="root"></div>', {
  url: 'http://localhost/'
});
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const { default: useTargetSourceModels, formatLoraRouteName } =
  await import('../use-target-source-models.tsx');

let result: ReturnType<typeof useTargetSourceModels>;
const Harness = () => {
  result = useTargetSourceModels();
  return null;
};

test('formatLoraRouteName builds canonical <base>:<lora> idempotently', () => {
  assert.equal(formatLoraRouteName('qwen3-8b', 'devops'), 'qwen3-8b:devops');
  assert.equal(
    formatLoraRouteName('qwen3-8b', 'qwen3-8b:devops'),
    'qwen3-8b:devops'
  );
  assert.equal(
    formatLoraRouteName('qwen3-8b', '  devops  '),
    'qwen3-8b:devops'
  );
  assert.equal(formatLoraRouteName('qwen3', 'qwen3-v2'), 'qwen3:qwen3-v2');
  assert.equal(formatLoraRouteName('', 'devops'), 'devops');
  assert.equal(formatLoraRouteName('qwen3-8b', '   '), '');
});

test('prefixes stripped LoRA names with base model name and leaves provider targets untouched', async () => {
  const root = createRoot(dom.window.document.getElementById('root')!);
  try {
    await act(async () => {
      root.render(createElement(Harness));
    });
    await act(async () => {
      await result.fetchSourceModels();
    });

    const deployments = result.sourceModels.find(
      (group) => group.value === 'deployments'
    );
    assert.ok(deployments, 'deployments group is populated');
    assert.deepEqual(
      deployments.children?.map((child) => ({
        label: child.label,
        value: child.value,
        data: child.data,
        isLora: (child as any).isLora
      })),
      [
        {
          label: 'qwen3-8b',
          value: 179,
          data: { model_id: 179, parentId: 'deployments' },
          isLora: undefined
        },
        {
          label: 'qwen3-8b:devops',
          value: '179_lora_qwen3-8b:devops',
          data: {
            model_id: 179,
            parentId: 'deployments',
            overridden_model_name: 'qwen3-8b:devops'
          },
          isLora: true
        },
        {
          label: 'qwen3-8b:medical',
          value: '179_lora_qwen3-8b:medical',
          data: {
            model_id: 179,
            parentId: 'deployments',
            overridden_model_name: 'qwen3-8b:medical'
          },
          isLora: true
        },
        {
          label: 'llama3-8b',
          value: 180,
          data: { model_id: 180, parentId: 'deployments' },
          isLora: undefined
        },
        {
          label: 'llama3-8b:devops',
          value: '180_lora_llama3-8b:devops',
          data: {
            model_id: 180,
            parentId: 'deployments',
            overridden_model_name: 'llama3-8b:devops'
          },
          isLora: true
        }
      ]
    );

    assert.deepEqual(
      deployments.children?.map((child) => child.replicaCounts),
      [
        { ready: 2, total: 4 },
        { ready: 2, total: 4 },
        { ready: 2, total: 4 },
        null,
        null
      ]
    );

    // Edit-mode re-hydration builds `${model_id}_lora_${overridden_model_name}`.
    const editHydratedValue = '179_lora_qwen3-8b:devops';
    assert.ok(
      deployments.children?.some((child) => child.value === editHydratedValue),
      'cascader option value matches edit-mode target re-hydration key'
    );

    const providerGroup = result.sourceModels.find(
      (group) => group.value === 7
    );
    assert.ok(providerGroup, 'external provider group is populated');
    assert.deepEqual(providerGroup.children, [
      {
        label: 'kimi/kimi-k3',
        value: 'kimi/kimi-k3',
        data: {
          overridden_model_name: 'kimi/kimi-k3',
          provider_id: 7,
          parentId: 7
        },
        source: 'providerModel'
      }
    ]);
  } finally {
    await act(async () => root.unmount());
  }
});
