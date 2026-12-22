import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, forwardRef, Fragment, useContext } from 'react';
import { createRoot } from 'react-dom/client';
import type { LoraOptionGroup } from '../../services/use-query-lora-list';

const passChildren = ({ children }: any) =>
  createElement(Fragment, null, children);
const empty = () => null;
const ScrollSpyTabs = forwardRef((props: any, _ref) => passChildren(props));
const InputField = ({ value }: any) =>
  createElement('span', null, String(value ?? ''));
let addAdapter: () => void;
let adapterRows: any[];
let adapterOptions: LoraOptionGroup[] = [];
let mountAdvanced = true;
const modes = [
  {
    name: 'vllm-nixl',
    backends: ['vLLM'],
    display_name: 'vLLM + NIXL',
    gpu_filters: { vendor: ['nvidia'] }
  },
  { name: 'vllm-other', backends: ['vLLM'], display_name: 'vLLM + Other' },
  { name: 'sglang-nixl', backends: ['SGLang'], display_name: 'SGLang + NIXL' }
];
const backendItems = [
  ...['vLLM', 'SGLang', 'llama-box'].map((backend_name) => ({
    backend_name,
    backend_source: 'built_in',
    is_built_in: true,
    versions: [{ version: '0.18.0' }]
  })),
  {
    backend_name: 'plain-engine',
    backend_source: 'custom',
    is_built_in: false
  },
  {
    backend_name: 'vendor-vllm',
    backend_source: 'community',
    is_built_in: false,
    backend_family: 'vLLM',
    default_backend_param: ['--vendor-default=1'],
    versions: [{ version: 'nightly' }]
  },
  {
    backend_name: 'vendor-sglang',
    backend_source: 'custom',
    is_built_in: false,
    backend_family: 'SGLang'
  }
];
const defaultResolution = async ({ backend }: any) => ({
  mode: modes.find((mode) => mode.backends.includes(backend))?.name,
  vendor: 'NVIDIA',
  candidate_vendors: ['NVIDIA'],
  cluster_vendors: ['NVIDIA'],
  options: []
});
let resolveMode = defaultResolution;
const resolutionRequests = mock.fn((params: any) => resolveMode(params));
mock.module('@gpustack/core-ui', {
  namedExports: {
    AlertBlockInfo: ({ message }: any) => createElement('div', null, message),
    CheckboxField: ({ label, checked, onChange }: any) =>
      createElement('input', {
        type: 'checkbox',
        'aria-label': label,
        checked: checked ?? false,
        onChange
      }),
    LabelSelector: empty,
    CollapsePanel: ({ items, activeKey }: any) =>
      items.map((item: any) => {
        if (item.key === 'advanced') {
          const expanded = activeKey.includes(item.key);
          return mountAdvanced && (expanded || item.forceRender)
            ? createElement(
                'div',
                { key: item.key, hidden: !expanded },
                item.children
              )
            : null;
        }
        return createElement(Fragment, { key: item.key }, item.children);
      }),
    ScrollSpyTabs,
    MetadataList: ({ dataList, onAdd, children }: any) => {
      addAdapter = onAdd;
      adapterRows = dataList.map(
        (item: any, index: number) => children(item, index).props
      );
      return createElement('div', { 'data-field': 'lora_list' });
    },
    IconFont: empty,
    LabelInfo: empty,
    Select: ({ value, onChange, options }: any) =>
      createElement(
        'select',
        {
          value: value ?? '',
          onChange: (event: any) => onChange(event.target.value)
        },
        createElement('option', { value: '' }),
        options?.map((option: any) =>
          createElement(
            'option',
            { key: option.value, value: option.value },
            option.label
          )
        )
      ),
    useAppUtils: () => ({ getRuleMessage: (_: string, id: string) => id }),
    useWrapperContext: () => ({ getScrollElementScrollableHeight: () => 800 })
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ messages: {}, formatMessage: ({ id }: any) => id })
  }
});
mock.module('antd-style', {
  namedExports: { createStyles: () => () => ({ styles: {} }) }
});
mock.module(new URL('../../../../config/index.ts', import.meta.url).href, {
  namedExports: {
    PageAction: { CREATE: 'create', EDIT: 'edit', COPY: 'copy' },
    StatusMaps: {}
  }
});
mock.module(
  new URL('../../../cluster-management/config/index.ts', import.meta.url).href,
  {
    namedExports: { ProviderValueMap: { Docker: 'Docker' } }
  }
);
const spanningRequests = mock.fn(async (_params: any) => null);
const queryBackendList = mock.fn(async () => ({ items: backendItems }));
const queryPDModes = mock.fn(async () => ({ items: modes }));
mock.module(new URL('../../apis/index.ts', import.meta.url).href, {
  namedExports: {
    resolvePDMode: resolutionRequests,
    queryPDModes,
    queryBackendList,
    queryModelSpanningRoles: spanningRequests
  }
});
mock.module(
  new URL('../../../backends/config/index.ts', import.meta.url).href,
  {
    namedExports: {
      BackendSourceValueMap: { CUSTOM: 'custom', USER_DEFINED: 'user_defined' },
      BackendSourceLabelMap: {}
    }
  }
);
mock.module(
  new URL('../../hooks/use-form-initial-values.ts', import.meta.url).href,
  {
    namedExports: {
      useGenerateGPUOptions: () => ({
        gpuOptions: [],
        workerLabelOptions: [],
        getGPUOptionList: async () => {}
      })
    }
  }
);
mock.module(
  new URL('../../services/use-query-context-length.ts', import.meta.url).href,
  {
    namedExports: { useQueryContextLength: () => ({}) }
  }
);

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  Element: { configurable: true, value: dom.window.Element },
  SVGElement: { configurable: true, value: dom.window.SVGElement },
  Node: { configurable: true, value: dom.window.Node },
  MutationObserver: { configurable: true, value: dom.window.MutationObserver },
  ShadowRoot: { configurable: true, value: dom.window.ShadowRoot },
  getComputedStyle: { configurable: true, value: dom.window.getComputedStyle },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
