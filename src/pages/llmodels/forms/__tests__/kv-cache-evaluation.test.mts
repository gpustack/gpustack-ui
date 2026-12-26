import { atom } from 'jotai';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, mock, test } from 'node:test';
import {
  act,
  createRef,
  forwardRef,
  Fragment,
  createElement as h,
  useImperativeHandle
} from 'react';
import type {
  EvaluateResult,
  EvaluateSpec,
  FormData,
  ListItem
} from '../../config/types';

const empty = () => null;
const ScrollSpyTabs = forwardRef(({ children }: any, _ref) => children);
const modes = [{ name: 'vllm-nixl', backends: ['vLLM'], display_name: 'NIXL' }];
const services = [11, 12].map((value) => ({
  label: `Cache ${value}`,
  value,
  state: 'running',
  provider_name: 'lmcache',
  disabled: false
}));
const skipEnv = { GPUSTACK_SKIP_MODEL_EVALUATION: '1' };
const evaluateModel = async (
  spec: EvaluateSpec & Pick<ListItem, 'roles'>
): Promise<{ results: Partial<EvaluateResult>[] }> => ({
  results: spec.env?.GPUSTACK_SKIP_MODEL_EVALUATION
    ? [
        {
          compatible: true,
          cluster_id: 1,
          resource_claim_by_cluster_id: { 1: { ram: 1024, vram: 2048 } },
          ...(spec.roles?.length && {
            role_resource_claims_by_cluster_id: {
              1: [{ role: 'prefill', replicas: 1, vram: 2048 }]
            }
          })
        }
      ]
    : []
});
let evaluate = evaluateModel;
const request = mock.fn(async (url: string, options: any) => {
  if (url === '/model-evaluations') {
    return evaluate(options.data.model_specs[0]);
  }
  if (url === '/pd-recipes') throw { response: { status: 404 } };
  if (url === '/pd-modes') return { items: modes };
  if (url === '/pd-modes/resolve') {
    return {
      mode: 'vllm-nixl',
      vendor: 'NVIDIA',
      candidate_vendors: ['NVIDIA'],
      cluster_vendors: ['NVIDIA'],
      options: []
    };
  }
  if (url === '/models/spanning-roles') return null;
  throw new Error(`Unexpected request ${url}`);
});

