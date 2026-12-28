import { atom, getDefaultStore, useAtom } from 'jotai';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, forwardRef } from 'react';
import { createRoot } from 'react-dom/client';

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  Element: { configurable: true, value: dom.window.Element },
  SVGElement: { configurable: true, value: dom.window.SVGElement },
  Node: { configurable: true, value: dom.window.Node },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const empty = () => null;
const mockModule = (path: string, exportsObj: object) =>
  mock.module(new URL(path, import.meta.url).href, exportsObj);

const clusterListAtom = atom<any[]>([]);
const modelsExpandKeysAtom = atom<any[]>([]);

const messageError = mock.fn();
const messageSuccess = mock.fn();
const saveScrollHeight = mock.fn();
const restoreScrollHeight = mock.fn();

let latestDeployModalProps: any = null;
let latestColumnsProps: any = null;
let tableDataList: any[] = [];

const queryWorkersList = mock.fn<(...args: any[]) => Promise<any>>();
const queryWorker = mock.fn<(...args: any[]) => Promise<any>>();
const queryClusterList = mock.fn<(...args: any[]) => Promise<any>>();

mock.module('jotai', {
  namedExports: { atom, useAtom }
});
mock.module('@/atoms/models', {
  namedExports: { clusterListAtom, modelsExpandKeysAtom }
});
mock.module('@/config', {
  namedExports: { PageAction: { CREATE: 'create', EDIT: 'edit' } }
});
mock.module('@/config/settings', {
  namedExports: {
    PaginationKey: { ModelFiles: 'modelFiles' },
    TABLE_SORT_DIRECTIONS: ['ascend', 'descend']
  }
});
mock.module('@/hooks/use-table-fetch', {
  defaultExport: () => ({
    dataSource: { dataList: tableDataList, loading: false, loadend: true },
    rowSelection: { selectedRowKeys: [], selectedRows: [] },
    queryParams: { page: 1, perPage: 10 },
    sortOrder: [],
    modalRef: { current: null },
    fetchData: empty,
    handleDelete: empty,
    handleDeleteBatch: empty,
    handlePageChange: empty,
    handleTableChange: empty,
    handleSearch: empty,
    handleNameChange: empty,
    handleQueryChange: empty
  })
});
mock.module('@/pages/_components/page-box', {
  defaultExport: ({ children }: any) => createElement('div', null, children)
});
mock.module('@/pages/llmodels/apis', {
  namedExports: {
    createModel: async () => ({ id: 1 }),
    queryGPUList: async () => ({ items: [] })
  }
});
mock.module('@/pages/llmodels/components/deployment/deploy-modal', {
  defaultExport: (props: any) => {
    latestDeployModalProps = props;
    return null;
  }
});
mock.module('@/pages/llmodels/components/download', {
  defaultExport: empty
});
mock.module('@/pages/llmodels/config', {
  namedExports: {
    ManualGPUModeMap: { FullGPU: 'full', VGPU: 'vgpu' },
    ScheduleValueMap: { Auto: 'auto', Manual: 'manual' },
    modelSourceMap: {
      huggingface_value: 'huggingface',
      modelscope_value: 'model_scope',
      local_path_value: 'local_path',
      ollama_library_value: 'ollama_library'
    }
  }
});
mock.module('@/pages/llmodels/config/button-actions', {
  namedExports: {
    modalConfig: {},
    onLineSourceOptions: []
  }
});
mock.module('@/pages/llmodels/constants/backend-parameters', {
  namedExports: {
    backendOptionsMap: { vllm: 'vLLM' }
  }
});
mock.module('@/pages/llmodels/hooks/use-check-backend', {
  defaultExport: () => ({ checkCurrentbackend: () => 'vLLM' })
});
mock.module('@/pages/llmodels/hooks/use-recognize-audio', {
  defaultExport: () => ({ identifyModelTask: () => '' })
});
mock.module('@/pages/llmodels/utils', {
  namedExports: { getGPULabelSelector: () => null }
});
mock.module('@/pages/llmodels/forms/roles/transform', {
  namedExports: { rolesSpecToForm: (roles: any) => roles }
});
mock.module('@/pages/cluster-management/apis', {
  namedExports: { queryClusterList }
});
mock.module('@/pages/resources/apis', {
  namedExports: {
    MODEL_FILES_API: '/model-files',
    deleteModelFile: async () => ({}),
    downloadModelFile: async () => ({}),
    queryModelFilesList: async () => ({ items: [] }),
    retryDownloadModelFile: async () => ({}),
    queryWorkersList,
    queryWorker
  }
});
mock.module('@/pages/resources/config', {
  namedExports: {
    WorkerStatusMap: { ready: 'ready' },
    WorkerStatusMapValue: { ready: 'Ready' }
  }
});
mockModule('../../hooks/use-files-columns.tsx', {
  defaultExport: (props: any) => {
    latestColumnsProps = props;
    return [];
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    DeleteModal: forwardRef(() => null),
    FilterBar: empty,
    IconFont: empty,
    NoResult: empty,
    Table: empty,
    useAppUtils: () => ({ showSuccess: empty }),
    useBodyScroll: () => ({ saveScrollHeight, restoreScrollHeight })
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id }),
    useNavigate: () => empty
  }
});
mock.module('ahooks', {
  namedExports: { useMemoizedFn: (fn: any) => fn }
});
mock.module('antd', {
  namedExports: {
    message: {
      error: messageError,
      success: messageSuccess
    }
  }
});

