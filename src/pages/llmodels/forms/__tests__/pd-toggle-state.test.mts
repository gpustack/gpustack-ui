import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, forwardRef, Fragment, useContext } from 'react';
import { createRoot } from 'react-dom/client';
import type { RoleFormItem } from '../../config/types';

const passChildren = ({ children }: any) =>
  createElement(Fragment, null, children);
const empty = () => null;
let scrollTarget: string | undefined;
const ScrollSpyTabs = forwardRef((props: any, ref: any) => {
  if (ref && typeof ref === 'object') {
    ref.current = {
      handleTargetChange: (target: string) => {
        scrollTarget = target;
      }
    };
  }
  return passChildren(props);
});
const InputField = ({ value }: any) =>
  createElement('span', null, String(value ?? ''));
const modes = [
  { name: 'vllm-nixl', backends: ['vLLM'], display_name: 'vLLM + NIXL' },
  {
    name: 'vllm-mooncake',
    backends: ['vLLM'],
    display_name: 'vLLM + Mooncake'
  }
];
let loadCatalog = async () => ({ items: modes });
const defaultResolution = async () => ({
  mode: 'vllm-nixl',
  vendor: 'NVIDIA',
  candidate_vendors: ['NVIDIA'],
  cluster_vendors: ['NVIDIA'],
  options: []
});
let resolveMode = defaultResolution;
let enablePreviewCommit = false;
let uncommittablePreview = false;
let customRecipeCatalog: any[] | undefined;
let lastPreviewDraft: any;
const previewCommitContext = {
  expected_saved_revision: null,
  expected_running_revision: null,
  expected_target_revision: null
};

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
    AutoComplete: InputField,
    CheckboxField: InputField,
    Input: { Input: InputField, TextArea: InputField },
    InputNumber: InputField,
    Select: ({ value, onChange, options, label }: any) =>
      createElement(
        'select',
        {
          'aria-label': label,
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
    useIntl: () => ({ messages: {}, formatMessage: ({ id }: any) => id }),
    request: async (path: string, options: any) => {
      if (!enablePreviewCommit) throw { response: { status: 404 } };
      if (path === '/pd-recipes') {
        return {
          items:
            customRecipeCatalog ??
            modes.flatMap(({ name }) =>
              ['pd', 'epd'].map((topology) => ({
                mode: name,
                topology,
                router: 'vLLM Router',
                revisions: [{ revision: 1, status: 'active' }]
              }))
            )
        };
      }
      if (path === '/pd-deployments/resolve') {
        lastPreviewDraft = options.data;
        return {
          status: uncommittablePreview ? 'needs_confirmation' : 'satisfied',
          plan: {
            mode: lastPreviewDraft.deployment.disaggregation.mode,
            topology:
              lastPreviewDraft.deployment.disaggregation.topology ?? 'pd',
            roles: {}
          },
          reasons: [],
          candidates: [],
          preview_token: uncommittablePreview ? null : 'fixture-token',
          commit_context: previewCommitContext
        };
      }
      throw new Error(path);
    }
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
  { namedExports: { ProviderValueMap: { Docker: 'Docker' } } }
);
mock.module(new URL('../../apis/index.ts', import.meta.url).href, {
  namedExports: {
    resolvePDMode: () => resolveMode(),
    queryPDModes: () => loadCatalog(),
    queryModelSpanningRoles: async () => null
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
        versions: []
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
  { namedExports: { useQueryContextLength: () => ({}) } }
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
  getComputedStyle: {
    configurable: true,
    value: (element: Element) => dom.window.getComputedStyle(element)
  },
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
const { createDefaultRoles, rolesForTopology, rolesSpecToForm } =
  await import('../roles/transform.ts');
let formContext: any;
mock.module(new URL('../basic.tsx', import.meta.url).href, {
  defaultExport: function Basic() {
    formContext = useContext(FormContext);
    return [
      'backend',
      'backend_version',
      'cluster_id',
      'replicas',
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

const cacheFields = [
  'enabled',
  'mode',
  'cache_service_id',
  'chunk_size',
  'ram_ratio',
  'ram_size'
];
// Keep the real Form, PD control, and role tabs. These leaves reproduce the
// model-cache and saved-role registrations that restore initialValues on
// unmount when the deployment Form has preserve=false.
mock.module(
  new URL('../../hooks/use-query-draftModels.ts', import.meta.url).href,
  {
    defaultExport: () => ({
      draftModelList: [],
      loading: false,
      resetDraftModels() {},
      onSearch() {}
    })
  }
);
mock.module(new URL('../roles/override-section.tsx', import.meta.url).href, {
  namedExports: { RoleSection: passChildren }
});
const { default: SpeculativeDecode } =
  await import('../speculative-decode.tsx');
mock.module(new URL('../performance.tsx', import.meta.url).href, {
  defaultExport: () =>
    createElement(
      'div',
      { 'data-panel': 'performance' },
      cacheFields.map((field) =>
        createElement(
          Form.Item,
          { key: field, name: ['extended_kv_cache', field], hidden: true },
          createElement(InputField)
        )
      ),
      createElement(SpeculativeDecode)
    )
});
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
mock.module(new URL('../roles/kv-conductor-form.tsx', import.meta.url).href, {
  defaultExport: ({ index }: { index: number }) =>
    [['name'], ['resources', 'cpu'], ['resources', 'memory']].map((path) =>
      createElement(
        Form.Item,
        { key: path.join('.'), name: ['roles', index, ...path], hidden: true },
        createElement(InputField)
      )
    )
});
mock.module(new URL('../schedule-type.tsx', import.meta.url).href, {
  defaultExport: () =>
    createElement(
      'div',
      { 'data-panel': 'scheduling' },
      [
        'gpu_selector',
        'gpu_type_selector',
        'worker_selector',
        'placement_strategy',
        'scheduleType',
        'manualGpuMode'
      ].map((name) =>
        createElement(
          Form.Item,
          { key: name, name, hidden: true },
          createElement(InputField)
        )
      )
    )
});
let changeDeploymentEnv: (env: Record<string, string>) => void;
const EnvField = ({ onChange }: any) => {
  changeDeploymentEnv = onChange;
  return null;
};
mock.module(new URL('../advance-config.tsx', import.meta.url).href, {
  defaultExport: ({ pdActive, getEnvValueFromEvent }: any) =>
    [
      'image_name',
      'run_command',
      'env',
      ...(!pdActive ? ['backend_parameters', 'lora_list'] : [])
    ].map((name) =>
      createElement(
        Form.Item,
        {
          key: name,
          name,
          hidden: true,
          getValueFromEvent: name === 'env' ? getEnvValueFromEvent : undefined
        },
        createElement(name === 'env' ? EnvField : InputField)
      )
    )
});
mock.module(new URL('../scheduled-scaling.tsx', import.meta.url).href, {
  defaultExport: () =>
    createElement(
      Form.Item,
      { name: 'scaling_schedule', hidden: true },
      createElement(InputField)
    )
});
mock.module(new URL('../gather-locality.tsx', import.meta.url).href, {
  defaultExport: empty
});
const { default: DataForm } = await import('../index.tsx');

const clone = (value: any) => JSON.parse(JSON.stringify(value));
const ordinaryCache = {
  enabled: true,
  mode: 'shared',
  cache_service_id: 5,
  chunk_size: 256,
  ram_ratio: 1.5,
  ram_size: 16
};

const renderForm = async (
  savedPD = false,
  catalog = false,
  env?: Record<string, string>,
  options?: {
    modelId?: number;
    realAction?: 'create' | 'edit' | 'copy';
    pdPlanRequired?: boolean;
    deploymentReplicas?: number;
    speculativeConfig?: Record<string, unknown>;
    extendedKVCache?: Record<string, unknown>;
    backendParameters?: string[];
    workerSelector?: Record<string, string>;
    roles?: RoleFormItem[];
    disaggregation?: {
      mode: string;
      vendor?: string;
      topology?: 'pd' | 'epd';
      features?: string[];
    };
    extraInitialValues?: Record<string, any>;
  }
) => {
  const root = createRoot(dom.window.document.getElementById('root')!);
  const ref: any = { current: null };
  const submitted = mock.fn(clone);
  const rejected = mock.fn();
  const evaluated = mock.fn((_changedValues: any, values: any) =>
    clone(values)
  );
  await act(async () =>
    root.render(
      createElement(DataForm, {
        ref,
        initialValues: catalog
          ? undefined
          : {
              backend: 'vLLM',
              cluster_id: 1,
              replicas: 1,
              source: 'local_path',
              local_path: '/models/fixture',
              name: 'model',
              env,
              backend_parameters: options?.backendParameters,
              worker_selector: options?.workerSelector,
              roles: options?.roles ?? (savedPD ? createDefaultRoles() : null),
              disaggregation: savedPD
                ? (options?.disaggregation ?? {
                    mode: 'vllm-nixl',
                    vendor: 'NVIDIA'
                  })
                : null,
              speculative_config: options?.speculativeConfig,
              extended_kv_cache:
                options?.extendedKVCache ??
                (savedPD ? { enabled: false } : clone(ordinaryCache)),
              ...options?.extraInitialValues
            },
        source: 'local_path',
        action: catalog ? 'create' : 'edit',
        realAction: options?.realAction,
        modelId: options?.modelId,
        pdPlanRequired: options?.pdPlanRequired,
        deploymentReplicas: options?.deploymentReplicas,
        formKey: catalog ? 'catalog' : 'deployment',
        isGGUF: false,
        clusterList: [],
        onOk: submitted,
        onFinishFailed: rejected,
        onValuesChange: evaluated
      })
    )
  );
  const toggle = async () => {
    await act(async () =>
      (
        dom.window.document.querySelector('[role="switch"]') as HTMLElement
      ).click()
    );
  };
  const values = () => clone(ref.current.form.getFieldsValue(true));
  const switchChecked = () =>
    dom.window.document
      .querySelector('[role="switch"]')!
      .getAttribute('aria-checked');
  const panelVisible = (panel: string) =>
    !!dom.window.document.querySelector(`[data-panel="${panel}"]`);
  const submit = async () => {
    const previousCalls = submitted.mock.callCount();
    await act(async () => {
      await ref.current.form.validateFields();
      ref.current.submit();
    });
    assert.equal(submitted.mock.callCount(), previousCalls + 1);
    return submitted.mock.calls.at(-1)!.result;
  };
  const unmount = async () => {
    await act(async () => root.unmount());
  };
  const applyCatalogSpec = async (values: any) => {
    await act(async () => {
      ref.current.applyCatalogSpec(values);
    });
  };
  return {
    ref,
    evaluated,
    submitted,
    rejected,
    values,
    toggle,
    switchChecked,
    panelVisible,
    applyCatalogSpec,
    editEnv: (env: Record<string, string>) =>
      act(async () => changeDeploymentEnv(env)),
    submit,
    unmount
  };
};

// This runs before the real catalog hook has cached its first response.
test('a delayed saved-PD catalog response cannot enable PD after it is turned off', async () => {
  let releaseCatalog!: (response: { items: typeof modes }) => void;
  loadCatalog = () =>
    new Promise((resolve) => {
      releaseCatalog = resolve;
    });
  const form = await renderForm(true);
  try {
    assert.equal(form.switchChecked(), 'true');
    await form.toggle();
    await act(async () => releaseCatalog({ items: modes }));
    assert.equal(form.switchChecked(), 'false');
    assert.equal(form.values().roles, null);
    assert.equal(form.values().disaggregation, null);
    assert.equal(form.panelVisible('performance'), true);
    const payload = await form.submit();
    assert.equal(payload.roles, null);
    assert.equal(payload.disaggregation, null);
  } finally {
    await form.unmount();
    loadCatalog = async () => ({ items: modes });
  }
});

test('deployment preserves metadata stored outside registered form fields', async () => {
  const form = await renderForm();
  try {
    const meta = { video: { family: 'minimax_h3' }, custom: 'preserved' };
    await act(async () => form.ref.current.form.setFieldValue('meta', meta));
    assert.deepEqual((await form.submit()).meta, meta);
  } finally {
    await form.unmount();
  }
});

test('enabling PD clears the saved model cache after Performance unmounts', async () => {
  const form = await renderForm();
  try {
    assert.deepEqual(form.values().extended_kv_cache, ordinaryCache);
    assert.equal(form.panelVisible('performance'), true);
    await form.toggle();
    assert.equal(form.switchChecked(), 'true');
    assert.equal(form.panelVisible('performance'), false);
    assert.deepEqual(form.values().extended_kv_cache, { enabled: false });

    const payload = await form.submit();
    assert.equal(payload.disaggregation.mode, 'vllm-nixl');
    assert.equal(payload.roles.length, 3);
    assert.deepEqual(payload.extended_kv_cache, { enabled: false });
  } finally {
    await form.unmount();
  }
});

test('automatic PD resolution publishes its mode and vendor for evaluation', async () => {
  let releaseResolution!: (
    response: Awaited<ReturnType<typeof defaultResolution>>
  ) => void;
  resolveMode = () =>
    new Promise((resolve) => {
      releaseResolution = resolve;
    });
  const form = await renderForm();
  try {
    await form.toggle();
    assert.equal(typeof releaseResolution, 'function');
    const callsBeforeResolution = form.evaluated.mock.callCount();
    assert.ok(callsBeforeResolution > 0, 'the toggle must trigger evaluation');
    await act(async () => releaseResolution(await defaultResolution()));
    assert.deepEqual(form.values().disaggregation, {
      mode: 'vllm-nixl',
      vendor: 'NVIDIA'
    });
    assert.ok(
      form.evaluated.mock.callCount() > callsBeforeResolution,
      'the resolved automatic transport must trigger evaluation'
    );
    const evaluated = form.evaluated.mock.calls.at(-1)!.result;
    assert.deepEqual(evaluated.disaggregation, {
      mode: 'vllm-nixl',
      vendor: 'NVIDIA'
    });
    assert.equal(evaluated.roles.length, 3);
    assert.deepEqual(form.values().extended_kv_cache, { enabled: false });
  } finally {
    await form.unmount();
    resolveMode = defaultResolution;
  }
});

test('opening saved PD preserves its transport without triggering evaluation', async () => {
  const form = await renderForm(true);
  try {
    assert.deepEqual(form.values().disaggregation, {
      mode: 'vllm-nixl',
      vendor: 'NVIDIA'
    });
    assert.equal(form.evaluated.mock.callCount(), 0);
  } finally {
    await form.unmount();
  }
});

test('disabling saved PD keeps the switch, store, panels, and payload off', async () => {
  const form = await renderForm(true);
  try {
    assert.equal(form.switchChecked(), 'true');
    await form.toggle();
    assert.equal(form.switchChecked(), 'false');
    assert.equal(form.values().roles, null);
    assert.equal(form.values().disaggregation, null);
    assert.equal(form.panelVisible('performance'), true);
    assert.equal(form.panelVisible('scheduling'), true);
    assert.equal(
      dom.window.document.querySelector(
        'select[aria-label="models.form.pd.mode"]'
      ),
      null
    );

    const payload = await form.submit();
    assert.equal(payload.roles, null);
    assert.equal(payload.disaggregation, null);
  } finally {
    await form.unmount();
  }
});

test('a PD round trip restores the original ordinary model cache', async () => {
  const form = await renderForm();
  try {
    await form.toggle();
    await form.toggle();
    assert.equal(form.switchChecked(), 'false');
    assert.deepEqual(form.values().extended_kv_cache, ordinaryCache);
    assert.equal(form.values().roles, null);
    assert.equal(form.values().disaggregation, null);
    const payload = await form.submit();
    assert.deepEqual(payload.extended_kv_cache, ordinaryCache);
  } finally {
    await form.unmount();
  }
});

const skipEvaluationEnv = { GPUSTACK_SKIP_MODEL_EVALUATION: '1' };

test('switching PD on preserves deployment variables and switching off keeps edits', async () => {
  const env = { ...skipEvaluationEnv, VLLM_LOGGING_LEVEL: 'INFO' };
  const form = await renderForm(false, false, env);
  try {
    await form.toggle();
    assert.deepEqual((await form.submit()).env, env);

    await act(async () => form.ref.current.form.setFieldValue('env', {}));
    await form.toggle();
    assert.deepEqual((await form.submit()).env, {});
  } finally {
    await form.unmount();
  }
});

test('editing a saved PD deployment retains its evaluation opt-out', async () => {
  const form = await renderForm(true, false, skipEvaluationEnv);
  try {
    assert.deepEqual((await form.submit()).env, skipEvaluationEnv);
    await form.toggle();
    assert.deepEqual((await form.submit()).env, skipEvaluationEnv);
  } finally {
    await form.unmount();
  }
});

test('pending enable cleanup cannot erase cache edited after quickly disabling PD', async (context) => {
  const form = await renderForm();
  context.mock.timers.enable({ apis: ['setTimeout'] });
  try {
    await form.toggle();
    await form.toggle();
    const newCache = { ...ordinaryCache, cache_service_id: 91 };
    await act(async () =>
      form.ref.current.form.setFieldValue('extended_kv_cache', newCache)
    );
    await act(async () => context.mock.timers.tick(100));
    assert.equal(form.switchChecked(), 'false');
    assert.deepEqual(form.values().extended_kv_cache, newCache);
    assert.equal(form.values().roles, null);
    assert.equal(form.values().disaggregation, null);
    const payload = await form.submit();
    assert.deepEqual(payload.extended_kv_cache, newCache);
  } finally {
    await form.unmount();
    context.mock.timers.reset();
  }
});

const modelFields = [
  'backend_parameters',
  'env',
  'worker_selector',
  'gpu_selector',
  'gpu_type_selector',
  'extended_kv_cache',
  'lora_list',
  'placement_strategy'
];
const modelValues = (values: any) =>
  Object.fromEntries(modelFields.map((name) => [name, values[name]]));
const ordinaryDefaults = {
  backend_parameters: [],
  env: {},
  worker_selector: {},
  gpu_selector: null,
  gpu_type_selector: null,
  extended_kv_cache: { enabled: false },
  lora_list: [],
  placement_strategy: 'spread'
};
const clearedPDValues = { ...ordinaryDefaults, placement_strategy: undefined };
const catalogSpec = (name: 'A' | 'B') => ({
  backend: 'vLLM',
  cluster_id: 1,
  replicas: name === 'A' ? 4 : 7,
  source: name === 'A' ? 'local_path' : 'huggingface',
  name: `model-${name}`,
  backend_parameters: [`--max-model-len=${name === 'A' ? 1024 : 4096}`],
  env: name === 'A' ? { A_ONLY: 'A', COMMON: 'A' } : { B_ONLY: 'B' },
  worker_selector: name === 'A' ? { pool: 'A', obsolete: 'A' } : { pool: 'B' },
  gpu_selector: {
    gpu_ids: [[`worker-${name}`, `${name}:gpu:0`]],
    gpus_per_replica: name === 'A' ? 1 : 2
  },
  gpu_type_selector: { type: `type-${name}` },
  extended_kv_cache: {
    ...ordinaryCache,
    cache_service_id: name === 'A' ? 51 : 92
  },
  lora_list: [{ lora_name: `adapter-${name}`, source: 'huggingface' }],
  placement_strategy: name === 'A' ? 'spread' : 'binpack'
});
const runtimeB = {
  backend_version: null,
  image_name: 'model-b:latest',
  run_command: 'serve-b'
};
const applyRuntimeB = async (form: Awaited<ReturnType<typeof renderForm>>) => {
  await act(async () => form.ref.current.applyRuntimeChoice(runtimeB));
};
const assertSpecBPayload = (
  payload: any,
  specB: ReturnType<typeof catalogSpec>
) => {
  assert.deepEqual(payload.backend_parameters, specB.backend_parameters);
  assert.deepEqual(payload.env, specB.env);
  assert.deepEqual(payload.extended_kv_cache, specB.extended_kv_cache);
  assert.deepEqual(payload.gpu_selector, {
    gpu_ids: ['B:gpu:0'],
    gpus_per_replica: 2
  });
  // Selecting individual GPUs makes the worker and GPU-type selectors
  // mutually exclusive on the wire; the store above still holds spec B.
  assert.equal(payload.worker_selector, null);
  assert.equal(payload.gpu_type_selector, null);
  assert.deepEqual(
    payload.lora_list.map((adapter: any) => adapter.lora_name),
    ['adapter-B']
  );
  assert.equal(payload.placement_strategy, 'binpack');
  assert.equal(payload.image_name, runtimeB.image_name);
  assert.equal(payload.run_command, runtimeB.run_command);
  assert.equal(payload.source, specB.source);
  assert.equal(payload.name, specB.name);
  assert.equal(payload.roles, null);
  assert.equal(payload.disaggregation, null);
};

// A catalog spec lists every field of a deployment, those of a plugin's
// sections as null. Written into the form, they wiped what the plugin set up.
test('a catalog spec leaves the fields of a plugin alone', async () => {
  const { GPUStackPluginManager } = await import('../../../../plugins/manager');
  const kept = { enabled: false, window: 30 };
  GPUStackPluginManager.register('enterprise', {
    llmodels: {
      form: {
        fields: ['plugin_settings'],
        toFormValues: (values: Record<string, any>) => ({
          ...values,
          plugin_settings: kept
        })
      }
    }
  });
  const form = await renderForm(false, true);
  try {
    await form.applyCatalogSpec({ ...catalogSpec('A'), plugin_settings: null });
    assert.deepEqual(form.values().plugin_settings, kept);
    assert.equal(form.values().name, 'model-A');
  } finally {
    await form.unmount();
    GPUStackPluginManager.register('enterprise', {});
  }
});

test('a catalog spec carries its declared env through enabling PD', async () => {
  const form = await renderForm(false, true);
  try {
    const spec = catalogSpec('A');
    const env = { ...spec.env, ...skipEvaluationEnv };
    await form.applyCatalogSpec({ ...spec, env });
    assert.deepEqual(form.values().env, env);
    await form.toggle();
    assert.deepEqual((await form.submit()).env, env);
  } finally {
    await form.unmount();
  }
});

test('changing PD catalog specs drops an untouched opt-out from the old spec', async () => {
  const form = await renderForm(false, true);
  const specA = catalogSpec('A');
  const specB = catalogSpec('B');
  try {
    await form.applyCatalogSpec({
      ...specA,
      env: { ...specA.env, ...skipEvaluationEnv }
    });
    await form.toggle();
    await form.editEnv({ ...form.values().env, USER_VARIABLE: 'kept' });
    await form.applyCatalogSpec(specB);
    assert.deepEqual((await form.submit()).env, { USER_VARIABLE: 'kept' });

    await form.toggle();
    assert.deepEqual((await form.submit()).env, {
      ...specB.env,
      USER_VARIABLE: 'kept'
    });
  } finally {
    await form.unmount();
  }
});

test('editing the log level does not keep a backend version opt-out across specs', async () => {
  const form = await renderForm(false, true);
  const specB = catalogSpec('B');
  const versionEnv = { ...skipEvaluationEnv, LOG_LEVEL: 'info' };
  try {
    await form.applyCatalogSpec(catalogSpec('A'));
    // Backend version selection writes its default environment programmatically.
    await act(async () =>
      form.ref.current.form.setFieldValue('env', versionEnv)
    );
    await form.editEnv({ ...versionEnv, LOG_LEVEL: 'debug' });
    assert.deepEqual(form.values().env, {
      ...skipEvaluationEnv,
      LOG_LEVEL: 'debug'
    });

    await form.applyCatalogSpec(specB);
    assert.deepEqual(form.values().env, specB.env);
    assert.deepEqual((await form.submit()).env, specB.env);

    const specEnv = { ...specB.env, GPUSTACK_SKIP_MODEL_EVALUATION: '0' };
    await form.applyCatalogSpec({ ...specB, env: specEnv });
    assert.deepEqual(form.values().env, specEnv);
    assert.deepEqual((await form.submit()).env, specEnv);
  } finally {
    await form.unmount();
  }
});

test('deleting a catalog opt-out in PD survives reloading the spec and disabling PD', async () => {
  const form = await renderForm(false, true);
  try {
    await form.applyCatalogSpec(catalogSpec('A'));
    await form.toggle();
    const spec = catalogSpec('B');
    const specWithOptOut = {
      ...spec,
      env: { ...spec.env, ...skipEvaluationEnv }
    };
    await form.applyCatalogSpec(specWithOptOut);
    assert.deepEqual((await form.submit()).env, skipEvaluationEnv);
    await form.editEnv({});
    await form.applyCatalogSpec(specWithOptOut);
    assert.deepEqual((await form.submit()).env, {});

    await form.toggle();
    assert.deepEqual((await form.submit()).env, spec.env);
    await form.applyCatalogSpec(specWithOptOut);
    assert.deepEqual((await form.submit()).env, spec.env);
  } finally {
    await form.unmount();
  }
});

test('replacing a catalog spec while PD is on restores the new ordinary settings', async () => {
  const form = await renderForm(false, true);
  const specB = catalogSpec('B');
  try {
    await form.applyCatalogSpec(catalogSpec('A'));
    await form.toggle();
    await form.applyCatalogSpec(specB);
    await applyRuntimeB(form);
    assert.equal(form.switchChecked(), 'true');
    assert.deepEqual(modelValues(form.values()), clearedPDValues);
    assert.equal(form.values().replicas, 1);

    await form.toggle();
    assert.equal(form.switchChecked(), 'false');
    assert.deepEqual(modelValues(form.values()), modelValues(specB));
    assertSpecBPayload(await form.submit(), specB);
  } finally {
    await form.unmount();
  }
});

test('changing the catalog spec in PD retains the manually entered opt-out', async () => {
  const form = await renderForm(false, true);
  try {
    await form.applyCatalogSpec(catalogSpec('A'));
    await form.toggle();
    await form.editEnv(skipEvaluationEnv);
    const specB = catalogSpec('B');
    await form.applyCatalogSpec(specB);
    assert.deepEqual((await form.submit()).env, skipEvaluationEnv);

    await form.applyCatalogSpec({
      ...specB,
      env: { ...specB.env, GPUSTACK_SKIP_MODEL_EVALUATION: '0' }
    });
    assert.deepEqual((await form.submit()).env, skipEvaluationEnv);
    await form.toggle();
    assert.deepEqual((await form.submit()).env, {
      ...specB.env,
      ...skipEvaluationEnv
    });
  } finally {
    await form.unmount();
  }
});

test('a catalog spec with omitted model settings replaces every stale PD snapshot value', async () => {
  const form = await renderForm(false, true);
  try {
    await form.applyCatalogSpec(catalogSpec('A'));
    await form.toggle();
    await form.applyCatalogSpec({
      backend: 'vLLM',
      cluster_id: 1,
      source: 'huggingface',
      name: 'model-B',
      replicas: 7
    });
    await applyRuntimeB(form);
    assert.deepEqual(modelValues(form.values()), clearedPDValues);
    assert.equal(form.values().replicas, 1);

    await form.toggle();
    assert.deepEqual(modelValues(form.values()), ordinaryDefaults);
    const payload = await form.submit();
    assert.deepEqual(modelValues(payload), ordinaryDefaults);
    assert.equal(payload.image_name, runtimeB.image_name);
    assert.equal(payload.run_command, runtimeB.run_command);
    assert.equal(payload.source, 'huggingface');
    assert.equal(payload.roles, null);
    assert.equal(payload.disaggregation, null);
  } finally {
    await form.unmount();
  }
});

test('replacing an ordinary catalog spec preserves only its new settings through a PD round trip', async () => {
  const form = await renderForm(false, true);
  const specB = catalogSpec('B');
  try {
    await form.applyCatalogSpec(catalogSpec('A'));
    await form.applyCatalogSpec(specB);
    await applyRuntimeB(form);
    assert.deepEqual(modelValues(form.values()), modelValues(specB));
    await form.toggle();
    await form.toggle();
    assert.deepEqual(modelValues(form.values()), modelValues(specB));
    assertSpecBPayload(await form.submit(), specB);
  } finally {
    await form.unmount();
  }
});

const speculativeA = {
  enabled: true,
  algorithm: 'eagle3',
  draft_model: 'org/draft-A',
  num_draft_tokens: 17,
  ngram_min_match_length: 3,
  ngram_max_match_length: 9
};
const speculativeB = {
  enabled: true,
  algorithm: 'ngram',
  num_draft_tokens: 6,
  ngram_min_match_length: 2,
  ngram_max_match_length: 7
};

test('a PD round trip restores ordinary speculative decoding after its real fields unmount', async () => {
  const form = await renderForm();
  try {
    await act(async () =>
      form.ref.current.form.setFieldValue('speculative_config', speculativeB)
    );
    await form.toggle();
    assert.deepEqual(form.values().speculative_config, { enabled: false });
    const pdPayload = await form.submit();
    assert.deepEqual(pdPayload.speculative_config, { enabled: false });
    await form.toggle();
    assert.deepEqual(form.values().speculative_config, speculativeB);
    const payload = await form.submit();
    assert.deepEqual(payload.speculative_config, speculativeB);
  } finally {
    await form.unmount();
  }
});

for (const replacement of ['omitted', 'partial'] as const) {
  test(`replacing catalog speculative decoding with ${replacement} settings drops all previous settings`, async () => {
    const form = await renderForm(false, true);
    try {
      await form.applyCatalogSpec({
        ...catalogSpec('A'),
        speculative_config: speculativeA
      });
      await form.applyCatalogSpec({
        ...catalogSpec('B'),
        ...(replacement === 'partial'
          ? { speculative_config: { enabled: true, algorithm: 'mtp' } }
          : {})
      });
      const assertReplacement = (config: any) => {
        assert.equal(config.enabled, replacement === 'partial');
        if (replacement === 'partial') {
          assert.equal(config.algorithm, 'mtp');
        }
        assert.notEqual(config.draft_model, speculativeA.draft_model);
        assert.notEqual(config.num_draft_tokens, speculativeA.num_draft_tokens);
        assert.notEqual(
          config.ngram_min_match_length,
          speculativeA.ngram_min_match_length
        );
        assert.notEqual(
          config.ngram_max_match_length,
          speculativeA.ngram_max_match_length
        );
      };
      assertReplacement(form.values().speculative_config);
      await form.toggle();
      await form.toggle();
      assertReplacement(form.values().speculative_config);
      const payload = await form.submit();
      assertReplacement(payload.speculative_config);
      if (replacement === 'omitted') {
        assert.deepEqual(payload.speculative_config, { enabled: false });
      }
    } finally {
      await form.unmount();
    }
  });
}

test('a catalog speculative setting selected while PD is on is restored after disabling PD', async () => {
  const form = await renderForm(false, true);
  try {
    await form.applyCatalogSpec({
      ...catalogSpec('A'),
      speculative_config: speculativeA
    });
    await form.toggle();
    await form.applyCatalogSpec({
      ...catalogSpec('B'),
      speculative_config: speculativeB
    });
    assert.deepEqual(form.values().speculative_config, { enabled: false });
    await form.toggle();
    assert.deepEqual(form.values().speculative_config, speculativeB);
    const payload = await form.submit();
    assert.deepEqual(payload.speculative_config, speculativeB);
    assert.equal(payload.replicas, 7);
  } finally {
    await form.unmount();
  }
});

for (const replicas of [4, 0]) {
  test(`ordinary replicas ${replicas} survive a PD round trip`, async () => {
    const form = await renderForm();
    try {
      await act(async () =>
        form.ref.current.form.setFieldValue('replicas', replicas)
      );
      await form.toggle();
      assert.equal(form.values().replicas, 1);
      await form.toggle();
      assert.equal(form.values().replicas, replicas);
      const payload = await form.submit();
      assert.equal(payload.replicas, replicas);
    } finally {
      await form.unmount();
    }
  });
}

for (const replicas of [7, 0]) {
  test(`catalog replicas ${replicas} selected while PD is on are restored after disabling PD`, async () => {
    const form = await renderForm(false, true);
    try {
      await form.applyCatalogSpec(catalogSpec('A'));
      await form.toggle();
      await form.applyCatalogSpec({ ...catalogSpec('B'), replicas });
      assert.equal(form.values().replicas, 1);
      await form.toggle();
      assert.equal(form.values().replicas, replicas);
      const payload = await form.submit();
      assert.equal(payload.replicas, replicas);
    } finally {
      await form.unmount();
    }
  });
}

test('catalog scheduled scaling restores its baseline after PD instead of its live replica count', async () => {
  const form = await renderForm(false, true);
  try {
    await form.applyCatalogSpec(catalogSpec('A'));
    await form.toggle();
    await form.applyCatalogSpec({
      ...catalogSpec('B'),
      replicas: 9,
      scaling_schedule: { enabled: true, baseline_replicas: 3, rules: [] }
    });
    assert.equal(form.values().replicas, 1);
    await form.toggle();
    assert.equal(form.values().replicas, 3);
    const payload = await form.submit();
    assert.equal(payload.replicas, 3);
    assert.equal(payload.scaling_schedule.baseline_replicas, 3);
  } finally {
    await form.unmount();
  }
});

for (const backend of ['SGLang', 'llama-box']) {
  test(`ordinary zero replicas survive changing backend to ${backend} while PD is on`, async (context) => {
    const form = await renderForm();
    try {
      await act(async () => form.ref.current.form.setFieldValue('replicas', 0));
      await form.toggle();
      context.mock.timers.enable({ apis: ['setTimeout'] });
      let pending!: Promise<void>;
      await act(async () => {
        form.ref.current.form.setFieldValue('backend', backend);
        pending = formContext.onBackendChange(backend, { isBuiltIn: true });
      });
      await act(async () => context.mock.timers.tick(100));
      await act(async () => pending);
      if (backend === 'SGLang') {
        assert.equal(form.switchChecked(), 'true');
        assert.equal(form.values().replicas, 1);
        await form.toggle();
      }
      assert.equal(form.values().replicas, 0);
      assert.equal(form.values().roles, null);
      const payload = await form.submit();
      assert.equal(payload.backend, backend);
      assert.equal(payload.replicas, 0);
    } finally {
      await form.unmount();
      context.mock.timers.reset();
    }
  });
}

test('enabling PD on a model with manual GPU selection warns that scheduling was cleared and restores it when turned off', async () => {
  const gpuSelector = {
    gpu_ids: [['worker-1', 'worker-1:cuda:0']],
    gpus_per_replica: 1
  };
  const form = await renderForm(false, false, undefined, {
    extraInitialValues: {
      scheduleType: 'manual',
      manualGpuMode: 'full_gpu',
      gpu_selector: gpuSelector
    }
  });
  try {
    await form.toggle();
    assert.equal(form.switchChecked(), 'true');
    assert.match(
      dom.window.document.body.textContent ?? '',
      /models\.form\.pd\.scheduling\.cleared/
    );
    assert.equal(form.values().gpu_selector, null);
    assert.equal(form.values().scheduleType, 'auto');

    const pdPayload = await form.submit();
    assert.equal(pdPayload.gpu_selector, null);
    assert.equal(pdPayload.roles[0].gpu_selector, null);
    assert.equal(pdPayload.roles[1].gpu_selector, null);

    // Turning PD back off restores manual scheduling and removes the warning.
    await form.toggle();
    assert.equal(form.switchChecked(), 'false');
    assert.doesNotMatch(
      dom.window.document.body.textContent ?? '',
      /models\.form\.pd\.scheduling\.cleared/
    );
    assert.equal(form.values().scheduleType, 'manual');
    assert.deepEqual(form.values().gpu_selector, gpuSelector);
    const restoredPayload = await form.submit();
    assert.deepEqual(restoredPayload.gpu_selector, {
      gpu_ids: ['worker-1:cuda:0'],
      gpus_per_replica: 1
    });
  } finally {
    await form.unmount();
  }
});

test('enabling PD without model-level scheduling or opening saved PD does not show the scheduling-cleared warning', async () => {
  const plainForm = await renderForm(false);
  try {
    await plainForm.toggle();
    assert.doesNotMatch(
      dom.window.document.body.textContent ?? '',
      /models\.form\.pd\.scheduling\.cleared/
    );
  } finally {
    await plainForm.unmount();
  }

  const savedPDForm = await renderForm(true);
  try {
    assert.doesNotMatch(
      dom.window.document.body.textContent ?? '',
      /models\.form\.pd\.scheduling\.cleared/
    );
  } finally {
    await savedPDForm.unmount();
  }
});

for (const savedPD of [false, true]) {
  test(`saving a stopped deployment keeps it stopped while ${savedPD ? 'editing' : 'enabling'} PD`, async () => {
    const form = await renderForm(savedPD, false, undefined, {
      deploymentReplicas: 0
    });
    try {
      if (!savedPD) await form.toggle();
      assert.equal((await form.submit()).replicas, 0);
    } finally {
      await form.unmount();
    }
  });
}

test('saving an existing PD deployment preserves inherited speculative decoding', async () => {
  const speculativeConfig = {
    enabled: true,
    algorithm: 'ngram',
    num_draft_tokens: 4
  };
  const form = await renderForm(true, false, undefined, { speculativeConfig });
  try {
    await act(async () =>
      form.ref.current.form.setFieldValue(['roles', 1, 'speculative_config'], {
        enabled: false
      })
    );
    const payload = await form.submit();
    assert.deepEqual(payload.speculative_config, speculativeConfig);
    assert.equal(payload.roles[0].speculative_config, undefined);
    assert.deepEqual(payload.roles[1].speculative_config, { enabled: false });
  } finally {
    await form.unmount();
  }
});

for (const realAction of ['edit', 'copy'] as const) {
  test(`${realAction} keeps legacy speculative fields only for unchanged settings on the original deployment`, async () => {
    const mtp = {
      enabled: true,
      algorithm: 'mtp',
      draft_model: 'org/mtp-head',
      num_draft_tokens: 4
    };
    const saved = { ...mtp, ngram_max_match_length: 10 };
    const disabled = { enabled: false, ngram_min_match_length: 1 };
    const roles = rolesSpecToForm([
      { name: 'prefill', replicas: 1, speculative_config: disabled },
      { name: 'decode', replicas: 1, speculative_config: saved },
      { name: 'router', replicas: 1 }
    ]);
    enablePreviewCommit = true;
    const form = await renderForm(true, false, undefined, {
      roles,
      realAction,
      pdPlanRequired: true
    });
    const save = async (expected: typeof mtp) => {
      const result = await form.submit();
      assert.equal(result.pd_plan_commit.preview_token, 'fixture-token');
      assert.deepEqual(result.roles, lastPreviewDraft.deployment.roles);
      assert.deepEqual(
        result.roles[0].speculative_config,
        realAction === 'edit' ? disabled : { enabled: false }
      );
      assert.deepEqual(result.roles[1].speculative_config, expected);
      assert.equal('savedMtpDraftModel' in result.roles[1], false);
    };
    try {
      const instance = form.ref.current.form;
      const depth = ['roles', 1, 'speculative_config', 'num_draft_tokens'];
      await act(async () =>
        instance.setFieldValue(['roles', 1, 'replicas'], 2)
      );
      await save(realAction === 'edit' ? saved : mtp);
      await act(async () => instance.setFieldValue(depth, 3));
      await save({ ...mtp, num_draft_tokens: 3 });
      await act(async () => instance.setFieldValue(depth, 4));
      await save(realAction === 'edit' ? saved : mtp);
    } finally {
      await form.unmount();
      enablePreviewCommit = false;
      lastPreviewDraft = undefined;
    }
  });
}

test('E/P/D preview excludes Encoder from inherited speculative decoding', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const speculativeConfig = {
    enabled: true,
    algorithm: 'ngram',
    num_draft_tokens: 4
  };
  enablePreviewCommit = true;
  lastPreviewDraft = undefined;
  const form = await renderForm(true, false, undefined, { speculativeConfig });
  try {
    await act(async () => {
      const instance = form.ref.current.form;
      instance.setFieldValue(['disaggregation', 'topology'], 'epd');
      instance.setFieldValue(
        'roles',
        rolesForTopology(instance.getFieldValue('roles'), 'epd')
      );
    });
    await act(async () => context.mock.timers.tick(250));
    assert.deepEqual(
      lastPreviewDraft?.deployment.speculative_config,
      speculativeConfig
    );
    assert.deepEqual(
      lastPreviewDraft.deployment.roles.find(
        (role: any) => role.name === 'encoder'
      ).speculative_config,
      { enabled: false }
    );
  } finally {
    await form.unmount();
    enablePreviewCommit = false;
    lastPreviewDraft = undefined;
  }
});

test('enabling PD shows where to reassign a manually selected GPU', async () => {
  const form = await renderForm();
  try {
    const selector = {
      gpu_ids: [['worker-a', 'worker-a:gpu:0']],
      gpus_per_replica: 1
    };
    await act(async () =>
      form.ref.current.form.setFieldValue('gpu_selector', selector)
    );
    await form.toggle();
    assert.match(
      dom.window.document.body.textContent || '',
      /models\.form\.pd\.scheduling\.cleared/
    );
    assert.equal((await form.submit()).gpu_selector, null);
    await form.toggle();
    assert.equal(
      dom.window.document.body.textContent?.includes(
        'models.form.pd.scheduling.cleared'
      ),
      false
    );
    assert.deepEqual(form.values().gpu_selector, selector);
  } finally {
    await form.unmount();
  }
});

test('Save uses a compatible preview and refreshes it after the draft changes', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  enablePreviewCommit = true;
  const form = await renderForm();
  try {
    await form.toggle();
    await act(async () => context.mock.timers.tick(250));
    assert.equal(
      [...document.querySelectorAll('button')].some(
        (item) => item.textContent === 'models.form.pd.preview.confirmPlan'
      ),
      false
    );
    const result = await form.submit();
    assert.deepEqual(result.pd_plan_commit, {
      ...previewCommitContext,
      preview_token: 'fixture-token'
    });

    await act(async () =>
      form.ref.current.form.setFieldValue('name', 'edited-after-preview')
    );
    const edited = await form.submit();
    assert.equal(edited.name, 'edited-after-preview');
    assert.equal(lastPreviewDraft?.deployment.name, 'edited-after-preview');
    assert.equal(edited.pd_plan_commit.preview_token, 'fixture-token');
    assert.equal(form.rejected.mock.callCount(), 0);
  } finally {
    await form.unmount();
    enablePreviewCommit = false;
  }
});

test('editing a saved Motor deployment sends the Conductor to preview and Save', async () => {
  const mode = 'vllm-ascend-mooncake';
  const disaggregation = { mode, features: ['kv_event_routing'] };
  const GIB = 1024 ** 3;
  enablePreviewCommit = true;
  modes.push({
    name: mode,
    backends: ['vLLM'],
    display_name: 'Ascend Mooncake'
  });
  const form = await renderForm(true, false, undefined, {
    disaggregation,
    roles: [
      ...createDefaultRoles().map((role) =>
        role.name === 'router' ? { ...role, backend: 'MindIE-Motor' } : role
      ),
      {
        name: 'kv-conductor',
        replicas: 1,
        resources: { cpu: 2, memory: 0.75 * GIB }
      }
    ]
  });
  try {
    const instance = form.ref.current.form;
    const roles = instance.getFieldValue('roles');
    const index = roles.findIndex(
      ({ name }: { name: string }) => name === 'kv-conductor'
    );
    assert.notEqual(index, -1);
    assert.equal(instance.getFieldsValue().disaggregation.features, undefined);
    await act(async () =>
      instance.setFieldValue(['roles', index, 'resources', 'memory'], GIB)
    );
    const saved = await form.submit();
    const conductor = {
      name: 'kv-conductor',
      replicas: 1,
      resources: { cpu: 2, memory: GIB }
    };
    assert.deepEqual(
      lastPreviewDraft.deployment.roles.find(
        (role: any) => role.name === 'kv-conductor'
      ),
      conductor
    );
    assert.deepEqual(
      saved.roles.find((role: any) => role.name === 'kv-conductor'),
      conductor
    );
    assert.deepEqual(saved.disaggregation.features, disaggregation.features);
  } finally {
    await form.unmount();
    enablePreviewCommit = false;
    lastPreviewDraft = undefined;
    modes.pop();
  }
});

test('a background check without a committable plan preserves an ordinary P/D save', async () => {
  enablePreviewCommit = true;
  uncommittablePreview = true;
  lastPreviewDraft = undefined;
  const form = await renderForm();
  try {
    await form.toggle();
    const result = await form.submit();
    assert.equal(lastPreviewDraft?.deployment.disaggregation.mode, 'vllm-nixl');
    assert.equal(result.pd_plan_commit, undefined);
    assert.equal(result.disaggregation.mode, 'vllm-nixl');
  } finally {
    await form.unmount();
    enablePreviewCommit = false;
    uncommittablePreview = false;
    lastPreviewDraft = undefined;
  }
});

test('switching to a cataloged Mooncake transport preserves E/P/D through preview and Save', async () => {
  enablePreviewCommit = true;
  lastPreviewDraft = undefined;
  const form = await renderForm(false, true);
  try {
    await form.applyCatalogSpec({
      backend: 'vLLM',
      cluster_id: 1,
      replicas: 1,
      source: 'local_path',
      local_path: '/model',
      name: 'catalog-epd'
    });
    await form.toggle();
    const select = (label: string, value: string) =>
      act(async () => {
        const field = document.querySelector<HTMLSelectElement>(
          `select[aria-label="${label}"]`
        )!;
        assert.ok(field.querySelector(`option[value="${value}"]`));
        field.value = value;
        field.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
      });
    await select('models.form.pd.preview.topology', 'epd');
    await select('models.form.pd.mode', 'vllm-mooncake');
    assert.equal(form.values().disaggregation.topology, 'epd');
    assert.ok(form.values().roles.some(({ name }: any) => name === 'encoder'));
    const saved = await form.submit();
    assert.equal(
      lastPreviewDraft?.deployment.disaggregation.mode,
      'vllm-mooncake'
    );
    assert.equal(lastPreviewDraft?.deployment.disaggregation.topology, 'epd');
    assert.equal(saved.pd_plan_commit.preview_token, 'fixture-token');
    assert.equal(saved.disaggregation.mode, 'vllm-mooncake');
    assert.equal(saved.disaggregation.topology, 'epd');
  } finally {
    await form.unmount();
    enablePreviewCommit = false;
    lastPreviewDraft = undefined;
  }
});

test('E/P/D selects Encoder on entry and preserves subsequent role choices', async () => {
  const form = await renderForm(true);
  const selectedRole = () =>
    document
      .querySelector<HTMLInputElement>('.ant-segmented input:checked')
      ?.closest('label')?.textContent;
  const setTopology = (topology: 'pd' | 'epd') =>
    act(async () => {
      const instance = form.ref.current.form;
      instance.setFieldValue(['disaggregation', 'topology'], topology);
      instance.setFieldValue(
        'roles',
        rolesForTopology(instance.getFieldValue('roles'), topology)
      );
    });

  try {
    assert.match(selectedRole() || '', /\.prefill/);
    await setTopology('epd');
    assert.match(selectedRole() || '', /\.encoder/);
    const prefill = [
      ...document.querySelectorAll<HTMLElement>('.ant-segmented label')
    ].find((label) => label.textContent?.includes('.prefill'));
    assert.ok(prefill);
    await act(async () => prefill.click());
    assert.match(selectedRole() || '', /\.prefill/);
    await act(async () =>
      form.ref.current.form.setFieldValue('name', 'edited')
    );
    assert.match(selectedRole() || '', /\.prefill/);
    await setTopology('pd');
    await setTopology('epd');
    assert.match(selectedRole() || '', /\.encoder/);
  } finally {
    await form.unmount();
  }
});

test('disabling PD on an existing versioned PD deployment saves without bindingRequired block', async () => {
  enablePreviewCommit = true;
  const form = await renderForm(true, false, undefined, {
    modelId: 42,
    pdPlanRequired: true,
    disaggregation: {
      mode: 'vllm-nixl',
      topology: 'epd',
      features: ['kv_event_routing']
    }
  });
  try {
    await form.toggle();
    const payload = await form.submit();
    assert.equal(payload.roles, null);
    assert.equal(payload.disaggregation, null);
    assert.equal(payload.pd_plan_commit, undefined);
    assert.equal(form.rejected.mock.callCount(), 0);
  } finally {
    await form.unmount();
    enablePreviewCommit = false;
  }
});

test('converting an ordinary model to PD explicitly clears model-level backend_parameters and worker_selector', async () => {
  const form = await renderForm(false, false, undefined, {
    backendParameters: ['--max-model-len=4096'],
    workerSelector: { rack: 'a1' }
  });
  try {
    await form.toggle();
    const pdPayload = await form.submit();
    assert.deepEqual(pdPayload.backend_parameters, []);
    assert.deepEqual(pdPayload.worker_selector, {});

    await form.toggle();
    const restoredPayload = await form.submit();
    assert.deepEqual(restoredPayload.backend_parameters, [
      '--max-model-len=4096'
    ]);
    assert.deepEqual(restoredPayload.worker_selector, { rack: 'a1' });
  } finally {
    await form.unmount();
  }
});

test('E/P/D preview and Save disable model-level extended_kv_cache on Encoder', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  enablePreviewCommit = true;
  lastPreviewDraft = undefined;
  const form = await renderForm(true, false, undefined, {
    extendedKVCache: clone(ordinaryCache)
  });
  try {
    await act(async () => {
      const instance = form.ref.current.form;
      instance.setFieldValue(['disaggregation', 'topology'], 'epd');
      instance.setFieldValue(
        'roles',
        rolesForTopology(instance.getFieldValue('roles'), 'epd')
      );
    });
    await act(async () => context.mock.timers.tick(250));
    assert.deepEqual(
      lastPreviewDraft.deployment.roles.find(
        (role: any) => role.name === 'encoder'
      ).extended_kv_cache,
      { enabled: false }
    );
    const saved = await form.submit();
    assert.deepEqual(
      saved.roles.find((role: any) => role.name === 'encoder')
        .extended_kv_cache,
      { enabled: false }
    );
  } finally {
    await form.unmount();
    enablePreviewCommit = false;
    lastPreviewDraft = undefined;
  }
});

test('switching disaggregation mode clears stale features and unsupported E/P/D encoder', async () => {
  enablePreviewCommit = true;
  customRecipeCatalog = [
    {
      mode: 'vllm-nixl',
      topology: 'pd',
      router: 'vLLM Router',
      features: { kv_event_routing: {} }
    },
    {
      mode: 'vllm-nixl',
      topology: 'epd',
      router: 'vLLM Router',
      features: {}
    },
    {
      mode: 'vllm-mooncake',
      topology: 'pd',
      router: 'vLLM Router',
      features: {}
    }
  ];
  const form = await renderForm(true, false, undefined, {
    disaggregation: {
      mode: 'vllm-nixl',
      topology: 'epd',
      features: ['kv_event_routing']
    },
    roles: rolesForTopology(createDefaultRoles(), 'epd')
  });
  try {
    const modeSelect = document.querySelector<HTMLSelectElement>(
      'select[aria-label="models.form.pd.mode"]'
    )!;
    await act(async () => {
      modeSelect.value = 'vllm-mooncake';
      modeSelect.dispatchEvent(
        new dom.window.Event('change', { bubbles: true })
      );
    });
    assert.equal(form.values().disaggregation.mode, 'vllm-mooncake');
    assert.equal(form.values().disaggregation.topology, 'pd');
    assert.deepEqual(form.values().disaggregation.features, []);
    assert.equal(
      form.values().roles.some(({ name }: any) => name === 'encoder'),
      false
    );
  } finally {
    await form.unmount();
    enablePreviewCommit = false;
    customRecipeCatalog = undefined;
  }
});

test('validation failure on disaggregation scrolls to the PD section', async () => {
  scrollTarget = undefined;
  resolveMode = async () => ({
    mode: '',
    vendor: '',
    candidate_vendors: [],
    cluster_vendors: [],
    options: []
  });
  const form = await renderForm(true, false, undefined, {
    disaggregation: { mode: '' }
  });
  try {
    await act(async () => {
      form.ref.current.submit();
    });
    assert.equal(scrollTarget, 'pd');
    assert.equal(form.rejected.mock.callCount(), 1);
  } finally {
    await form.unmount();
    resolveMode = defaultResolution;
    scrollTarget = undefined;
  }
});

test('editing an existing PD deployment defers /pd-deployments/resolve across hydration and non-recipe edits until a PD recipe field changes', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  enablePreviewCommit = true;
  lastPreviewDraft = undefined;
  const form = await renderForm(
    true,
    false,
    { MY_ENV: '1' },
    {
      modelId: 8,
      realAction: 'edit',
      disaggregation: { mode: 'vllm-nixl', topology: 'epd', vendor: 'NVIDIA' },
      roles: rolesForTopology(createDefaultRoles(), 'epd').map((role) =>
        role.name === 'prefill'
          ? {
              ...role,
              gpu_selector: {
                gpu_ids: ['worker-1:cuda:0'] as any,
                gpus_per_replica: 1
              }
            }
          : role
      ),
      extraInitialValues: {
        distributed_inference_across_workers: true
      }
    }
  );
  try {
    await act(async () => context.mock.timers.tick(500));
    assert.equal(
      lastPreviewDraft,
      undefined,
      'opening Edit on an existing PD deployment must not call /pd-deployments/resolve'
    );

    // Simulate async GPU rehydration and non-recipe edits (name, role replicas, distributed flag).
    await act(async () => {
      form.ref.current.form.setFieldValue(['roles', 0, 'gpu_selector'], {
        gpu_ids: [['worker-1', 'worker-1:cuda:0']],
        gpus_per_replica: 1
      });
      form.ref.current.form.setFieldValue('name', 'renamed-model');
      form.ref.current.form.setFieldValue(['roles', 0, 'replicas'], 2);
      form.ref.current.form.setFieldValue(
        'distributed_inference_across_workers',
        false
      );
    });
    await act(async () => context.mock.timers.tick(500));
    assert.equal(
      lastPreviewDraft,
      undefined,
      'hydration and non-recipe edits must not trigger /pd-deployments/resolve'
    );

    // Changing a PD recipe field (backend_version) triggers evaluation.
    await act(async () => {
      form.ref.current.form.setFieldValue('backend_version', '0.34.0');
    });
    await act(async () => context.mock.timers.tick(300));
    assert.equal(lastPreviewDraft?.model_id, 8);
    assert.equal(lastPreviewDraft?.deployment?.backend_version, '0.34.0');
  } finally {
    await form.unmount();
    context.mock.timers.reset();
    enablePreviewCommit = false;
    lastPreviewDraft = undefined;
  }
});

test('enabling PD on an ordinary deployment in Edit mode and Copy mode evaluate immediately', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  enablePreviewCommit = true;

  // 1. Editing an ordinary deployment and flipping PD on must evaluate immediately.
  lastPreviewDraft = undefined;
  const ordinary = await renderForm(false, false, undefined, {
    modelId: 9,
    realAction: 'edit'
  });
  try {
    await ordinary.toggle();
    await act(async () => context.mock.timers.tick(300));
    assert.equal(
      lastPreviewDraft?.model_id,
      9,
      'enabling PD while editing a non-PD model must trigger /pd-deployments/resolve immediately'
    );
  } finally {
    await ordinary.unmount();
  }

  // 2. Duplicating (COPY) a PD deployment must evaluate immediately.
  lastPreviewDraft = undefined;
  const copied = await renderForm(true, false, undefined, {
    realAction: 'copy'
  });
  try {
    await act(async () => context.mock.timers.tick(300));
    assert.ok(
      lastPreviewDraft,
      'duplicating a PD deployment must trigger /pd-deployments/resolve immediately'
    );
  } finally {
    await copied.unmount();
    context.mock.timers.reset();
    enablePreviewCommit = false;
    lastPreviewDraft = undefined;
  }
});

test('changing PD recipes replaces deployment env and preserves the selected transport across clusters', async () => {
  const { leaveRecipeGroup, enterRecipeGroup } =
    await import('../../components/recipe/apply-roles.ts');
  const form = await renderForm(false, true);
  const apply = async (name: 'A' | 'B', cluster_id: number, mode: string) => {
    await act(async () => {
      await leaveRecipeGroup(form.ref.current);
    });
    await form.applyCatalogSpec({ ...catalogSpec(name), cluster_id });
    await act(async () => {
      await enterRecipeGroup(form.ref.current, {
        disaggregation: { mode },
        roles: [{ name: 'prefill' }, { name: 'decode' }, { name: 'router' }]
      });
    });
  };
  try {
    await apply('A', 1, 'vllm-nixl');
    await apply('B', 2, 'vllm-mooncake');
    const payload = await form.submit();
    assert.deepEqual(payload.env, catalogSpec('B').env);
    assert.equal(payload.disaggregation.mode, 'vllm-mooncake');
    await act(async () => {
      await leaveRecipeGroup(form.ref.current);
    });
    assert.equal(form.switchChecked(), 'false');
    assert.deepEqual(
      form.values().backend_parameters,
      catalogSpec('B').backend_parameters
    );
  } finally {
    await form.unmount();
  }
});
