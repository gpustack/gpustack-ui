import { atom } from 'jotai';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test, type TestContext } from 'node:test';
import {
  act,
  forwardRef,
  createElement as h,
  useImperativeHandle
} from 'react';
import { createRoot } from 'react-dom/client';

const dom = new JSDOM('<div id="root"></div>');
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  IS_REACT_ACT_ENVIRONMENT: true
});
after(() => dom.window.close());

const empty = () => null;
const children = ({ children }: any) => children;
const query = mock.fn(async () => [{ id: 'A', name: 'org/A' }]);
const evaluate = mock.fn(async ({ model_specs }: any) => ({
  results: model_specs.map(({ huggingface_repo_id }: any) => ({
    compatible: huggingface_repo_id !== 'org/A',
    compatibility_messages:
      huggingface_repo_id === 'org/A' ? ['incompatible A'] : []
  }))
}));
const queryModelScope = mock.fn(async () => ({
  Data: { Model: { Models: [{ Path: 'org', Name: 'A' }], TotalCount: 50 } }
}));
let pagination: any;
let search: any;
let footer: any;
let results: any;
let requestId = 0;
mock.module('@gpustack/core-ui', {
  namedExports: {
    BaseSelect: empty,
    ColumnWrapper: ({ children, footer }: any) =>
      h('div', null, children, footer),
    GSDrawer: children,
    ModalFooter: (props: any) => {
      footer = props;
      return null;
    },
    createAxiosToken: () => ({ cancel: empty }),
    useDeferredRequest: (run: any) => ({ run })
  }
});
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module('ahooks', { namedExports: { useMemoizedFn: (fn: any) => fn } });
mock.module('@/utils', { namedExports: { convertFileSize: empty } });
mock.module('@/config', { namedExports: { StatusMaps: {} } });
mock.module('antd', {
  namedExports: {
    Button: empty,
    Pagination: (props: any) => {
      pagination = props;
      return null;
    }
  }
});
mock.module('styled-components', {
  defaultExport: Object.assign((component: any) => () => component, {
    div: () => children
  })
});
mock.module('@/atoms/models', {
  namedExports: {
    getRequestId: () => requestId,
    setRquestId: () => ++requestId,
    clusterListAtom: atom([])
  }
});
mock.module('@/pages/resources/apis', {
  namedExports: { queryModelFilesList: empty }
});
mock.module('@/pages/cluster-management/config', {
  namedExports: { ClusterStatusValueMap: { Ready: 'ready' } }
});
mock.module(new URL('../../../apis/index.ts', import.meta.url).href, {
  namedExports: {
    queryHuggingfaceModels: query,
    queryModelScopeModels: queryModelScope,
    evaluationsModelSpec: evaluate
  }
});
for (const path of [
  '../../model-source/hf-model-file.tsx',
  '../../model-source/model-card.tsx',
  '../../separator.tsx',
  '../../title-wrapper.tsx',
  '../../../style/search-result.less'
]) {
  mock.module(new URL(path, import.meta.url).href, { defaultExport: empty });
}
mock.module(
  new URL('../../model-source/search-input.tsx', import.meta.url).href,
  {
    defaultExport: (props: any) => {
      search = props;
      return null;
    }
  }
);
mock.module(
  new URL('../../model-source/search-result.tsx', import.meta.url).href,
  {
    defaultExport: (props: any) => {
      results = props;
      return null;
    }
  }
);
mock.module(new URL('../evaluation-panel.tsx', import.meta.url).href, {
  defaultExport: ({ warningStatus }: any) =>
    warningStatus.show ? warningStatus.message : null
});
let values: any;
mock.module(new URL('../../../forms/index.tsx', import.meta.url).href, {
  defaultExport: forwardRef(({ onOk }: any, ref) => {
    const form = {
      getFieldsValue: () => ({ ...values }),
      getFieldValue: (name: string) => values[name],
      setFieldsValue: (fields: any) => Object.assign(values, fields)
    };
    useImperativeHandle(ref, () => ({
      ...form,
      form,
      resetFields: empty,
      submit: () => onOk(values),
      getBackendOptions: async () => [],
      getGPUOptionList: async () => []
    }));
    return null;
  })
});

const { default: DeployModal } = await import('../deploy-modal.tsx');