dom.window.matchMedia = (media) => ({
  matches: false,
  media,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false
});
after(() => dom.window.close());
const { Form } = await import('antd');
const { FormContext } = await import('../../config/form-context.ts');
const { createDefaultRoles, rolesFormToPayload } =
  await import('../roles/transform.ts');
let context: any;
mock.module(new URL('../basic.tsx', import.meta.url).href, {
  defaultExport: function BasicFormMock() {
    context = useContext(FormContext);
    return [
      'backend',
      'backend_version',
      'cluster_id',
      'replicas',
      'description',
      'name',
      'source',
      'local_path'
    ].map((name) =>
      createElement(
        Form.Item,
        { key: name, name, hidden: true },
        createElement(InputField)
      )
    );
  }
});
// Keep the real role tabs and their mount/unmount behavior. Override editors
// are irrelevant here; these leaves register the same identity fields.
const RoleFields = ({ index }: any) =>
  ['name', 'replicas'].map((field) =>
    createElement(
      Form.Item,
      { key: field, name: ['roles', index, field], hidden: true },
      createElement(InputField)
    )
  );
for (const path of ['../roles/role-form.tsx', '../roles/router-form.tsx']) {
  mock.module(new URL(path, import.meta.url).href, {
    defaultExport: RoleFields
  });
}
mock.module(new URL('../lora-list-item.tsx', import.meta.url).href, {
  defaultExport: empty
});
mock.module(
  new URL('../../services/use-query-lora-list.ts', import.meta.url).href,
  { defaultExport: () => ({ dataList: adapterOptions, fetchData() {} }) }
);
mock.module(new URL('../backend-parameters-list.tsx', import.meta.url).href, {
  defaultExport: () =>
    createElement(
      Form.Item,
      { name: 'backend_parameters' },
      createElement(InputField)
    )
});
mock.module(
  new URL('../../../_components/doc-link.tsx', import.meta.url).href,
  {
    defaultExport: empty
  }
);
mock.module(
  new URL('../../../model-routes/config/index.ts', import.meta.url).href,
  {
    namedExports: { genericReferLink: '' }
  }
);
for (const path of [
  '../../../_components/category-select.tsx',
  '../volume-mounts-list.tsx',
  '../performance.tsx',
  '../schedule-type.tsx',
  '../scheduled-scaling.tsx',
  '../gather-locality.tsx'
]) {
  mock.module(new URL(path, import.meta.url).href, { defaultExport: empty });
}
const { default: DataForm } = await import('../index.tsx');
const { normalizeLoraAdapter } = await import('../lora-form-values');

const renderForm = async (
  savedRoles = false,
  loraList: any[] = [],
  backend = 'vLLM',
  localPath?: string,
  savedMode = 'vllm-nixl'
) => {
  const view = await mountForm(
    {
      backend,
      lora_list: loraList,
      local_path: localPath,
      ...(savedRoles
        ? { roles: createDefaultRoles(), disaggregation: { mode: savedMode } }
        : {})
    },
    savedRoles || loraList.length ? 'edit' : 'create'
  );
  await view.loadBackends();
  return view;
};

const mountForm = async (
  values: Record<string, unknown>,
  action: 'edit' | 'create' = 'edit'
) => {
  const root = createRoot(dom.window.document.getElementById('root')!);
  const ref: any = { current: null };
  const evaluated: any[] = [];
  const changed = mock.fn();
  const submitted = mock.fn((values: any) =>
    JSON.parse(JSON.stringify(values))
  );
  const initialValues: any = {
    cluster_id: 1,
    replicas: 1,
    source: 'local_path',
    name: 'model',
    ...values
  };
  await act(async () =>
    root.render(
      createElement(DataForm, {
        ref,
        initialValues,
        source: 'local_path',
        action,
        formKey: 'deployment',
        isGGUF: false,
        clusterList: [],
        onOk: submitted,
        onValuesChange: changed,
        onBackendChange() {
          const values = ref.current.form.getFieldsValue(true);
          evaluated.push(rolesFormToPayload(values.roles, values));
        }
      })
    )
  );
  const loadBackends = async (
    items: typeof backendItems | Error = backendItems
  ) => {
    queryBackendList.mock.mockImplementationOnce(async () => {
      if (items instanceof Error) throw items;
      return { items };
    });
    await act(async () => ref.current.getBackendOptions({ cluster_id: 1 }));
  };
  const toggle = async () => {
    await act(async () =>
      (
        dom.window.document.querySelector('[role="switch"]') as HTMLElement
      ).click()
    );
    // The enable handler waits for conditional fields to register before evaluation.
    await act(async () => new Promise((resolve) => setTimeout(resolve, 110)));
  };
  const changeBackend = async (
    backend: string,
    default_env?: Record<string, string>,
    extraOption?: Record<string, any>
  ) => {
    let pending: any;
    await act(async () => {
      ref.current.form.setFieldValue('backend', backend);
      pending = context.onBackendChange(backend, {
        ...context.flatBackendOptions.find(
          (option: any) => option.value === backend
        ),
        default_env,
        ...extraOption
      });
    });
    await act(async () => pending);
  };
  const submit = async () => {
    submitted.mock.resetCalls();
    await act(async () => {
      await ref.current.form.validateFields();
      ref.current.submit();
    });
    return submitted.mock.calls.at(-1)?.result;
  };
  return {
    root,
    ref,
    evaluated,
    changed,
    toggle,
    changeBackend,
    submit,
    loadBackends
  };
};