mock.module('@umijs/max', {
  namedExports: {
    request,
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    AlertBlockInfo: empty,
    AutoComplete: ({ label, value, onChange, onBlur }: any) =>
      h('input', {
        'aria-label': label,
        value: value ?? '',
        onChange: (event: any) => onChange?.(event.target.value),
        onBlur
      }),
    CheckboxField: ({ checked, disabled, onChange, label }: any) =>
      h(Checkbox, { checked, disabled, onChange, 'aria-label': label }),
    CollapsePanel: ({ items }: any) =>
      items.map(({ key, children }: any) => h(Fragment, { key }, children)),
    IconFont: empty,
    InputNumber: ({ label, description: _description, ...props }: any) =>
      h(InputNumber, { ...props, 'aria-label': label }),
    LabelInfo: empty,
    ScrollSpyTabs,
    Select: ({ value, options, label, onChange }: any) =>
      h(
        'select',
        {
          'aria-label': label,
          value: value ?? '',
          onChange: (event: any) =>
            onChange(
              options.find(
                (option: any) => String(option.value) === event.target.value
              )?.value
            )
        },
        h('option', { value: '' }),
        options?.map((option: any) =>
          h('option', { value: option.value, key: option.value }, option.label)
        )
      ),
    createAxiosToken: () => ({ cancel() {}, token: {} }),
    useAppUtils: () => ({ getRuleMessage: (_: string, id: string) => id }),
    useQueryData: () => ({
      fetchData: async () => ({
        items: services.map(({ label, value, state, provider_name }) => ({
          name: label,
          id: value,
          state,
          provider_name
        }))
      })
    }),
    useWrapperContext: () => ({ getScrollElementScrollableHeight: () => 800 })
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
  namedExports: {
    clusterListAtom: atom([
      { value: 1, workers: 1 },
      { value: 2, workers: 0 }
    ])
  }
});
mock.module(new URL('../../../resources/apis/index.ts', import.meta.url).href, {
  namedExports: { queryModelFilesList: async () => ({ items: [] }) }
});
mock.module(
  new URL('../../../cluster-management/config/index.ts', import.meta.url).href,
  {
    namedExports: { ProviderValueMap: { Docker: 'Docker' } }
  }
);
mock.module(
  new URL('../../hooks/use-query-draftModels.ts', import.meta.url).href,
  { defaultExport: () => ({ draftModelList: [], resetDraftModels: empty }) }
);
mock.module(
  new URL('../../hooks/use-query-backends.ts', import.meta.url).href,
  {
    defaultExport: () => ({
      backendOptions: [],
      flatBackendOptions: [
        { value: 'vLLM', isBuiltIn: true },
        { value: 'vendor-vllm', isBuiltIn: false, backend_family: 'vLLM' }
      ],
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
mock.module(
  new URL('../../../kv-cache/services/provider-catalog.ts', import.meta.url)
    .href,
  {
    namedExports: {
      loadProviders: async () => [
        {
          name: 'lmcache',
          inference_backend_integrations: [{ backend: 'vLLM' }]
        }
      ]
    }
  }
);
for (const path of [
  '../schedule-type.tsx',
  '../scheduled-scaling.tsx',
  '../gather-locality.tsx',
  '../roles/router-form.tsx'
]) {
  mock.module(new URL(path, import.meta.url).href, { defaultExport: empty });
}

const dom = new JSDOM('<div id="root"></div>', { pretendToBeVisual: true });
for (const name of [
  'window',
  'document',
  'navigator',
  'HTMLElement',
  'Element',
  'SVGElement',
  'Node',
  'MutationObserver',
  'ShadowRoot',
  'getComputedStyle'
] as const) {
  Object.defineProperty(globalThis, name, {
    configurable: true,
    value: name === 'window' ? dom.window : dom.window[name]
  });
}
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', { value: true });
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

const { Checkbox, Form, Input, InputNumber } = await import('antd');
const { createRoot } = await import('react-dom/client');
const { RoleEnvironmentMode } = await import('../roles/role-environment.tsx');
const { default: RoleKVCache } = await import('../roles/role-kv-cache.tsx');
const { default: SpeculativeDecode } =
  await import('../speculative-decode.tsx');
const { createDefaultRoles } = await import('../roles/transform.ts');
mock.module(new URL('../roles/role-form.tsx', import.meta.url).href, {
  defaultExport: (props: any) =>
    h(
      Fragment,
      null,
      h(RoleKVCache, props),
      h(RoleEnvironmentMode, { index: props.index }),
      h(SpeculativeDecode, {
        namePrefix: ['roles', props.index],
        section: { label: 'Speculative decoding' }
      })
    )
});
mock.module(new URL('../basic.tsx', import.meta.url).href, {
  defaultExport: () =>
    [
      'backend',
      'cluster_id',
      'env',
      'local_path',
      'replicas',
      'name',
      'source'
    ].map((name) => h(Form.Item, { key: name, name, hidden: true }, h(Input)))
});

const { default: SchedulerValidationField } =
  await import('../scheduler-validation-field.tsx');
mock.module(new URL('../advance-config.tsx', import.meta.url).href, {
  defaultExport: SchedulerValidationField
});
const { default: DataForm } = await import('../index.tsx');
const { useCheckCompatibility } = await import('../../hooks/index.ts');
const { deploymentSubmitState } =
  await import('../../utils/model-evaluation.ts');
const source = 'local_path';
const Harness = ({
  formRef,
  initialValues,
  action = 'create',
  evaluateChanges = false,
  onOk = empty
}: {
  onOk?: (values: FormData) => void;
  formRef: React.Ref<any>;
  initialValues?: Partial<FormData>;
  action?: 'create' | 'edit';
  evaluateChanges?: boolean;
}) => {
  const { handleOnValuesChange, warningStatus, invalidateEvaluation } =
    useCheckCompatibility();
  return h(
    Fragment,
    null,
    h(DataForm, {
      ref: formRef,
      initialValues: {
        backend: 'vLLM',
        cluster_id: 1,
        local_path: '/models/test-model',
        replicas: 1,
        source,
        name: 'test-model',
        extended_kv_cache: { enabled: false },
        ...initialValues
      },
      source,
      action,
      formKey: 'deployment',
      isGGUF: false,
      clusterList: [],
      onOk,
      onEvaluationDirty: evaluateChanges ? invalidateEvaluation : undefined,
      onValuesChange: (changedValues, allValues, options) =>
        handleOnValuesChange({ changedValues, allValues, source, options })
    }),
    h(
      'output',
      { 'data-type': warningStatus.type },
      warningStatus.show && warningStatus.message
    )
  );
};

const document = dom.window.document;
const settle = () =>
  act(async () => new Promise((resolve) => setTimeout(resolve, 130)));
const find = <T extends HTMLElement>(selector: string) => {
  const element = document.querySelector<T>(selector);
  assert.ok(element, `Missing ${selector}`);
  return element;
};
const requests = () =>
  request.mock.calls.filter(
    ({ arguments: [url] }) => url === '/model-evaluations'
  );
const typeInput = (input: HTMLInputElement, value: string) => {
  input.focus();
  Object.getOwnPropertyDescriptor(
    dom.window.HTMLInputElement.prototype,
    'value'
  )!.set!.call(input, value);
  input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
};

test('changing just the PD role algorithm refreshes and clears the MTP warning', async () => {
  const root = createRoot(find('#root'));
  const formRef = { current: null as any };
  const roles = createDefaultRoles();
  const inherited = {
    enabled: true,
    algorithm: 'ngram',
    num_draft_tokens: 3,
    ngram_min_match_length: 1,
    ngram_max_match_length: 10
  };
  roles[0].speculative_config = {
    enabled: true,
    algorithm: 'eagle3',
    draft_model: 'draft',
    num_draft_tokens: 4
  };
  const conflict = 'MTP enabled only on prefill';
  const changeAlgorithm = async (value: string) => {
    request.mock.resetCalls();
    const input = find<HTMLInputElement>(
      'input[aria-label="models.form.algorithm"]'
    );
    await act(async () => typeInput(input, value));
    await act(async () => new Promise((resolve) => setTimeout(resolve, 350)));
    assert.equal(requests().length, 1);
    const [spec] = requests()[0].arguments[1].data.model_specs;
    assert.equal(spec.roles[0].speculative_config.algorithm, value);
    assert.equal(spec.roles[0].speculative_config.draft_model, undefined);
    assert.deepEqual(spec.speculative_config, inherited);
    assert.equal(spec.roles[1].speculative_config, undefined);
  };

  try {
    evaluate = async (spec) => ({
      results: [
        spec.roles?.[0].speculative_config?.algorithm === 'mtp'
          ? { compatible: false, compatibility_messages: [conflict] }
          : { compatible: true }
      ]
    });
    await act(async () =>
      root.render(
        h(Harness, {
          formRef,
          initialValues: {
            roles,
            speculative_config: inherited,
            disaggregation: { mode: 'vllm-nixl' }
          }
        })
      )
    );
    await settle();
    await changeAlgorithm('mtp');
    assert.equal(find('output').textContent, conflict);
    await changeAlgorithm('ngram');
    assert.equal(find('output').textContent, '');

    const max = find<HTMLInputElement>(
      'input[aria-label="models.form.ngramMaxMatchLength"]'
    );
    const value = () =>
      formRef.current.form.getFieldValue([
        'roles',
        0,
        'speculative_config',
        'ngram_max_match_length'
      ]);
    await act(async () => typeInput(max, '12'));
    assert.equal(value(), 12);
    await act(async () => typeInput(max, ''));
    assert.equal(value(), null);
  } finally {
    evaluate = evaluateModel;
    await act(async () => root.unmount());
  }
});

test('enabling role speculation syncs the signature so typing a draft model waits for blur', async () => {
  const root = createRoot(find('#root'));
  const formRef = { current: null as any };
  const roles = createDefaultRoles();
  try {
    await act(async () =>
      root.render(
        h(Harness, {
          formRef,
          initialValues: {
            roles,
            disaggregation: { mode: 'vllm-nixl' }
          }
        })
      )
    );
    await settle();

    // Flip Prefill's speculative decoding switch on (defaults to Eagle3).
    // Prefill renders RoleKVCache first and SpeculativeDecode second.
    request.mock.resetCalls();
    const sectionSwitches = document.querySelectorAll<HTMLButtonElement>(
      '.section-title button[role="switch"]'
    );
    const prefillSpecSwitch = sectionSwitches[1];
    assert.ok(prefillSpecSwitch, 'Missing prefill speculative switch');
    await act(async () => prefillSpecSwitch.click());
    await act(async () => new Promise((resolve) => setTimeout(resolve, 550)));
    assert.equal(requests().length, 1);

    // Changing num_draft_tokens or typing into draft_model must not trigger an
    // immediate evaluation while focused.
    request.mock.resetCalls();
    const tokensInput = find<HTMLInputElement>(
      'input[aria-label="models.form.numDraftTokens"]'
    );
    await act(async () => typeInput(tokensInput, '6'));
    const draftInput = find<HTMLInputElement>(
      'input[aria-label="models.form.draftModel"]'
    );
    await act(async () => typeInput(draftInput, 'o'));
    await act(async () => new Promise((resolve) => setTimeout(resolve, 550)));
    assert.equal(requests().length, 0);

    // Blurring draft_model triggers the completed evaluation with the entered draft model.
    await act(async () => {
      draftInput.blur();
    });
    await act(async () => new Promise((resolve) => setTimeout(resolve, 550)));
    assert.equal(requests().length, 1);
    const [spec] = requests()[0].arguments[1].data.model_specs;
    assert.equal(spec.roles[0].speculative_config.draft_model, 'o');
    assert.equal(spec.roles[0].speculative_config.num_draft_tokens, 6);
  } finally {
    await act(async () => root.unmount());
  }
});

test('compatible PD roles evaluate cache and speculation with the configured backend name', async () => {
  const root = createRoot(find('#root'));
  const formRef = { current: null as any };
  try {
    await act(async () =>
      root.render(
        h(Harness, {
          formRef,
          initialValues: {
            backend: 'vendor-vllm',
            roles: createDefaultRoles(),
            disaggregation: { mode: 'vllm-nixl' }
          }
        })
      )
    );
    await settle();
    const [cache, speculation] = document.querySelectorAll<HTMLButtonElement>(
      '.section-title button[role="switch"]'
    );
    assert.equal(cache.disabled, false);
    assert.equal(speculation.disabled, false);
    request.mock.resetCalls();
    await act(async () => speculation.click());
    await act(async () => new Promise((resolve) => setTimeout(resolve, 550)));
    const [spec] = requests().at(-1)!.arguments[1].data.model_specs;
    assert.equal(spec.backend, 'vendor-vllm');
    assert.equal(spec.roles[0].backend, null);
    assert.equal(spec.roles[0].speculative_config.enabled, true);
    assert.equal('backend_family' in spec, false);
  } finally {
    await act(async () => root.unmount());
  }
});

test('switching the PD role environment mode refreshes the compatibility warning', async () => {
  const root = createRoot(find('#root'));
  const formRef = { current: null as any };
  const env = { VLLM_KV_CACHE_LAYOUT: 'NHD' };
  const decodeEnv = { VLLM_KV_CACHE_LAYOUT: 'HND' };
  const roles = createDefaultRoles().map((role) =>
    role.name === 'decode' ? { ...role, env: decodeEnv } : role
  );
  const conflict = 'Prefill and Decode KV cache layouts are incompatible';
  const preview = async (spec: EvaluateSpec) => {
    const compatible = spec.roles?.[0]?.env_mode === 'replace';
    return {
      results: [
        compatible
          ? {
              compatible,
              resource_claim_by_cluster_id: { 1: { ram: 0, vram: 2048 } }
            }
          : { compatible, compatibility_messages: [conflict] }
      ]
    };
  };
  const settleWarning = () =>
    act(async () => new Promise((resolve) => setTimeout(resolve, 350)));
  const switchMode = async (mode: 'merge' | 'replace') => {
    request.mock.resetCalls();
    const option = Array.from(
      find(
        '[aria-label="models.form.roles.env.mode"]'
      ).querySelectorAll<HTMLInputElement>('input[type="radio"]')
    ).find(
      (input) =>
        input.closest('label')?.textContent === `models.form.roles.env.${mode}`
    );
    assert.ok(option, `Missing ${mode} environment mode`);
    await act(async () => option.click());
    assert.equal(requests().length, 1);
    const [spec]: EvaluateSpec[] = requests()[0].arguments[1].data.model_specs;
    assert.deepEqual(spec.env, env);
    assert.equal(spec.disaggregation?.mode, 'vllm-nixl');
    assert.equal(spec.roles?.[0].env_mode, mode);
    assert.deepEqual(spec.roles?.[0].env, mode === 'replace' ? {} : null);
    assert.deepEqual(spec.roles?.[1].env, decodeEnv);
  };

  try {
    evaluate = preview;
    await act(async () =>
      root.render(
        h(Harness, {
          formRef,
          initialValues: { env, roles, disaggregation: { mode: 'vllm-nixl' } }
        })
      )
    );
    await act(async () => find('.section-title [role="switch"]').click());
    await settle();
    await settleWarning();
    assert.equal(find('output').textContent, conflict);

    await switchMode('replace');
    await settleWarning();
    assert.equal(requests().length, 1);
    assert.equal(find('output').getAttribute('data-type'), 'success');
    assert.match(
      find('output').textContent ?? '',
      /models\.form\.check\.claims/
    );

    await switchMode('merge');
    await settleWarning();
    assert.equal(requests().length, 1);
    assert.equal(find('output').textContent, conflict);

    let releasePrevious!: () => void;
    evaluate = async (spec) => {
      if (spec.roles?.[0].env_mode === 'replace') {
        await new Promise<void>((resolve) => (releasePrevious = resolve));
      }
      return preview(spec);
    };
    await switchMode('replace');
    await switchMode('merge');
    await settleWarning();
    assert.equal(find('output').textContent, conflict);
    await act(async () => releasePrevious());
    await settleWarning();
    assert.equal(find('output').textContent, conflict);
  } finally {
    evaluate = evaluateModel;
    await act(async () => root.unmount());
  }
});

test('late public config never replaces saved model or role preferences', async () => {
  const { schedulerValidationAtom } =
    await import('../../../../atoms/system.ts');
  const store = createRequire(import.meta.url)('jotai').getDefaultStore();
  const root = createRoot(find('#root'));
  const formRef = { current: null as any };
  const onOk = mock.fn((values: FormData) => values);
  const roles = createDefaultRoles();
  roles[0].scheduler_validation = 'strict';
  const model = 'input[aria-label="models.form.skipEngineValidation"]';
  const role = 'select[aria-label="models.form.skipEngineValidation"]';
  const policy = (mode: 'warn' | 'strict' | null | undefined) =>
    act(async () => {
      store.set(schedulerValidationAtom, mode);
    });
  const save = async () => {
    const before = onOk.mock.callCount();
    await act(async () => formRef.current.submit());
    assert.equal(onOk.mock.callCount(), before + 1);
    return onOk.mock.calls.at(-1)!.result!;
  };
  try {
    await act(async () =>
      root.render(
        h(Harness, {
          formRef,
          onOk,
          evaluateChanges: true,
          initialValues: {
            scheduler_validation: 'warn',
            roles,
            disaggregation: { mode: 'vllm-nixl' }
          }
        })
      )
    );
    for (const mode of ['strict', 'warn'] as const) {
      await policy(mode);
      assert.equal(document.querySelector(model), null);
      assert.equal(document.querySelector(role), null);
      const spec = requests().at(-1)!.arguments[1].data.model_specs[0];
      assert.equal(Object.hasOwn(spec, 'scheduler_validation'), false);
      assert.equal(Object.hasOwn(spec.roles[0], 'scheduler_validation'), false);
      const hidden = await save();
      assert.equal(hidden.scheduler_validation, undefined);
      assert.equal(hidden.roles?.[0].scheduler_validation, undefined);
    }
    await policy(null);
    assert.equal(find<HTMLInputElement>(model).checked, true);
    const prefill = find<HTMLSelectElement>(role);
    assert.equal(prefill.value, 'strict');
    const saved = await save();
    assert.equal(saved.scheduler_validation, 'warn');
    assert.equal(saved.roles?.[0].scheduler_validation, 'strict');
    for (const value of ['warn', 'strict', 'inherit']) {
      request.mock.resetCalls();
      await act(async () => {
        prefill.value = value;
        prefill.dispatchEvent(
          new dom.window.Event('change', { bubbles: true })
        );
      });
      const spec = requests().at(-1)!.arguments[1].data.model_specs[0];
      const expected = value === 'inherit' ? null : value;
      assert.equal(spec.scheduler_validation, 'warn');
      assert.equal(spec.roles[0].scheduler_validation, expected);
      assert.equal((await save()).roles?.[0].scheduler_validation, expected);
    }
    await act(async () => find<HTMLInputElement>(model).click());
    assert.equal(
      requests().at(-1)!.arguments[1].data.model_specs[0].scheduler_validation,
      null
    );
    assert.equal((await save()).scheduler_validation, null);
  } finally {
    await act(async () => root.unmount());
    store.set(schedulerValidationAtom, undefined);
  }
});

test('editing an existing strict model without touching validation preserves strict', async () => {
  const { schedulerValidationAtom } =
    await import('../../../../atoms/system.ts');
  const store = createRequire(import.meta.url)('jotai').getDefaultStore();
  const root = createRoot(find('#root'));
  const formRef = { current: null as any };
  const onOk = mock.fn((values: FormData) => values);
  request.mock.resetCalls();
  store.set(schedulerValidationAtom, null);
  try {
    await act(async () =>
      root.render(
        h(Harness, {
          formRef,
          onOk,
          action: 'edit',
          initialValues: { scheduler_validation: 'strict' }
        })
      )
    );
    assert.equal(
      find<HTMLInputElement>(
        'input[aria-label="models.form.skipEngineValidation"]'
      ).checked,
      false
    );
    await act(async () => formRef.current.submit());
    assert.equal(
      onOk.mock.calls.at(-1)?.result?.scheduler_validation,
      'strict'
    );
    assert.equal(requests().length, 0);
  } finally {
    await act(async () => root.unmount());
    store.set(schedulerValidationAtom, undefined);
  }
});

type CompatibilityCheck = ReturnType<typeof useCheckCompatibility>;
const EvaluationStatus = forwardRef<CompatibilityCheck>((_props, ref) => {
  const check = useCheckCompatibility();
  useImperativeHandle(ref, () => check);
  return h(
    'output',
    { 'data-type': check.warningStatus.type },
    check.warningStatus.message
  );
});

test('engine warnings allow the evaluated draft only and never override hard failures', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const root = createRoot(find('#root'));
  const rule =
    'Total number of vision attention heads (16) must be divisible by tensor parallel size (3).';
  const check = createRef<CompatibilityCheck>();
  const spec = {
    cluster_id: 1,
    source,
    local_path: '/models/vision',
    backend_parameters: ['--tensor-parallel-size=3'],
    scheduler_validation: 'warn',
    roles: [
      { name: 'prefill', replicas: 1, scheduler_validation: 'strict' },
      { name: 'decode', replicas: 1, scheduler_validation: null }
    ]
  } as FormData;
  const submit = () => deploymentSubmitState(check.current!.warningStatus);
  const run = async (result: Partial<EvaluateResult>) => {
    evaluate = async () => ({ results: [result] });
    await act(async () => check.current!.handleDoEvalute(spec));
    assert.equal(submit().blocked, true);
    await act(async () => context.mock.timers.tick(310));
  };
  try {
    await act(async () => root.render(h(EvaluationStatus, { ref: check })));
    const warning = {
      compatible: true,
      error: null,
      validation_warnings: [rule]
    };
    await run(warning);
    const body = requests().at(-1)!.arguments[1].data;
    assert.equal(body.include_placement, true);
    assert.equal(body.model_specs[0].scheduler_validation, 'warn');
    assert.deepEqual(
      body.model_specs[0].roles.map((role: any) => role.scheduler_validation),
      ['strict', null]
    );
    assert.equal(find('output').textContent, rule);
    assert.deepEqual(submit(), {
      blocked: false,
      engineWarning: true,
      showExtraButton: true
    });
    check.current!.beginSubmission();
    assert.ok(check.current!.isSubmissionCurrent());
    await run({
      ...warning,
      compatible: false,
      compatibility_messages: ['Bad layout'],
      scheduling_messages: ['No workers'],
      resource_claim_by_cluster_id: { 1: { ram: 10, vram: 0 } }
    });
    assert.equal(check.current!.isSubmissionCurrent(), false);
    assert.equal(check.current!.warningStatus.title, 'Bad layout');
    assert.equal(find('output').textContent, 'No workers');
    assert.equal(submit().blocked, true);
    assert.equal(submit().showExtraButton, false);
    await run({ ...warning, error: true, error_message: 'invalid JSON' });
    assert.match(find('output').textContent!, /invalid JSON/);
    assert.equal(submit().blocked, true);
    assert.equal(submit().showExtraButton, false);
    for (const normal of [
      { compatible: true },
      { compatible: true, validation_warnings: [] },
      { compatible: true, validation_warnings: null }
    ]) {
      await run(normal);
      assert.deepEqual(submit(), {
        blocked: false,
        engineWarning: false,
        showExtraButton: false
      });
    }
    await run(warning);
    check.current!.beginSubmission();
    await act(async () => check.current!.invalidateEvaluation());
    assert.equal(check.current!.isSubmissionCurrent(), false);
    assert.equal(submit().blocked, true);
    assert.equal(submit().showExtraButton, false);
    await run(warning);
    check.current!.beginSubmission();
    check.current!.cancelEvaluate();
    assert.equal(check.current!.isSubmissionCurrent(), false);
  } finally {
    evaluate = evaluateModel;
    await act(async () => root.unmount());
  }
});

test('placement shortfalls allow explicit submission without loosening hard failures', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const root = createRoot(find('#root'));
  const check = createRef<CompatibilityCheck>();
  const spec = {
    cluster_id: 1,
    source,
    local_path: '/models/test',
    replicas: 2,
    distributed_inference_across_workers: false
  } as FormData;
  const run = async (result: Partial<EvaluateResult>) => {
    evaluate = async () => ({ results: [{ compatible: false, ...result }] });
    await act(async () => check.current!.handleDoEvalute(spec));
    await act(async () => context.mock.timers.tick(300));
    return deploymentSubmitState(check.current!.warningStatus);
  };
  const claim = { ram: 100, vram: 200 };
  const partial = {
    requested_replicas: 2,
    placeable_replicas: 1,
    instances: []
  };
  try {
    await act(async () => root.render(h(EvaluationStatus, { ref: check })));
    const shortage = {
      resource_claim_by_cluster_id: {},
      compatibility_messages: ['No placement'],
      scheduling_messages: ['Busy'],
      validation_warnings: ['Engine warning']
    };
    assert.deepEqual(await run(shortage), {
      blocked: false,
      engineWarning: true,
      showExtraButton: true
    });
    assert.equal(check.current!.warningStatus.title, 'No placement');
    assert.match(find('output').textContent!, /Busy/);
    assert.match(find('output').textContent!, /Engine warning/);
    assert.ok(
      deploymentSubmitState(check.current!.warningStatus, {
        visible: true,
        severity: 'error',
        resolution: { status: 'mismatch', can_commit: false, candidates: [] }
      }).blocked
    );
    for (const result of [
      {
        ...shortage,
        scheduling_messages: [],
        role_resource_demands_by_cluster_id: {
          1: [{ role: 'prefill', replicas: 2, placeable: 1, ...claim }]
        }
      },
      {
        placement_preview: partial,
        scheduling_messages: ['Short one replica']
      },
      {
        error: true,
        error_message: 'Preview capped',
        resource_claim: claim,
        resource_claim_by_cluster_id: { 1: claim }
      }
    ]) {
      assert.equal((await run(result)).showExtraButton, true);
      assert.ok(find('output').textContent);
    }
    for (const result of [
      { compatibility_messages: ['Invalid parameters'] },
      {
        resource_claim_by_cluster_id: {},
        compatibility_messages: ['Invalid KV cache']
      },
      { ...shortage, error: true },
      {
        placement_preview: {
          ...partial,
          instances: [
            {
              workers: [
                { worker_name: 'a', gpu_indexes: [0] },
                { worker_name: 'b', gpu_indexes: [0] }
              ]
            }
          ]
        }
      },
      {
        placement_preview: { ...partial, placeable_replicas: 2 },
        scheduling_messages: ['Invalid topology']
      }
    ]) {
      assert.ok((await run(result)).blocked);
      assert.ok(check.current!.warningStatus.onRetry);
    }
  } finally {
    evaluate = evaluateModel;
    await act(async () => root.unmount());
  }
});

test('failed evaluations retry the same draft only until edited or closed', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const root = createRoot(find('#root'));
  const check = createRef<CompatibilityCheck>();
  const tick = () => act(async () => context.mock.timers.tick(300));
  const run = (local_path: string) =>
    act(async () =>
      check.current!.handleOnValuesChange({
        changedValues: { local_path },
        allValues: { cluster_id: 1, source, local_path, replicas: 1 },
        source
      })
    );
  try {
    await act(async () => root.render(h(EvaluationStatus, { ref: check })));
    request.mock.resetCalls();
    evaluate = async () => {
      throw new Error('offline');
    };
    await run('/models/first');
    await tick();
    assert.ok(deploymentSubmitState(check.current!.warningStatus).blocked);
    const retry = check.current!.warningStatus.onRetry;
    assert.ok(retry);
    evaluate = async () => ({ results: [{ compatible: true }] });
    await act(async () => {
      retry();
      retry();
    });
    assert.equal(requests().length, 2);
    assert.deepEqual(
      requests()[0].arguments[1].data,
      requests()[1].arguments[1].data
    );
    assert.ok(deploymentSubmitState(check.current!.warningStatus).blocked);
    await tick();
    assert.equal(
      deploymentSubmitState(check.current!.warningStatus).blocked,
      false
    );
    evaluate = async () => ({
      results: [{ compatible: false, error: true, error_message: 'failed' }]
    });
    await run('/models/second');
    await tick();
    const stale = check.current!.warningStatus.onRetry;
    assert.ok(stale);
    await run('/models/third');
    await tick();
    await act(async () => stale());
    assert.equal(requests().length, 4);
    const closed = check.current!.warningStatus.onRetry;
    assert.ok(closed);
    check.current!.cancelEvaluate();
    await act(async () => closed());
    assert.equal(requests().length, 4);
    const refresh = mock.fn();
    await act(async () =>
      check.current!.handleOnValuesChange({
        changedValues: {},
        allValues: {
          cluster_id: 1,
          source,
          local_path: '/models/last',
          replicas: 1
        },
        source,
        onRetry: refresh
      })
    );
    await tick();
    const retryForm = check.current!.warningStatus.onRetry!;
    await act(async () => {
      retryForm();
      retryForm();
    });
    assert.equal(refresh.mock.callCount(), 1);
    assert.equal(requests().length, 5);
    assert.equal(check.current!.warningStatus.type, 'transition');
  } finally {
    evaluate = evaluateModel;
    await act(async () => root.unmount());
  }
});

test('debounced evaluation skips an empty cluster but checks an unknown worker count', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const root = createRoot(find('#root'));
  const check = createRef<CompatibilityCheck>();
  const changeCluster = (cluster_id: number) =>
    check.current!.handleOnValuesChange({
      changedValues: { cluster_id },
      allValues: {
        cluster_id,
        source,
        local_path: '/models/test',
        replicas: 1
      },
      source,
      options: { debounce: true }
    });
  try {
    await act(async () => root.render(h(EvaluationStatus, { ref: check })));
    request.mock.resetCalls();
    await act(async () => changeCluster(2));
    assert.equal(
      check.current!.warningStatus.message,
      'noresult.resources.worker'
    );
    await act(async () => {
      void changeCluster(3);
    });
    assert.equal(check.current!.warningStatus.type, 'transition');
    assert.equal(requests().length, 0);
    await act(async () => context.mock.timers.tick(300));
    assert.equal(requests().length, 1);
    assert.equal(requests()[0].arguments[1].data.cluster_id, 3);
  } finally {
    await act(async () => root.unmount());
  }
});

test('debounced changes revoke submission immediately, coalesce drafts and cancel on close', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const root = createRoot(find('#root'));
  const check = createRef<CompatibilityCheck>();
  const change = (local_path: string, debounce = true) =>
    check.current!.handleOnValuesChange({
      changedValues: { local_path },
      allValues: { cluster_id: 1, source, local_path, replicas: 1 },
      source,
      options: { debounce }
    });
  const tick = (ms: number) => act(async () => context.mock.timers.tick(ms));
  try {
    await act(async () => root.render(h(EvaluationStatus, { ref: check })));
    request.mock.resetCalls();
    await act(async () => change('/models/original', false));
    await tick(310);
    check.current!.beginSubmission();
    assert.ok(check.current!.isSubmissionCurrent());
    await act(async () => {
      void change('/models/first');
    });
    assert.equal(check.current!.isSubmissionCurrent(), false);
    assert.ok(deploymentSubmitState(check.current!.warningStatus).blocked);
    await tick(250);
    await act(async () => {
      void change('/models/last');
    });
    await tick(299);
    assert.equal(requests().length, 1);
    await tick(1);
    assert.equal(requests().length, 2);
    assert.equal(
      requests().at(-1)!.arguments[1].data.model_specs[0].local_path,
      '/models/last'
    );
    await act(async () => {
      void change('/models/cancelled');
    });
    check.current!.cancelEvaluate();
    await tick(310);
    assert.equal(requests().length, 2);
  } finally {
    await act(async () => root.unmount());
  }
});

