import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mock, test } from 'node:test';
import { act, createElement, Fragment } from 'react';
import { createRoot } from 'react-dom/client';

const { Form } = createRequire(import.meta.url)('antd');
const controls = new Map<string, any>();
let submitFn: (() => void) | undefined;
const control = (props: any) => {
  if (props.label) controls.set(props.label, props);
  return null;
};
const pass = ({ children }: any) => createElement(Fragment, null, children);

mock.module('@ant-design/icons', {
  namedExports: { DownOutlined: () => null }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoComplete: control,
    CollapsePanel: ({ items }: any) =>
      createElement(
        Fragment,
        null,
        ...(items || []).map((item: any) =>
          createElement(Fragment, { key: item.key }, item.children)
        )
      ),
    FormDrawer: ({ open, children, onSubmit }: any) => {
      submitFn = onSubmit;
      return open ? createElement('div', null, children) : null;
    },
    Input: { Input: control, Number: control },
    LabelInfo: () => null,
    LabelSelector: control,
    ListInput: control,
    ModalFooter: () => null,
    Select: control,
    Textarea: control,
    useSubmitLock: () => ({
      loading: false,
      guard: (fn: () => void) => fn(),
      run: async (fn: () => Promise<void>) => fn(),
      release: () => {}
    })
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
mock.module('antd-style', {
  namedExports: { createStyles: () => () => ({ styles: {} }) }
});
mock.module('antd', {
  namedExports: {
    Alert: () => null,
    Button: pass,
    Checkbox: Object.assign(control, { Group: control }),
    Flex: pass,
    Form,
    Radio: Object.assign(pass, { Group: control }),
    Switch: control
  }
});
const local = (path: string) => new URL(path, import.meta.url).href;
mock.module(local('../../../../../pages/backends/config/index.ts'), {
  namedExports: {
    BackendSourceLabelMap: {},
    BackendSourceValueMap: {
      BUILTIN: 'built_in',
      CUSTOM: 'custom',
      USER_DEFINED: 'user_defined'
    }
  }
});
mock.module(local('../../../config/index.ts'), {
  namedExports: {
    modelSourceMap: {
      huggingface_value: 'huggingface',
      modelscope_value: 'model_scope',
      local_path_value: 'local_path'
    }
  }
});
mock.module(local('../../../apis/index.ts'), {
  namedExports: { queryBackendList: async () => ({ items: [] }) }
});
mock.module(local('../../../apis/pd-deployments.ts'), {
  namedExports: { queryPDRecipes: async () => ({ items: [] }) }
});
mock.module(local('../model-field.tsx'), { defaultExport: () => null });
mock.module(local('../recipe-roles.tsx'), { defaultExport: () => null });

const { default: RecipeVariantDrawer } =
  await import('../recipe-variant-drawer.tsx');
const { formToVariant, variantToForm, deploymentToForm } =
  await import('../custom-recipe.ts');

const mountDrawer = async (props: any) => {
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
  controls.clear();
  await act(async () =>
    root.render(createElement(RecipeVariantDrawer, { open: true, ...props }))
  );
  return async () => {
    await act(async () => root.unmount());
    dom.window.close();
  };
};

test('editing an existing MindIE recipe with a custom image preserves deployment.image_name on rename', async (t) => {
  const base: any = {
    name: 'mindie-img',
    backend: 'MindIE',
    repo_id: 'org/Model',
    source: 'huggingface',
    backend_parameters: [],
    env: {},
    deployment: { image_name: 'registry.example.com/mindie:custom' },
    features: [],
    default_features: [],
    default_modes: {},
    requires_hf_access: false,
    verification: 'custom-provided',
    origin: { source: 'custom' }
  };
  let submitted: any;
  t.after(
    await mountDrawer({
      title: 'Edit',
      initialValues: variantToForm(base),
      base,
      takenNames: [],
      onCancel: () => {},
      onOk: async (values: any) => {
        submitted = formToVariant(values, [], base);
      }
    })
  );
  assert.equal(
    controls.get('models.form.customImage')?.value,
    'registry.example.com/mindie:custom'
  );
  await act(async () => {
    controls
      .get('models.recipe.manage.displayName')
      .onChange({ target: { value: 'mindie-img-renamed' } });
  });
  await act(async () => {
    submitFn?.();
  });
  assert.equal(submitted.name, 'mindie-img-renamed');
  assert.deepEqual(submitted.deployment, {
    image_name: 'registry.example.com/mindie:custom'
  });
});

test('switching backend clears stale model-level image_name and run_command', async (t) => {
  const base: any = {
    name: 'vllm-img',
    backend: 'vLLM',
    repo_id: 'org/Model',
    source: 'huggingface',
    backend_parameters: [],
    env: {},
    deployment: {
      image_name: 'vllm/vllm-openai:nightly',
      run_command: 'vllm serve {{model_path}}'
    },
    features: [],
    default_features: [],
    default_modes: {},
    requires_hf_access: false,
    verification: 'custom-provided',
    origin: { source: 'custom' }
  };
  t.after(
    await mountDrawer({
      title: 'Edit',
      initialValues: variantToForm(base),
      base,
      takenNames: [],
      onCancel: () => {},
      onOk: async () => {}
    })
  );
  assert.equal(
    controls.get('models.form.customImage')?.value,
    'vllm/vllm-openai:nightly'
  );
  await act(async () => {
    controls.get('models.form.backend').onChange('SGLang');
  });
  assert.equal(controls.get('models.form.customImage')?.value, undefined);
  assert.equal(controls.get('backend.runCommand')?.value, undefined);
});

test('saving from deployment without base preserves standalone run_command on submit', async (t) => {
  const initialValues = deploymentToForm(
    {
      source: 'huggingface',
      huggingface_repo_id: 'org/Model',
      name: 'vllm-cmd',
      backend: 'vLLM',
      backend_version: '0.12.0',
      run_command: 'vllm serve {{model_path}} --port {{port}}'
    },
    {}
  );
  let submitted: any;
  t.after(
    await mountDrawer({
      title: 'Save as Recipe',
      initialValues,
      takenNames: [],
      onCancel: () => {},
      onOk: async (values: any) => {
        submitted = formToVariant(values, []);
      }
    })
  );
  await act(async () => {
    submitFn?.();
  });
  assert.equal(submitted.backend_version, '==0.12.0');
  assert.deepEqual(submitted.deployment, {
    run_command: 'vllm serve {{model_path}} --port {{port}}'
  });
});
