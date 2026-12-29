import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import {
  act,
  createElement,
  forwardRef,
  Fragment,
  useEffect,
  useImperativeHandle
} from 'react';
import { createRoot } from 'react-dom/client';

const clone = (value: any) => JSON.parse(JSON.stringify(value));
const empty = () => null;
const passChildren = ({ children }: any) =>
  createElement(Fragment, null, children);
let store: any;
let childProps: any;
let catalog: any;
let picker: any;
let footerProps: any;
let compatibilityStatus: { show: boolean; type?: string } = { show: false };
let specs: any[];
let autoSeedCluster: number | undefined;
let getBackendOptions = async (_params: {
  cluster_id: number;
}): Promise<any[]> => [];
let appliedBackendOptions: any[];
let getCatalogSpecs = async (_params: any) => ({ items: clone(specs) });
const evaluated = mock.fn(clone);
const invalidateEvaluation = mock.fn();
const loadError = mock.fn();
const queryRecipe = mock.fn(
  async (id: string, _options: any): Promise<any> => ({ id })
);
let leaveGroup = async () => {};

// The drawer deploys a card through its recipe: a spec stands for the
// configuration picked on the cluster, rendered as the server would.
const rendered = (spec: any) => {
  const {
    backend,
    backend_parameters,
    env,
    source,
    huggingface_repo_id,
    mode,
    ...fields
  } = clone(spec);
  return {
    model_source: { source, huggingface_repo_id },
    backend,
    backend_parameters,
    env,
    categories: [],
    fields
  };
};
const pickDefault = mock.fn(
  async (
    _recipeId: string,
    _detail: any,
    options: { clusterId: number; preferred?: any }
  ): Promise<any> => {
    const { items } = await getCatalogSpecs({
      id: 22,
      cluster_id: options.clusterId
    });
    const spec = items[0];
    return spec
      ? {
          picked: {
            rendered: rendered(spec),
            variant: { name: 'picked' },
            fit: 'matched',
            selection: { backend: spec.backend, variant: 'picked' }
          },
          options: [],
          unfit: false
        }
      : { options: [], unfit: false };
  }
);

mock.module('@gpustack/core-ui', {
  namedExports: {
    ColumnWrapper: ({ children, footer }: any) =>
      createElement(Fragment, null, children, footer),
    GSDrawer: passChildren,
    ModalFooter: (props: any) => {
      footerProps = props;
      return null;
    },
    createAxiosToken: () => ({ token: 'catalog-test', cancel() {} })
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id }),
    request: empty
  }
});
mock.module('antd', {
  namedExports: { Button: passChildren, message: { error: loadError } }
});
mock.module('styled-components', {
  defaultExport: { div: () => passChildren }
});
mock.module(new URL('../../../../../config/index.ts', import.meta.url).href, {
  namedExports: { StatusMaps: {} }
});
mock.module(
  new URL('../../../../cluster-management/config/index.ts', import.meta.url)
    .href,
  { namedExports: { ClusterStatusValueMap: { Ready: 'ready' } } }
);
mock.module(new URL('../../../apis/index.ts', import.meta.url).href, {
  namedExports: {
    queryCatalogItemSpec: (params: any) => getCatalogSpecs(params)
  }
});
mock.module(new URL('../../../apis/recipes.ts', import.meta.url).href, {
  namedExports: { queryRecipe }
});
mock.module(new URL('../../recipe/pick-default.ts', import.meta.url).href, {
  namedExports: {
    pickDefault,
    loadGenericOptions: async () => ({ options: [] }),
    renderOption: async (item: any, detail: any) => ({
      selection: { generic: item.generic, variant: item.variant.name },
      rendered: rendered({ ...specB, env: { RECIPE: detail.id } }),
      fit: 'matched'
    })
  }
});
mock.module(new URL('../../recipe/apply-roles.ts', import.meta.url).href, {
  namedExports: {
    enterRecipeGroup: async () => {},
    leaveRecipeGroup: () => leaveGroup()
  }
});
mock.module(new URL('../../recipe/recipe-picker.tsx', import.meta.url).href, {
  defaultExport: (props: any) => {
    picker = props;
    return null;
  }
});
mock.module(new URL('../../../hooks/index.ts', import.meta.url).href, {
  namedExports: {
    useCheckCompatibility: () => ({
      setWarningStatus: empty,
      invalidateEvaluation,
      cancelEvaluate: empty,
      clearCacheFormValues: empty,
      beginSubmission: empty,
      isSubmissionCurrent: () => true,
      handleOnValuesChange: ({ allValues }: any) => evaluated(allValues),
      warningStatus: compatibilityStatus
    })
  }
});
mock.module(
  new URL('../../../hooks/use-form-initial-values.ts', import.meta.url).href,
  {
    defaultExport: () => ({
      getClusterList: empty,
      clusterList: []
    })
  }
);
mock.module(new URL('../../compatible-alert.tsx', import.meta.url).href, {
  defaultExport: empty
});