test('an earlier result cannot replace the status of a later evaluation', async () => {
  const root = createRoot(find('#root'));
  const check = createRef<CompatibilityCheck>();
  const evaluateForm = (spec: FormData) => check.current!.handleDoEvalute(spec);
  const spec = { cluster_id: 1, source, local_path: '/models/test-model' };
  try {
    await act(async () => root.render(h(EvaluationStatus, { ref: check })));
    await act(async () => evaluateForm({ ...spec, env: skipEnv } as any));
    let release!: (result: Awaited<ReturnType<typeof evaluateModel>>) => void;
    evaluate = () => new Promise((resolve) => (release = resolve));
    let pending!: ReturnType<typeof evaluateForm>;
    await act(async () => {
      pending = evaluateForm(spec as any);
    });
    await act(async () => new Promise((resolve) => setTimeout(resolve, 350)));
    assert.equal(find('output').getAttribute('data-type'), 'transition');
    await act(async () => {
      release({ results: [] });
      await pending;
    });
  } finally {
    evaluate = evaluateModel;
    await act(async () => root.unmount());
  }
});

// A plugin keeps settings of its own in the form, and some replace those of
// the host, e.g. the GPUs that a resource pool gives out.
test('a plugin decides what the evaluation looks at', async () => {
  const { GPUStackPluginManager } = await import('../../../../plugins/manager');
  GPUStackPluginManager.register('enterprise', {
    llmodels: {
      form: {
        fields: ['plugin_settings'],
        toEvaluation: ({ plugin_settings, ...values }: any) => ({
          ...values,
          gpu_selector: null
        })
      }
    }
  });
  const root = createRoot(find('#root'));
  const check = createRef<CompatibilityCheck>();
  const change = (window: number) =>
    act(async () => {
      await check.current!.handleOnValuesChange({
        changedValues: {},
        allValues: {
          cluster_id: 1,
          source,
          local_path: '/models/test',
          replicas: 1,
          gpu_selector: { gpu_ids: ['w1:0'] },
          plugin_settings: { window }
        },
        source
      });
    });
  const before = requests().length;
  try {
    await act(async () => root.render(h(EvaluationStatus, { ref: check })));
    await change(30);
    const spec = requests().at(-1)!.arguments[1].data.model_specs[0];
    assert.equal(spec.gpu_selector, null);
    assert.equal('plugin_settings' in spec, false);
    assert.equal(requests().length, before + 1);
  } finally {
    GPUStackPluginManager.register('enterprise', {});
    await act(async () => root.unmount());
  }
});

