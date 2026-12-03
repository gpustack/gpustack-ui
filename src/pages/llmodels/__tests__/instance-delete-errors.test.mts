import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import {
  act,
  createElement,
  createRef,
  forwardRef,
  Fragment,
  useCallback,
  useRef,
  useState
} from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';

const empty = () => null;
const passChildren = ({ children }: any) =>
  createElement(Fragment, null, children);
const errorToast = mock.fn();
const confirmDelete = mock.fn();
const managedConfirm = mock.fn();
const infoToast = mock.fn();
const successToast = mock.fn();
const queryDetail = mock.fn(async (_id: number): Promise<any> => ({}));
const deleteInstance = mock.fn();
const fetchCatalog = mock.fn(async () => []);
const row = { id: 1, model_id: 2, name: 'instance' };
let selectedRows: any[] = [];
const deleteDeployment = mock.fn(async (_id: number) => ({ status: 202 }));
const updateLifecycle = mock.fn(async (_id: number, _patch: any) => ({}));
let modelAction: (action: string, row: any) => Promise<void>;
let modelBatchAction: (action: string) => void;
let modelSelection: any;
let batchDelete: () => void;
let deleteRequest: (id: number) => Promise<void>;
let instanceAction: (action: string, row: any) => Promise<void>;
let childAction: (action: string, row: any) => void;
let modelWatchOptions: any;
let displayedModels: any[];
let updateModels: (models: any[]) => void;
const resumeModels = mock.fn();
const cancelModels = mock.fn();
const resumeInstances = mock.fn();
const cancelInstances = mock.fn();

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id }),
    useNavigate: () => empty,
    useSearchParams: () => [new URLSearchParams()]
  }
});
mock.module('ahooks', {
  namedExports: {
    useMemoizedFn: (callback: (...args: any[]) => any) => {
      const latest = useRef(callback);
      latest.current = callback;
      return useCallback((...args: any[]) => latest.current(...args), []);
    }
  }
});
mock.module('jotai', {
  namedExports: { useAtom: () => [{}, empty] }
});
mock.module('antd', {
  namedExports: {
    Button: empty,
    Space: passChildren,
    ConfigProvider: passChildren,
    Table: empty,
    Modal: { confirm: managedConfirm },
    message: { error: errorToast, info: infoToast, success: successToast }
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
    DropdownButtons: ({ onSelect }: any) => {
      modelBatchAction = onSelect;
      return null;
    },
    FilterBar: (props: any) => {
      batchDelete = props.handleDeleteByBatch;
      return null;
    },
    IconFont: empty,
    NoResult: empty,
    PageTools: ({ right }: any) => right,
    Table: ({ renderChildren }: any) =>
      renderChildren?.([], { parent: {} }) ?? null,
    useBodyScroll: () => ({}),
    useExpandedRowKeys: () => ({
      expandedRowKeys: [],
      removeExpandedRowKey: empty
    }),
    useTableRowSelection: () => {
      const [rows, select] = useState<any[]>([]);
      const remove = (keys: number[]) =>
        select((current) => current.filter(({ id }) => !keys.includes(id)));
      modelSelection = {
        selectedRowKeys: rows.map(({ id }) => id),
        selectedRows: rows,
        onChange: (_keys: number[], next: any[]) => select(next),
        removeSelectedKey: (key: number | number[]) => remove([key].flat()),
        removeSelectedKeys: remove
      };
      return modelSelection;
    }
  }
});

const moduleMock = (path: string, exports: any) =>
  mock.module(new URL(path, import.meta.url).href, exports);
