import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import {
  act,
  createContext,
  createElement,
  createRef,
  forwardRef,
  Fragment,
  useContext,
  useState
} from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';

const { default: mergeInstanceEvents } = await import(
  new URL(
    './lib/hooks/use-update-chunk-list.es.js',
    import.meta.resolve('@gpustack/core-ui')
  ).href
);

const empty = () => null;
const passChildren = ({ children }: any) =>
  createElement(Fragment, null, children);
const errorToast = mock.fn();
const confirmDelete = mock.fn();
const managedConfirm = mock.fn();
const infoToast = mock.fn();
const queryDetail = mock.fn(async (_id: number): Promise<any> => ({}));
const deleteInstance = mock.fn();
const fetchCatalog = mock.fn(async () => []);
const queryDeploymentList = mock.fn(async () => ({
  items: [] as any[],
  pagination: { total: 0, totalPage: 0 }
}));
const queryClusters = mock.fn(async () => ({ items: [] as any[] }));
const queryWorkers = mock.fn(async () => ({ items: [] as any[] }));
const TestDeploymentsContext = createContext<any>({
  clusterList: []
});
const row = { id: 1, model_id: 2, name: 'instance' };
let selectedRows: any[] = [];
let batchDelete: () => void;
let deleteRequest: (id: number) => Promise<void>;
let instanceAction: (action: string, row: any) => Promise<void>;
let childAction: (action: string, row: any) => void;
let modelWatchOptions: any;
let instanceWatchOptions: any;
let displayedModels: any[];
let updateModels: (models: any[]) => void;
const resumeModels = mock.fn();
const cancelModels = mock.fn();
const resumeInstances = mock.fn();
const cancelInstances = mock.fn();

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id }),
    useAccess: () => ({ canSeeOrgAdmin: false }),
    useNavigate: () => empty,
    useSearchParams: () => [new URLSearchParams()]
  }
});
mock.module('ahooks', {
  namedExports: {
    useMemoizedFn: (fn: unknown) => fn,
    useDebounceFn: (fn: (...args: any[]) => any) => ({
      run: fn,
      cancel: empty
    })
  }
});
mock.module('jotai', {
  namedExports: { useAtom: () => [{}, empty] }
});
mock.module('@/atoms/user', { namedExports: { userAtom: {} } });
mock.module('antd', {
  namedExports: {
    Alert: ({ title, action }: any) =>
      createElement('div', { role: 'alert' }, title, action),
    Button: ({ children, onClick }: any) =>
      createElement('button', { onClick }, children),
    Space: empty,
    Segmented: empty,
    Tabs: ({ items, activeKey }: any) =>
      items.find((item: any) => item.key === activeKey)?.children,
    ConfigProvider: passChildren,
    Table: empty,
    Modal: { confirm: managedConfirm },
    message: { error: errorToast, info: infoToast }
  }
});
mock.module('@ant-design/icons', {
  namedExports: { DownOutlined: empty }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    DeleteModal: forwardRef((_props, ref: any) => {
      if (ref) ref.current = { show: confirmDelete };
      return null;
    }),
    DropdownActions: empty,
    DropdownButtons: empty,
    FilterBar: (props: any) => {
      batchDelete = props.handleDeleteByBatch;
      return null;
    },
    IconFont: empty,
    NoResult: empty,
    PageTools: ({ left }: any) => left ?? null,
    Table: ({ renderChildren, dataSource, empty, loadend }: any) =>
      createElement(
        Fragment,
        null,
        renderChildren?.([], { parent: {} }),
        dataSource?.length
          ? dataSource.map((item: any) =>
              createElement('div', { key: item.id }, item.name)
            )
          : loadend
            ? empty
            : null
      ),
    TableProvider: passChildren,
    useChunkRequest: () => ({
      setChunkRequest: empty,
      createAxiosToken: () => ({ token: {}, cancel: empty })
    }),
    useTableMultiSort: () => ({ sortOrder: [] }),
    useUpdateChunkedList: () => ({
      updateChunkedList: empty,
      cacheDataListRef: { current: [] }
    }),
    useWatchList: () => ({
      watchDataList: [],
      resumeRequestsOnPageActive: empty,
      cancelRequestsOnPageInactive: empty
    }),
    useBodyScroll: () => ({}),
    useExpandedRowKeys: () => ({ expandedRowKeys: [] }),
    useTableRowSelection: () => ({ selectedRowKeys: [], selectedRows: [] })
  }
});

