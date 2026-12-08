import { atom } from 'jotai';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, forwardRef, Fragment, useContext } from 'react';
import { createRoot } from 'react-dom/client';

const passChildren = ({ children }: any) =>
  createElement(Fragment, null, children);
const empty = () => null;
const ScrollSpyTabs = forwardRef((props: any, _ref) => passChildren(props));
const InputField = ({ value }: any) =>
  createElement('span', null, String(value ?? ''));
const modes = [
  { name: 'vllm-nixl', backends: ['vLLM'], display_name: 'vLLM + NIXL' },
  { name: 'sglang-nixl', backends: ['SGLang'], display_name: 'SGLang + NIXL' }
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
    CollapsePanel: ({ items }: any) =>
      items.map((item: any) =>
        createElement(Fragment, { key: item.key }, item.children)
      ),
    ScrollSpyTabs,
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
    PageAction: { CREATE: 'create', EDIT: 'edit' },
    StatusMaps: {}
  }
});
mock.module(new URL('../../../../atoms/models.ts', import.meta.url).href, {
  namedExports: { workerListAtom: atom([]) }
});
mock.module(
  new URL('../../../cluster-management/config/index.ts', import.meta.url).href,
  {
    namedExports: { ProviderValueMap: { Docker: 'Docker' } }
  }
);
const spanningRequests = mock.fn(async (_params: any) => null);
mock.module(new URL('../../apis/index.ts', import.meta.url).href, {
  namedExports: {
    resolvePDMode: resolutionRequests,
    queryPDModes: async () => ({ items: modes }),
    queryModelSpanningRoles: spanningRequests
  }
});
mock.module(
  new URL('../../hooks/use-query-backends.ts', import.meta.url).href,
  {
    defaultExport: () => ({
      backendOptions: [],
      flatBackendOptions: ['vLLM', 'SGLang', 'llama-box'].map((value) => ({
        value,
        isBuiltIn: true,
        versions: [{ value: '0.18.0', label: '0.18.0' }]
      })),
      getBackendOptions: async () => {}
    })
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
  defaultExport: () => {
    context = useContext(FormContext);
    return [
      'backend',
      'backend_version',
      'cluster_id',
      'replicas',
      'name',
      'source'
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
mock.module(new URL('../advance-config.tsx', import.meta.url).href, {
  defaultExport: ({ pdActive }: any) =>
    pdActive
      ? null
      : createElement(
          Form.Item,
          { name: 'lora_list', 'data-field': 'lora_list' },
          createElement(InputField)
        )
});
for (const path of [
  '../performance.tsx',
  '../schedule-type.tsx',
  '../scheduled-scaling.tsx',
  '../gather-locality.tsx'
]) {
  mock.module(new URL(path, import.meta.url).href, { defaultExport: empty });
}
const { default: DataForm } = await import('../index.tsx');

const renderForm = async (
  savedRoles = false,
  loraList: any[] = [],
  backend = 'vLLM'
) => {
  const root = createRoot(dom.window.document.getElementById('root')!);
  const ref: any = { current: null };
  const evaluated: any[] = [];
  const submitted = mock.fn((values: any) =>
    JSON.parse(JSON.stringify(values))
  );
  const initialValues: any = {
    backend,
    lora_list: loraList,
    cluster_id: 1,
    replicas: 1,
    source: 'local_path',
    name: 'model',
    ...(savedRoles
      ? { roles: createDefaultRoles(), disaggregation: { mode: 'vllm-nixl' } }
      : {})
  };
  await act(async () =>
    root.render(
      createElement(DataForm, {
        ref,
        initialValues,
        source: 'local_path',
        action: savedRoles || loraList.length ? 'edit' : 'create',
        formKey: 'deployment',
        isGGUF: false,
        clusterList: [],
        onOk: submitted,
        onBackendChange() {
          const values = ref.current.form.getFieldsValue(true);
          evaluated.push(rolesFormToPayload(values.roles, values));
        }
      })
    )
  );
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
        isBuiltIn: true,
        default_env,
        ...extraOption
      });
    });
    await act(async () => pending);
  };
  const submit = async () => {
    await act(async () => {
      await ref.current.form.validateFields();
      ref.current.submit();
    });
    return submitted.mock.calls.at(-1)?.result;
  };
  return { root, ref, evaluated, toggle, changeBackend, submit };
};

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