const { default: ModelFiles } = await import('../model-files.tsx');

const createDeferred = <T = any,>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: any) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const makeFile = (id: number, workerId: number) => ({
  id,
  source: 'huggingface',
  huggingface_repo_id: `org/model-${id}`,
  huggingface_filename: '',
  ollama_library_model_name: '',
  model_scope_model_id: '',
  model_scope_file_path: '',
  local_path: '',
  local_dir: '',
  worker_id: workerId,
  size: 1024,
  download_progress: 100,
  resolved_paths: [`/cache/model-${id}`],
  state: 'ready',
  state_message: '',
  created_at: '2026-12-28T00:00:00Z',
  updated_at: '2026-12-28T00:00:00Z',
  is_lora: false
});

const resetMocks = () => {
  latestDeployModalProps = null;
  latestColumnsProps = null;
  tableDataList = [];
  messageError.mock.resetCalls();
  messageSuccess.mock.resetCalls();
  saveScrollHeight.mock.resetCalls();
  restoreScrollHeight.mock.resetCalls();
  queryWorkersList.mock.resetCalls();
  queryWorker.mock.resetCalls();
  queryClusterList.mock.resetCalls();
  getDefaultStore().set(clusterListAtom, []);
};

const mountModelFiles = async () => {
  const root = createRoot(document.getElementById('root')!);
  await act(async () => {
    root.render(createElement(ModelFiles));
  });
  return {
    unmount: async () => {
      await act(async () => root.unmount());
    }
  };
};

test('deploying a file on a worker missing from the stale list fetches that worker and refreshes clusters without refetching all workers', async () => {
  resetMocks();
  const initialCluster = {
    id: 1,
    name: 'cluster-1',
    provider: 'Docker',
    state: 'ready',
    is_default: true,
    workers: 1,
    ready_workers: 1,
    gpus: 1
  };
  const newCluster = {
    id: 2,
    name: 'cluster-2',
    provider: 'Kubernetes',
    state: 'ready',
    is_default: false,
    workers: 1,
    ready_workers: 1,
    gpus: 4
  };
  queryWorkersList.mock.mockImplementation(async () => ({
    items: [
      {
        id: 10,
        name: 'worker-1',
        cluster_id: 1,
        state: 'ready',
        labels: { 'worker-name': 'worker-1' }
      }
    ]
  }));
  let clusterCall = 0;
  queryClusterList.mock.mockImplementation(async () => {
    clusterCall += 1;
    return {
      items: clusterCall === 1 ? [initialCluster] : [initialCluster, newCluster]
    };
  });
  queryWorker.mock.mockImplementation(async (id: number) => ({
    id,
    name: 'worker-2',
    cluster_id: 2,
    state: 'ready',
    labels: { 'worker-name': 'worker-2' }
  }));

  const mounted = await mountModelFiles();
  try {
    assert.equal(queryWorkersList.mock.callCount(), 1);
    assert.equal(queryClusterList.mock.callCount(), 1);

    const fileOnNewWorker = makeFile(101, 20);
    await act(async () => {
      await latestColumnsProps.handleSelect('deploy', fileOnNewWorker);
    });

    // Must not refetch full /workers?page=-1; uses single queryWorker + cluster refresh.
    assert.equal(queryWorkersList.mock.callCount(), 1);
    assert.equal(queryWorker.mock.callCount(), 1);
    assert.deepEqual(queryWorker.mock.calls[0].arguments, [
      20,
      { skipErrorHandler: true }
    ]);
    assert.equal(queryClusterList.mock.callCount(), 2);
    assert.deepEqual(queryClusterList.mock.calls[1].arguments[0], {
      page: -1,
      gpu_instance_enabled: false,
      mine: true
    });

    // Opens DeployModal with the fresh worker's cluster and worker_selector.
    assert.equal(latestDeployModalProps.open, true);
    assert.equal(latestDeployModalProps.initialValues.cluster_id, 2);
    assert.deepEqual(latestDeployModalProps.initialValues.worker_selector, {
      'worker-name': 'worker-2'
    });
    assert.deepEqual(
      latestDeployModalProps.clusterList.map((c: any) => c.value),
      [1, 2]
    );
    assert.deepEqual(
      getDefaultStore()
        .get(clusterListAtom)
        .map((c: any) => c.value),
      [1, 2]
    );
    assert.equal(messageError.mock.callCount(), 0);

    // Subsequent deploy on the same worker hits the merged cache (no extra requests).
    await act(async () => {
      latestDeployModalProps.onCancel();
    });
    await act(async () => {
      await latestColumnsProps.handleSelect('deploy', fileOnNewWorker);
    });
    assert.equal(queryWorker.mock.callCount(), 1);
    assert.equal(queryClusterList.mock.callCount(), 2);
    assert.equal(latestDeployModalProps.open, true);
    assert.equal(latestDeployModalProps.initialValues.cluster_id, 2);
  } finally {
    await mounted.unmount();
  }
});

