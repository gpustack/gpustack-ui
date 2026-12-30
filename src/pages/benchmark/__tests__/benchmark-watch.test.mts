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
const queryBenchmarkList = mock.fn<(...args: any[]) => Promise<any>>();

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

mock.module('@/components/responsive-filters', {
  namedExports: { ResponsiveFilterBar: empty }
});
mock.module('@/config', {
  namedExports: {
    PageAction: { CREATE: 'create', EDIT: 'edit' },
    WatchEventType: EventType
  }
});
mock.module('@/config/settings', {
  namedExports: {
    PaginationKey: { Benchmarks: 'benchmarks' },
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
mock.module('@/pages/llmodels/hooks/use-run-benchmark', {
  namedExports: {
    useBenchmarkTargetInstance: () => ({ benchmarkTargetInstance: {} })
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
    IconFont: empty,
    NoResult: empty,
    Table: (props: any) => {
      latestTableProps = props;
      return null;
    },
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
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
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
mockModule('../../cluster-management/services/use-query-cluster-list.tsx', {
  namedExports: {
    useQueryClusterList: () => ({
      fetchClusterList: async () => [],
      cancelRequest: empty,
      clusterList: []
    })
  }
});
mockModule('../apis/index.ts', {
  namedExports: {
    BENCHMARKS_API: '/benchmarks',
    createBenchmark: async () => ({}),
    deleteBenchmark: async () => ({}),
    queryBenchmarkList,
    updateBenchmark: async () => ({})
  }
});
mockModule('../components/add-benchmark-modal.tsx', {
  defaultExport: empty
});
mockModule('../components/left-actions.tsx', { defaultExport: empty });
mockModule('../components/right-actions.tsx', { defaultExport: empty });
mockModule('../components/view-logs-modal.tsx', { defaultExport: empty });
mockModule('../config/index.ts', {
  namedExports: {
    datasetList: [],
    prepareBenchmarkSubmitParams: (v: any) => v
  }
});
mockModule('../hooks/use-benchmark-columns.tsx', {
  defaultExport: () => []
});
mockModule('../hooks/use-clone-benchmark.ts', {
  defaultExport: () => ({ cloneSource: null, clearCloneSource: empty })
});
mockModule('../hooks/use-column-settings.tsx', {
  defaultExport: () => ({ columns: [], columnGroups: [] })
});
mockModule('../hooks/use-create-benchmark.ts', {
  defaultExport: () => ({
    openBenchmarkModal: empty,
    closeBenchmarkModal: empty,
    openBenchmarkModalStatus: {
      open: false,
      action: 'create',
      title: '',
      currentData: null,
      submitClone: false
    }
  })
});
mockModule('../hooks/use-view-logs.ts', {
  defaultExport: () => ({
    openViewLogsModal: empty,
    closeViewLogsModal: empty,
    openViewLogsModalStatus: { open: false, currentData: null }
  })
});
mockModule('../services/clone-benchmark.ts', {
  namedExports: {
    cloneErrorMessage: () => '',
    genBenchmarkCloneName: (name: string) => `${name}-copy`
  }
});
mockModule('../services/use-export-benchmark.ts', {
  namedExports: {
    useExportBenchmark: () => ({
      exportData: empty,
      exportConfig: empty
    })
  }
});
mockModule('../services/use-query-profiles.ts', {
  defaultExport: () => ({
    profilesOptions: [],
    fetchProfilesData: async () => [],
    cancelRequest: empty
  })
});
mockModule('../services/use-stop-benchmark.ts', {
  defaultExport: () => ({ handleStopBenchmark: empty })
});

const { default: Benchmark } = await import('../index.tsx');

const makeBenchmark = (id: number, overrides: Record<string, any> = {}) => ({
  id,
  name: `bench-${id}`,
  state: 'running',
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

test('Benchmarks shows newly created rows on CREATE without replay duplicates or off-page rows', async (t: TestContext) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() });
  subscriptions.length = 0;
  latestTableProps = null;
  queryBenchmarkList.mock.resetCalls();

  const b1 = makeBenchmark(1);
  const b2 = makeBenchmark(2);
  const b3 = makeBenchmark(3);
  const offPage = makeBenchmark(0);
  let currentPage = makePage([b2, b1], 3, 1, 2);

  queryBenchmarkList.mock.mockImplementation(async () => currentPage);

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

  await act(async () => root.render(createElement(Benchmark)));
  await advance(200);
  await advance(200);

  assert.equal(subscriptions.length, 1);
  assert.equal(subscriptions[0].contentType, 'text');
  assert.deepEqual(
    latestTableProps.dataSource.map((r: any) => r.id),
    [2, 1]
  );
  assert.equal(latestTableProps.pagination.total, 3);

  // Replay of existing + off-page rows must not duplicate or pull off-page rows onto page 1.
  await emit(subscriptions[0], [
    { type: EventType.CREATE, data: b2 },
    { type: EventType.CREATE, data: b1 },
    { type: EventType.CREATE, data: offPage }
  ]);
  assert.deepEqual(
    latestTableProps.dataSource.map((r: any) => r.id),
    [2, 1]
  );
  await advance(1000);
  assert.deepEqual(
    latestTableProps.dataSource.map((r: any) => r.id),
    [2, 1]
  );
  assert.equal(latestTableProps.pagination.total, 3);

  // Newly created benchmark via API appears with updated total.
  currentPage = makePage([b3, b2], 4, 1, 2);
  const callsBeforeCreate = queryBenchmarkList.mock.callCount();
  await emit(subscriptions[0], [{ type: EventType.CREATE, data: b3 }]);
  await advance(1000);
  assert.equal(queryBenchmarkList.mock.callCount(), callsBeforeCreate + 1);
  assert.deepEqual(
    latestTableProps.dataSource.map((r: any) => r.id),
    [3, 2]
  );
  assert.equal(latestTableProps.pagination.total, 4);
});
