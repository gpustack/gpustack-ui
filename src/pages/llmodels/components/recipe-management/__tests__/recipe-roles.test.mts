import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { PDCatalog } from '../pd-options';

const { Form } = createRequire(import.meta.url)('antd');
const controls = new Map<string, any>();
const control = (props: any) => {
  controls.set(props.label || props.id, props);
  return null;
};
const group = ({ children }: any) => children;
mock.module('@gpustack/core-ui', {
  namedExports: {
    Input: { Input: control, Number: control },
    LabelSelector: control,
    ListInput: control,
    Select: control
  }
});
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module('antd', {
  namedExports: {
    Form,
    Flex: group,
    Checkbox: Object.assign(control, { Group: control }),
    Typography: { Text: group }
  }
});
mock.module(new URL('../../../config/index.ts', import.meta.url).href, {
  namedExports: { RoleLabelMap: {} }
});
const { syncPDFields } = await import('../pd-options.ts');
const { default: RecipeRoles } = await import('../recipe-roles.tsx');

const base = {
  mode: 'vllm-nixl',
  engine: ['vLLM'],
  hardware: ['nvidia'],
  router: 'vLLM Router',
  default: true
};
const catalog: PDCatalog = [
  { ...base, topology: 'pd' },
  { ...base, topology: 'epd' },
  {
    ...base,
    topology: 'pd',
    mode: 'vllm-ascend-mooncake',
    hardware: ['ascend']
  },
  {
    ...base,
    topology: 'pd',
    mode: 'vllm-ascend-mooncake',
    hardware: ['ascend'],
    router: 'MindIE-Motor',
    default: false,
    features: { kv_event_routing: {}, hybrid_fallback: {} }
  },
  {
    ...base,
    topology: 'pd',
    mode: 'sglang-nixl',
    engine: ['SGLang'],
    router: 'sgl-router'
  }
];
const withRoles = async (run: (form: any) => Promise<void>) => {
  controls.clear();
  const dom = new JSDOM('<div id="root"></div>');
  const { window } = dom;
  Object.assign(globalThis, {
    window,
    document: window.document,
    HTMLElement: window.HTMLElement,
    Element: window.Element,
    SVGElement: window.SVGElement,
    ShadowRoot: window.ShadowRoot,
    Node: window.Node,
    getComputedStyle: window.getComputedStyle,
    IS_REACT_ACT_ENVIRONMENT: true
  });
  window.matchMedia = () =>
    ({
      matches: false,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {}
    }) as any;
  const root = createRoot(document.getElementById('root')!);
  let form: any;
  const Harness = () => {
    [form] = Form.useForm();
    const values = Form.useWatch([], { form, preserve: true });
    return createElement(
      Form,
      {
        form,
        preserve: false,
        onValuesChange: (changed: any) => syncPDFields(form, catalog, changed)
      },
      values?.pd_enabled &&
        createElement(RecipeRoles, { catalog, values, hasDecodeCache: true })
    );
  };
  try {
    await act(async () => root.render(createElement(Harness)));
    await run(form);
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
  }
};

test('opening E/P/D preserves stored roles and changing topology removes encoder fields', () =>
  withRoles(async (form) => {
    await act(async () =>
      form.setFieldsValue({
        pd_enabled: true,
        backend: 'vLLM',
        pd_mode: 'vllm-nixl',
        pd_options: { topology: 'epd' },
        encoder: { replicas: 3, gpu_count: 2, backend_parameters: ['--tp=2'] },
        prefill: { replicas: 2 },
        router: { resources: { memory: 4 * 1024 ** 3 } }
      })
    );
    assert.equal(form.getFieldValue(['encoder', 'replicas']), 3);
    assert.deepEqual(form.getFieldValue(['encoder', 'backend_parameters']), [
      '--tp=2'
    ]);
    const memory = controls.get('models.form.roles.resources.memory');
    assert.equal(memory.value, 4);
    await act(async () => memory.onChange(2));
    assert.equal(
      form.getFieldValue(['router', 'resources', 'memory']),
      2 * 1024 ** 3
    );
    const topology = controls.get('models.form.pd.preview.topology');
    assert.equal(topology.value, 'epd');
    await act(async () => topology.onChange('pd'));
    assert.equal(form.getFieldValue(['encoder', 'replicas']), undefined);
    assert.equal(form.getFieldValue(['prefill', 'replicas']), 2);
    await act(async () =>
      controls.get('models.form.pd.preview.topology').onChange('epd')
    );
    assert.equal(form.getFieldValue(['encoder', 'replicas']), 1);
  }));

test('service memory can be cleared and an imported Decode cache can be restored', () =>
  withRoles(async (form) => {
    await act(async () =>
      form.setFieldsValue({
        pd_enabled: true,
        backend: 'SGLang',
        pd_mode: 'sglang-nixl',
        router: { resources: { cpu: 2, memory: 1024 ** 3 } },
        decode: {
          extended_kv_cache: { enabled: true, mode: 'local', ram_size: 24 }
        }
      })
    );
    const memory = controls.get('models.form.roles.resources.memory');
    await act(async () => memory.onChange(''));
    assert.equal(
      form.getFieldValue(['router', 'resources', 'memory']),
      undefined
    );
    assert.equal(form.getFieldValue(['router', 'resources', 'cpu']), 2);
    const id = 'decode_extended_kv_cache_enabled';
    const toggle = async (checked: boolean) => {
      const checkbox = controls.get(id);
      controls.delete(id);
      await act(async () => checkbox.onChange({ target: { checked } }));
      assert.equal(controls.get(id)?.checked, checked);
    };
    await toggle(false);
    await toggle(true);
    assert.equal(
      form.getFieldValue(['decode', 'extended_kv_cache', 'ram_size']),
      24
    );
  }));