const moduleMock = (path: string, exports: any) =>
  mock.module(new URL(path, import.meta.url).href, exports);
moduleMock('../../../components/assistant/page-context.ts', {
  namedExports: { usePublishAssistantContext: empty }
});
moduleMock('../../../atoms/models.ts', {
  namedExports: {
    modelsExpandKeysAtom: {},
    modelsSessionAtom: {},
    clusterListAtom: {}
  }
});
moduleMock('../../../config/index.ts', { namedExports: { PageAction: {} } });
moduleMock('../../../config/settings.ts', {
  namedExports: { PaginationKey: {}, TABLE_SORT_DIRECTIONS: [] }
});
moduleMock('../../../hooks/use-pagination-status.ts', {
  namedExports: { usePaginationStatus: () => ({}) }
});
moduleMock('../../../utils/index.ts', {
  namedExports: { handleBatchRequest: empty }
});
moduleMock('../../../hooks/use-table-fetch.ts', {
  defaultExport: function useTableFetch(options: any) {
    const [models, setModels] = useState<any[]>([]);
    if (options.API === 'models') {
      modelWatchOptions = options;
      updateModels = setModels;
      return {
        dataSource: { dataList: models },
        resumeRequestsOnPageActive: resumeModels,
        cancelRequestsOnPageInactive: cancelModels
      };
    }
    instanceWatchOptions = options;
    deleteRequest = options.deleteAPI;
    return {
      dataSource: { dataList: selectedRows },
      rowSelection: {
        selectedRowKeys: selectedRows.map(({ id }) => id),
        selectedRows
      },
      queryParams: {},
      handleDeleteBatch: confirmDelete,
      handleDelete: confirmDelete,
      resumeRequestsOnPageActive: resumeInstances,
      cancelRequestsOnPageInactive: cancelInstances
    };
  }
});
moduleMock('../../_components/page-box.tsx', {
  defaultExport: {
    __esModule: true,
    default: passChildren,
    HeaderLeft: passChildren,
    usePageContentStyle: empty
  }
});
moduleMock('../../model-routes/apis/index.ts', {
  namedExports: {
    MODEL_ROUTE_TARGETS: 'model-route-targets',
    queryRouteTargets: async () => ({ items: [] })
  }
});
moduleMock('../../cluster-management/apis/index.ts', {
  namedExports: { queryClusterList: queryClusters }
});
moduleMock('../../resources/apis/index.ts', {
  namedExports: { queryWorkersList: queryWorkers, queryWorker: queryWorkers }
});
moduleMock('../../resources/config/index.ts', {
  namedExports: { WorkerStatusMap: {}, WorkerStatusMapValue: {} }
});
moduleMock('../../model-routes/config/index.ts', {
  namedExports: { TargetStatusValueMap: {} }
});
moduleMock('../../model-routes/hooks/use-open-playground.ts', {
  defaultExport: () => ({})
});
moduleMock('../../resources/hooks/use-grafana-link.tsx', {
  defaultExport: () => ({ ActionButton: empty })
});
moduleMock('../apis/index.ts', {
  namedExports: {
    MODEL_INSTANCE_API: 'model-instances',
    MODELS_API: 'models',
    createModel: empty,
    deleteModel: empty,
    deleteModelInstance: deleteInstance,
    queryGPUList: empty,
    queryModelDetail: queryDetail,
    queryModelInstancesList: empty,
    queryModelsInstances: async () => ({ items: [] }),
    queryModelsList: queryDeploymentList,
    updateModel: empty,
    updateModelLifecycle: empty
  }
});
moduleMock('../config/index.ts', {
  namedExports: {
    status: {},
    modelSourceMap: {},
    ManualGPUModeMap: {},
    ScheduleValueMap: {},
    isPDModel: () => false
  }
});
moduleMock('../forms/roles/transform.ts', {
  namedExports: { rolesSpecToForm: empty }
});
moduleMock('../config/button-actions.ts', {
  namedExports: { ButtonList: [], modalConfig: {}, sourceOptions: [] }
});
moduleMock('../config/deploments-context.ts', {
  namedExports: {
    DeploymentsContext: TestDeploymentsContext,
    useDeploymentsContext: () => useContext(TestDeploymentsContext)
  }
});
moduleMock('../hooks/use-query-pd-modes.ts', {
  namedExports: { fetchCatalog }
});
moduleMock('../hooks/use-edit-deployment.ts', {
  defaultExport: () => ({ openEditModalStatus: { currentData: {} } })
});
moduleMock('../hooks/use-export-deployments.ts', { defaultExport: () => ({}) });
moduleMock('../hooks/use-run-benchmark.ts', {
  namedExports: { useBenchmarkTargetInstance: () => ({}) }
});
moduleMock('../hooks/use-view-instance-logs.ts', {
  defaultExport: () => ({ openViewLogsModalStatus: { currentData: {} } })
});
moduleMock('../hooks/use-no-resource-result.tsx', {
  defaultExport: ({ title, noClusters, noWorkers }: any) => ({
    noResourceResult: createElement(
      'div',
      null,
      noClusters
        ? 'noresult.resources.cluster'
        : noWorkers
          ? 'noresult.resources.worker'
          : title
    )
  })
});
moduleMock('../hooks/use-models-columns.tsx', { defaultExport: () => [] });
moduleMock('../components/recipe-management/use-save-as-recipe.tsx', {
  defaultExport: () => ({ open: () => {}, drawer: null })
});
moduleMock('../instance-view/use-instance-columns.tsx', {
  defaultExport: ({ handleSelect, modelList }: any) => {
    instanceAction = handleSelect;
    displayedModels = modelList;
    return [];
  }
});
moduleMock('../components/instance/instances.tsx', {
  defaultExport: ({ handleChildSelect }: any) => {
    childAction = handleChildSelect;
    return null;
  }
});
moduleMock('../components/deployment/revisions/hooks/use-model-revisions.ts', {
  defaultExport: () => ({})
});
moduleMock('../instance-view/left-filters.tsx', {
  defaultExport: ({ handleSearch }: any) =>
    createElement('button', { onClick: handleSearch }, 'common.button.refresh')
});
for (const path of [
  '../components/view-logs-modal.tsx',
  '../components/deployment/deploy-modal.tsx',
  '../components/deployment/import-yaml-modal.tsx',
  '../components/deployment/update-modal.tsx',
  '../components/deployment/revisions/revision-history-drawer.tsx'
]) {
  moduleMock(path, { defaultExport: empty });
}

