import { atom, useAtom } from 'jotai';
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
const queryClusterList = mock.fn<(...args: any[]) => Promise<any>>();

const clusterSessionAtom = atom<any>({});
const expandKeysAtom = atom<any[]>([]);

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
mock.module('@/atoms/clusters', {
  namedExports: { clusterSessionAtom, expandKeysAtom }
});
mock.module('@/config', {
  namedExports: {
    PageAction: { CREATE: 'create', EDIT: 'edit' },
    WatchEventType: EventType
  }
});
mock.module('@/config/settings', {
  namedExports: {
    PaginationKey: { Clusters: 'clusters' },
    TABLE_SORT_DIRECTIONS: ['ascend', 'descend']
  }
});
mock.module('@/plugins', {
  namedExports: { getGPUStackPlugin: () => null }
});
mock.module('@/utils', {
  namedExports: { handleBatchRequest() {} }
});
mock.module('@/utils/access-probes', {
  namedExports: { refreshGpuServiceClusterAccess: empty }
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
    FilterBar: empty,
    IconFont: empty,
    NoResult: empty,
    Table: (props: any) => {
      latestTableProps = props;
      return null;
    },
    TableProvider: ({ children }: any) => createElement('div', null, children),
    useExpandedRowKeys: () => ({
      handleExpandChange: empty,
      handleExpandAll: empty,
      expandedRowKeys: []
    }),
    useWatchList: () => ({ watchDataList: [] }),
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
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id }),
    useSearchParams: () => [new URLSearchParams(), empty]
  }
});
mock.module('antd', {
  namedExports: {
    message: { error: empty, success: empty }
  }
});
mockModule('../../_components/page-box.tsx', {
  defaultExport: ({ children }: any) => createElement('div', null, children)
});
mockModule('../../resources/hooks/use-grafana-link.tsx', {
  defaultExport: () => ({ goToGrafana: empty, ActionButton: empty })
});
mockModule('../apis/index.ts', {
  namedExports: {
    CLUSTERS_API: '/clusters',
    WORKER_POOLS_API: '/worker-pools',
    createWorkerPool: async () => ({}),
    deleteCluster: async () => ({}),
    queryClusterItem: async () => ({}),
    queryClusterList,
    queryCredentialList: async () => ({ items: [] }),
    queryWorkerPools: async () => ({ items: [] }),
    setDefaultCluster: async () => ({}),
    updateCluster: async () => ({})
  }
});
mockModule('../cluster-modal.tsx', { defaultExport: empty });
mockModule('../components/add-cluster.tsx', { defaultExport: empty });
mockModule('../components/add-pool.tsx', { defaultExport: empty });
mockModule('../components/add-worker/config.ts', {
  namedExports: {
    DockerStepsFromCluster: [],
    K8sStepsFromCluter: []
  }
});
mockModule('../components/credentials-drawer.tsx', { defaultExport: empty });
mockModule('../components/pool-rows.tsx', { defaultExport: empty });
mockModule('../components/right-actions.tsx', { defaultExport: empty });
mockModule('../components/topology/index.tsx', { defaultExport: empty });
mockModule('../config/index.ts', {
  namedExports: {
    isCloudProvider: () => false,
    ProviderValueMap: {
      Docker: 'Docker',
      Kubernetes: 'Kubernetes',
      DigitalOcean: 'DigitalOcean'
    }
  }
});
mockModule('../hooks/use-add-worker.tsx', {
  defaultExport: () => ({
    handleAddWorker: empty,
    AddWorkerModal: null,
    setStepList: empty
  })
});
mockModule('../hooks/use-cluster-columns.tsx', {
  defaultExport: () => []
});
mockModule('../hooks/use-create-cluster.tsx', {
  defaultExport: () => ({
    clusterModalStatus: { open: false, action: 'create', title: '' },
    openClusterModal: empty,
    closeClusterModal: empty
  })
});
mockModule('../utils/credentials.ts', {
  namedExports: { toCredentialOption: (v: any) => v }
});

