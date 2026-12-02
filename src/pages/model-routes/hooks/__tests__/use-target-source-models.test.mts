import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

mock.module(new URL('../../../llmodels/apis/index.ts', import.meta.url).href, {
  namedExports: {
    queryModelsList: async () => ({
      items: [
        {
          id: 42,
          name: 'qwen3-8b',
          lora_list: [
            { lora_name: 'devops' },
            { lora_name: 'qwen3-8b:medical' }
          ]
        }
      ]
    })
  }
});
mock.module(
  new URL('../../../maas-provider/apis/index.ts', import.meta.url).href,
  {
    namedExports: {
      queryMaasProviders: async () => ({
        items: [
          { id: 7, name: 'External', models: [{ name: 'external-model' }] }
        ]
      })
    }
  }
);
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: { id: string }) => id })
  }
});

const dom = new JSDOM('<!doctype html><div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const { default: useTargetSourceModels } =
  await import('../use-target-source-models.tsx');

test('local LoRA target options submit and reopen with the qualified route name', async () => {
  let result!: ReturnType<typeof useTargetSourceModels>;
  const Harness = () => {
    result = useTargetSourceModels();
    return null;
  };
  const root = createRoot(dom.window.document.getElementById('root')!);
  try {
    await act(async () => root.render(createElement(Harness)));
    await act(async () => result.fetchSourceModels());

    const deployments = result.sourceModels.find(
      (group) => group.value === 'deployments'
    );
    assert.deepEqual(
      deployments?.children?.map(({ value, data }) => [
        value,
        data?.overridden_model_name
      ]),
      [
        [42, undefined],
        ['42_lora_qwen3-8b:devops', 'qwen3-8b:devops'],
        ['42_lora_qwen3-8b:medical', 'qwen3-8b:medical']
      ]
    );
    const external = result.sourceModels.find((group) => group.value === 7);
    assert.equal(
      external?.children?.[0].data?.overridden_model_name,
      'external-model'
    );
  } finally {
    await act(async () => root.unmount());
  }
});