test('reports missing worker and does not open deploy modal when the worker returns 404', async () => {
  resetMocks();
  queryWorkersList.mock.mockImplementation(async () => ({ items: [] }));
  queryClusterList.mock.mockImplementation(async () => ({
    items: [
      {
        id: 1,
        name: 'cluster-1',
        provider: 'Docker',
        state: 'ready',
        is_default: true,
        workers: 1,
        ready_workers: 1,
        gpus: 1
      }
    ]
  }));
  queryWorker.mock.mockImplementation(async () => {
    throw { response: { status: 404 } };
  });

  const mounted = await mountModelFiles();
  try {
    await act(async () => {
      await latestColumnsProps.handleSelect('deploy', makeFile(102, 999));
    });

    assert.equal(latestDeployModalProps.open, false);
    assert.equal(saveScrollHeight.mock.callCount(), 0);
    assert.equal(messageError.mock.callCount(), 1);
    assert.equal(
      messageError.mock.calls[0].arguments[0],
      'resources.modelfiles.deploy.workerNotFound'
    );
  } finally {
    await mounted.unmount();
  }
});

test('reports unavailable cluster and does not fall back to another cluster when the worker cluster is absent from deployable clusters', async () => {
  resetMocks();
  queryWorkersList.mock.mockImplementation(async () => ({ items: [] }));
  queryClusterList.mock.mockImplementation(async () => ({
    items: [
      {
        id: 1,
        name: 'default-cluster',
        provider: 'Docker',
        state: 'ready',
        is_default: true,
        workers: 1,
        ready_workers: 1,
        gpus: 1
      }
    ]
  }));
  queryWorker.mock.mockImplementation(async (id: number) => ({
    id,
    name: 'gpu-service-worker',
    cluster_id: 99,
    state: 'ready',
    labels: { 'worker-name': 'gpu-service-worker' }
  }));

  const mounted = await mountModelFiles();
  try {
    await act(async () => {
      await latestColumnsProps.handleSelect('deploy', makeFile(103, 55));
    });

    assert.equal(latestDeployModalProps.open, false);
    assert.equal(messageError.mock.callCount(), 1);
    assert.equal(
      messageError.mock.calls[0].arguments[0],
      'resources.modelfiles.deploy.clusterNotFound'
    );
  } finally {
    await mounted.unmount();
  }
});

test('refreshes stale zero-worker cluster counts before opening deploy modal', async () => {
  resetMocks();
  queryWorkersList.mock.mockImplementation(async () => ({
    items: [
      {
        id: 10,
        name: 'worker-1',
        cluster_id: 1,
        state: 'ready',
        labels: { 'worker-name': 'worker-1' }
      }
    ]
  }));
  let clusterCalls = 0;
  queryClusterList.mock.mockImplementation(async () => {
    clusterCalls += 1;
    return {
      items: [
        {
          id: 1,
          name: 'cluster-1',
          provider: 'Docker',
          state: 'ready',
          is_default: true,
          workers: clusterCalls === 1 ? 0 : 1,
          ready_workers: clusterCalls === 1 ? 0 : 1,
          gpus: 1
        }
      ]
    };
  });
  queryWorker.mock.mockImplementation(async (id: number) => ({
    id,
    name: 'worker-1',
    cluster_id: 1,
    state: 'ready',
    labels: { 'worker-name': 'worker-1' }
  }));

  const mounted = await mountModelFiles();
  try {
    await act(async () => {
      await latestColumnsProps.handleSelect('deploy', makeFile(104, 10));
    });

    assert.equal(queryClusterList.mock.callCount(), 2);
    assert.equal(latestDeployModalProps.open, true);
    assert.equal(latestDeployModalProps.clusterList[0].workers, 1);
    assert.equal(getDefaultStore().get(clusterListAtom)[0].workers, 1);
  } finally {
    await mounted.unmount();
  }
});

