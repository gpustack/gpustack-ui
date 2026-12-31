import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, createRef, forwardRef } from 'react';
import { createRoot } from 'react-dom/client';

const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' });
const { window } = dom;
window.matchMedia = () =>
  ({ matches: false, addListener() {}, removeListener() {} }) as any;
Object.assign(globalThis, {
  window,
  document: window.document,
  HTMLElement: window.HTMLElement,
  Element: window.Element,
  SVGElement: window.SVGElement,
  ShadowRoot: window.ShadowRoot,
  Node: window.Node,
  MutationObserver: window.MutationObserver,
  getComputedStyle: window.getComputedStyle.bind(window),
  ResizeObserver: class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
  IS_REACT_ACT_ENVIRONMENT: true
});
after(() => window.close());

const short = { provider_id: 5, model_name: 'vendor/model' };
const long = { provider_id: 7, model_name: 'vendor/model' };
const config = {
  prompt_tokens_threshold: 8192,
  short_target: short,
  long_target: long
};
const existing = [long, short].map(({ provider_id, model_name }, i) => ({
  id: i + 1,
  provider_id,
  overridden_model_name: model_name,
  weight: 0,
  max_running_requests: i + 3
}));
let detail: any;
const fields: Record<string, any> = {};
const StubField = (props: any) => {
  fields[props.label] = props;
  return null;
};
const Box = ({ children }: any) => createElement('div', null, children);
const empty = () => null;
mock.module('@gpustack/core-ui', {
  namedExports: {
    InputNumber: StubField,
    Cascader: StubField,
    CardWrapper: Box,
    CollapseContainer: Box,
    AutoTooltip: Box,
    ScrollSpyTabs: forwardRef((props: any, _ref) => Box(props)),
    IconFont: empty,
    icons: {},
    useFinishFailed: () => ({ handleOnFinishFailed: empty }),
    useWrapperContext: () => ({}),
    useScrollActiveChange: () => ({}),
    useAppUtils: () => ({ getRuleMessage: (_: string, key: string) => key })
  }
});
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module('antd-style', {
  namedExports: { createStyles: () => () => ({ styles: {} }) }
});
const modulePath = (path: string) => new URL(path, import.meta.url).href;
mock.module(modulePath('../../../../config/index.ts'), {
  namedExports: {
    PageAction: { EDIT: 'edit', CREATE: 'create' },
    StatusMaps: {}
  }
});
mock.module(modulePath('../../../llmodels/config/index.ts'), {
  namedExports: { modelCategoriesMap: { llm: 'llm' } }
});
mock.module(modulePath('../../apis/index.ts'), {
  namedExports: {
    queryModelRouteDetail: async () => detail,
    queryRouteTargets: async () => ({ items: detail?.rows ?? existing })
  }
});
mock.module(modulePath('../../hooks/use-target-source-models.tsx'), {
  defaultExport: () => ({
    sourceModels: [
      {
        value: 'deployments',
        children: [
          ...[10, 11].map((model_id) => ({
            value: model_id,
            data: { model_id, parentId: 'deployments' }
          })),
          {
            value: '10_lora_base:adapter',
            data: {
              model_id: 10,
              parentId: 'deployments',
              overridden_model_name: 'base:adapter'
            }
          }
        ]
      },
      ...[5, 7].map((id) => ({
        value: id,
        children: ['vendor/model', 'reserve'].map((name) => ({
          value: name,
          data: { provider_id: id, overridden_model_name: name, parentId: id }
        }))
      }))
    ],
    fetchSourceModels: empty
  })
});
for (const path of [
  '../basic.tsx',
  '../../../maas-provider/components/provider-logo.tsx',
  ...[
    'decision-service-fields',
    'policy-plugin-section',
    'policy-weight-field',
    'session-affinity-fields'
  ].map((name) => '../../components/lb-policy/' + name + '.tsx')
]) {
  mock.module(modulePath(path), { defaultExport: empty });
}
const { default: RouteForm } = await import('../index.tsx');
const renderForm = async (data?: any) => {
  detail = data;
  const root = createRoot(document.getElementById('root')!);
  const ref = createRef<any>();
  const submit = mock.fn(async (_data: any) => {});
  const fail = mock.fn();
  await act(async () =>
    root.render(
      createElement(RouteForm as any, {
        ref,
        open: true,
        action: data ? 'edit' : 'create',
        currentData: data && { id: 1 },
        onFinish: submit,
        onFinishFailed: fail
      })
    )
  );
  return {
    submit,
    fail,
    save: () => act(async () => ref.current.submit()),
    close: () => act(async () => root.unmount())
  };
};
const modes = ['contextLength', 'weighted', 'policy'] as const;
const choose = async (mode: (typeof modes)[number]) =>
  act(async () =>
    document
      .querySelectorAll<HTMLInputElement>('.ant-segmented input')
      [modes.indexOf(mode)].click()
  );