const { default: InstanceView } = await import('../instance-view/index.tsx');
const { default: Models } = await import('../components/table-list.tsx');
const { default: DeploymentsPage } = await import('../index.tsx');

test('Deployments shows load failures and retries deployment and resource data in place', async () => {
  const dom = new JSDOM('<div id="root"></div>');
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true
  });
  const root = createRoot(document.getElementById('root')!);
  let modelsOnline = false;
  let resourcesOnline = false;
  queryDeploymentList.mock.mockImplementation(async () => {
    if (!modelsOnline) throw new Error('Network Error');
    return {
      items: [{ id: 1, name: 'Ascend deployment' }],
      pagination: { total: 1, totalPage: 1 }
    };
  });
  queryClusters.mock.mockImplementation(async () => {
    if (!resourcesOnline) throw new Error('Network Error');
    return { items: [{ id: 1, name: 'Ascend cluster' }] };
  });
  queryClusters.mock.resetCalls();
  queryWorkers.mock.resetCalls();
  try {
    await act(async () => root.render(createElement(DeploymentsPage)));
    assert.match(
      document.querySelector('[role="alert"]')?.textContent ?? '',
      /models\.table\.loadFailed/
    );
    assert.doesNotMatch(document.body.textContent!, /noresult\./);
    modelsOnline = true;
    const refresh = [...document.querySelectorAll('button')].find(
      (button) => button.textContent === 'common.button.refresh'
    );
    assert.ok(refresh);
    await act(async () => refresh.click());
    assert.match(document.body.textContent!, /Ascend deployment/);
    assert.match(
      document.querySelector('[role="alert"]')?.textContent ?? '',
      /models\.table\.resourcesLoadFailed/
    );
    resourcesOnline = true;
    const retry = document.querySelector<HTMLButtonElement>(
      '[role="alert"] button'
    );
    assert.equal(retry?.textContent, 'common.button.retry');
    await act(async () => retry!.click());
    assert.equal(document.querySelector('[role="alert"]'), null);
    assert.equal(queryClusters.mock.callCount(), 3);
    assert.equal(queryWorkers.mock.callCount(), 0);
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
  }
});