const savedVendor = {
  backend: 'vendor-vllm',
  backend_version: 'nightly',
  request_priority_mode: 'AUTO'
};
const partialList = backendItems.filter(
  (item) => item.backend_name !== savedVendor.backend
);

test('editing replicas preserves priority until the selected backend definition arrives', async (t) => {
  const { root, ref, submit, loadBackends, changeBackend } =
    await mountForm(savedVendor);
  t.after(async () => act(async () => root.unmount()));
  await act(async () => ref.current.form.setFieldValue('replicas', 2));
  const checkSaved = async () => {
    const payload = await submit();
    assert.equal(payload.replicas, 2);
    assert.equal(payload.backend, savedVendor.backend);
    assert.equal(payload.backend_version, 'nightly');
    assert.equal(payload.request_priority_mode, 'AUTO');
  };
  assert.equal(
    ref.current.form.getFieldsValue().request_priority_mode,
    undefined
  );
  await checkSaved();
  for (const items of [new Error('offline'), [], partialList, backendItems]) {
    await loadBackends(items);
    await checkSaved();
  }
  await changeBackend('plain-engine');
  assert.equal((await submit()).request_priority_mode, 'OFF');
});

test('missing definitions do not undo a priority opt-out or carry AUTO to different engines', async (t) => {
  const { root, ref, submit, loadBackends } = await mountForm({
    ...savedVendor,
    roles: createDefaultRoles(),
    disaggregation: { mode: 'custom' }
  });
  t.after(async () => act(async () => root.unmount()));
  const form = ref.current.form;
  await act(async () => {
    form.setFieldValue(['roles', 1, 'overrides', 'backend'], true);
    form.setFieldValue(['roles', 1, 'backend'], 'vendor-sglang');
  });
  assert.equal((await submit()).request_priority_mode, 'OFF');
  await loadBackends();
  assert.equal((await submit()).request_priority_mode, 'OFF');
  await act(async () => form.setFieldValue('roles', createDefaultRoles()));
  await act(async () => {
    document
      .querySelector<HTMLInputElement>(
        '[aria-label="models.form.requestPriorityMode"]'
      )!
      .click();
  });
  await loadBackends([]);
  assert.equal((await submit()).request_priority_mode, 'OFF');
});

test('a cached PD recipe survives missing definitions for inherited and independent engines', async () => {
  const roles = createDefaultRoles().map((role) =>
    role.name === 'decode'
      ? {
          ...role,
          backend: savedVendor.backend,
          backend_version: savedVendor.backend_version,
          overrides: { ...role.overrides, backend: true }
        }
      : role
  );
  const saved = {
    backend: 'vLLM',
    request_priority_mode: 'DECREASE',
    roles,
    disaggregation: { mode: 'vllm-nixl' }
  };
  const first = await mountForm(saved);
  await act(async () => first.root.unmount());
  const calls = queryPDModes.mock.callCount();
  assert.ok(calls > 0);
  resolutionRequests.mock.resetCalls();
  const { root, ref, submit, loadBackends } = await mountForm(saved);
  try {
    assert.equal(queryPDModes.mock.callCount(), calls);
    await act(async () =>
      ref.current.form.setFieldValue('description', 'updated')
    );
    for (const items of [new Error('offline'), [], partialList]) {
      await loadBackends(items);
      assert.equal(resolutionRequests.mock.callCount(), 0);
      const payload = await submit();
      assert.equal(payload.description, 'updated');
      assert.equal(payload.disaggregation.mode, 'vllm-nixl');
      assert.equal(payload.request_priority_mode, 'DECREASE');
      const decode = payload.roles.find((role: any) => role.name === 'decode');
      assert.equal(decode.backend, 'vendor-vllm');
      assert.equal(decode.backend_version, 'nightly');
    }
    await loadBackends();
    assert.equal(resolutionRequests.mock.callCount(), 1);
    assert.equal((await submit()).request_priority_mode, 'AUTO');
  } finally {
    await act(async () => root.unmount());
  }
});

test('PD still checks known engines and hardware, and revalidates a late family mismatch', async (t) => {
  const { root, ref, loadBackends, submit } = await mountForm({
    ...savedVendor,
    roles: createDefaultRoles(),
    disaggregation: { mode: 'vllm-nixl' }
  });
  t.after(async () => act(async () => root.unmount()));
  const form = ref.current.form;
  const mode = ['disaggregation', 'mode'];
  const expectError = async (reason: string) => {
    await act(async () => {
      await assert.rejects(form.validateFields([mode]));
    });
    assert.deepEqual(form.getFieldError(mode), [reason]);
  };
  assert.equal((await submit()).request_priority_mode, 'AUTO');
  await act(async () =>
    form.setFieldValue(['disaggregation', 'vendor'], 'ascend')
  );
  await expectError('models.form.pd.mode.runtime.mismatch');
  await act(async () => {
    form.setFieldValue(['disaggregation', 'vendor'], undefined);
    form.setFieldValue(['roles', 1, 'overrides', 'backend'], true);
    form.setFieldValue(['roles', 1, 'backend'], 'SGLang');
  });
  await expectError('models.form.pd.mode.backend.mismatch');
  await act(async () => form.setFieldValue('roles', createDefaultRoles()));
  assert.equal((await submit()).disaggregation.mode, 'vllm-nixl');
  await loadBackends(
    backendItems.map((item) =>
      item.backend_name === savedVendor.backend
        ? { ...item, backend_family: 'SGLang' }
        : item
    )
  );
  assert.deepEqual(form.getFieldError(mode), [
    'models.form.pd.mode.backend.mismatch'
  ]);
  await expectError('models.form.pd.mode.backend.mismatch');
});