// DataForm's spec transition is exercised in pd-toggle-state.test.mts. This
// facade supplies its committed values so the real wrapper must evaluate the
// completed action rather than the raw catalog response that preceded it.
const DataForm = forwardRef((props: any, ref) => {
  childProps = props;
  catalog = useCatalogFormContext();
  useEffect(() => {
    if (autoSeedCluster != null) {
      store.cluster_id = autoSeedCluster;
      props.onClusterChange(autoSeedCluster);
    }
  }, []);
  useImperativeHandle(ref, () => ({
    submit: () => props.onOk(clone(store)),
    getFieldsValue: () => clone(store),
    getFieldValue: (name: string) => store[name],
    setFieldsValue: (values: any) => Object.assign(store, values),
    setFieldValue: (name: string, value: any) => {
      store[name] = value;
    },
    getBackendOptions: async (params: any, isCurrent?: () => boolean) => {
      const options = await getBackendOptions(params);
      if (!isCurrent || isCurrent()) {
        appliedBackendOptions = options;
      }
      return options;
    },
    applyCatalogSpec: (values: any) => {
      const pdActive = !!store.roles?.length;
      const env = store.env ?? {};
      const optOut = env.GPUSTACK_SKIP_MODEL_EVALUATION;
      Object.assign(store, structuredClone(values), {
        env: {
          ...values.env,
          ...(optOut === undefined
            ? {}
            : { GPUSTACK_SKIP_MODEL_EVALUATION: optOut })
        }
      });
      if (pdActive) {
        Object.assign(store, {
          replicas: 1,
          backend_parameters: [],
          env,
          worker_selector: {},
          gpu_selector: null,
          gpu_type_selector: null,
          placement_strategy: undefined,
          extended_kv_cache: { enabled: false },
          lora_list: []
        });
      }
    },
    applyRuntimeChoice: (runtime: any) => Object.assign(store, clone(runtime))
  }));
  return null;
});
mock.module(new URL('../../../forms/index.tsx', import.meta.url).href, {
  defaultExport: DataForm
});

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const { useCatalogFormContext } =
  await import('../../../config/form-context.ts');
const { default: DeployBuiltinModal } =
  await import('../deploy-builtin-modal.tsx');

const specB = {
  backend: 'vLLM',
  source: 'huggingface',
  huggingface_repo_id: 'org/model-B',
  mode: 'throughput',
  replicas: 7,
  backend_parameters: ['--max-model-len=4096'],
  env: { SPEC: 'B' },
  worker_selector: { pool: 'B' },
  gpu_selector: { gpu_ids: [['worker-B', 'B:gpu:0']], gpus_per_replica: 2 },
  extended_kv_cache: { enabled: true, cache_service_id: 92 },
  lora_list: [{ lora_name: 'adapter-B' }],
  image_name: 'model-B:latest',
  run_command: 'serve-B'
};