const field = (key: string) => fields['routes.lb.contextLength.' + key];
const change = async (key: string, value: any) =>
  act(async () => {
    field(key).onChange(value);
  });

test('context length appears first and weighted remains the default', async () => {
  const page = await renderForm();
  try {
    const inputs = Array.from(
      document.querySelectorAll<HTMLInputElement>('.ant-segmented input')
    );
    assert.deepEqual(
      inputs.map((input) => input.closest('label')?.textContent),
      modes.map((mode) => `routes.lb.form.mode.${mode}`)
    );
    assert.equal(inputs[1].checked, true);
  } finally {
    await page.close();
  }
});

test('each context length dropdown is anchored to its own field wrapper', async () => {
  const page = await renderForm();
  try {
    await choose('contextLength');
    for (const key of ['short', 'long']) {
      const wrapper = document.createElement('div');
      const trigger = wrapper.appendChild(document.createElement('div'));
      const picker = field(key);
      assert.match(picker.classNames.popup.root, /cascader-popup-wrapper/);
      assert.equal(picker.getPopupContainer(trigger), wrapper);
    }
  } finally {
    await page.close();
  }
});

test('context length requires two distinct provider models and a positive integer', async () => {
  const page = await renderForm();
  try {
    await choose('contextLength');
    assert.deepEqual(
      field('short').options.map((o: any) => o.value),
      ['deployments', 5, 7]
    );
    await page.save();
    assert.equal(page.fail.mock.calls[0].arguments[0].errorFields.length, 3);
    await change('short', [5, short.model_name]);
    await change('long', [5, short.model_name]);
    await change('threshold', 8192);
    await page.save();
    assert.equal(
      page.fail.mock.calls.at(-1)!.arguments[0].errorFields[0].errors[0],
      'routes.lb.contextLength.duplicate'
    );
    await change('long', [7, long.model_name]);
    for (const value of [-1, 0, 1.5]) {
      await change('threshold', value);
      await page.save();
    }
    assert.equal(page.submit.mock.callCount(), 0);
    await change('threshold', 8192);
    await choose('weighted');
    await choose('contextLength');
    await page.save();
    assert.equal(page.submit.mock.callCount(), 1);
    assert.deepEqual(page.submit.mock.calls[0].arguments[0], {
      plugins: { 'context-length': config },
      targets: [5, 7].map((provider_id) => ({
        provider_id,
        overridden_model_name: short.model_name,
        weight: 0,
        max_running_requests: null
      }))
    });
  } finally {
    await page.close();
  }
});

test('edit binds by provider and model, preserves target ids and clears context mode on exit', async () => {
  const page = await renderForm({
    meta: { lb_mode: 'context_length' },
    plugins: { 'context-length': config }
  });
  try {
    assert.deepEqual(field('short').value, [5, short.model_name]);
    assert.deepEqual(field('long').value, [7, long.model_name]);
    assert.equal(field('threshold').value, 8192);
    await page.save();
    assert.deepEqual(page.submit.mock.calls[0].arguments[0], {
      targets: [existing[1], existing[0]]
    });
    await change('threshold', 4096);
    await page.save();
    assert.deepEqual(page.submit.mock.calls[1].arguments[0].plugins, {
      'context-length': { ...config, prompt_tokens_threshold: 4096 }
    });
    for (const [mode, weight] of [
      ['weighted', 100],
      ['policy', 0]
    ] as const) {
      await choose(mode);
      await page.save();
      assert.deepEqual(page.submit.mock.calls.at(-1)!.arguments[0], {
        plugins: { 'context-length': null },
        targets: existing.map((t) => ({ ...t, weight }))
      });
    }
  } finally {
    await page.close();
  }
});

test('switching from policy removes stored scoring plugins', async () => {
  const page = await renderForm({
    lb_mode: 'scoring',
    plugins: { 'least-load': { enabled: true } }
  });
  try {
    await choose('contextLength');
    await change('short', [5, short.model_name]);
    await change('long', [7, long.model_name]);
    await change('threshold', 8192);
    await page.save();
    assert.deepEqual(page.submit.mock.calls[0].arguments[0].plugins, {
      'least-load': null,
      'context-length': config
    });
  } finally {
    await page.close();
  }
});

const fallback = () => fields['routes.form.target.fallback'];
const chooseFallback = async (id: number | string, model: number | string) => {
  const parent = fallback().options.find((o: any) => o.value === id);
  const child = parent.children.find((o: any) => o.value === model);
  assert.ok(child);
  await act(async () => fallback().onChange([id, model], [parent, child]));
};

