import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { act, createElement } from 'react';

let search = '';

mock.module('@umijs/max', {
  namedExports: {
    useSearchParams: () => [new URLSearchParams(search)]
  }
});

mock.module('ahooks', {
  namedExports: {
    useMemoizedFn: (fn: (...args: any[]) => any) => fn
  }
});

async function withInitLLmHook(
  initialModels: Global.BaseOption<string>[],
  run: (ctx: {
    getCurrent: () => any;
    rerender: (models: Global.BaseOption<string>[]) => Promise<void>;
    getFormValues: () => Record<string, any>;
  }) => Promise<void>
) {
  const dom = new JSDOM('<!doctype html><div id="root"></div>');
  const keys = ['window', 'document', 'navigator', 'IS_REACT_ACT_ENVIRONMENT'];
  const descriptors = keys.map((key) =>
    Object.getOwnPropertyDescriptor(globalThis, key)
  );
  keys.forEach((key) => {
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value:
        key === 'IS_REACT_ACT_ENVIRONMENT' ? true : (dom.window as any)[key]
    });
  });

  const { createRoot } = await import('react-dom/client');
  const { ChatParamsConfig } = await import('../../chat/params-config');
  const { LLM_METAKEYS, llmInitialValues } = await import('../config');
  const { useInitLLmMeta } = await import('../use-init-llm');
  const root = createRoot(dom.window.document.getElementById('root')!);

  let current: ReturnType<typeof useInitLLmMeta>;
  const formValues: Record<string, any> = {};

  const Harness = ({
    modelList
  }: {
    modelList: Global.BaseOption<string>[];
  }) => {
    current = useInitLLmMeta(
      { modelList, isChat: true },
      {
        defaultValues: llmInitialValues,
        defaultParamsConfig: ChatParamsConfig,
        metaKeys: LLM_METAKEYS
      }
    );
    if (!current.formRef.current) {
      current.formRef.current = {
        setFieldsValue: (values: Record<string, any>) => {
          Object.assign(formValues, values);
        }
      };
    }
    return null;
  };

  try {
    await act(async () =>
      root.render(createElement(Harness, { modelList: initialModels }))
    );
    await run({
      getCurrent: () => current,
      rerender: async (models) => {
        await act(async () =>
          root.render(createElement(Harness, { modelList: models }))
        );
      },
      getFormValues: () => ({ ...formValues })
    });
  } finally {
    await act(async () => root.unmount());
    keys.forEach((key, index) => {
      const descriptor = descriptors[index];
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as any)[key];
    });
    dom.window.close();
  }
}

test('refreshes slider bounds while keeping max_tokens unset and preserving other edits', async () => {
  search = '';
  const initialModels = [
    {
      value: 'qa-route',
      label: 'qa-route',
      meta: { max_model_len: 262144 }
    }
  ];

  await withInitLLmHook(
    initialModels,
    async ({ getCurrent, rerender, getFormValues }) => {
      assert.equal(getCurrent().parameters.model, 'qa-route');
      assert.equal(getCurrent().parameters.max_tokens, undefined);
      assert.equal(getCurrent().modelMeta.max_tokens, 262144);
      assert.equal(
        getCurrent().paramsConfig.find(
          (item: any) => item.name === 'max_tokens'
        )?.attrs?.max,
        262144
      );

      // Edit an unrelated parameter; max_tokens remains unset.
      await act(async () => {
        getCurrent().handleOnValuesChange(
          { temperature: 0.2 },
          { ...getCurrent().parameters, temperature: 0.2 }
        );
      });
      assert.equal(getCurrent().parameters.temperature, 0.2);

      // Route switches to a smaller context window (8192).
      await rerender([
        {
          value: 'qa-route',
          label: 'qa-route',
          meta: { max_model_len: 8192 }
        }
      ]);

      assert.equal(getCurrent().modelMeta.max_tokens, 8192);
      assert.equal(getCurrent().parameters.max_tokens, undefined);
      assert.equal(getCurrent().parameters.temperature, 0.2);
      assert.equal(getFormValues().max_tokens, undefined);
      assert.equal(
        getCurrent().paramsConfig.find(
          (item: any) => item.name === 'max_tokens'
        )?.attrs?.max,
        8192
      );

      // Route switches back to a larger context window (262144).
      await rerender([
        {
          value: 'qa-route',
          label: 'qa-route',
          meta: { max_model_len: 262144 }
        }
      ]);

      assert.equal(getCurrent().modelMeta.max_tokens, 262144);
      assert.equal(getCurrent().parameters.max_tokens, undefined);
      assert.equal(getCurrent().parameters.temperature, 0.2);
      assert.equal(getFormValues().max_tokens, undefined);
    }
  );
});