const { default: Clusters } = await import('../clusters.tsx');

const makeCluster = (id: number, overrides: Record<string, any> = {}) => ({
  id,
  name: `cluster-${id}`,
  provider: 'Docker',
  state: 'ready',
  workers: 2,
  ready_workers: 2,
  gpus: 4,
  created_at: `2026-12-30T00:00:${String(id).padStart(2, '0')}Z`,
  ...overrides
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

test('Clusters shows newly created rows, ignores replay duplicates/off-page rows, and preserves load when watch omits it', async (t: TestContext) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() });
  subscriptions.length = 0;
  latestTableProps = null;
  queryClusterList.mock.resetCalls();

  const load1 = {
    ready_workers: 2,
    online_gpus: 4,
    gpu_utilization: 45,
    vram_utilization: 60
  };
  const load2 = {
    ready_workers: 1,
    online_gpus: 2,
    gpu_utilization: 20,
    vram_utilization: 30
  };
  const c1 = makeCluster(1, { load: load1 });
  const c2 = makeCluster(2, { load: load2 });
  const c3 = makeCluster(3, { load: null });
  const offPage = makeCluster(0);
  let currentPage = makePage([c2, c1], 3, 1, 2);

  queryClusterList.mock.mockImplementation(async () => currentPage);

  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });
  const advance = async (ms: number) => {
    await act(async () => t.mock.timers.tick(ms));
  };
  const emit = async (subscription: Subscription, events: any[]) => {
    await act(async () => {
      subscription.response =
        (subscription.response || '') +
        events.map((event) => JSON.stringify(event) + '\n\n').join('');
      subscription.handler(subscription.response);
    });
  };

  await act(async () => root.render(createElement(Clusters)));
  await advance(200);
  await advance(200);

  assert.equal(subscriptions.length, 1);
  assert.equal(subscriptions[0].contentType, 'text');
  assert.deepEqual(
    latestTableProps.dataSource.map((r: any) => r.id),
    [2, 1]
  );
  assert.equal(latestTableProps.pagination.total, 3);

  // Watch replay without load (omitted or null) must preserve existing load snapshots,
  // and must not duplicate or pull off-page clusters onto page 1.
  await emit(subscriptions[0], [
    { type: EventType.CREATE, data: makeCluster(2, { state: 'ready' }) },
    {
      type: EventType.CREATE,
      data: makeCluster(1, { state: 'ready', load: null })
    },
    { type: EventType.CREATE, data: offPage }
  ]);
  assert.deepEqual(
    latestTableProps.dataSource.map((r: any) => r.id),
    [2, 1]
  );
  assert.deepEqual(latestTableProps.dataSource[0].load, load2);
  assert.deepEqual(latestTableProps.dataSource[1].load, load1);
  await advance(1000);
  assert.deepEqual(
    latestTableProps.dataSource.map((r: any) => r.id),
    [2, 1]
  );
  assert.equal(latestTableProps.pagination.total, 3);

  // Subsequent UPDATE without load also keeps load intact.
  await emit(subscriptions[0], [
    {
      type: EventType.UPDATE,
      data: makeCluster(2, { workers: 3, load: null })
    }
  ]);
  assert.equal(latestTableProps.dataSource[0].workers, 3);
  assert.deepEqual(latestTableProps.dataSource[0].load, load2);

  // Newly created cluster via API appears with updated total.
  currentPage = makePage([c3, c2], 4, 1, 2);
  const callsBeforeCreate = queryClusterList.mock.callCount();
  await emit(subscriptions[0], [{ type: EventType.CREATE, data: c3 }]);
  await advance(1000);
  assert.equal(queryClusterList.mock.callCount(), callsBeforeCreate + 1);
  assert.deepEqual(
    latestTableProps.dataSource.map((r: any) => r.id),
    [3, 2]
  );
  assert.equal(latestTableProps.pagination.total, 4);
});
