import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import {
  act,
  createElement,
  forwardRef,
  Fragment,
  useImperativeHandle
} from 'react';
import { createRoot } from 'react-dom/client';

const clone = (value: any) => JSON.parse(JSON.stringify(value));
const empty = () => null;
const passChildren = ({ children }: any) =>
  createElement(Fragment, null, children);

const createDeferred = <T = any,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

let store: any = {};
const invalidateEvaluation = mock.fn();
let childProps: any;
let searchModelProps: any;
let hfModelFileProps: any;
let nextEvaluateResult: any;
let evaluateResolver: ((params: any) => Promise<any>) | null = null;
let backendChangeBeforeResult: { show: boolean } = { show: false };
let backendOptionsLoader: (() => Promise<any[]>) | null = null;
const evaluatedPayloads: any[] = [];

const defaultBackendOptions = () => [
  { value: 'vLLM', default_backend_param: [], default_env: {} },
  { value: 'SGLang', default_backend_param: [], default_env: {} }
];

const resetHarness = (initialStore: Record<string, any> = {}) => {
  store = clone(initialStore);
  evaluatedPayloads.length = 0;
  nextEvaluateResult = { compatible: true };
  evaluateResolver = null;
  backendChangeBeforeResult = { show: false };
  backendOptionsLoader = null;
  hfModelFileProps = undefined;
  searchModelProps = undefined;
};

const handleOnValuesChangeBefore = mock.fn(async (params: any) => {
  evaluatedPayloads.push({
    ...params,
    allValues: { ...params.allValues }
  });
  if (evaluateResolver) {
    return evaluateResolver(params);
  }
  return nextEvaluateResult;
});

mock.module('@gpustack/core-ui', {
  namedExports: {
    ColumnWrapper: passChildren,
    GSDrawer: passChildren,
    ModalFooter: empty,
    useDeferredRequest: (fn: any) => ({ run: fn })
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
mock.module('ahooks', {
  namedExports: {
    useMemoizedFn: (fn: any) => fn
  }
});
mock.module('antd', {
  namedExports: { Button: passChildren }
});
mock.module('styled-components', {
  defaultExport: { div: () => passChildren }
});
mock.module('@/atoms/models', {
  namedExports: { getRequestId: () => 1 }
});
mock.module(
  new URL('../../../../cluster-management/config/index.ts', import.meta.url)
    .href,
  { namedExports: { ClusterStatusValueMap: { Ready: 'ready' } } }
);
mock.module(new URL('../../../hooks/index.ts', import.meta.url).href, {
  namedExports: {
    useCheckCompatibility: () => ({
      setWarningStatus: empty,
      handleBackendChangeBefore: () => backendChangeBeforeResult,
      cancelEvaluate: empty,
      invalidateEvaluation,
      unlockWarningStatus: empty,
      handleOnValuesChange: handleOnValuesChangeBefore,
      clearCacheFormValues: empty,
      warningStatus: { show: false, message: '' },
      beginSubmission: empty,
      isSubmissionCurrent: () => true
    }),
    useSelectModel: () => ({
      onSelectModel: () => ({
        backend: 'vLLM',
        backend_parameters: [],
        env: {}
      })
    })
  }
});
mock.module(
  new URL('../../../hooks/use-check-backend.ts', import.meta.url).href,
  {
    defaultExport: () => ({
      checkOnlyAscendNPU: () => false
    })
  }
);
mock.module(new URL('../evaluation-panel.tsx', import.meta.url).href, {
  defaultExport: empty
});
mock.module(
  new URL('../../model-source/hf-model-file.tsx', import.meta.url).href,
  {
    defaultExport: forwardRef((props: any, ref) => {
      hfModelFileProps = props;
      useImperativeHandle(ref, () => ({
        fetchModelFiles: empty,
        cancelRequest: empty
      }));
      return null;
    })
  }
);
mock.module(
  new URL('../../model-source/model-card.tsx', import.meta.url).href,
  {
    defaultExport: empty
  }
);
mock.module(
  new URL('../../model-source/search-model.tsx', import.meta.url).href,
  {
    defaultExport: (props: any) => {
      searchModelProps = props;
      return null;
    }
  }
);
mock.module(new URL('../../separator.tsx', import.meta.url).href, {
  defaultExport: empty
});
mock.module(new URL('../../title-wrapper.tsx', import.meta.url).href, {
  defaultExport: empty
});

const DataForm = forwardRef((props: any, ref) => {
  childProps = props;
  const formApi = {
    getFieldsValue: (fields?: string[]) => {
      if (Array.isArray(fields)) {
        const picked: Record<string, any> = {};
        fields.forEach((key) => {
          picked[key] = store[key];
        });
        return clone(picked);
      }
      return clone(store);
    },
    getFieldValue: (name: string) => store[name],
    setFieldValue: (name: string, value: any) => {
      store[name] = value;
    },
    setFieldsValue: (values: any) => {
      Object.assign(store, clone(values));
    }
  };
  useImperativeHandle(ref, () => ({
    form: formApi,
    ...formApi,
    getEvaluationValues: () => ({
      ...clone(store),
      scheduler_validation: 'warn'
    }),
    applyRuntimeChoice: empty,
    resetFields: empty,
    submit: empty,
    getBackendOptions: async () =>
      backendOptionsLoader ? backendOptionsLoader() : defaultBackendOptions(),
    getGPUOptionList: async () => []
  }));
  return null;
});

mock.module(new URL('../../../forms/index.tsx', import.meta.url).href, {
  defaultExport: DataForm
});

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'http://localhost/'
});
const prev = {
  window: globalThis.window,
  document: globalThis.document
};
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  IS_REACT_ACT_ENVIRONMENT: true
});