async function mount(t: TestContext) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  values = { cluster_id: 1 };
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => act(async () => root.unmount()));
  const onOk = mock.fn();
  const tick = async (ms: number) => act(async () => t.mock.timers.tick(ms));
  const searchAgain = async () => {
    search.onSearch();
    await tick(100);
  };
  await act(async () =>
    root.render(
      h(DeployModal, {
        title: 'Deploy',
        open: true,
        source: 'huggingface',
        action: 'create',
        deploymentType: 'modelList',
        clusterList: [
          { value: 1, label: 'cluster', state: 'ready', is_default: true }
        ],
        onCancel: empty,
        onOk
      })
    )
  );
  return { tick, searchAgain, onOk };
}

test('a failed search leaves the current incompatibility visible and blocks submission', async (t) => {
  const { tick, searchAgain, onOk } = await mount(t);
  await tick(300);
  assert.equal(values.huggingface_repo_id, 'org/A');
  assert.equal(footer.okBtnProps.disabled, true);
  assert.match(document.body.textContent!, /incompatible A/);

  query.mock.mockImplementationOnce(async () => {
    throw new Error('Failed to fetch');
  });
  await searchAgain();
  assert.equal(results.networkError, true);
  assert.equal(values.huggingface_repo_id, 'org/A');
  assert.equal(footer.okBtnProps.disabled, true);
  await act(async () => footer.onOk());
  assert.equal(onOk.mock.callCount(), 0);
  assert.match(document.body.textContent!, /incompatible A/);
});

test('an empty search preserves pending defaults and the placement check without restoring stale results', async (t) => {
  const pending = Promise.withResolvers<any>();
  evaluate.mock.mockImplementationOnce(() => pending.promise);
  const { tick, searchAgain } = await mount(t);
  assert.equal(footer.okBtnProps.disabled, true);
  query.mock.mockImplementationOnce(async () => []);
  await searchAgain();
  await act(async () =>
    pending.resolve({
      results: [{ default_spec: { env: { RECOMMENDED: '1' } } }]
    })
  );
  assert.equal(values.env.RECOMMENDED, '1');
  assert.equal(results.resultList.length, 0);
  query.mock.mockImplementationOnce(async () => []);
  await searchAgain();
  await tick(300);
  assert.equal(values.huggingface_repo_id, 'org/A');
  assert.equal(footer.okBtnProps.disabled, true);
  assert.match(document.body.textContent!, /incompatible A/);
});

test('a late failure cannot clear a newer selection or interrupt its evaluation', async (t) => {
  const { tick, searchAgain, onOk } = await mount(t);
  await tick(300);
  const pending = Promise.withResolvers<{ id: string; name: string }[]>();
  query.mock.mockImplementationOnce(() => pending.promise);
  await searchAgain();
  query.mock.mockImplementationOnce(async () => [{ id: 'C', name: 'org/C' }]);
  await searchAgain();
  await act(async () => pending.reject(new Error('Failed to fetch')));
  assert.equal(results.resultList[0].id, 'C');
  assert.equal(footer.okBtnProps.disabled, true);
  await tick(300);
  assert.equal(footer.okBtnProps.disabled, false);
  await act(async () => footer.onOk());
  assert.equal(onOk.mock.calls[0].arguments[0].huggingface_repo_id, 'org/C');
});

test('ModelScope ignores stale page failures and still clears a failed download selection', async (t) => {
  const { default: SearchModel } =
    await import('../../model-source/search-model.tsx');
  const onSelectModel = mock.fn();
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => act(async () => root.unmount()));
  await act(async () =>
    root.render(
      h(SearchModel, {
        isDownload: true,
        modelSource: 'model_scope',
        onSelectModel
      })
    )
  );
  const pending = Promise.withResolvers<any>();
  queryModelScope.mock.mockImplementationOnce(() => pending.promise);
  await act(async () => pagination.onChange(2));
  await act(async () => pagination.onChange(3));
  assert.equal(pagination.current, 3);
  await act(async () => pending.reject(new Error('Failed to fetch')));
  assert.equal(pagination.current, 3);
  assert.equal(results.resultList[0].id, 'org/A');
  assert.equal(onSelectModel.mock.callCount(), 2);
  queryModelScope.mock.mockImplementationOnce(async () => {
    throw new Error('Failed to fetch');
  });
  await act(async () => pagination.onChange(4));
  assert.deepEqual(onSelectModel.mock.calls.at(-1)!.arguments[0], {});
});