for (const [mode, expected] of [
  ['confirmed no clusters', 'noresult.resources.cluster'],
  ['confirmed no workers', 'noresult.resources.worker'],
  ['confirmed no deployments', 'noresult.deployments.title'],
  ['forbidden deployments', 'common.permission.403'],
  ['forbidden clusters', 'models.table.resourcesForbidden']
] as const) {
  test(`Deployments distinguishes ${mode} from other empty states`, async () => {
    const dom = new JSDOM('<div id="root"></div>');
    Object.assign(globalThis, {
      window: dom.window,
      document: dom.window.document,
      IS_REACT_ACT_ENVIRONMENT: true
    });
    const root = createRoot(document.getElementById('root')!);
    const forbidden = { response: { status: 403 } };
    queryDeploymentList.mock.mockImplementation(async () => {
      if (mode === 'forbidden deployments') throw forbidden;
      return { items: [], pagination: { total: 0, totalPage: 0 } };
    });
    queryClusters.mock.mockImplementation(async () => {
      if (mode === 'forbidden clusters') throw forbidden;
      return {
        items:
          mode === 'confirmed no clusters'
            ? []
            : [
                {
                  id: 1,
                  name: 'Ascend',
                  workers: mode === 'confirmed no workers' ? 0 : 1000,
                  ready_workers: 0
                }
              ]
      };
    });
    queryWorkers.mock.resetCalls();
    try {
      await act(async () => root.render(createElement(DeploymentsPage)));
      assert.ok(document.body.textContent?.includes(expected));
      assert.equal(queryWorkers.mock.callCount(), 0);
      assert.equal(
        !!document.querySelector('[role="alert"]'),
        mode.startsWith('forbidden')
      );
      if (mode.startsWith('forbidden')) {
        assert.doesNotMatch(document.body.textContent!, /noresult\./);
      }
    } finally {
      await act(async () => root.unmount());
      dom.window.close();
    }
  });
}

test('standalone instances refresh action models and pause both subscriptions with the tab', async () => {
  const dom = new JSDOM('<div id="root"></div>');
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true
  });
  const root = createRoot(document.getElementById('root')!);
  const ref = createRef<any>();
  try {
    await act(async () => {
      root.render(createElement(InstanceView, { ref }));
    });
    assert.equal(modelWatchOptions.watch, true);
    assert.equal(modelWatchOptions.updateManually, true);
    assert.equal(modelWatchOptions.pauseOnHidden, false);
    assert.equal(modelWatchOptions.defaultQueryParams.page, -1);
    const restarting = { id: 2, restarting_since: new Date().toISOString() };
    await act(async () => {
      updateModels([restarting]);
    });
    assert.equal(displayedModels[0], restarting);
    const stopped = { id: 2, restarting_since: null };
    await act(async () => {
      updateModels([stopped]);
    });
    assert.equal(displayedModels[0], stopped);
    ref.current.cancelRequestsOnPageInactive();
    ref.current.resumeRequestsOnPageActive();
    for (const action of [
      cancelModels,
      cancelInstances,
      resumeModels,
      resumeInstances
    ]) {
      assert.equal(action.mock.callCount(), 1);
    }
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
  }
});

test('instance watch keeps deleted rows out when a new instance arrives', () => {
  renderToStaticMarkup(createElement(InstanceView));
  function Watch() {
    const { updateChunkedList, cacheDataListRef } = mergeInstanceEvents({
      dataList: [],
      events: instanceWatchOptions.events
    });
    updateChunkedList({ type: 1, collection: [{ id: 2 }] });
    updateChunkedList({ type: 2, collection: [{ id: 1 }] });
    assert.deepEqual(cacheDataListRef.current, [{ id: 2 }]);
    return null;
  }
  renderToStaticMarkup(createElement(Watch));
});