test('preserves valid customized max_tokens, resets out-of-range customized values, and keeps cleared values unset', async () => {
  search = '';
  const initialModels = [
    {
      value: 'qa-route',
      label: 'qa-route',
      meta: { max_model_len: 262144 }
    },
    {
      value: 'other-route',
      label: 'other-route',
      meta: { max_model_len: 32768 }
    }
  ];

  await withInitLLmHook(
    initialModels,
    async ({ getCurrent, rerender, getFormValues }) => {
      // User sets a custom max_tokens below the upcoming 8192 window.
      await act(async () => {
        getCurrent().handleOnValuesChange(
          { max_tokens: 2000 },
          { ...getCurrent().parameters, max_tokens: 2000 }
        );
      });

      await rerender([
        {
          value: 'qa-route',
          label: 'qa-route',
          meta: { max_model_len: 8192 }
        },
        initialModels[1]
      ]);

      assert.equal(getCurrent().modelMeta.max_tokens, 8192);
      assert.equal(getCurrent().parameters.max_tokens, 2000);

      // Growing the window still preserves the valid custom value.
      await rerender([
        {
          value: 'qa-route',
          label: 'qa-route',
          meta: { max_model_len: 262144 }
        },
        initialModels[1]
      ]);
      assert.equal(getCurrent().modelMeta.max_tokens, 262144);
      assert.equal(getCurrent().parameters.max_tokens, 2000);

      // User sets a custom max_tokens that meets or exceeds the next 8192 window.
      await act(async () => {
        getCurrent().handleOnValuesChange(
          { max_tokens: 8192 },
          { ...getCurrent().parameters, max_tokens: 8192 }
        );
      });

      let synced: Record<string, any> = {};
      await act(async () => {
        synced = getCurrent().syncModelMeta([
          {
            value: 'qa-route',
            label: 'qa-route',
            meta: { max_model_len: 8192 }
          },
          initialModels[1]
        ]);
      });

      // syncModelMeta returns updated parameters synchronously for immediate submission.
      assert.equal(synced.max_tokens, undefined);
      assert.equal(getCurrent().parameters.max_tokens, undefined);
      assert.equal(getCurrent().modelMeta.max_tokens, 8192);
      assert.equal(getFormValues().max_tokens, undefined);

      // A manual limit set after the reset can still be cleared.
      await act(async () => {
        getCurrent().handleOnValuesChange(
          { max_tokens: 1024 },
          { ...getCurrent().parameters, max_tokens: 1024 }
        );
      });
      assert.equal(getFormValues().max_tokens, 1024);

      // Cleared max_tokens stays unset across context window changes.
      await act(async () => {
        getCurrent().handleOnValuesChange(
          { max_tokens: undefined },
          { ...getCurrent().parameters, max_tokens: undefined }
        );
      });

      await rerender([
        {
          value: 'qa-route',
          label: 'qa-route',
          meta: { max_model_len: 4096 }
        },
        initialModels[1]
      ]);
      assert.equal(getCurrent().modelMeta.max_tokens, 4096);
      assert.equal(getCurrent().parameters.max_tokens, undefined);

      // Switching models resets customization tracking for the newly selected model.
      await act(async () => {
        getCurrent().handleOnModelChange('other-route');
      });
      assert.equal(getCurrent().parameters.model, 'other-route');
      assert.equal(getCurrent().modelMeta.max_tokens, 32768);
      assert.equal(getCurrent().parameters.max_tokens, undefined);

      await rerender([
        {
          value: 'qa-route',
          label: 'qa-route',
          meta: { max_model_len: 4096 }
        },
        {
          value: 'other-route',
          label: 'other-route',
          meta: { max_model_len: 8192 }
        }
      ]);
      assert.equal(getCurrent().modelMeta.max_tokens, 8192);
      assert.equal(getCurrent().parameters.max_tokens, undefined);
    }
  );
});

test('syncModelMeta clears out-of-range max_tokens overwritten via setParams even when context window is unchanged', async () => {
  search = '';
  const initialModels = [
    {
      value: 'model-b',
      label: 'model-b',
      meta: { max_model_len: 262144 }
    }
  ];
  const shrunkModels = [
    {
      value: 'model-b',
      label: 'model-b',
      meta: { max_model_len: 8192 }
    }
  ];

  await withInitLLmHook(
    initialModels,
    async ({ getCurrent, rerender, getFormValues }) => {
      await rerender(shrunkModels);
      assert.equal(getCurrent().parameters.max_tokens, undefined);

      // Simulate Compare "Apply to All" copying a larger model's parameters onto model-b.
      await act(async () => {
        getCurrent().setParams((prev: any) => ({
          ...prev,
          max_tokens: 131072,
          temperature: 0.4
        }));
      });
      assert.equal(getCurrent().parameters.max_tokens, 131072);

      // Submitting with unchanged context length must still enforce model-b's context bound.
      let synced: Record<string, any> = {};
      await act(async () => {
        synced = getCurrent().syncModelMeta(shrunkModels);
      });

      assert.equal(synced.max_tokens, undefined);
      assert.equal(synced.temperature, 0.4);
      assert.equal(getCurrent().parameters.max_tokens, undefined);
      assert.equal(getFormValues().max_tokens, undefined);
    }
  );
});
