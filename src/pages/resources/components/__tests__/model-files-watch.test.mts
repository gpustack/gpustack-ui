import { atom, getDefaultStore, useAtom } from 'jotai';
import { JSDOM } from 'jsdom';
import _ from 'lodash';
import assert from 'node:assert/strict';
import { after, mock, test, type TestContext } from 'node:test';
import {
  act,
  createElement,
  forwardRef,
  useEffect,
  useRef,
  useState
} from 'react';
import { createRoot } from 'react-dom/client';

const { default: useUpdateChunkedList } = await import(
  new URL(
    './lib/hooks/use-update-chunk-list.es.js',
    import.meta.resolve('@gpustack/core-ui')
  ).href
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
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const EventType = { CREATE: 1, UPDATE: 2, DELETE: 3 };
const empty = () => null;
const mockModule = (path: string, exportsObj: object) =>
  mock.module(new URL(path, import.meta.url).href, exportsObj);

type Subscription = {
  url: string;
  handler: (events: any) => void;
  contentType?: string;
  beforeReconnect?: () => void;
  response?: string;
  cancel: ReturnType<typeof mock.fn>;
};

const subscriptions: Subscription[] = [];
let latestTableProps: any = null;
let latestColumnsProps: any = null;
let latestFilterBarProps: any = null;

const queryModelFilesList = mock.fn<(...args: any[]) => Promise<any>>();
const queryWorkersList = mock.fn<(...args: any[]) => Promise<any>>();
const queryWorker = mock.fn<(...args: any[]) => Promise<any>>();
const queryClusterList = mock.fn<(...args: any[]) => Promise<any>>();

const clusterListAtom = atom<any[]>([]);
const modelsExpandKeysAtom = atom<any[]>([]);

function useLatestCallback(fn: (...args: any[]) => any) {
  const latest = useRef(fn);
  latest.current = fn;
  const [callback] = useState(
    () =>
      (...args: any[]) =>
        latest.current(...args)
  );
  return callback;
}

mock.module('jotai', {
  namedExports: { atom, useAtom }
});
mock.module('@/atoms/models', {
  namedExports: { clusterListAtom, modelsExpandKeysAtom }
});
mock.module('@/config', {
  namedExports: {
    PageAction: { CREATE: 'create', EDIT: 'edit' },
    WatchEventType: EventType
  }
});
mock.module('@/config/settings', {
  namedExports: {
    PaginationKey: { ModelFiles: 'modelFiles' },
    TABLE_SORT_DIRECTIONS: ['ascend', 'descend']
  }
});
mock.module('@/utils', {
  namedExports: { handleBatchRequest() {} }
});
mock.module('@/hooks/use-pagination-status', {
  namedExports: {
    usePaginationStatus: () => ({
      pagination: { perPage: 2 },
      setPagination() {}
    })
  }
});
mock.module('ahooks', {
  namedExports: {
    useMemoizedFn: useLatestCallback,
    useDebounceFn: (fn: (...args: any[]) => any, options: any) => {
      const callback = useLatestCallback(fn);
      const [run] = useState(() => _.debounce(callback, options.wait, options));
      useEffect(() => () => run.cancel(), [run]);
      return { run, cancel: run.cancel };
    }
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    DeleteModal: forwardRef(() => null),
    FilterBar: (props: any) => {
      latestFilterBarProps = props;
      return null;
    },
    IconFont: empty,
    NoResult: empty,
    Table: (props: any) => {
      latestTableProps = props;
      return null;
    },
    useAppUtils: () => ({ showSuccess: empty }),
    useBodyScroll: () => ({
      saveScrollHeight: empty,
      restoreScrollHeight: empty
    }),
    useUpdateChunkedList,
    createAxiosToken: () => ({ token: {}, cancel: mock.fn() }),
    useChunkRequest: () => {
      const current = useRef<any>(null);
      return {
        setChunkRequest: (config: any) => {
          const subscription = { ...config, cancel: mock.fn() };
          current.current = subscription;
          subscriptions.push(subscription);
          return current;
        }
      };
    },
    usePageVisibility: empty,
    useTableMultiSort: () => ({
      sortOrder: [],
      handleMultiSortChange: () => []
    }),
    useTableRowSelection: () => ({
      selectedRowKeys: [],
      selectedRows: [],
      removeSelectedKeys() {}
    })
  }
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
  defaultExport: empty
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
    queryModelFilesList,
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
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id }),
    useNavigate: () => empty
  }
});
mock.module('antd', {
  namedExports: {
    message: {
      error: empty,
      success: empty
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

const makeFile = (
  id: number,
  workerId: number,
  overrides: Record<string, any> = {}
) => ({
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
  download_progress: 0,
  resolved_paths: [],
  state: 'downloading',
  state_message: '',
  created_at: `2026-12-28T00:00:${String(id).padStart(2, '0')}Z`,
  updated_at: `2026-12-28T00:00:${String(id).padStart(2, '0')}Z`,
  is_lora: false,
  ...overrides
});

const makeWorker = (id: number, name = `worker-${id}`) => ({
  id,
  name,
  cluster_id: 1,
  state: 'ready',
  labels: { 'worker-name': name }
});

const makePage = (
  items: any[],
  total = items.length,
  page = 1,
  perPage = 2
) => ({
  items,
  pagination: {
    total,
    totalPage: Math.max(1, Math.ceil(total / perPage)),
    page,
    perPage
  }
});

const makeCluster = () => ({
  id: 1,
  name: 'cluster-1',
  provider: 'Docker',
  state: 'ready',
  is_default: true,
  workers: 1,
  ready_workers: 1,
  gpus: 1
});

async function mount(t: TestContext) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() });
  subscriptions.length = 0;
  latestTableProps = null;
  latestColumnsProps = null;
  latestFilterBarProps = null;
  queryModelFilesList.mock.resetCalls();
  queryWorkersList.mock.resetCalls();
  queryWorker.mock.resetCalls();
  queryClusterList.mock.resetCalls();
  getDefaultStore().set(clusterListAtom, []);

  queryClusterList.mock.mockImplementation(async () => ({
    items: [makeCluster()]
  }));

  const root = createRoot(document.getElementById('root')!);
  let disposed = false;
  const dispose = async () => {
    if (disposed) return;
    disposed = true;
    await act(async () => root.unmount());
  };
  t.after(dispose);

  const advance = async (ms: number) => {
    await act(async () => t.mock.timers.tick(ms));
  };

  await act(async () => {
    root.render(createElement(ModelFiles));
  });
  await advance(200);
  await advance(200);

  return {
    advance,
    dispose,
    get ids() {
      return (latestTableProps?.dataSource || []).map((item: any) => item.id);
    },
    get rows() {
      return latestTableProps?.dataSource || [];
    },
    get total() {
      return latestTableProps?.pagination?.total;
    },
    get workerMap() {
      return new Map<number, string>(
        (latestColumnsProps?.workersList || []).map((w: any) => [
          w.value,
          w.label
        ])
      );
    },
    async emit(subscription: Subscription, events: any[]) {
      await act(async () => {
        if (subscription.contentType === 'text') {
          subscription.response =
            (subscription.response || '') +
            events.map((event) => JSON.stringify(event) + '\n\n').join('');
          subscription.handler(subscription.response);
        } else {
          subscription.handler(events);
        }
      });
    }
  };
}

test('CREATE watch event refetches the current page, preserves pagination on replay, and updates progress in place without refetching', async (t) => {
  const file1 = makeFile(1, 10, { state: 'ready', download_progress: 100 });
  const file2 = makeFile(2, 10, { state: 'ready', download_progress: 100 });
  const file3 = makeFile(3, 10, {
    state: 'downloading',
    download_progress: 10
  });
  let currentPage = makePage([file2, file1], 3, 1, 2);

  queryModelFilesList.mock.mockImplementation(async () => currentPage);
  queryWorkersList.mock.mockImplementation(async () => ({
    items: [makeWorker(10, 'worker-1')]
  }));

  const h = await mount(t);
  assert.equal(subscriptions.length, 1);
  assert.equal(subscriptions[0].contentType, 'text');
  assert.deepEqual(h.ids, [2, 1]);
  assert.equal(h.total, 3);

  // Off-page replay CREATE must not prepend/replace the current page.
  const offPageFile = makeFile(0, 10, {
    state: 'ready',
    download_progress: 100
  });
  await h.emit(subscriptions[0], [
    { type: EventType.CREATE, data: file2 },
    { type: EventType.CREATE, data: file1 },
    { type: EventType.CREATE, data: offPageFile }
  ]);
  assert.deepEqual(h.ids, [2, 1]);
  await h.advance(1000);
  assert.deepEqual(h.ids, [2, 1]);

  // A newly deployed model creates file 3: watch CREATE triggers a paginated refetch.
  currentPage = makePage([file3, file2], 4, 1, 2);
  const fetchesBeforeCreate = queryModelFilesList.mock.callCount();
  await h.emit(subscriptions[0], [{ type: EventType.CREATE, data: file3 }]);
  await h.advance(1000);
  assert.equal(queryModelFilesList.mock.callCount(), fetchesBeforeCreate + 1);
  assert.deepEqual(h.ids, [3, 2]);
  assert.equal(h.total, 4);
  assert.equal(h.rows[0].download_progress, 10);

  // Subsequent download progress UPDATE patches the visible row in place with no extra GET.
  const fetchesBeforeProgress = queryModelFilesList.mock.callCount();
  await h.emit(subscriptions[0], [
    {
      type: EventType.UPDATE,
      data: { ...file3, download_progress: 65 }
    }
  ]);
  assert.equal(h.rows[0].download_progress, 65);
  await h.advance(1000);
  assert.equal(queryModelFilesList.mock.callCount(), fetchesBeforeProgress);
});

test('reloads the worker list when a newly created file belongs to an unknown worker', async (t) => {
  const file1 = makeFile(1, 10, { state: 'ready', download_progress: 100 });
  const fileOnNewWorker = makeFile(2, 20, {
    state: 'downloading',
    download_progress: 5
  });
  let currentPage = makePage([file1], 1, 1, 2);
  let workers = [makeWorker(10, 'worker-1')];

  queryModelFilesList.mock.mockImplementation(async () => currentPage);
  queryWorkersList.mock.mockImplementation(async () => ({ items: workers }));

  const h = await mount(t);
  assert.equal(queryWorkersList.mock.callCount(), 1);
  assert.equal(h.workerMap.get(10), 'worker-1');
  assert.equal(h.workerMap.has(20), false);

  // Worker 20 joins and starts downloading file 2.
  workers = [makeWorker(10, 'worker-1'), makeWorker(20, 'worker-2')];
  currentPage = makePage([fileOnNewWorker, file1], 2, 1, 2);

  await h.emit(subscriptions[0], [
    { type: EventType.CREATE, data: fileOnNewWorker }
  ]);
  await h.advance(1000);

  assert.deepEqual(h.ids, [2, 1]);
  assert.equal(queryWorkersList.mock.callCount(), 2);
  assert.equal(h.workerMap.get(20), 'worker-2');
});

test('does not loop reloading workers when an unknown worker_id remains absent after reload', async (t) => {
  const file1 = makeFile(1, 10, { state: 'ready', download_progress: 100 });
  const fileOnDeletedWorker = makeFile(2, 999, {
    state: 'ready',
    download_progress: 100
  });
  let currentPage = makePage([file1], 1, 1, 2);

  queryModelFilesList.mock.mockImplementation(async () => currentPage);
  queryWorkersList.mock.mockImplementation(async () => ({
    items: [makeWorker(10, 'worker-1')]
  }));

  const h = await mount(t);
  assert.equal(queryWorkersList.mock.callCount(), 1);

  currentPage = makePage([fileOnDeletedWorker, file1], 2, 1, 2);
  await h.emit(subscriptions[0], [
    { type: EventType.CREATE, data: fileOnDeletedWorker }
  ]);
  await h.advance(1000);

  // Reloaded once for worker 999, then stopped even though 999 is still missing.
  assert.equal(queryWorkersList.mock.callCount(), 2);
  await h.advance(3000);
  assert.equal(queryWorkersList.mock.callCount(), 2);

  // Manual refresh clears the attempted cache so a later recovery can retry.
  queryWorkersList.mock.mockImplementation(async () => ({
    items: [makeWorker(10, 'worker-1'), makeWorker(999, 'worker-999')]
  }));
  await act(async () => {
    latestFilterBarProps.handleSearch();
  });
  assert.equal(queryWorkersList.mock.callCount(), 3);
  assert.equal(h.workerMap.get(999), 'worker-999');
});

test('avoids duplicate mount worker fetches and follows up when another unknown worker arrives mid-reload', async (t) => {
  const mountWorkersDeferred = createDeferred<any>();
  const reloadWorkersDeferred = createDeferred<any>();
  const file1 = makeFile(1, 10, { state: 'ready', download_progress: 100 });
  const file2 = makeFile(2, 20, { state: 'downloading', download_progress: 5 });
  const file3 = makeFile(3, 30, { state: 'downloading', download_progress: 5 });
  let currentPage = makePage([file1], 1, 1, 2);
  let workerCall = 0;

  queryModelFilesList.mock.mockImplementation(async () => currentPage);
  queryWorkersList.mock.mockImplementation(async () => {
    workerCall += 1;
    if (workerCall === 1) return mountWorkersDeferred.promise;
    if (workerCall === 2) return reloadWorkersDeferred.promise;
    return {
      items: [
        makeWorker(10, 'worker-1'),
        makeWorker(20, 'worker-2'),
        makeWorker(30, 'worker-3')
      ]
    };
  });

  const h = await mount(t);
  // Table data already arrived with worker 10 while initial worker fetch is still pending.
  assert.deepEqual(h.ids, [1]);
  assert.equal(queryWorkersList.mock.callCount(), 1);

  await act(async () => {
    mountWorkersDeferred.resolve({ items: [makeWorker(10, 'worker-1')] });
  });
  assert.equal(queryWorkersList.mock.callCount(), 1);
  assert.equal(h.workerMap.get(10), 'worker-1');

  // File on worker 20 triggers reload #2 (kept in flight).
  currentPage = makePage([file2, file1], 2, 1, 2);
  await h.emit(subscriptions[0], [{ type: EventType.CREATE, data: file2 }]);
  await h.advance(1000);
  assert.equal(queryWorkersList.mock.callCount(), 2);

  // While reload #2 is in flight, file on worker 30 arrives.
  currentPage = makePage([file3, file2], 3, 1, 2);
  await h.emit(subscriptions[0], [{ type: EventType.CREATE, data: file3 }]);
  await h.advance(1000);
  assert.equal(queryWorkersList.mock.callCount(), 2);

  // Reload #2 finishes with only worker 20; worker 30 triggers follow-up reload #3.
  await act(async () => {
    reloadWorkersDeferred.resolve({
      items: [makeWorker(10, 'worker-1'), makeWorker(20, 'worker-2')]
    });
  });
  assert.equal(queryWorkersList.mock.callCount(), 3);
  assert.equal(h.workerMap.get(20), 'worker-2');
  assert.equal(h.workerMap.get(30), 'worker-3');
});