after(() => {
  Object.assign(globalThis, prev);
  dom.window.close();
});

const { default: AddModal } = await import('../deploy-modal.tsx');

const baseClusterList = [
  { value: 1, label: 'c1', state: 'ready', is_default: true },
  { value: 2, label: 'c2', state: 'ready' }
];

const mount = async (props: any, waitMs = 130) => {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const render = async (nextProps: any) => {
    await act(async () => {
      root.render(createElement(AddModal, nextProps));
    });
  };
  await render(props);
  if (waitMs > 0) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    });
  }
  return {
    rerender: render,
    unmount: async () => {
      await act(async () => {
        root.unmount();
      });
      host.remove();
    }
  };
};

test('local_path, backend switch, cluster switch, and manual clear follow default_spec semantics', async () => {
  resetHarness({
    source: 'local_path',
    cluster_id: 1,
    backend: 'vLLM',
    backend_parameters: [],
    replicas: 1
  });

  const { unmount } = await mount({
    title: 'Deploy Local',
    open: true,
    action: 'create',
    source: 'local_path',
    clusterList: baseClusterList,
    onOk: empty,
    onCancel: empty
  });

  try {
    // 1. Entering local_path omits backend_parameters and seeds server recommendation.
    nextEvaluateResult = {
      compatible: true,
      default_spec: { backend_parameters: ['--max-model-len=131072'] }
    };
    store.local_path = '/models/qwen3-30b';
    await act(async () => {
      await childProps.onValuesChange(
        { local_path: '/models/qwen3-30b' },
        clone(store)
      );
    });
    assert.equal(
      evaluatedPayloads.at(-1).allValues.backend_parameters,
      undefined
    );
    assert.deepEqual(store.backend_parameters, ['--max-model-len=131072']);

    // 2. Switching cluster before any manual edit refreshes the auto-seeded value.
    nextEvaluateResult = {
      compatible: true,
      default_spec: { backend_parameters: ['--max-model-len=16384'] }
    };
    store.cluster_id = 2;
    await act(async () => {
      await childProps.onValuesChange({ cluster_id: 2 }, clone(store));
    });
    assert.equal(
      evaluatedPayloads.at(-1).allValues.backend_parameters,
      undefined
    );
    assert.deepEqual(store.backend_parameters, ['--max-model-len=16384']);

    // 2b. A failed evaluation response must not wipe previously seeded parameters.
    nextEvaluateResult = {
      compatible: false,
      error: true,
      error_message: 'evaluation timeout'
    };
    store.cluster_id = 1;
    await act(async () => {
      await childProps.onValuesChange({ cluster_id: 1 }, clone(store));
    });
    assert.deepEqual(store.backend_parameters, ['--max-model-len=16384']);

    // A retry refreshes the recommendation for the selected cluster.
    nextEvaluateResult = {
      compatible: true,
      default_spec: { backend_parameters: ['--max-model-len=32768'] }
    };
    await act(async () => evaluatedPayloads.at(-1).onRetry());
    assert.equal(evaluatedPayloads.at(-1).allValues.cluster_id, 1);
    assert.equal(
      evaluatedPayloads.at(-1).allValues.scheduler_validation,
      'warn'
    );
    assert.deepEqual(store.backend_parameters, ['--max-model-len=32768']);

    // 3. Switching backend from vLLM to SGLang replaces with --context-length.
    nextEvaluateResult = {
      compatible: true,
      default_spec: { backend_parameters: ['--context-length=65536'] }
    };
    store.backend = 'SGLang';
    store.backend_parameters = [];
    await act(async () => {
      await childProps.onBackendChange('SGLang');
    });
    assert.equal(
      evaluatedPayloads.at(-1).allValues.backend_parameters,
      undefined
    );
    assert.deepEqual(store.backend_parameters, ['--context-length=65536']);

    // 4. User clears backend_parameters ([]), including via committed {} callback:
    //    never re-injected even on later cluster change.
    nextEvaluateResult = {
      compatible: true,
      default_spec: { backend_parameters: ['--context-length=131072'] }
    };
    store.backend_parameters = [];
    await act(async () => {
      await childProps.onValuesChange({}, clone(store));
    });
    assert.deepEqual(evaluatedPayloads.at(-1).allValues.backend_parameters, []);
    assert.deepEqual(store.backend_parameters, []);

    store.cluster_id = 1;
    await act(async () => {
      await childProps.onValuesChange({}, clone(store));
    });
    assert.deepEqual(evaluatedPayloads.at(-1).allValues.backend_parameters, []);
    assert.deepEqual(store.backend_parameters, []);
  } finally {
    await unmount();
  }
});