test('ignores a stale deploy resolution when another deploy click finishes later', async () => {
  resetMocks();
  queryWorkersList.mock.mockImplementation(async () => ({ items: [] }));
  queryClusterList.mock.mockImplementation(async () => ({
    items: [
      {
        id: 1,
        name: 'cluster-1',
        provider: 'Docker',
        state: 'ready',
        is_default: true,
        workers: 1,
        ready_workers: 1,
        gpus: 1
      },
      {
        id: 2,
        name: 'cluster-2',
        provider: 'Docker',
        state: 'ready',
        is_default: false,
        workers: 1,
        ready_workers: 1,
        gpus: 1
      }
    ]
  }));

  const firstWorkerDeferred = createDeferred<any>();
  queryWorker.mock.mockImplementation(async (id: number) => {
    if (id === 21) {
      return firstWorkerDeferred.promise;
    }
    return {
      id,
      name: 'worker-22',
      cluster_id: 2,
      state: 'ready',
      labels: { 'worker-name': 'worker-22' }
    };
  });

  const mounted = await mountModelFiles();
  try {
    const firstClick = latestColumnsProps.handleSelect(
      'deploy',
      makeFile(201, 21)
    );
    await act(async () => {
      await latestColumnsProps.handleSelect('deploy', makeFile(202, 22));
    });
    assert.equal(latestDeployModalProps.open, true);
    assert.equal(latestDeployModalProps.initialValues.cluster_id, 2);
    assert.deepEqual(latestDeployModalProps.initialValues.worker_selector, {
      'worker-name': 'worker-22'
    });

    // Late resolution of the superseded click must not overwrite the open modal.
    await act(async () => {
      firstWorkerDeferred.resolve({
        id: 21,
        name: 'worker-21',
        cluster_id: 1,
        state: 'ready',
        labels: { 'worker-name': 'worker-21' }
      });
      await firstClick;
    });
    assert.equal(latestDeployModalProps.initialValues.cluster_id, 2);
    assert.deepEqual(latestDeployModalProps.initialValues.worker_selector, {
      'worker-name': 'worker-22'
    });
  } finally {
    await mounted.unmount();
  }
});

test('a slower mount worker fetch keeps newer cluster and worker data resolved on deploy while preserving other workers', async () => {
  resetMocks();
  const mountWorkersDeferred = createDeferred<any>();
  const mountClustersDeferred = createDeferred<any>();

  queryWorkersList.mock.mockImplementationOnce(
    () => mountWorkersDeferred.promise
  );
  let clusterCalls = 0;
  queryClusterList.mock.mockImplementation(async () => {
    clusterCalls += 1;
    if (clusterCalls === 1) {
      return mountClustersDeferred.promise;
    }
    return {
      items: [
        {
          id: 1,
          name: 'cluster-1',
          provider: 'Docker',
          state: 'ready',
          is_default: true,
          workers: 2,
          ready_workers: 2,
          gpus: 2
        }
      ]
    };
  });
  queryWorker.mock.mockImplementation(async (id: number) => ({
    id,
    name: 'worker-20-fresh',
    cluster_id: 1,
    state: 'ready',
    labels: { 'worker-name': 'worker-20-fresh' }
  }));

  const mounted = await mountModelFiles();
  try {
    // Deploy clicked before initial mount fetch completes.
    await act(async () => {
      await latestColumnsProps.handleSelect('deploy', makeFile(301, 20));
    });
    assert.equal(latestDeployModalProps.open, true);
    assert.equal(latestDeployModalProps.clusterList[0].workers, 2);

    // Mount fetch resolves late with stale cluster count and stale worker-20 label, plus worker-10.
    await act(async () => {
      mountWorkersDeferred.resolve({
        items: [
          {
            id: 10,
            name: 'worker-10',
            cluster_id: 1,
            state: 'ready',
            labels: { 'worker-name': 'worker-10' }
          },
          {
            id: 20,
            name: 'worker-20-stale',
            cluster_id: 1,
            state: 'ready',
            labels: { 'worker-name': 'worker-20-stale' }
          }
        ]
      });
      mountClustersDeferred.resolve({
        items: [
          {
            id: 1,
            name: 'cluster-1',
            provider: 'Docker',
            state: 'ready',
            is_default: true,
            workers: 0,
            ready_workers: 0,
            gpus: 0
          }
        ]
      });
    });

    // Newer cluster count and newer worker-20 are kept, while worker-10 is still populated.
    assert.equal(latestDeployModalProps.clusterList[0].workers, 2);
    assert.equal(getDefaultStore().get(clusterListAtom)[0].workers, 2);
    const byId = new Map(
      latestColumnsProps.workersList.map((w: any) => [w.value, w])
    );
    assert.equal((byId.get(10) as any)?.label, 'worker-10');
    assert.equal((byId.get(20) as any)?.label, 'worker-20-fresh');
  } finally {
    await mounted.unmount();
  }
});