const fetchClusterSpec = async (
  pdActive: boolean,
  selectedSpec: any = specB,
  uiValues: any = {}
) => {
  store = {
    backend: 'vLLM',
    source: 'local_path',
    replicas: 1,
    scheduleType: 'manual',
    manualGpuMode: 'full_gpu',
    ...(pdActive ? { pdMode: 'disaggregated' } : {}),
    ...uiValues,
    roles: pdActive ? [{ name: 'prefill' }, { name: 'decode' }] : null,
    disaggregation: pdActive ? { mode: 'vllm-nixl' } : null
  };
  specs = [selectedSpec];
  evaluated.mock.resetCalls();
  const root = createRoot(dom.window.document.getElementById('root')!);
  await act(async () =>
    root.render(
      createElement(DeployBuiltinModal, {
        title: 'Deploy catalog model',
        open: true,
        action: 'create',
        source: 'local_path',
        current: {
          id: 22,
          name: 'Catalog Model',
          categories: ['llm'],
          recipe_id: 'catalog-model'
        },
        onOk: empty,
        onCancel: empty
      })
    )
  );
  try {
    await act(async () => selectCluster(2));
    assert.equal(evaluated.mock.callCount(), 1);
    return evaluated.mock.calls[0].result;
  } finally {
    await act(async () => root.unmount());
  }
};

const selectCluster = (clusterId: number) => {
  store.cluster_id = clusterId;
  return childProps.onClusterChange(clusterId);
};

const assertSourceAndRuntime = (values: any) => {
  assert.equal(values.source, 'huggingface');
  assert.equal(values.huggingface_repo_id, 'org/model-B');
  assert.equal(values.image_name, 'model-B:latest');
  assert.equal(values.run_command, 'serve-B');
  assert.equal(values.cluster_id, 2);
  assert.equal(values.name, 'catalog-model');
};

test('cluster catalog evaluation uses committed PD clears and pinned replicas', async () => {
  const values = await fetchClusterSpec(true);
  assert.equal(values.replicas, 1);
  assert.deepEqual(values.extended_kv_cache, { enabled: false });
  assert.equal(values.gpu_selector, null);
  assert.equal(values.gpu_type_selector, null);
  assert.deepEqual(values.worker_selector, {});
  assert.deepEqual(values.backend_parameters, []);
  assert.deepEqual(values.env, {});
  assert.deepEqual(values.lora_list, []);
  assertSourceAndRuntime(values);
});

test('ordinary manual vGPU sends the schedule mode with the selector to the shared evaluator', async () => {
  const values = await fetchClusterSpec(
    false,
    {
      ...specB,
      gpu_type_selector: {
        type: 'type-B',
        accelerator_sliced_memory_percentage: 50,
        accelerator_sliced_cores_percentage: 25
      }
    },
    { manualGpuMode: 'vgpu' }
  );
  assert.equal(values.replicas, 7);
  assert.equal(values.scheduleType, 'manual');
  assert.equal(values.manualGpuMode, 'vgpu');
  assert.deepEqual(values.gpu_type_selector, {
    type: 'type-B',
    accelerator_sliced_memory_percentage: 50,
    accelerator_sliced_cores_percentage: 25
  });
  assert.equal(values.extended_kv_cache.enabled, true);
  assertSourceAndRuntime(values);
});