test('selecting a Hugging Face model fetches server default context length via onClickModel', async () => {
  resetHarness({
    source: 'huggingface',
    cluster_id: 1,
    backend: 'vLLM',
    backend_parameters: []
  });

  const { unmount } = await mount({
    title: 'Deploy HF',
    open: true,
    action: 'create',
    source: 'huggingface',
    deploymentType: 'modelList',
    clusterList: baseClusterList,
    onOk: empty,
    onCancel: empty
  });

  try {
    nextEvaluateResult = {
      compatible: true,
      default_spec: { backend_parameters: ['--max-model-len=40960'] }
    };

    await act(async () => {
      await searchModelProps.onSelectModelAfterEvaluate(
        {
          name: 'Qwen/Qwen3-1.7B-FP8',
          isGGUF: false,
          evaluated: true,
          evaluateResult: { compatible: true, default_spec: null }
        },
        true
      );
    });

    assert.equal(
      evaluatedPayloads.at(-1).allValues.backend_parameters,
      undefined
    );
    assert.deepEqual(store.backend_parameters, ['--max-model-len=40960']);
  } finally {
    await unmount();
  }
});

test('a late policy change keeps search defaults pending until the selected model is evaluated', async () => {
  resetHarness({ source: 'huggingface', cluster_id: 1 });
  const { unmount } = await mount({
    title: 'Deploy HF',
    open: true,
    action: 'create',
    source: 'huggingface',
    deploymentType: 'modelList',
    clusterList: baseClusterList,
    onOk: empty,
    onCancel: empty
  });
  try {
    const item = { name: 'Qwen/Qwen3', isGGUF: false };
    await act(async () => searchModelProps.onSelectModel(item));
    const count = evaluatedPayloads.length;
    invalidateEvaluation.mock.resetCalls();
    await act(async () =>
      childProps.onValuesChange({}, clone(store), { policyChanged: true })
    );
    assert.equal(invalidateEvaluation.mock.callCount(), 1);
    assert.equal(evaluatedPayloads.length, count);
    await act(async () =>
      searchModelProps.onSelectModelAfterEvaluate({
        ...item,
        evaluated: true,
        evaluateResult: { default_spec: { env: { RECOMMENDED: 'true' } } }
      })
    );
    assert.equal(evaluatedPayloads.length, count + 1);
    assert.equal(evaluatedPayloads.at(-1).allValues.env.RECOMMENDED, 'true');
    assert.equal(
      evaluatedPayloads.at(-1).allValues.scheduler_validation,
      'warn'
    );
  } finally {
    await unmount();
  }
});