for (const [backend, engine, mode] of [
  ['vendor-vllm', 'vLLM', 'vllm-nixl'],
  ['vendor-sglang', 'SGLang', 'sglang-nixl']
]) {
  test(`${backend} uses ${engine} controls and keeps its identity in ordinary and PD payloads`, async () => {
    const { root, ref, toggle, changeBackend, submit } = await renderForm();
    const distributed = () =>
      dom.window.document.querySelector<HTMLInputElement>(
        '[aria-label="resources.form.enableDistributedInferenceAcrossWorkers"]'
      );
    try {
      await changeBackend(backend);
      const option = context.flatBackendOptions.find(
        (item: any) => item.value === backend
      );
      assert.equal(option.backend_family, engine);
      assert.equal(option.isBuiltIn, false);
      assert.ok(
        context.backendOptions
          .find((item: any) => item.value === option.backend_source)
          .options.includes(option)
      );
      assert.ok(distributed());
      if (option.versions.length) {
        await act(async () =>
          ref.current.form.setFieldValue(
            'backend_version',
            option.versions[0].value
          )
        );
      }
      const ordinary = await submit();
      assert.equal(ordinary.backend, backend);
      if (option.versions.length)
        assert.equal(ordinary.backend_version, 'nightly');
      assert.equal(ref.current.getEvaluationValues().backend, backend);
      assert.equal(ordinary.distributed_inference_across_workers, true);
      assert.equal(ordinary.native_anthropic_api, false);
      assert.equal(ordinary.request_priority_mode, 'AUTO');
      assert.equal('backend_family' in ordinary, false);
      assert.deepEqual(
        ordinary.backend_parameters,
        option.default_backend_param ?? []
      );

      await act(async () => distributed()!.click());
      assert.equal(
        ref.current.getEvaluationValues().distributed_inference_across_workers,
        false
      );
      assert.equal(
        (await submit()).distributed_inference_across_workers,
        false
      );
      await toggle();
      const pd = await submit();
      assert.equal(pd.disaggregation.mode, mode);
      assert.equal(pd.backend, backend);
      assert.ok(pd.roles.every((role: any) => role.backend == null));

      await changeBackend('plain-engine');
      assert.equal(distributed(), null);
      assert.equal(ref.current.form.getFieldValue('roles'), null);
      assert.equal(ref.current.form.getFieldValue('disaggregation'), null);
      const generic = await submit();
      assert.deepEqual(generic.backend_parameters, []);
      assert.equal(generic.distributed_inference_across_workers, undefined);
      assert.equal(dom.window.document.querySelector('[role="switch"]'), null);
      await changeBackend(backend);
      assert.equal(distributed()?.checked, true);
    } finally {
      await act(async () => root.unmount());
    }
  });
}

test('loading an independent backend definition preserves its saved compatible recipe', async () => {
  resolutionRequests.mock.resetCalls();
  const { root, ref, submit } = await renderForm(
    true,
    [],
    'vendor-vllm',
    undefined,
    'vllm-other'
  );
  try {
    const payload = await submit();
    assert.equal(payload.disaggregation.mode, 'vllm-other');
    assert.deepEqual(
      resolutionRequests.mock.calls.map(
        ({ arguments: [params] }) => params.backend
      ),
      ['vLLM']
    );
    const form = ref.current.form;
    await act(async () =>
      form.setFieldValue(
        'roles',
        form.getFieldValue('roles').map((role: any) =>
          role.name === 'router'
            ? role
            : {
                ...role,
                backend: 'vendor-sglang',
                overrides: { ...role.overrides, backend: true }
              }
        )
      )
    );
    const updated = await submit();
    assert.equal(updated.backend, 'vendor-vllm');
    assert.equal(updated.disaggregation.mode, 'sglang-nixl');
    assert.ok(
      updated.roles
        .filter((role: any) => role.name !== 'router')
        .every((role: any) => role.backend === 'vendor-sglang')
    );
  } finally {
    await act(async () => root.unmount());
  }
});

for (const savedRoles of [false, true]) {
  test(`backend round trip clears PD and allows rebuilding named roles (${savedRoles ? 'edit' : 'create'})`, async () => {
    const { root, ref, evaluated, toggle, changeBackend, submit } =
      await renderForm(savedRoles);
    try {
      if (!savedRoles) await toggle();
      assert.deepEqual(
        ref.current.form.getFieldValue('roles').map((role: any) => role.name),
        ['prefill', 'decode', 'router']
      );
      await changeBackend('llama-box');
      assert.equal(ref.current.form.getFieldValue('roles'), null);
      assert.equal(ref.current.form.getFieldValue('disaggregation'), null);
      await changeBackend('vLLM');
      assert.equal(
        dom.window.document
          .querySelector('[role="switch"]')
          ?.getAttribute('aria-checked'),
        'false'
      );
      assert.deepEqual(evaluated, [null, null]);
      const plainPayload = await submit();
      assert.equal(plainPayload.backend, 'vLLM');
      assert.equal(plainPayload.roles, null);
      assert.equal(plainPayload.disaggregation, null);
      await toggle();
      const values = ref.current.form.getFieldsValue(true);
      assert.deepEqual(
        rolesFormToPayload(values.roles, values)?.map((role) => role.name),
        ['prefill', 'decode', 'router']
      );
      assert.equal(values.disaggregation.mode, 'vllm-nixl');
      const pdPayload = await submit();
      assert.equal(pdPayload.disaggregation.mode, 'vllm-nixl');
      assert.deepEqual(
        pdPayload.roles.map(({ name, replicas }: any) => ({ name, replicas })),
        [
          { name: 'prefill', replicas: 1 },
          { name: 'decode', replicas: 1 },
          { name: 'router', replicas: 1 }
        ]
      );
      for (const role of pdPayload.roles) {
        for (const key of [
          'overrides',
          'scheduleType',
          'manualGpuMode',
          '__injected'
        ]) {
          assert.equal(Object.hasOwn(role, key), false);
        }
      }
    } finally {
      await act(async () => root.unmount());
    }
  });
}