for (const hasMatchingSpec of [true, false]) {
  test(
    hasMatchingSpec
      ? 'editing a selected catalog spec environment only evaluates the deployment draft'
      : 'deployment environment cannot bypass a missing matching catalog spec',
    async () => {
      store = { replicas: 1 };
      specs = hasMatchingSpec ? [specB] : [];
      pickDefault.mock.resetCalls();
      evaluated.mock.resetCalls();
      const submitted = mock.fn(clone);
      const root = createRoot(dom.window.document.getElementById('root')!);
      try {
        await act(async () =>
          root.render(
            createElement(DeployBuiltinModal, {
              title: 'Deploy catalog model',
              open: true,
              action: 'create',
              source: 'huggingface',
              current: {
                id: 22,
                name: 'Catalog Model',
                categories: ['llm'],
                recipe_id: 'catalog-model'
              },
              onOk: submitted,
              onCancel: empty
            })
          )
        );
        await act(async () => selectCluster(2));
        evaluated.mock.resetCalls();
        invalidateEvaluation.mock.resetCalls();
        const env = { ...store.env, GPUSTACK_SKIP_MODEL_EVALUATION: 'false' };
        store.env = env;
        await act(async () =>
          childProps.onValuesChange({ env }, clone(store), { debounce: true })
        );
        if (!hasMatchingSpec) {
          childProps.onEvaluationDirty();
          assert.equal(invalidateEvaluation.mock.callCount(), 0);
        }
        assert.deepEqual(
          pickDefault.mock.calls.map(({ arguments: [, , options] }) => [
            options.clusterId
          ]),
          [[2]]
        );

        await act(async () => footerProps.onOk());
        if (hasMatchingSpec) {
          assert.equal(evaluated.mock.callCount(), 1);
          const values = evaluated.mock.calls[0].result;
          assertSourceAndRuntime(values);
          assert.deepEqual(values.env, env);
          assert.equal(submitted.mock.callCount(), 1);
          assert.deepEqual(submitted.mock.calls[0].result.env, env);
        } else {
          assert.equal(evaluated.mock.callCount(), 0);
          assert.equal(submitted.mock.callCount(), 0);
        }
      } finally {
        await act(async () => root.unmount());
      }
    }
  );
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function backendOptions(...params: string[]) {
  return [{ value: 'vLLM', default_backend_param: params }];
}

async function renderCatalog(
  onOk: (values: any) => void,
  recipeId: string | null = 'catalog-model',
  preferredVariant?: any,
  source = 'local_path'
) {
  const root = createRoot(dom.window.document.getElementById('root')!);
  const current = {
    id: 22,
    name: 'Catalog Model',
    categories: ['llm'],
    recipe_id: recipeId
  };
  const render = (open: boolean) =>
    act(async () =>
      root.render(
        createElement(DeployBuiltinModal, {
          title: 'Deploy catalog model',
          open,
          action: 'create',
          source,
          preferredVariant,
          current,
          onOk,
          onCancel: empty
        })
      )
    );
  await render(true);
  return { root, render };
}

function resetCatalogRequests() {
  autoSeedCluster = undefined;
  getBackendOptions = async () => [];
  getCatalogSpecs = async () => ({ items: clone(specs) });
}

test('catalog submission stays disabled before a cluster is selected', async () => {
  store = { replicas: 1 };
  const submitted = mock.fn(clone);
  const { root } = await renderCatalog(submitted);
  try {
    assert.equal(footerProps.okBtnProps.disabled, true);
    await act(async () => {
      footerProps.onOk();
      await childProps.onOk(clone(store));
    });
    assert.equal(submitted.mock.callCount(), 0);
  } finally {
    await act(async () => root.unmount());
  }
});

test('automatically selected cluster waits for backend defaults before applying the catalog spec', async () => {
  store = { replicas: 1 };
  autoSeedCluster = 1;
  const backend = deferred<any[]>();
  const catalog = deferred<{ items: any[] }>();
  getBackendOptions = () => backend.promise;
  getCatalogSpecs = () => catalog.promise;
  pickDefault.mock.resetCalls();
  evaluated.mock.resetCalls();
  const submitted = mock.fn(clone);
  const { root } = await renderCatalog(submitted);
  try {
    await act(async () => catalog.resolve({ items: [specB] }));
    // The configuration is picked once the backend defaults are in.
    assert.equal(pickDefault.mock.callCount(), 0);
    await act(async () => {
      footerProps.onOk();
      await childProps.onOk(clone(store));
    });
    assert.equal(submitted.mock.callCount(), 0);
    assert.equal(evaluated.mock.callCount(), 0);
    assert.equal(footerProps.loading, true);
    await act(async () =>
      backend.resolve(
        backendOptions('--trust-remote-code', '--max-model-len=2048')
      )
    );
    assert.equal(footerProps.loading, false);
    await act(async () => footerProps.onOk());
    assert.equal(submitted.mock.callCount(), 1);
    assert.deepEqual(submitted.mock.calls[0].result.backend_parameters, [
      '--trust-remote-code',
      '--max-model-len=4096'
    ]);
    assert.equal(submitted.mock.calls[0].result.cluster_id, 1);
    assert.deepEqual(
      pickDefault.mock.calls.map(({ arguments: [id, , options] }) => [
        id,
        options.clusterId
      ]),
      [['catalog-model', 1]]
    );
  } finally {
    resetCatalogRequests();
    await act(async () => root.unmount());
  }
});

test('rapid cluster changes discard old catalog specs and backend defaults', async () => {
  store = { replicas: 1 };
  autoSeedCluster = 1;
  const oldBackend = deferred<any[]>();
  const oldCatalog = deferred<{ items: any[] }>();
  const newBackend = deferred<any[]>();
  const newCatalog = deferred<{ items: any[] }>();
  getBackendOptions = ({ cluster_id }) =>
    cluster_id === 1 ? oldBackend.promise : newBackend.promise;
  getCatalogSpecs = ({ cluster_id }) =>
    cluster_id === 1 ? oldCatalog.promise : newCatalog.promise;
  evaluated.mock.resetCalls();
  const submitted = mock.fn(clone);
  const { root } = await renderCatalog(submitted);
  try {
    let newest!: Promise<void>;
    await act(async () => {
      newest = selectCluster(2);
    });
    await act(async () => {
      newBackend.resolve(backendOptions('--new-backend-default'));
      newCatalog.resolve({ items: [specB] });
      await newest;
    });
    await act(async () => {
      oldBackend.resolve(backendOptions('--old-backend-default'));
      oldCatalog.resolve({
        items: [{ ...specB, huggingface_repo_id: 'org/old-cluster-model' }]
      });
    });
    assert.equal(evaluated.mock.callCount(), 1);
    assert.equal(footerProps.loading, false);
    assert.deepEqual(
      appliedBackendOptions,
      backendOptions('--new-backend-default')
    );
    await act(async () => footerProps.onOk());
    assert.equal(submitted.mock.callCount(), 1);
    const values = submitted.mock.calls[0].result;
    assert.equal(values.cluster_id, 2);
    assert.equal(values.huggingface_repo_id, 'org/model-B');
    assert.deepEqual(values.backend_parameters, [
      '--new-backend-default',
      '--max-model-len=4096'
    ]);
  } finally {
    resetCatalogRequests();
    await act(async () => root.unmount());
  }
});

test('a cluster switch during PD teardown cannot apply the old configuration', async () => {
  store = { replicas: 1 };
  autoSeedCluster = 1;
  const pending = deferred<void>();
  const started = deferred<void>();
  leaveGroup = async () => {
    started.resolve();
    await pending.promise;
  };
  getCatalogSpecs = async ({ cluster_id }) => ({
    items: [
      cluster_id === 1 ? { ...specB, huggingface_repo_id: 'org/stale' } : specB
    ]
  });
  evaluated.mock.resetCalls();
  const { root } = await renderCatalog(empty);
  try {
    await started.promise;
    assert.equal(footerProps.okBtnProps.disabled, true);
    leaveGroup = async () => {};
    await act(async () => selectCluster(2));
    await act(async () => pending.resolve());
    assert.equal(store.cluster_id, 2);
    assert.equal(store.huggingface_repo_id, 'org/model-B');
    assert.equal(evaluated.mock.callCount(), 1);
  } finally {
    leaveGroup = async () => {};
    pending.resolve();
    resetCatalogRequests();
    await act(async () => root.unmount());
  }
});

test('closing a catalog drawer discards both in-flight cluster responses', async () => {
  store = { replicas: 1 };
  autoSeedCluster = 1;
  appliedBackendOptions = [];
  const backend = deferred<any[]>();
  const catalog = deferred<{ items: any[] }>();
  getBackendOptions = () => backend.promise;
  getCatalogSpecs = () => catalog.promise;
  evaluated.mock.resetCalls();
  const submitted = mock.fn(clone);
  const { root } = await renderCatalog(submitted);
  try {
    await act(async () => footerProps.onCancel());
    await act(async () => {
      backend.resolve(backendOptions('--trust-remote-code'));
      catalog.resolve({ items: [specB] });
    });
    assert.equal(evaluated.mock.callCount(), 0);
    assert.deepEqual(appliedBackendOptions, []);
    assert.equal(store.huggingface_repo_id, undefined);
    await act(async () => footerProps.onOk());
    assert.equal(submitted.mock.callCount(), 0);
  } finally {
    resetCatalogRequests();
    await act(async () => root.unmount());
  }
});

test('reopening before the form unmounts reloads the retained cluster selection', async () => {
  store = { replicas: 1 };
  autoSeedCluster = 1;
  const firstBackend = deferred<any[]>();
  const firstCatalog = deferred<{ items: any[] }>();
  const nextBackend = deferred<any[]>();
  const nextCatalog = deferred<{ items: any[] }>();
  const backendRequests = [firstBackend, nextBackend];
  const catalogRequests = [firstCatalog, nextCatalog];
  getBackendOptions = () => backendRequests.shift()!.promise;
  getCatalogSpecs = () => catalogRequests.shift()!.promise;
  evaluated.mock.resetCalls();
  const submitted = mock.fn(clone);
  const { root, render } = await renderCatalog(submitted);
  try {
    await act(async () => footerProps.onCancel());
    await render(false);
    await render(true);
    assert.equal(backendRequests.length, 0);
    assert.equal(footerProps.loading, true);
    await act(async () => {
      firstBackend.resolve(backendOptions('--before-reopen'));
    });
    // Discarded before a configuration was picked for it.
    assert.equal(catalogRequests.length, 2);
    assert.equal(evaluated.mock.callCount(), 0);
    assert.equal(footerProps.loading, true);
    await act(async () => {
      nextBackend.resolve(backendOptions('--after-reopen'));
      firstCatalog.resolve({ items: [specB] });
    });
    assert.equal(footerProps.loading, false);
    await act(async () => footerProps.onOk());
    assert.equal(submitted.mock.callCount(), 1);
    assert.deepEqual(submitted.mock.calls[0].result.backend_parameters, [
      '--after-reopen',
      '--max-model-len=4096'
    ]);
  } finally {
    resetCatalogRequests();
    await act(async () => root.unmount());
  }
});

test('catalog footer offers Submit Anyway only after an evaluation reports a warning', async () => {
  store = { replicas: 1 };
  compatibilityStatus = { show: true, type: 'transition' };
  const { root, render } = await renderCatalog(empty);
  try {
    assert.equal(footerProps.showOkBtn, true);
    assert.equal(footerProps.extra, false);
    assert.equal(footerProps.okBtnProps.disabled, true);

    compatibilityStatus = { show: true, type: 'danger' };
    await render(true);
    assert.equal(footerProps.okBtnProps.disabled, true);
    assert.equal(footerProps.extra, false);

    compatibilityStatus = { show: true, type: 'warning' };
    await render(true);
    assert.equal(footerProps.showOkBtn, false);
    assert.ok(footerProps.extra);
  } finally {
    compatibilityStatus = { show: false };
    await act(async () => root.unmount());
  }
});

test('a legacy card deploys its local spec without a recipe ID', async () => {
  resetCatalogRequests();
  store = { replicas: 1 };
  autoSeedCluster = 1;
  specs = [
    {
      ...specB,
      source: 'local_path',
      local_path: '/models/Local',
      huggingface_repo_id: null,
      backend_version: 'b5000',
      image_name: null,
      run_command: null
    }
  ];
  const submitted = mock.fn(clone);
  const { root } = await renderCatalog(submitted, null);
  try {
    assert.equal(footerProps.okBtnProps.disabled, false);
    await act(async () => footerProps.onOk());
    const values = submitted.mock.calls[0].result;
    assert.equal(values.local_path, '/models/Local');
    assert.equal(values.backend_version, 'b5000');
    assert.deepEqual(values.env, specB.env);
    specs = [specB];
    await act(async () => selectCluster(2));
    assert.equal(store.local_path, undefined);
    assert.equal(store.huggingface_repo_id, specB.huggingface_repo_id);
  } finally {
    await act(async () => root.unmount());
    resetCatalogRequests();
  }
});

test('the picker can add and reselect a generic configuration on an incompatible cluster', async () => {
  resetCatalogRequests();
  store = {
    replicas: 1,
    source: 'huggingface',
    huggingface_repo_id: specB.huggingface_repo_id
  };
  autoSeedCluster = 1;
  specs = [];
  const { root } = await renderCatalog(empty);
  try {
    await act(async () => catalog.onRecipeConfigChange());
    await act(async () =>
      picker.onApply({
        recipeId: 'any-model',
        clusterId: 1,
        fit: 'matched',
        selection: { generic: true, variant: 'portable' },
        variant: { name: 'portable' },
        rendered: rendered(specB)
      })
    );
    const generic = catalog.recipeConfig.options.find(
      (item: any) => item.generic
    );
    assert.ok(generic);
    await act(async () =>
      catalog.onRecipeSelect({
        recipeId: 'catalog-model',
        variant: { name: 'specific' }
      })
    );
    assert.equal(store.env.RECIPE, 'catalog-model');
    await act(async () => catalog.onRecipeSelect(generic));
    assert.equal(store.env.RECIPE, 'any-model');
    assert.equal(catalog.recipeConfig.value, 'any-model::portable');
    assert.equal(footerProps.okBtnProps.disabled, false);
  } finally {
    await act(async () => root.unmount());
    resetCatalogRequests();
  }
});

test('a failed legacy lookup stays unready and the next cluster can deploy', async () => {
  resetCatalogRequests();
  store = { replicas: 1 };
  autoSeedCluster = 1;
  getCatalogSpecs = async () => {
    throw new Error('offline');
  };
  const { root } = await renderCatalog(empty, null);
  try {
    assert.equal(footerProps.loading, false);
    assert.equal(footerProps.okBtnProps.disabled, true);
    getCatalogSpecs = async () => ({ items: [specB] });
    store.cluster_id = 2;
    await act(async () => childProps.onClusterChange(2));
    assert.equal(footerProps.okBtnProps.disabled, false);
    assert.equal(store.huggingface_repo_id, specB.huggingface_repo_id);
  } finally {
    await act(async () => root.unmount());
    resetCatalogRequests();
  }
});

const preferred = {
  recipeId: 'catalog-model',
  variant: 'tuned',
  backend: 'vLLM',
  choices: {},
  advanced: ['--max-num-seqs=256']
};

for (const manual of [false, true]) {
  test(`missing builder selection ${manual ? 'allows manual configuration' : 'requires a replacement'} without a GPU warning`, async () => {
    resetCatalogRequests();
    store = { replicas: 1 };
    autoSeedCluster = 1;
    const submitted = mock.fn(clone);
    const replacement = {
      recipeId: 'catalog-model',
      variant: { name: 'different' }
    };
    const fallback = mock.fn(async () => ({ items: [specB] }));
    getCatalogSpecs = fallback;
    pickDefault.mock.mockImplementationOnce(async () => ({
      picked: {
        rendered: rendered({
          ...specB,
          backend_parameters: preferred.advanced
        }),
        variant: { name: preferred.variant },
        selection: preferred,
        fit: 'matched',
        adjusted: true
      },
      options: []
    }));
    const { root } = await renderCatalog(
      submitted,
      'catalog-model',
      preferred,
      manual ? '' : 'local_path'
    );
    try {
      assert.equal(
        pickDefault.mock.calls.at(-1)?.arguments[2].preferred,
        preferred
      );
      assert.equal(catalog.recipeConfig.adjusted, true);
      assert.deepEqual(store.backend_parameters, preferred.advanced);
      assert.equal(store.image_name, specB.image_name);
      queryRecipe.mock.mockImplementationOnce(async () => ({ variants: [] }));
      pickDefault.mock.mockImplementationOnce(async () => ({
        missingSelection: true,
        options: manual ? [] : [replacement]
      }));
      await act(async () => selectCluster(2));
      assert.equal(fallback.mock.callCount(), 0);
      assert.equal(catalog.recipeConfig.value, undefined);
      assert.deepEqual(catalog.recipeConfig.notices, [
        'models.recipe.manage.changed'
      ]);
      assert.equal(store.huggingface_repo_id, undefined);
      assert.equal(store.image_name, null);
      assert.equal(store.run_command, null);
      assert.deepEqual(store.env, {});
      assert.deepEqual(store.backend_parameters, []);
      assert.equal(store.source, manual ? undefined : 'local_path');
      assert.equal(footerProps.okBtnProps.disabled, !manual);
      if (manual) {
        assert.equal(childProps.sourceDisable, false);
        store.source = 'local_path';
        store.local_path = '/models/new';
        store.backend = 'vLLM';
        evaluated.mock.resetCalls();
        await act(async () =>
          childProps.onValuesChange(
            { local_path: store.local_path },
            clone(store)
          )
        );
        assert.equal(evaluated.mock.callCount(), 1);
      } else {
        await act(async () => footerProps.onOk());
        assert.equal(submitted.mock.callCount(), 0);
        await act(async () => catalog.onRecipeSelect(replacement));
        assert.equal(catalog.recipeConfig.value, 'catalog-model::different');
        assert.equal(footerProps.okBtnProps.disabled, false);
      }
      await act(async () => footerProps.onOk());
      assert.equal(submitted.mock.callCount(), 1);
      const values = submitted.mock.calls[0].arguments[0];
      assert.equal(values.cluster_id, 2);
      if (manual) assert.equal(values.local_path, '/models/new');
      else assert.equal(values.huggingface_repo_id, specB.huggingface_repo_id);
    } finally {
      await act(async () => root.unmount());
      resetCatalogRequests();
    }
  });
}

test('a failed builder lookup cannot fall back to a different catalog spec', async () => {
  resetCatalogRequests();
  store = { replicas: 1 };
  autoSeedCluster = 1;
  const fallback = mock.fn(async () => ({ items: [specB] }));
  getCatalogSpecs = fallback;
  loadError.mock.resetCalls();
  queryRecipe.mock.mockImplementationOnce(async () => {
    throw new Error('offline');
  });
  const { root } = await renderCatalog(empty, 'catalog-model', preferred);
  try {
    assert.equal(footerProps.okBtnProps.disabled, true);
    assert.equal(
      loadError.mock.calls[0].arguments[0],
      'models.recipe.manage.loadFailed'
    );
    queryRecipe.mock.mockImplementationOnce(async () => {
      throw { response: { status: 503 } };
    });
    await act(async () => selectCluster(2));
    assert.equal(loadError.mock.callCount(), 1);
    assert.equal(fallback.mock.callCount(), 0);
    assert.equal(footerProps.okBtnProps.disabled, true);
  } finally {
    await act(async () => root.unmount());
    resetCatalogRequests();
  }
});