test('toggling PD on skips model-level writes and toggling PD off resumes default refreshes', async () => {
  resetHarness({
    source: 'local_path',
    cluster_id: 1,
    backend: 'vLLM',
    backend_parameters: [],
    replicas: 1
  });

  const { unmount } = await mount({
    title: 'Deploy PD',
    open: true,
    action: 'create',
    source: 'local_path',
    clusterList: baseClusterList,
    onOk: empty,
    onCancel: empty
  });

  try {
    // Seed initial default context length on ordinary deployment.
    nextEvaluateResult = {
      compatible: true,
      default_spec: { backend_parameters: ['--max-model-len=131072'] }
    };
    store.local_path = '/models/qwen3-30b';
    await act(async () => {
      await childProps.onValuesChange(
        { local_path: '/models/qwen3-30b' },
        clone(store)
      );
    });
    assert.deepEqual(store.backend_parameters, ['--max-model-len=131072']);

    // Turning PD on clears model-level backend_parameters to [] and sets roles.
    // Evaluation must NOT write default_spec back to model-level backend_parameters
    // and must NOT mark backend_parameters as manually edited.
    nextEvaluateResult = {
      compatible: true,
      default_spec: { backend_parameters: ['--max-model-len=65536'] }
    };
    store.roles = [
      { name: 'prefill', replicas: 1 },
      { name: 'decode', replicas: 1 }
    ];
    store.backend_parameters = [];
    await act(async () => {
      await childProps.onValuesChange({}, clone(store));
    });
    assert.deepEqual(evaluatedPayloads.at(-1).allValues.backend_parameters, []);
    assert.deepEqual(store.backend_parameters, []);

    // Switching backend while PD stays active also keeps model-level params empty.
    store.backend = 'SGLang';
    await act(async () => {
      await childProps.onBackendChange('SGLang');
    });
    assert.deepEqual(store.backend_parameters, []);

    // Turning PD off restores the previously preserved model-level params and
    // clears roles; subsequent cluster switch still refreshes server defaults.
    nextEvaluateResult = {
      compatible: true,
      default_spec: { backend_parameters: ['--context-length=32768'] }
    };
    store.roles = null;
    store.backend_parameters = ['--max-model-len=131072'];
    store.cluster_id = 2;
    await act(async () => {
      await childProps.onValuesChange({}, clone(store));
    });
    assert.equal(
      evaluatedPayloads.at(-1).allValues.backend_parameters,
      undefined
    );
    assert.deepEqual(store.backend_parameters, ['--context-length=32768']);
  } finally {
    await unmount();
  }
});