moduleMock('../../../atoms/models.ts', {
  namedExports: { modelsExpandKeysAtom: {}, modelsSessionAtom: {} }
});
moduleMock('../../../config/index.ts', { namedExports: { PageAction: {} } });
moduleMock('../../../config/settings.ts', {
  namedExports: { PaginationKey: {}, TABLE_SORT_DIRECTIONS: [] }
});
moduleMock('../../../utils/index.ts', {
  namedExports: {
    handleBatchRequest: (keys: any[], fn: any) =>
      Promise.allSettled(keys.map(fn))
  }
});
moduleMock('../../../hooks/use-table-fetch.ts', {
  defaultExport: (options: any) => {
    if (options.API === 'models') {
      modelWatchOptions = options;
      const [models, setModels] = useState<any[]>([]);
      updateModels = setModels;
      return {
        dataSource: { dataList: models },
        resumeRequestsOnPageActive: resumeModels,
        cancelRequestsOnPageInactive: cancelModels
      };
    }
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
moduleMock('../../_components/page-box.tsx', { defaultExport: passChildren });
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
    deleteModel: deleteDeployment,
    deleteModelInstance: deleteInstance,
    queryModelDetail: queryDetail,
    queryModelInstancesList: empty,
    queryModelsInstances: empty,
    queryModelsList: empty,
    updateModel: empty,
    updateModelLifecycle: updateLifecycle
  }
});
moduleMock('../config/index.ts', {
  namedExports: { status: {}, modelSourceMap: {} }
});
moduleMock('../config/button-actions.ts', {
  namedExports: { ButtonList: [], modalConfig: {}, sourceOptions: [] }
});
moduleMock('../config/deploments-context.ts', {
  namedExports: {
    useDeploymentsContext: () => ({ clusterList: [], workerList: [] })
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
  defaultExport: () => ({})
});
moduleMock('../hooks/use-models-columns.tsx', {
  defaultExport: ({ handleSelect }: any) => {
    modelAction = handleSelect;
    return [];
  }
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
for (const path of [
  '../instance-view/left-filters.tsx',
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
      successToast.mock.resetCalls();
      await options.onOk();
      assert.equal(successToast.mock.callCount(), 1);
      assert.deepEqual(deleteInstance.mock.calls[0].arguments, [row.id]);
      assert.equal(infoToast.mock.callCount(), 0);
    }
  });
}

test('pending deployment deletes drop accepted selections and skip stale batch lifecycle targets', async () => {
  const dom = new JSDOM('<div id="models"></div>');
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true
  });
  const root = createRoot(document.getElementById('models')!);
  const rows = [1, 2, 3, 4].map((id) => ({ id, name: String(id) }));
  const render = (dataSource: any[]) =>
    act(async () =>
      root.render(
        createElement(Models, {
          dataSource,
          queryParams: {},
          sortOrder: [],
          handleDeleteSuccess: empty,
          handleSearch: empty
        } as any)
      )
    );
  const select = (next: any[]) =>
    act(async () =>
      modelSelection.onChange(
        next.map(({ id }) => id),
        next
      )
    );
  const confirmation = () =>
    (confirmDelete.mock.calls.at(-1)!.arguments[0] as any).onOk;
  try {
    await render(rows);
    await select(rows);
    deleteDeployment.mock.mockImplementation(async (id) => {
      if (id >= 3) throw new Error('refused');
      return { status: id === 1 ? 202 : 204 };
    });
    await modelAction('delete', rows[0]);
    await act(confirmation());
    assert.deepEqual(modelSelection.selectedRowKeys, [2, 3, 4]);

    // Header selection can include a pending row before the watch catches up.
    await select(rows);
    modelBatchAction('delete');
    await act(confirmation());
    assert.deepEqual(modelSelection.selectedRowKeys, [3, 4]);

    // Keep a selected deployment on another page. A watch update that arrives
    // after the confirmation opens must still exclude a newly deleting target.
    for (const action of ['start', 'stop']) {
      const remaining = [rows[0], rows[2], rows[3]];
      await render(remaining);
      await select(remaining);
      modelBatchAction(action);
      const confirm = confirmation();
      await render([{ ...rows[2], deleted_at: '2026-12-03T10:00:00Z' }]);
      updateLifecycle.mock.resetCalls();
      await act(confirm);
      assert.deepEqual(
        updateLifecycle.mock.calls.map((call) => call.arguments),
        [[4, { action }]]
      );
    }
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
  }
});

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