test('switching between PD-capable backends preserves role edits', async () => {
  const { root, ref, toggle, changeBackend } = await renderForm();
  try {
    await toggle();
    await act(async () =>
      ref.current.form.setFieldValue(['roles', 0, 'replicas'], 4)
    );
    await changeBackend('SGLang');
    assert.equal(ref.current.form.getFieldValue(['roles', 0, 'replicas']), 4);
    assert.equal(
      ref.current.form.getFieldValue(['disaggregation', 'mode']),
      'sglang-nixl'
    );
    assert.equal(
      dom.window.document
        .querySelector('[role="switch"]')
        ?.getAttribute('aria-checked'),
      'true'
    );
  } finally {
    await act(async () => root.unmount());
  }
});

test('switching top-level PD backend clears inherited role engine parameters while keeping independent roles and scheduling', async () => {
  const { root, ref, changeBackend, submit } = await renderForm(true);
  try {
    await act(async () => {
      ref.current.form.setFieldValue('roles', [
        {
          name: 'prefill',
          replicas: 2,
          backend: 'vLLM',
          backend_version: '0.18.0',
          backend_parameters: ['--gpu-memory-utilization=0.6'],
          env: { VLLM_KEEP: '1' },
          overrides: { backend: true, parameters: true }
        },
        {
          name: 'decode',
          replicas: 3,
          backend: null,
          backend_version: '0.18.0',
          backend_parameters: ['--gpu-memory-utilization=0.5'],
          env: { VLLM_DECODE_ONLY: '1' },
          env_mode: 'merge',
          default_suppressions: {
            backend_parameters: ['--kv-transfer-config'],
            env: ['UCX_NET_DEVICES']
          },
          overrides: { backend: true, parameters: true }
        },
        {
          name: 'router',
          replicas: 1,
          backend: null,
          backend_parameters: ['--prefill-policy=cache_aware'],
          env: { ROUTER_OLD: '1' },
          default_suppressions: {
            backend_parameters: ['--policy'],
            env: []
          },
          overrides: { backend: false, parameters: true }
        },
        {
          name: 'encoder',
          replicas: 1,
          backend: null,
          backend_parameters: ['--gpu-memory-utilization=0.4'],
          env: { VLLM_USE_V1: '1' },
          env_mode: 'replace',
          default_suppressions: {
            backend_parameters: ['--ec-transfer-config'],
            env: []
          },
          overrides: { backend: false, parameters: true }
        }
      ]);
    });

    await changeBackend('SGLang');
    const roles = ref.current.form.getFieldValue('roles');
    const byName = Object.fromEntries(roles.map((r: any) => [r.name, r]));

    // Inheriting engine roles (including legacy partial override on decode) reset engine settings
    assert.deepEqual(byName.encoder.backend_parameters, []);
    assert.deepEqual(byName.encoder.env, {});
    assert.equal(byName.encoder.env_mode, 'merge');
    assert.equal(byName.encoder.default_suppressions, undefined);

    assert.equal(byName.decode.replicas, 3);
    assert.equal(byName.decode.backend, null);
    assert.equal(byName.decode.backend_version, null);
    assert.deepEqual(byName.decode.backend_parameters, []);
    assert.deepEqual(byName.decode.env, {});
    assert.equal(byName.decode.default_suppressions, undefined);

    // Inheriting router also resets old router parameters when engine roles switched
    assert.deepEqual(byName.router.backend_parameters, []);
    assert.deepEqual(byName.router.env, {});
    assert.equal(byName.router.default_suppressions, undefined);

    // Explicit independent backend role stays intact
    assert.equal(byName.prefill.replicas, 2);
    assert.equal(byName.prefill.backend, 'vLLM');
    assert.equal(byName.prefill.backend_version, '0.18.0');
    assert.deepEqual(byName.prefill.backend_parameters, [
      '--gpu-memory-utilization=0.6'
    ]);
    assert.deepEqual(byName.prefill.env, { VLLM_KEEP: '1' });

    // Mixed engines (prefill=vLLM, decode/encoder=SGLang) require custom transport to submit
    await act(async () =>
      ref.current.form.setFieldValue(['disaggregation', 'mode'], 'custom')
    );
    const payload = await submit();
    const submittedDecode = payload.roles.find((r: any) => r.name === 'decode');
    assert.equal(submittedDecode.backend_parameters, null);
    assert.equal(submittedDecode.default_suppressions, undefined);
    const submittedPrefill = payload.roles.find(
      (r: any) => r.name === 'prefill'
    );
    assert.deepEqual(submittedPrefill.backend_parameters, [
      '--gpu-memory-utilization=0.6'
    ]);
  } finally {
    await act(async () => root.unmount());
  }
});