test('context length shares one optional fallback across the two branches', async () => {
  const page = await renderForm();
  try {
    await choose('contextLength');
    await change('threshold', 8192);
    await change('short', [5, short.model_name]);
    await change('long', [7, long.model_name]);
    for (const provider of fallback().options.slice(1)) {
      assert.deepEqual(
        provider.children.map((o: any) => o.value),
        ['reserve']
      );
    }
    await chooseFallback(5, 'reserve');
    for (const key of ['short', 'long']) {
      assert.deepEqual(
        field(key)
          .options.find((o: any) => o.value === 5)
          .children.map((o: any) => o.value),
        [short.model_name]
      );
    }
    await page.save();
    const result = page.submit.mock.calls[0].arguments[0];
    assert.deepEqual(result.plugins, { 'context-length': config });
    assert.equal(result.targets.length, 3);
    assert.deepEqual(result.targets[2], {
      provider_id: 5,
      overridden_model_name: 'reserve',
      weight: 0,
      fallback_status_codes: ['4xx', '5xx'],
      max_running_requests: null
    });
    await chooseFallback('deployments', 10);
    await page.save();
    assert.deepEqual(page.submit.mock.calls[1].arguments[0].targets[2], {
      model_id: 10,
      weight: 0,
      fallback_status_codes: ['4xx', '5xx'],
      max_running_requests: null
    });
  } finally {
    await page.close();
  }
});

test('editing, switching modes and clearing the fallback preserve both branches', async () => {
  const backup = {
    id: 23,
    provider_id: 5,
    overridden_model_name: 'reserve',
    weight: 0,
    fallback_status_codes: ['4xx', '5xx'],
    max_running_requests: null
  };
  const page = await renderForm({
    lb_mode: 'context_length',
    plugins: { 'context-length': config },
    rows: [backup, ...existing]
  });
  try {
    assert.deepEqual(fallback().value, [5, 'reserve']);
    for (const mode of ['weighted', 'policy', 'contextLength'] as const) {
      await choose(mode);
      await page.save();
      assert.deepEqual(
        page.submit.mock.calls.at(-1)!.arguments[0].targets[2],
        backup
      );
    }
    await act(async () => fallback().onChange([], []));
    await page.save();
    assert.deepEqual(page.submit.mock.calls.at(-1)!.arguments[0].targets, [
      existing[1],
      existing[0]
    ]);
  } finally {
    await page.close();
  }
});

const deployments = (picker: any) =>
  picker.options.find((o: any) => o.value === 'deployments').children;

test('create with two deployments, reject duplicates and exclude fallback in both directions', async () => {
  const page = await renderForm();
  try {
    await choose('contextLength');
    await change('threshold', 8192);
    await chooseFallback('deployments', 11);
    for (const key of ['short', 'long']) {
      assert.deepEqual(
        deployments(field(key)).map((o: any) => o.value),
        [10, '10_lora_base:adapter']
      );
      await change(key, ['deployments', 10]);
    }
    await page.save();
    assert.equal(
      page.fail.mock.calls[0].arguments[0].errorFields[0].errors[0],
      'routes.lb.contextLength.duplicate'
    );
    await act(async () => fallback().onChange([], []));
    await change('long', ['deployments', 11]);
    assert.deepEqual(
      deployments(fallback()).map((o: any) => o.value),
      ['10_lora_base:adapter']
    );
    await page.save();
    assert.deepEqual(page.submit.mock.calls[0].arguments[0], {
      plugins: {
        'context-length': {
          prompt_tokens_threshold: 8192,
          short_target: { model_id: 10 },
          long_target: { model_id: 11 }
        }
      },
      targets: [10, 11].map((model_id) => ({
        model_id,
        weight: 0,
        max_running_requests: null
      }))
    });
  } finally {
    await page.close();
  }
});

test('edit mixed targets, preserve deployment metadata and distinguish a LoRA from its base', async () => {
  const local = { model_id: 10, id: 31, weight: 0, max_running_requests: 8 };
  const mixed = { ...config, long_target: { model_id: 10 } };
  const page = await renderForm({
    plugins: { 'context-length': mixed },
    rows: [
      { ...local, provider_id: null, overridden_model_name: null },
      existing[1]
    ]
  });
  try {
    assert.deepEqual(field('long').value, ['deployments', 10]);
    assert.deepEqual(field('short').value, [5, short.model_name]);
    await page.save();
    assert.deepEqual(page.submit.mock.calls[0].arguments[0], {
      targets: [existing[1], local]
    });
    await change('short', ['deployments', 10]);
    const group = field('long').options.find(
      (o: any) => o.value === 'deployments'
    );
    const adapter = group.children.find(
      (o: any) => o.value === '10_lora_base:adapter'
    );
    await act(async () =>
      field('long').onChange(['deployments', adapter.value], [group, adapter])
    );
    await choose('weighted');
    await choose('contextLength');
    assert.deepEqual(field('long').value, ['deployments', adapter.value]);
    await page.save();
    const lora = { model_id: 10, overridden_model_name: 'base:adapter' };
    assert.deepEqual(page.submit.mock.calls[1].arguments[0], {
      plugins: {
        'context-length': {
          prompt_tokens_threshold: 8192,
          short_target: { model_id: 10 },
          long_target: lora
        }
      },
      targets: [local, { ...lora, weight: 0, max_running_requests: null }]
    });
  } finally {
    await page.close();
  }
});
