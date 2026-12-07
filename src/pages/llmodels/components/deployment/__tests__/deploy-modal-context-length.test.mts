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

let store: any;
let childProps: any;
let searchModelProps: any;
let nextEvaluateResult: any;
const evaluatedPayloads: any[] = [];

const handleOnValuesChangeBefore = mock.fn(async (params: any) => {
  evaluatedPayloads.push({
    ...params,
    allValues: { ...params.allValues }
  });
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
      handleBackendChangeBefore: () => ({ show: false }),
      cancelEvaluate: empty,
      unlockWarningStatus: empty,
      handleOnValuesChange: handleOnValuesChangeBefore,
      clearCacheFormValues: empty,
      warningStatus: { show: false, message: '' },
      submitAnyway: { current: false }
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
mock.module(new URL('../../compatible-alert.tsx', import.meta.url).href, {
  defaultExport: empty
});
mock.module(
  new URL('../../model-source/hf-model-file.tsx', import.meta.url).href,
  {
    defaultExport: empty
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
    getFieldsValue: () => clone(store),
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
    applyRuntimeChoice: empty,
    resetFields: empty,
    submit: empty,
    getBackendOptions: async () => [
      { value: 'vLLM', default_backend_param: [], default_env: {} },
      { value: 'SGLang', default_backend_param: [], default_env: {} }
    ],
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

const mount = async (props: any) => {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  await act(async () => {
    root.render(createElement(AddModal, props));
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 130));
  });
  return async () => {
    await act(async () => {
      root.unmount();
    });
    host.remove();
  };
};

test('local_path, backend switch, cluster switch, and manual clear follow default_spec semantics', async () => {
  store = {
    source: 'local_path',
    cluster_id: 1,
    backend: 'vLLM',
    backend_parameters: [],
    replicas: 1
  };
  evaluatedPayloads.length = 0;

  const unmount = await mount({
    title: 'Deploy Local',
    open: true,
    action: 'create',
    source: 'local_path',
    clusterList: [
      { value: 1, label: 'c1', state: 'ready', is_default: true },
      { value: 2, label: 'c2', state: 'ready' }
    ],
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
  const unmount = await mount({
    source: 'huggingface',
    deploymentType: 'modelList'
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