test('leaving PD for another engine applies its ordinary environment defaults and keeps the explicit opt-out', async () => {
  const { root, ref, changeBackend } = await renderForm(true);
  const env = { GPUSTACK_SKIP_MODEL_EVALUATION: '1' };
  try {
    await act(async () => ref.current.form.setFieldValue('env', env));
    await changeBackend('llama-box', {
      LLAMA_BOX_LOG_LEVEL: 'info',
      GPUSTACK_SKIP_MODEL_EVALUATION: '0'
    });
    assert.equal(ref.current.form.getFieldValue('roles'), null);
    assert.deepEqual(ref.current.form.getFieldValue('env'), {
      LLAMA_BOX_LOG_LEVEL: 'info',
      ...env
    });
  } finally {
    await act(async () => root.unmount());
  }
});

test('a late PD resolution cannot restore configuration after backend change', async () => {
  const { root, ref, toggle, changeBackend } = await renderForm();
  let finishResolution!: (value: any) => void;
  resolveMode = () =>
    new Promise((resolve) => {
      finishResolution = resolve;
    });
  try {
    await toggle();
    assert.ok(finishResolution);
    await changeBackend('llama-box');
    await act(async () =>
      finishResolution({ mode: 'vllm-nixl', vendor: 'NVIDIA' })
    );
    assert.equal(ref.current.form.getFieldValue('roles'), null);
    assert.equal(ref.current.form.getFieldValue('disaggregation'), null);
    await changeBackend('vLLM');
    assert.equal(
      dom.window.document
        .querySelector('[role="switch"]')
        ?.getAttribute('aria-checked'),
      'false'
    );
  } finally {
    resolveMode = defaultResolution;
    await act(async () => root.unmount());
  }
});

const loraList = [
  {
    lora_name: 'adapter',
    source: 'huggingface',
    lora_repo_name: 'org/adapter'
  }
];
const loraNotice = 'models.form.pd.lora.cleared';

const apiAdapterFields = {
  huggingface_filename: null,
  model_scope_file_path: null,
  local_path: null,
  path: null,
  model_file_id: null
};
const hfAdapter = { ...loraList[0], huggingface_filename: 'hf/adapter.bin' };
const msAdapter = {
  source: 'model_scope',
  lora_name: 'ms',
  lora_repo_name: 'org/ms',
  model_scope_file_path: 'ms/adapter.bin'
};

test('healthy API LoRA entries keep their identity and values on mount', async () => {
  const adapters = [
    { ...apiAdapterFields, ...hfAdapter },
    { ...apiAdapterFields, ...msAdapter, local_path: undefined },
    {
      ...apiAdapterFields,
      source: 'local_path',
      lora_name: 'local',
      lora_repo_name: '/models/local',
      local_path: '/models/local'
    }
  ];
  const { root, ref, changed } = await renderForm(
    false,
    adapters,
    'vLLM',
    '/models/base'
  );
  try {
    assert.deepEqual(ref.current.form.getFieldValue('lora_list'), adapters);
    for (const adapter of adapters) {
      assert.equal(normalizeLoraAdapter(adapter, '/models/base'), adapter);
    }
    assert.equal(changed.mock.callCount(), 0);
  } finally {
    await act(async () => root.unmount());
  }
});

test('accepted LoRA source aliases keep selected files through mount, rename and save', async () => {
  const fallback = {
    ...hfAdapter,
    lora_name: 'fallback',
    lora_repo_name: 'org/fallback'
  };
  const unknown = {
    source: 'othersource',
    lora_name: 'unknown',
    lora_repo_name: 'org/unknown',
    huggingface_filename: 'unknown/hf.bin',
    model_scope_file_path: 'unknown/ms.bin',
    local_path: '/models/unknown'
  };
  const adapters = [
    { ...apiAdapterFields, ...hfAdapter, source: 'HuggingFace' },
    { ...apiAdapterFields, ...fallback, source: '' },
    { ...apiAdapterFields, ...msAdapter, source: 'Model_Scope' },
    { ...unknown, source: 'OtherSource' }
  ];
  adapterOptions = [
    {
      label: 'Local',
      value: 'local_path',
      isParent: true,
      children: [
        {
          label: 'org/adapter',
          value: 'org/adapter',
          source: 'huggingface',
          isParent: false
        }
      ]
    }
  ];
  const { root, ref, changed, submit } = await renderForm(
    false,
    adapters,
    'vLLM',
    '/models/base'
  );
  try {
    assert.deepEqual(ref.current.form.getFieldValue('lora_list'), adapters);
    assert.deepEqual(adapterRows[0].item.value, ['local_path', 'org/adapter']);
    assert.equal(adapterRows[0].item.source, 'huggingface');
    assert.deepEqual(adapterRows[1].item.value, [
      'huggingface',
      'org/fallback'
    ]);
    assert.deepEqual((await submit()).lora_list, adapters);

    await act(async () =>
      adapterRows[0].onChange({ value: ['huggingface', 'org/adapter'] })
    );
    for (const lora_name of ['renamed', 'adapter']) {
      await act(async () => adapterRows[0].onChange({ lora_name }));
      assert.equal(
        changed.mock.calls.at(-1)?.arguments[0].lora_list[0].lora_name,
        lora_name
      );
    }
    const formAdapters = ref.current.form.getFieldValue('lora_list');
    assert.deepEqual(formAdapters, [hfAdapter, fallback, msAdapter, unknown]);
    assert.deepEqual((await submit()).lora_list, formAdapters);

    await act(async () => adapterRows[0].onChange({ source: 'model_scope' }));
    assert.deepEqual(ref.current.form.getFieldValue('lora_list')[0], {
      ...loraList[0],
      source: 'model_scope'
    });
  } finally {
    adapterOptions = [];
    await act(async () => root.unmount());
  }
});