test('changing transport, router, vendor or backend clears only incompatible settings', () =>
  withRoles(async (form) => {
    const suppressed = { env: ['ENV'], backend_parameters: [] };
    const pinned = { backend_version: '1', default_suppressions: suppressed };
    await act(async () =>
      form.setFieldsValue({
        pd_enabled: true,
        backend: 'vLLM',
        pd_mode: 'vllm-nixl',
        hardware_mode: 'card',
        vendor: 'nvidia',
        pd_options: { topology: 'epd' },
        router: pinned,
        encoder: { ...pinned, replicas: 2 },
        prefill: { ...pinned, replicas: 3 },
        decode: pinned
      })
    );
    const update = async (changes: any) =>
      act(async () => {
        form.setFieldsValue(changes);
        syncPDFields(form, catalog, changes);
      });
    await update({ vendor: 'ascend' });
    assert.equal(form.getFieldValue(['pd_options', 'topology']), 'pd');
    assert.equal(form.getFieldValue('pd_mode'), undefined);
    assert.equal(
      form.getFieldValue(['encoder', 'default_suppressions']),
      undefined
    );
    await update({
      pd_mode: 'vllm-ascend-mooncake',
      router: { backend: 'MindIE-Motor' }
    });
    await act(async () => form.setFieldsValue({ router: pinned }));
    await update({ router: { backend: 'vLLM Router' } });
    assert.equal(
      form.getFieldValue(['router', 'default_suppressions']),
      undefined
    );
    assert.equal(form.getFieldValue(['router', 'backend_version']), undefined);
    assert.deepEqual(
      form.getFieldValue(['decode', 'default_suppressions']),
      suppressed
    );
    await act(async () =>
      form.setFieldsValue({ router: { ...pinned, backend: undefined } })
    );
    await update({
      backend: 'SGLang',
      vendor: 'nvidia',
      pd_mode: 'sglang-nixl'
    });
    assert.equal(form.getFieldValue('pd_mode'), 'sglang-nixl');
    for (const name of ['prefill', 'decode', 'router']) {
      assert.equal(
        form.getFieldValue([name, 'default_suppressions']),
        undefined
      );
      assert.equal(form.getFieldValue([name, 'backend_version']), undefined);
    }
    assert.equal(form.getFieldValue(['prefill', 'replicas']), 3);
  }));

const motorDraft = {
  pd_enabled: true,
  backend: 'vLLM',
  pd_mode: 'vllm-ascend-mooncake',
  router: { backend: 'MindIE-Motor' },
  pd_options: {
    topology: 'pd',
    features: ['kv_event_routing', 'hybrid_fallback']
  }
};

test('Hybrid Fallback and all-replica readiness are mutually exclusive in the recipe editor', () =>
  withRoles(async (form) => {
    const features = () => controls.get('pd_options_features');
    const readiness = () => controls.get('pd_options_readiness');
    const option = (value: string) =>
      features().options.find(
        (item: { value: string }) => item.value === value
      );
    const conflict = 'models.form.pd.preview.hybridFallbackRequiresAnyReady';
    await act(async () => form.setFieldsValue(motorDraft));
    assert.equal(
      option('hybrid_fallback').label,
      'models.form.pd.preview.hybridFallback'
    );
    assert.equal(readiness().disabled, true);
    assert.equal(readiness().checked, false);

    await act(async () => features().onChange(['kv_event_routing']));
    assert.equal(readiness().disabled, false);
    await act(async () => readiness().onChange({ target: { checked: true } }));
    assert.equal(option('hybrid_fallback').disabled, true);
    assert.equal(option('kv_event_routing').disabled, false);

    await act(async () =>
      form.setFieldValue(
        ['pd_options', 'features'],
        motorDraft.pd_options.features
      )
    );
    assert.equal(option('hybrid_fallback').disabled, false);
    assert.equal(readiness().disabled, false);
    await act(async () =>
      assert.rejects(form.validateFields(), (error: any) =>
        error.errorFields.some(({ errors }: { errors: string[] }) =>
          errors.includes(conflict)
        )
      )
    );

    // Unchecking readiness directly resolves the conflict while keeping Hybrid Fallback.
    await act(async () => readiness().onChange({ target: { checked: false } }));
    await act(async () => {
      const values = await form.validateFields();
      assert.deepEqual(values.pd_options.features, [
        'kv_event_routing',
        'hybrid_fallback'
      ]);
      assert.equal(values.pd_options.readiness, 'any_per_role');
    });
    assert.equal(readiness().disabled, true);

    await act(async () => features().onChange(['kv_event_routing']));
    await act(async () => readiness().onChange({ target: { checked: true } }));
    await act(async () => {
      const values = await form.validateFields();
      assert.deepEqual(values.pd_options.features, ['kv_event_routing']);
      assert.equal(values.pd_options.readiness, 'all');
    });
  }));

test('selecting another router, mode, or topology removes unsupported Hybrid Fallback', () =>
  withRoles(async (form) => {
    for (const [label, value] of [
      ['models.form.roles.router', 'vLLM Router'],
      ['models.recipe.manage.pdMode', 'vllm-nixl'],
      ['models.form.pd.preview.topology', 'epd']
    ]) {
      await act(async () => form.setFieldsValue(motorDraft));
      assert.ok(
        form
          .getFieldValue(['pd_options', 'features'])
          .includes('hybrid_fallback')
      );
      await act(async () => controls.get(label).onChange(value));
      assert.deepEqual(
        form.getFieldValue(['pd_options', 'features']) ?? [],
        []
      );
    }
  }));
