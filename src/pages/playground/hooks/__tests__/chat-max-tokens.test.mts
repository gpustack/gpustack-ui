import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { act, createElement } from 'react';

mock.module('@umijs/max', {
  namedExports: { useSearchParams: () => [new URLSearchParams()] }
});
mock.module('ahooks', {
  namedExports: { useMemoizedFn: (fn: (...args: any[]) => any) => fn }
});

test('chat omits unset parameters and clears them across models and Compare panels', async () => {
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
  const root = createRoot(dom.window.document.getElementById('root')!);
  const modelList = [
    { label: 'a', value: 'a', meta: { max_model_len: 1048576 } },
    { label: 'b', value: 'b' }
  ];
  const maxTokens = ChatParamsConfig.find(
    (item) => item.name === 'max_tokens'
  )!;
  const effort = ChatParamsConfig.find(
    (item) => item.name === 'reasoning_effort'
  )!;
  const form: Record<string, any> = { ...llmInitialValues };
  let current: ReturnType<typeof useInitLLmMeta>;
  const Harness = ({ model }: { model?: string }) => {
    current = useInitLLmMeta(
      { modelList, model, isChat: !model },
      {
        defaultValues: llmInitialValues,
        defaultParamsConfig: ChatParamsConfig,
        metaKeys: LLM_METAKEYS
      }
    );
    current.formRef.current = {
      setFieldsValue: (values: object) => Object.assign(form, values)
    };
    return null;
  };
  const payload = () => JSON.parse(JSON.stringify(current.parameters));
  const edit = async (
    field: typeof maxTokens,
    value: number | string | null
  ) => {
    const change = { [field.name]: field.formItemAttrs?.normalize(value) };
    await act(async () =>
      current.handleOnValuesChange(change, { ...form, ...change })
    );
  };

  try {
    await act(async () => root.render(createElement(Harness)));
    assert.equal(payload().model, 'a');
    assert.equal(maxTokens.initAttrs?.(current!.modelMeta).max, 1048576);
    assert.ok(!('max_tokens' in payload()));
    await edit(maxTokens, 1024);
    assert.equal(payload().max_tokens, 1024);
    await edit(maxTokens, 0);
    assert.ok(!('max_tokens' in payload()));
    await edit(maxTokens, 1024);
    await act(async () => current.handleOnModelChange('b'));
    assert.equal(form.max_tokens, undefined);
    assert.equal(
      maxTokens.formItemAttrs?.getValueProps(form.max_tokens).value,
      null
    );
    assert.equal(payload().model, 'b');
    assert.ok(!('max_tokens' in payload()));

    // Compare panels pass the model explicitly instead of using the URL.
    await act(async () =>
      root.render(createElement(Harness, { key: 'compare', model: 'a' }))
    );
    assert.equal(payload().model, 'a');
    assert.ok(!('max_tokens' in payload()));
    await edit(maxTokens, 1024);
    assert.equal(payload().max_tokens, 1024);
    await edit(maxTokens, null);
    assert.ok(!('max_tokens' in payload()));
    await edit(effort, 'high');
    assert.equal(payload().reasoning_effort, 'high');
    form.max_model_len = undefined;
    await edit(effort, null);
    assert.ok(!('reasoning_effort' in payload()));
    assert.ok(!('max_model_len' in current!.parameters));

    // Apply to all merges the source panel's parameters into each target.
    const target = {
      max_tokens: 512,
      reasoning_effort: 'low',
      ...current!.parameters
    };
    assert.equal(target.max_tokens, undefined);
    assert.equal(target.reasoning_effort, undefined);
  } finally {
    await act(async () => root.unmount());
    keys.forEach((key, index) => {
      const descriptor = descriptors[index];
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as any)[key];
    });
    dom.window.close();
  }
});