test('selecting a GGUF model file omits backend_parameters and keeps refs in sync', async () => {
  resetHarness({
    source: 'huggingface',
    cluster_id: 1,
    backend: 'vLLM',
    backend_parameters: []
  });

  const { unmount } = await mount({
    title: 'Deploy GGUF',
    open: true,
    action: 'create',
    source: 'huggingface',
    deploymentType: 'modelList',
    isGGUF: true,
    clusterList: baseClusterList,
    onOk: empty,
    onCancel: empty
  });

  try {
    nextEvaluateResult = null;
    await act(async () => {
      await hfModelFileProps.onSelectFile(
        { fakeName: 'model-q4_k_m.gguf' },
        { requestModelId: 1, manual: true }
      );
    });
    assert.deepEqual(store.backend_parameters, []);
    nextEvaluateResult = {
      compatible: true,
      default_spec: { backend_parameters: ['--max-model-len=32768'] }
    };
    await act(async () => evaluatedPayloads.at(-1).onRetry());
    assert.equal(
      evaluatedPayloads.at(-1).allValues.huggingface_filename,
      'model-q4_k_m.gguf'
    );
    assert.equal(
      evaluatedPayloads.at(-1).allValues.backend_parameters,
      undefined
    );
    assert.deepEqual(store.backend_parameters, ['--max-model-len=32768']);

    // Changing cluster after file selection refreshes because seededBackendParamsRef stayed in sync.
    nextEvaluateResult = {
      compatible: true,
      default_spec: { backend_parameters: ['--max-model-len=16384'] }
    };
    store.cluster_id = 2;
    await act(async () => {
      await childProps.onValuesChange({ cluster_id: 2 }, clone(store));
    });
    assert.equal(
      evaluatedPayloads.at(-1).allValues.backend_parameters,
      undefined
    );
    assert.deepEqual(store.backend_parameters, ['--max-model-len=16384']);
  } finally {
    await unmount();
  }
});

test('modelFiles deployment seeds defaults when initial params are empty and preserves explicit initial params', async () => {
  // Case 1: Empty initial backend_parameters -> requests server defaults on open.
  resetHarness({});
  nextEvaluateResult = {
    compatible: true,
    default_spec: { backend_parameters: ['--max-model-len=65536'] }
  };
  const first = await mount({
    title: 'Deploy Model File',
    open: true,
    action: 'create',
    source: 'local_path',
    deploymentType: 'modelFiles',
    initialValues: {
      cluster_id: 1,
      local_path: '/models/llama-8b',
      backend: 'vLLM',
      backend_parameters: []
    },
    clusterList: baseClusterList,
    onOk: empty,
    onCancel: empty
  });
  try {
    assert.equal(
      evaluatedPayloads.at(-1).allValues.scheduler_validation,
      'warn'
    );
    assert.equal(
      evaluatedPayloads.at(-1).allValues.backend_parameters,
      undefined
    );
    assert.deepEqual(store.backend_parameters, ['--max-model-len=65536']);
  } finally {
    await first.unmount();
  }

  // Case 2: Explicit initial backend_parameters -> preserves user params and does not overwrite.
  resetHarness({});
  nextEvaluateResult = {
    compatible: true,
    default_spec: { backend_parameters: ['--max-model-len=131072'] }
  };
  const second = await mount({
    title: 'Deploy Model File With Params',
    open: true,
    action: 'create',
    source: 'local_path',
    deploymentType: 'modelFiles',
    initialValues: {
      cluster_id: 1,
      local_path: '/models/llama-8b',
      backend: 'vLLM',
      backend_parameters: ['--max-model-len=8192']
    },
    clusterList: baseClusterList,
    onOk: empty,
    onCancel: empty
  });
  try {
    assert.deepEqual(evaluatedPayloads.at(-1).allValues.backend_parameters, [
      '--max-model-len=8192'
    ]);
    assert.deepEqual(store.backend_parameters, ['--max-model-len=8192']);
  } finally {
    await second.unmount();
  }

  // Case 3: undefined cluster_id in initialValues does not overwrite an already-seeded cluster.
  resetHarness({ cluster_id: 1 });
  nextEvaluateResult = { compatible: true };
  const third = await mount({
    title: 'Deploy Model File Preserves Seeded Cluster',
    open: true,
    action: 'create',
    source: 'local_path',
    deploymentType: 'modelFiles',
    initialValues: {
      cluster_id: undefined,
      local_path: '/models/llama-8b',
      backend: 'vLLM',
      backend_parameters: []
    },
    clusterList: baseClusterList,
    onOk: empty,
    onCancel: empty
  });
  try {
    assert.equal(store.cluster_id, 1);
    assert.equal(evaluatedPayloads.at(-1).allValues.cluster_id, 1);
  } finally {
    await third.unmount();
  }
});