for (const view of ['instances', 'deployment children']) {
  for (const [name, error, expected] of [
    ['timeout', new Error('Request timed out'), 'Request timed out'],
    ['network error', new Error('Network Error'), 'Network Error'],
    ['missing message', {}, 'common.delete.fail'],
    ['HTTP error', { response: { status: 403 } }, undefined]
  ] as const) {
    test(`${view}: ${name} aborts deletion and reports transport failures`, async () => {
      errorToast.mock.resetCalls();
      confirmDelete.mock.resetCalls();
      deleteInstance.mock.resetCalls();
      fetchCatalog.mock.resetCalls();
      queryDetail.mock.mockImplementation(async () => {
        throw error;
      });
      if (view === 'instances') {
        renderToStaticMarkup(createElement(InstanceView));
        await instanceAction('delete', row);
      } else {
        renderToStaticMarkup(
          createElement(Models, {
            dataSource: [],
            queryParams: {},
            sortOrder: [],
            loadend: false
          } as any)
        );
        childAction('delete', row);
        await Promise.resolve();
      }
      assert.deepEqual(
        errorToast.mock.calls.map((call) => call.arguments),
        expected ? [[expected]] : []
      );
      assert.equal(confirmDelete.mock.callCount(), 0);
      assert.equal(deleteInstance.mock.callCount(), 0);
      assert.equal(fetchCatalog.mock.callCount(), 0);
    });
  }
}

for (const view of ['instances', 'deployment children']) {
  test(`${view}: managed instances use the existing delete confirmation without waiting notices`, async () => {
    managedConfirm.mock.resetCalls();
    infoToast.mock.resetCalls();
    confirmDelete.mock.resetCalls();
    deleteInstance.mock.resetCalls();
    queryDetail.mock.mockImplementation(async () => ({}));
    const managed = { ...row, distributed_servers: { workloads: [] } };
    if (view === 'instances') {
      renderToStaticMarkup(createElement(InstanceView));
      await instanceAction('delete', managed);
    } else {
      renderToStaticMarkup(
        createElement(Models, {
          dataSource: [],
          queryParams: {},
          sortOrder: [],
          loadend: false
        } as any)
      );
      childAction('delete', managed);
      await Promise.resolve();
      await Promise.resolve();
    }
    assert.equal(managedConfirm.mock.callCount(), 0);
    assert.equal(confirmDelete.mock.callCount(), 1);
    assert.equal(deleteInstance.mock.callCount(), 0);
    assert.equal(infoToast.mock.callCount(), 0);
    if (view === 'deployment children') {
      const options: any = confirmDelete.mock.calls[0].arguments[0];
      assert.equal(options.operation, 'common.delete.single.confirm');
      assert.equal(options.content, 'models.instances');
      assert.equal(options.name, row.name);
      await options.onOk();
      assert.deepEqual(deleteInstance.mock.calls[0].arguments, [row.id]);
      assert.equal(infoToast.mock.callCount(), 0);
    }
  });
}

test('mixed instance selection uses the existing batch confirmation', () => {
  selectedRows = [
    row,
    { ...row, id: 2, distributed_servers: { workloads: [] } }
  ];
  managedConfirm.mock.resetCalls();
  confirmDelete.mock.resetCalls();
  deleteInstance.mock.resetCalls();
  renderToStaticMarkup(createElement(InstanceView));
  batchDelete();
  assert.equal(managedConfirm.mock.callCount(), 0);
  assert.equal(confirmDelete.mock.callCount(), 1);
  assert.equal(deleteInstance.mock.callCount(), 0);
  selectedRows = [];
});

for (const view of ['instances', 'deployment children']) {
  for (const error of [
    new Error('Network Error'),
    {},
    { response: { status: 403 } }
  ]) {
    test(`${view}: delete request failure remains visible without a stop notice: ${JSON.stringify(error)}`, async () => {
      errorToast.mock.resetCalls();
      infoToast.mock.resetCalls();
      confirmDelete.mock.resetCalls();
      queryDetail.mock.mockImplementation(async () => ({}));
      deleteInstance.mock.mockImplementation(async () => {
        throw error;
      });
      let perform: () => Promise<void>;
      if (view === 'instances') {
        renderToStaticMarkup(createElement(InstanceView));
        perform = () => deleteRequest(row.id);
      } else {
        renderToStaticMarkup(
          createElement(Models, {
            dataSource: [],
            queryParams: {},
            sortOrder: [],
            loadend: false
          } as any)
        );
        childAction('delete', row);
        await Promise.resolve();
        await Promise.resolve();
        perform = (confirmDelete.mock.calls[0].arguments[0] as any).onOk;
      }
      await assert.rejects(perform, (reason) => reason === error);
      assert.equal(errorToast.mock.callCount(), 'response' in error ? 0 : 1);
      assert.equal(infoToast.mock.callCount(), 0);
      deleteInstance.mock.mockImplementation(async () => {});
    });
  }
}
