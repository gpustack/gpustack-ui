import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

const { Form } = createRequire(import.meta.url)('antd');
const controls = new Map<string, any>();
const control = (props: any) => {
  controls.set(props.label, props);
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
const { default: RecipeRoles } = await import('../recipe-roles.tsx');

test('opening an E/P/D form preserves stored roles and changing topology removes the encoder fields', async () => {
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
      { form, preserve: false },
      values?.pd_enabled && createElement(RecipeRoles, { catalog: [], values })
    );
  };
  try {
    await act(async () => root.render(createElement(Harness)));
    await act(async () =>
      form.setFieldsValue({
        pd_enabled: true,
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
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
  }
});