test('in-flight backend_parameters edit is not overwritten and backend early-exit resets refs', async () => {
  resetHarness({
    source: 'local_path',
    cluster_id: 1,
    backend: 'vLLM',
    backend_parameters: [],
    replicas: 1
  });

  const { unmount } = await mount({
    title: 'Deploy Race Guard',
    open: true,
    action: 'create',
    source: 'local_path',
    clusterList: baseClusterList,
    onOk: empty,
    onCancel: empty
  });

  try {
    const pendingEval = createDeferred<any>();
    evaluateResolver = () => pendingEval.promise;

    store.local_path = '/models/qwen3-30b';
    let evalPromise!: Promise<void>;
    await act(async () => {
      evalPromise = childProps.onValuesChange(
        { local_path: '/models/qwen3-30b' },
        clone(store)
      );
    });

    // User types into backend_parameters before blur while evaluation is still in flight.
    store.backend_parameters = ['--max-model-len=4096'];

    await act(async () => {
      pendingEval.resolve({
        compatible: true,
        default_spec: { backend_parameters: ['--max-model-len=131072'] }
      });
      await evalPromise;
    });
    assert.deepEqual(store.backend_parameters, ['--max-model-len=4096']);

    // Backend switch with early exit (res.show === true) still resets refs so
    // the next change after backend reset can receive fresh defaults.
    evaluateResolver = null;
    backendChangeBeforeResult = { show: true };
    store.backend = 'SGLang';
    store.backend_parameters = [];
    await act(async () => {
      await childProps.onBackendChange('SGLang');
    });

    backendChangeBeforeResult = { show: false };
    nextEvaluateResult = {
      compatible: true,
      default_spec: { backend_parameters: ['--context-length=65536'] }
    };
    store.cluster_id = 2;
    await act(async () => {
      await childProps.onValuesChange({ cluster_id: 2 }, clone(store));
    });
    assert.equal(
      evaluatedPayloads.at(-1).allValues.backend_parameters,
      undefined
    );
    assert.deepEqual(store.backend_parameters, ['--context-length=65536']);
  } finally {
    await unmount();
  }
});

