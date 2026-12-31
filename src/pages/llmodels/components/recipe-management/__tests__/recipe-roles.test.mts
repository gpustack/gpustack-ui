import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { PDCatalog } from '../pd-options';

const { Form } = createRequire(import.meta.url)('antd');
const controls = new Map<string, any>();
let segmented: any;
const control = (props: any) => {
  if (props.label) controls.set(props.label, props);
  if (props.id) controls.set(props.id, props);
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
mock.module('antd-style', {
  namedExports: { createStyles: () => () => ({ styles: {} }) }
});
mock.module('antd', {
  namedExports: {
    Button: ({ children, onClick }: any) =>
      createElement('button', { type: 'button', onClick }, children),
    Form,
    Flex: group,
    Checkbox: Object.assign(control, { Group: control }),
    Segmented: (props: any) => {
      segmented = props;
      return null;
    },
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
    default: false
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

test('role tabs switch roles via Segmented without losing hidden role values', () =>
  withRoles(async (form) => {
    await act(async () =>
      form.setFieldsValue({
        pd_enabled: true,
        backend: 'vLLM',
        pd_mode: 'vllm-nixl',
        pd_options: { topology: 'epd' },
        encoder: { replicas: 2 },
        prefill: { replicas: 3 },
        decode: { replicas: 4 },
        router: { resources: { cpu: 2 } }
      })
    );
    assert.deepEqual(
      segmented.options.map((o: any) => o.value),
      ['encoder', 'prefill', 'decode', 'router']
    );
    assert.equal(segmented.value, 'encoder');
    await act(async () => segmented.onChange('decode'));
    assert.equal(segmented.value, 'decode');
    assert.equal(form.getFieldValue(['encoder', 'replicas']), 2);
    assert.equal(form.getFieldValue(['prefill', 'replicas']), 3);
    assert.equal(form.getFieldValue(['decode', 'replicas']), 4);

    // Switching back to P/D drops the encoder tab and falls back cleanly.
    await act(async () => segmented.onChange('encoder'));
    await act(async () =>
      controls.get('models.form.pd.preview.topology').onChange('pd')
    );
    assert.deepEqual(
      segmented.options.map((o: any) => o.value),
      ['prefill', 'decode', 'router']
    );
    assert.equal(segmented.value, 'prefill');
  }));

test('switching backend clears role images/commands and role image mode switches back to version cleanly', () =>
  withRoles(async (form) => {
    await act(async () =>
      form.setFieldsValue({
        pd_enabled: true,
        backend: 'vLLM',
        pd_mode: 'vllm-nixl',
        prefill: {
          image_name: 'registry.example.com/vllm-prefill:custom',
          run_command: 'vllm serve {{model_path}}'
        },
        decode: { backend_version: '0.12.0' },
        router: { image_name: 'registry.example.com/router:v1' }
      })
    );
    // Role with custom image shows the custom image input with a switch-to-version action.
    const imageControl = controls.get('prefill_image_name');
    assert.equal(
      imageControl.value,
      'registry.example.com/vllm-prefill:custom'
    );
    await act(async () => imageControl.labelExtra.props.onClick());
    assert.equal(form.getFieldValue(['prefill', 'image_name']), undefined);
    assert.equal(form.getFieldValue(['prefill', 'run_command']), undefined);
    await act(async () =>
      form.setFieldValue(['prefill', 'backend_version'], '0.13.0')
    );
    assert.equal(form.getFieldValue(['prefill', 'backend_version']), '0.13.0');

    // Switching backend clears both engine and router custom images and commands.
    await act(async () =>
      form.setFieldsValue({
        prefill: {
          image_name: 'registry.example.com/vllm-prefill:custom',
          run_command: 'vllm serve {{model_path}}'
        },
        router: {
          image_name: 'registry.example.com/router:v1',
          run_command: 'router --port 8000'
        }
      })
    );
    await act(async () => {
      form.setFieldsValue({ backend: 'SGLang', pd_mode: 'sglang-nixl' });
      syncPDFields(form, catalog, {
        backend: 'SGLang',
        pd_mode: 'sglang-nixl'
      });
    });
    assert.equal(form.getFieldValue(['prefill', 'image_name']), undefined);
    assert.equal(form.getFieldValue(['prefill', 'run_command']), undefined);
    assert.equal(form.getFieldValue(['router', 'image_name']), undefined);
    assert.equal(form.getFieldValue(['router', 'run_command']), undefined);
  }));
