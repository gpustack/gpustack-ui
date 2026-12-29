import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { act, createElement, useRef } from 'react';

mock.module('@umijs/max', {
  namedExports: {
    request: async () => ({}),
    useSearchParams: () => [new URLSearchParams()]
  }
});
mock.module('ahooks', {
  namedExports: { useMemoizedFn: (fn: (...args: any[]) => any) => fn }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    useOverlayScroller: () => ({
      initialize() {},
      updateScrollerPosition() {}
    })
  }
});

test('Chat and Compare send only explicit output limits', async (t) => {
  const dom = new JSDOM('<!doctype html><div id="root"></div>');
  const keys = ['window', 'document', 'IS_REACT_ACT_ENVIRONMENT'];
  const descriptors = keys.map((key) =>
    Object.getOwnPropertyDescriptor(globalThis, key)
  );
  keys.forEach((key) =>
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value:
        key === 'IS_REACT_ACT_ENVIRONMENT' ? true : (dom.window as any)[key]
    })
  );
  const { createRoot } = await import('react-dom/client');
  const { ChatParamsConfig } = await import('../../chat/params-config');
  const { LLM_METAKEYS, llmInitialValues } = await import('../config');
  const { useInitLLmMeta } = await import('../use-init-llm');
  const { default: useChatCompletion } = await import('../use-chat-completion');
  const root = createRoot(dom.window.document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
    keys.forEach((key, index) => {
      const descriptor = descriptors[index];
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as any)[key];
    });
    dom.window.close();
  });

  const models = (length: number) => [
    { label: 'a', value: 'a', meta: { max_model_len: length } },
    { label: 'b', value: 'b' }
  ];
  const modelList = models(1048576);
  const maxTokens = ChatParamsConfig.find(
    (item) => item.name === 'max_tokens'
  )!;
  const effort = ChatParamsConfig.find(
    (item) => item.name === 'reasoning_effort'
  )!;
  const form: Record<string, any> = {};
  const usePanel = (model?: string) =>
    useInitLLmMeta(
      { modelList, model, isChat: !model },
      {
        defaultValues: llmInitialValues,
        defaultParamsConfig: ChatParamsConfig,
        metaKeys: LLM_METAKEYS
      }
    );
  let current: ReturnType<typeof usePanel>;
  let target: ReturnType<typeof usePanel>;
  let chat: ReturnType<typeof useChatCompletion>;
  const Harness = ({ model }: { model?: string }) => {
    current = usePanel(model);
    current.formRef.current = {
      setFieldsValue: (values: object) => Object.assign(form, values)
    };
    target = usePanel('b');
    chat = useChatCompletion(useRef(null));
    return null;
  };
  const edit = async (
    field: typeof maxTokens,
    value: number | string | null
  ) => {
    const change = { [field.name]: field.formItemAttrs?.normalize(value) };
    await act(async () => {
      current.handleOnValuesChange(change, { ...form, ...change });
    });
  };

  // Capture the serialized POST, including the immediate result of a pre-send refresh.
  const post = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response('data: [DONE]\n\n')
  );
  const send = async (latest = modelList, panel = current) => {
    const before = post.mock.callCount();
    await act(async () => {
      await chat.submitMessage({
        current: { role: 'user', content: 'hi' },
        parameters: panel.syncModelMeta(latest)
      });
    });
    assert.equal(post.mock.callCount(), before + 1);
    const [url, init] = post.mock.calls[before].arguments;
    assert.match(String(url), /\/chat\/completions$/);
    assert.equal(init?.method, 'POST');
    return JSON.parse(init?.body as string);
  };

  await t.test(
    'a 1048576 context does not imply a 524288 output limit',
    async () => {
      await act(async () => root.render(createElement(Harness)));
      const initial = await send();
      assert.equal(initial.model, 'a');
      assert.equal(maxTokens.initAttrs?.(current.modelMeta).max, 1048576);
      assert.ok(!('max_tokens' in initial));
      await edit(maxTokens, 1024);
      assert.equal((await send()).max_tokens, 1024);
      await edit(maxTokens, 0);
      assert.ok(!('max_tokens' in (await send())));
      await edit(maxTokens, 1024);
      await act(async () => current.handleOnModelChange('b'));
      assert.equal(form.max_tokens, undefined);
      assert.equal(
        maxTokens.formItemAttrs?.getValueProps(form.max_tokens).value,
        null
      );
      const switched = await send();
      assert.equal(switched.model, 'b');
      assert.ok(!('max_tokens' in switched));
    }
  );

  await t.test(
    'same-model refresh preserves valid edits and clears invalid limits before sending',
    async () => {
      await act(async () =>
        root.render(createElement(Harness, { key: 'refresh' }))
      );
      assert.ok(!('max_tokens' in (await send(models(8192)))));
      assert.equal(current.modelMeta.max_tokens, 8192);
      await edit(maxTokens, 1024);
      assert.equal((await send(models(4096))).max_tokens, 1024);
      assert.equal(form.max_tokens, 1024);
      assert.ok(!('max_tokens' in (await send(models(512)))));
      assert.equal(form.max_tokens, undefined);
      assert.equal(
        current.paramsConfig.find((item) => item.name === 'max_tokens')?.attrs
          ?.max,
        512
      );
      assert.ok(!('max_tokens' in (await send())));
    }
  );

  await t.test(
    'Compare Apply to all clears optional fields without overwriting the target model',
    async () => {
      await act(async () =>
        root.render(createElement(Harness, { key: 'compare', model: 'a' }))
      );
      assert.ok(!('max_tokens' in (await send())));
      await edit(maxTokens, 1024);
      await edit(effort, 'high');
      const manual = await send();
      assert.equal(manual.max_tokens, 1024);
      assert.equal(manual.reasoning_effort, 'high');
      await edit(maxTokens, null);
      form.max_model_len = undefined;
      await edit(effort, null);
      assert.ok(!('max_model_len' in current.parameters));

      // Compare merges all source parameters except the model into the target.
      const { model, ...shared } = current.parameters;
      assert.equal(model, 'a');
      await act(async () => {
        target.setParams((prev: any) => ({
          ...prev,
          max_tokens: 512,
          reasoning_effort: 'low',
          ...shared
        }));
      });
      const applied = await send(modelList, target);
      assert.equal(applied.model, 'b');
      assert.ok(!('max_tokens' in applied));
      assert.ok(!('reasoning_effort' in applied));
    }
  );
});