test('local LoRA selections submit independent paths and keep cached repo sources', async () => {
  const { root, submit } = await renderForm(false, [], 'vLLM', '/models/base');
  try {
    for (const [name, source, repo] of [
      ['one', 'local_path', '/models/one'],
      ['two', 'local_path', '/models/two'],
      ['cached', 'huggingface', 'org/adapter']
    ]) {
      await act(async () => addAdapter());
      await act(async () =>
        adapterRows.at(-1).onChange({
          value: ['local_path', repo],
          source,
          lora_name: name
        })
      );
    }
    const payload = await submit();
    assert.equal(payload.local_path, '/models/base');
    assert.deepEqual(
      payload.lora_list.map((item: any) => item.local_path),
      ['/models/one', '/models/two', undefined]
    );
    assert.deepEqual(payload.lora_list[2], {
      lora_name: 'cached',
      source: 'huggingface',
      lora_repo_name: 'org/adapter'
    });
  } finally {
    await act(async () => root.unmount());
  }
});

const savedAdapters = [
  {
    source: 'local_path',
    lora_name: 'old',
    local_path: '/models/base',
    lora_repo_name: '/models/old',
    huggingface_filename: '',
    model_scope_file_path: 'stale.bin'
  },
  {
    source: 'local_path',
    lora_name: 'explicit',
    local_path: '/models/explicit'
  },
  {
    ...loraList[0],
    local_path: '/models/base',
    huggingface_filename: 'hf/adapter.bin',
    model_scope_file_path: 'stale.bin'
  },
  {
    source: 'model_scope',
    lora_name: 'ms',
    lora_repo_name: 'org/ms',
    local_path: '/models/base',
    huggingface_filename: 'stale.bin',
    model_scope_file_path: 'ms/adapter.bin'
  }
];
const repairedAdapters = [
  {
    source: 'local_path',
    lora_name: 'old',
    local_path: '/models/old',
    lora_repo_name: '/models/old'
  },
  { ...savedAdapters[1], lora_repo_name: '/models/explicit' },
  { ...loraList[0], huggingface_filename: 'hf/adapter.bin' },
  {
    source: 'model_scope',
    lora_name: 'ms',
    lora_repo_name: 'org/ms',
    model_scope_file_path: 'ms/adapter.bin'
  }
];

test('opening Edit repairs saved LoRA entries while Advanced is still collapsed', async () => {
  const { root, ref, submit } = await renderForm(
    false,
    savedAdapters,
    'vLLM',
    '/models/base'
  );
  try {
    assert.ok(
      dom.window.document.querySelector('[hidden] [data-field="lora_list"]')
    );
    assert.deepEqual(
      ref.current.form.getFieldValue('lora_list'),
      repairedAdapters
    );
    assert.equal(adapterRows[0].item.value[1], '/models/old');
    assert.equal(adapterRows[1].item.value[1], '/models/explicit');
    assert.deepEqual((await submit()).lora_list, repairedAdapters);
    await act(async () => adapterRows[0].onChange({ lora_name: 'renamed' }));
    const { lora_list: adapters } = await submit();
    assert.equal(adapters[0].lora_name, 'renamed');
    assert.equal(adapters[1].local_path, '/models/explicit');
    assert.equal(adapters[2].huggingface_filename, 'hf/adapter.bin');
    assert.equal(adapters[3].model_scope_file_path, 'ms/adapter.bin');
    await act(async () =>
      adapterRows[2].onChange({
        source: 'huggingface',
        value: ['local_path', 'org/adapter']
      })
    );
    assert.equal(
      (await submit()).lora_list[2].huggingface_filename,
      'hf/adapter.bin'
    );
    await act(async () =>
      adapterRows[2].onChange({
        source: 'huggingface',
        value: ['huggingface', 'org/replacement']
      })
    );
    assert.equal((await submit()).lora_list[2].huggingface_filename, undefined);
  } finally {
    await act(async () => root.unmount());
  }
});

test('saving Edit repairs stored LoRA entries even when Advanced is unmounted', async () => {
  mountAdvanced = false;
  const { root, ref, submit } = await renderForm(
    false,
    savedAdapters,
    'vLLM',
    '/models/base'
  );
  try {
    assert.equal(
      dom.window.document.querySelector('[data-field="lora_list"]'),
      null
    );
    assert.equal(ref.current.form.getFieldsValue().lora_list, undefined);
    assert.deepEqual(
      ref.current.form.getFieldValue('lora_list'),
      savedAdapters
    );
    assert.deepEqual((await submit()).lora_list, repairedAdapters);
    assert.deepEqual(
      ref.current.form.getFieldValue('lora_list'),
      savedAdapters
    );
  } finally {
    mountAdvanced = true;
    await act(async () => root.unmount());
  }
});