test('the evaluation env flag leaves zero replicas unevaluated', async () => {
  const root = createRoot(find('#root'));
  const check = createRef<CompatibilityCheck>();
  const spec = {
    cluster_id: 1,
    source,
    local_path: '/models/test-model'
  };
  const legacyEnv = { GPUSTACK_SKIP_MODEL_EVALUATION: '0' };
  const changeReplicas = async (replicas: number) => {
    await act(async () =>
      check.current!.handleOnValuesChange({
        changedValues: { replicas },
        allValues: { ...spec, replicas, env: legacyEnv },
        source
      })
    );
  };
  try {
    await act(async () => root.render(h(EvaluationStatus, { ref: check })));
    request.mock.resetCalls();
    await changeReplicas(1);
    assert.equal(requests().length, 1);
    await changeReplicas(0);
    assert.equal(requests().length, 1);
    await act(async () => new Promise((resolve) => setTimeout(resolve, 330)));
    assert.equal(find('output').textContent, '');

    await changeReplicas(1);
    assert.equal(requests().length, 2);
  } finally {
    await act(async () => root.unmount());
  }
});

for (const pd of [false, true]) {
  test(`${pd ? 'PD' : 'ordinary'} model evaluation shows resource claims with the env flag`, async () => {
    const root = createRoot(find('#root'));
    const formRef = { current: null as any };
    try {
      await act(async () => root.render(h(Harness, { formRef })));
      if (pd) {
        await act(async () => find('[role="switch"]').click());
        await settle();
      }
      request.mock.resetCalls();
      await act(async () => {
        formRef.current.form.setFieldValue('env', skipEnv);
        find(
          pd ? '.section-title [role="switch"]' : 'input[type="checkbox"]'
        ).click();
      });
      await act(async () => new Promise((resolve) => setTimeout(resolve, 450)));
      const [call] = requests();
      const [spec]: EvaluateSpec[] = call.arguments[1].data.model_specs;
      assert.deepEqual(spec.env, skipEnv);
      assert.equal(!!spec.roles?.length, pd);
      assert.equal(find('output').getAttribute('data-type'), 'success');
      assert.match(
        find('output').textContent ?? '',
        pd
          ? /models\.form\.check\.claims\.group/
          : /models\.form\.check\.claims/
      );
    } finally {
      await act(async () => root.unmount());
    }
  });

  test(`${pd ? 'PD' : 'ordinary'} KV cache evaluates once per committed change`, async () => {
    const root = createRoot(find('#root'));
    const formRef = { current: null as any };
    try {
      await act(async () => root.render(h(Harness, { formRef })));
      await settle();
      if (pd) {
        await act(async () => find('[role="switch"]').click());
        await settle();
        const form = formRef.current.form;
        await act(async () => {
          const injected = '--port={{ports.kv_port}}';
          form.setFieldValue(
            ['roles', 0, 'backend_parameters'],
            [injected, '--user-option']
          );
          form.setFieldValue(['roles', 0, '__injected'], {
            params: [injected]
          });
        });
      }
      const toggle = () =>
        find(
          pd ? '.section-title [role="switch"]' : 'input[type="checkbox"]'
        ).click();
      const service = (value: string) => {
        const select = find<HTMLSelectElement>(
          'select[aria-label="models.form.kvCache.backend"]'
        );
        select.value = value;
        select.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
      };
      const ram = () =>
        find<HTMLInputElement>('input[aria-label="models.form.ramSize"]');
      const typeRam = (value: string) => typeInput(ram(), value);
      const stepRam = (label: string) => {
        const button = ram()
          .closest('.ant-input-number')
          ?.querySelector(`[aria-label="${label}"]`);
        assert.ok(button);
        for (const event of ['mousedown', 'mouseup']) {
          button.dispatchEvent(
            new dom.window.MouseEvent(event, { bubbles: true })
          );
        }
      };
      const change = async (interact: () => void) => {
        request.mock.resetCalls();
        await act(async () => {
          interact();
          assert.equal(
            requests().length,
            0,
            'automatic form notification must be filtered'
          );
        });
        await settle();
        const [call] = requests();
        assert.equal(
          requests().length,
          1,
          'one evaluation after the cache write'
        );
        const { method, data } = call.arguments[1];
        assert.equal(method, 'POST');
        assert.equal(data.cluster_id, 1);
        const [spec]: EvaluateSpec[] = data.model_specs;
        if (pd) {
          assert.equal(spec.disaggregation?.mode, 'vllm-nixl');
          const prefill = spec.roles?.find(({ name }) => name === 'prefill');
          assert.ok(prefill);
          assert.deepEqual(prefill.backend_parameters, ['--user-option']);
          assert.equal(spec.extended_kv_cache?.enabled ?? false, false);
          return prefill.extended_kv_cache;
        }
        assert.equal(spec.roles, null);
        return spec.extended_kv_cache;
      };

      const enabled = await change(toggle);
      assert.equal(enabled?.enabled, true);
      assert.equal(enabled?.mode, 'local');
      assert.equal(enabled?.ram_ratio, 1.2);

      request.mock.resetCalls();
      await act(async () =>
        typeInput(
          find<HTMLInputElement>('input[aria-label="models.form.chunkSize"]'),
          '512'
        )
      );
      await settle();
      assert.equal(
        requests().length,
        0,
        'chunk size must not trigger evaluation'
      );

      const resized = await change(() => typeRam('12.6'));
      assert.equal(resized?.ram_size, 13);
      assert.equal(resized?.chunk_size, 512);
      assert.equal((await change(() => typeRam('')))?.ram_size, null);
      assert.equal(
        (await change(() => stepRam('Increase Value')))?.ram_size,
        1
      );
      assert.equal(
        (await change(() => stepRam('Decrease Value')))?.ram_size,
        0
      );

      for (const id of [11, 12]) {
        const shared = await change(() => service(String(id)));
        assert.equal(shared?.mode, 'shared');
        assert.equal(shared?.cache_service_id, id);
        assert.equal(shared?.ram_size ?? null, null);
      }

      const local = await change(() => service('in-process'));
      assert.equal(local?.mode, 'local');
      assert.equal(local?.cache_service_id ?? null, null);
      assert.equal(local?.ram_size, 0);
      assert.equal((await change(toggle))?.enabled, false);
    } finally {
      await act(async () => root.unmount());
    }
  });
}