test('closing and quickly reopening drawer invalidates in-flight evaluation and stale handleOnOpen', async () => {
  resetHarness({
    source: 'local_path',
    cluster_id: 1,
    backend: 'vLLM',
    backend_parameters: []
  });

  const firstOpenOptions = createDeferred<any[]>();
  let openCalls = 0;
  backendOptionsLoader = () => {
    openCalls += 1;
    if (openCalls === 1) {
      return firstOpenOptions.promise;
    }
    return Promise.resolve([
      {
        value: 'vLLM',
        default_backend_param: ['--from-second-open'],
        default_env: {}
      }
    ]);
  };

  const baseProps = {
    title: 'Deploy Quick Reopen',
    open: true,
    action: 'create',
    source: 'local_path',
    clusterList: baseClusterList,
    onOk: empty,
    onCancel: empty
  };

  const { rerender, unmount } = await mount(baseProps, 130);

  try {
    // Start an evaluation in session 1 and leave it pending.
    const staleEval = createDeferred<any>();
    evaluateResolver = () => staleEval.promise;
    store.local_path = '/models/stale';
    let staleEvalPromise!: Promise<void>;
    await act(async () => {
      staleEvalPromise = childProps.onValuesChange(
        { local_path: '/models/stale' },
        clone(store)
      );
    });

    // Close and immediately reopen before session 1's handleOnOpen or eval settles.
    await rerender({ ...baseProps, open: false });
    store.backend_parameters = [];
    await rerender({ ...baseProps, open: true });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 130));
    });

    // Session 2's handleOnOpen has populated --from-second-open.
    assert.deepEqual(store.backend_parameters, ['--from-second-open']);

    // Now resolve session 1's stale handleOnOpen and stale evaluation: neither may clobber session 2.
    await act(async () => {
      firstOpenOptions.resolve([
        {
          value: 'vLLM',
          default_backend_param: ['--from-stale-first-open'],
          default_env: {}
        }
      ]);
      staleEval.resolve({
        compatible: true,
        default_spec: { backend_parameters: ['--max-model-len=131072'] }
      });
      await staleEvalPromise;
    });
    assert.deepEqual(store.backend_parameters, ['--from-second-open']);
  } finally {
    await unmount();
  }
});

test('DeployModal exposes synced backend_parameters and env baselines across open, model selection, evaluation, and backend switch', async () => {
  resetHarness({
    source: 'huggingface',
    cluster_id: 1,
    backend: 'vLLM',
    backend_parameters: [],
    env: {}
  });
  backendOptionsLoader = async () => [
    {
      value: 'vLLM',
      default_backend_param: ['--vllm-default'],
      default_env: { VLLM_ENV: '1' }
    },
    {
      value: 'SGLang',
      default_backend_param: ['--sglang-default'],
      default_env: { SGLANG_ENV: '1' }
    }
  ];

  const { unmount } = await mount({
    title: 'Deploy Baseline Sync',
    open: true,
    action: 'create',
    source: 'huggingface',
    deploymentType: 'modelList',
    clusterList: baseClusterList,
    onOk: empty,
    onCancel: empty
  });

  try {
    assert.deepEqual(childProps.getBackendSwitchBaseline(), {
      backend_parameters: ['--vllm-default'],
      env: { VLLM_ENV: '1' }
    });

    // Scenario 1: selecting a model updates both seeded backend_parameters and env.
    nextEvaluateResult = {
      compatible: true,
      default_spec: { backend_parameters: ['--max-model-len=40960'] }
    };
    await act(async () => {
      await searchModelProps.onSelectModelAfterEvaluate(
        {
          name: 'Qwen/Qwen3-8B',
          isGGUF: false,
          evaluated: true,
          evaluateResult: {
            compatible: true,
            default_spec: {
              env: { MODEL_DEFAULT_ENV: 'yes' }
            }
          }
        },
        true
      );
    });
    assert.deepEqual(childProps.getBackendSwitchBaseline(), {
      backend_parameters: ['--max-model-len=40960'],
      env: { MODEL_DEFAULT_ENV: 'yes' }
    });

    // Scenario 2: after confirming a backend switch, baseline resets to the new backend defaults + new eval defaults.
    nextEvaluateResult = {
      compatible: true,
      default_spec: { backend_parameters: ['--context-length=65536'] }
    };
    store.backend = 'SGLang';
    store.backend_parameters = ['--sglang-default'];
    store.env = { SGLANG_ENV: '1' };
    await act(async () => {
      await childProps.onBackendChange('SGLang');
    });
    assert.deepEqual(childProps.getBackendSwitchBaseline(), {
      backend_parameters: ['--sglang-default', '--context-length=65536'],
      env: { SGLANG_ENV: '1' }
    });
  } finally {
    await unmount();
  }
});