for (const backend of ['vLLM', 'SGLang']) {
  test(`enabling PD on a LoRA deployment explains the disabled adapter (${backend})`, async () => {
    const { root, toggle } = await renderForm(false, loraList, backend);
    try {
      assert.ok(dom.window.document.querySelector('[data-field="lora_list"]'));
      assert.equal(
        dom.window.document.body.textContent?.includes(loraNotice),
        false
      );
      await toggle();
      assert.equal(
        dom.window.document.querySelector('[data-field="lora_list"]'),
        null
      );
      assert.ok(dom.window.document.body.textContent?.includes(loraNotice));
    } finally {
      await act(async () => root.unmount());
    }
  });

  test(`saving PD explicitly removes saved LoRA adapters after their field unmounts (${backend})`, async () => {
    const { root, toggle, submit } = await renderForm(false, loraList, backend);
    try {
      await toggle();
      const payload = await submit();
      assert.ok(payload.roles.length);
      assert.ok(payload.disaggregation.mode);
      assert.deepEqual(payload.lora_list, []);
    } finally {
      await act(async () => root.unmount());
    }
  });
}

test('enabling PD without adapters does not show a LoRA removal notice', async () => {
  const { root, toggle, submit } = await renderForm();
  try {
    await toggle();
    assert.equal(
      dom.window.document.body.textContent?.includes(loraNotice),
      false
    );
    assert.deepEqual((await submit()).lora_list, []);
  } finally {
    await act(async () => root.unmount());
  }
});

test('turning PD back off restores the adapters and removes the LoRA notice', async () => {
  const { root, toggle, submit } = await renderForm(false, loraList);
  try {
    await toggle();
    await toggle();
    assert.ok(dom.window.document.querySelector('[data-field="lora_list"]'));
    assert.equal(
      dom.window.document.body.textContent?.includes(loraNotice),
      false
    );
    const payload = await submit();
    assert.equal(payload.roles, null);
    assert.equal(payload.disaggregation, null);
    assert.equal(payload.lora_list[0].lora_name, loraList[0].lora_name);
    assert.equal(
      payload.lora_list[0].lora_repo_name,
      loraList[0].lora_repo_name
    );
  } finally {
    await act(async () => root.unmount());
  }
});

test('keeping PD enabled across engine switch keeps model-level backend_parameters empty', async () => {
  const { root, ref, changeBackend } = await renderForm(true);
  try {
    await act(async () => {
      ref.current.form.setFieldValue('disaggregation', {
        mode: 'vllm-nixl',
        topology: 'pd'
      });
    });
    await changeBackend('SGLang', undefined, {
      default_backend_param: ['--mem-fraction-static=0.8']
    });
    assert.deepEqual(ref.current.form.getFieldValue('backend_parameters'), []);
  } finally {
    await act(async () => root.unmount());
  }
});

test('rapid backend switches within 100ms ignore stale delayed callbacks', async () => {
  const { root, ref } = await renderForm(false);
  try {
    let firstChange!: Promise<void>;
    let secondChange!: Promise<void>;
    await act(async () => {
      ref.current.form.setFieldValue('backend', 'SGLang');
      firstChange = context.onBackendChange('SGLang', {
        isBuiltIn: true,
        default_backend_param: ['--stale-sglang-param']
      });
    });
    await act(async () => {
      ref.current.form.setFieldValue('backend', 'llama-box');
      secondChange = context.onBackendChange('llama-box', {
        isBuiltIn: true,
        default_backend_param: ['--latest-llamabox-param']
      });
    });
    await act(async () => Promise.all([firstChange, secondChange]));
    assert.deepEqual(ref.current.form.getFieldValue('backend_parameters'), [
      '--latest-llamabox-param'
    ]);
  } finally {
    await act(async () => root.unmount());
  }
});

test('unmounting during a pending backend change skips delayed form writes and onBackendChange', async () => {
  const { root, ref, evaluated } = await renderForm(false);
  let pendingChange!: Promise<void>;
  const formInstance = ref.current.form;
  const setFieldsSpy = mock.method(formInstance, 'setFieldsValue');
  await act(async () => {
    formInstance.setFieldValue('backend', 'llama-box');
    pendingChange = context.onBackendChange('llama-box', {
      isBuiltIn: true,
      default_backend_param: ['--after-unmount-param']
    });
  });
  await act(async () => root.unmount());
  setFieldsSpy.mock.resetCalls();
  await act(async () => pendingChange);
  assert.deepEqual(evaluated, []);
  assert.equal(setFieldsSpy.mock.callCount(), 0);
  assert.notDeepEqual(formInstance.getFieldValue('backend_parameters'), [
    '--after-unmount-param'
  ]);
});

test('switching engines settles the request priority mode on the new engines', async () => {
  const { root, ref, toggle, changeBackend } = await renderForm();
  try {
    const mode = () => ref.current.form.getFieldValue('request_priority_mode');
    const choose = async (value: string) => {
      await act(async () => {
        const input = dom.window.document.querySelector<HTMLInputElement>(
          '[aria-label="models.form.requestPriorityMode"]'
        )!;
        if (input.checked !== (value === 'AUTO')) input.click();
      });
    };
    // An ordinary deployment's engines are its backend alone: the PD role
    // list is empty there and says nothing about them.
    await changeBackend('llama-box');
    assert.equal(mode(), 'OFF');
    await changeBackend('SGLang');
    assert.equal(mode(), 'AUTO');
    await changeBackend('vLLM');
    assert.equal(mode(), 'AUTO');

    // A mode the user chose follows them across engines, and across one
    // that cannot be saved with any: the field is not even shown there.
    await choose('OFF');
    await changeBackend('llama-box');
    await changeBackend('SGLang');
    assert.equal(mode(), 'OFF');

    // Under PD the engine roles decide, the router left out.
    await choose('AUTO');
    await toggle();
    await changeBackend('vLLM');
    assert.equal(mode(), 'AUTO');
  } finally {
    await act(async () => root.unmount());
  }
});
