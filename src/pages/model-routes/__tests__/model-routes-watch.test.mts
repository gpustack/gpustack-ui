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
const queryModelRoutes = mock.fn<(...args: any[]) => Promise<any>>();

const expandKeysAtom = atom<any[]>([]);
const registerRouteConfigAtom = atom<any>({ create: false });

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
  namedExports: { expandKeysAtom }
});
mock.module('@/atoms/routes', {
  namedExports: { registerRouteConfigAtom }
});
mock.module('@/components/plugin-extra-fields', {
  defaultExport: empty
});
mock.module('@/config', {
  namedExports: {
    PageAction: { CREATE: 'create', EDIT: 'edit' },
    WatchEventType: EventType
  }
});
mock.module('@/config/settings', {
  namedExports: {
    PaginationKey: { Routes: 'routes' },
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
mock.module('@/pages/llmodels/components/api-access-info', {
  defaultExport: empty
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
      updateExpandedRowKeys: empty,
      removeExpandedRowKey: empty,
      expandedRowKeys: []
    }),
    useWatchList: () => ({
      watchDataList: [],
      setWatchDataList: empty,
      deleteItemFromCache: empty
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
mockModule('../../llmodels/apis/index.ts', {
  namedExports: {
    queryModelsList: async () => ({ items: [] })
  }
});
mockModule('../../llmodels/components/access-control-modal/index.tsx', {
  defaultExport: empty
});
mockModule('../apis/index.ts', {
  namedExports: {
    MODEL_ROUTES: '/model-routes',
    MODEL_ROUTE_TARGETS: '/model-route-targets',
    createModelRoute: async () => ({}),
    deleteModelRoute: async () => ({}),
    deleteModelRouteTarget: async () => ({}),
    queryModelRoutes,
    queryRouteTargets: async () => ({ items: [] }),
    setRouteTargetAsFallback: async () => ({}),
    updateModelRoute: async () => ({})
  }
});
mockModule('../components/add-route-modal.tsx', { defaultExport: empty });
mockModule('../components/route-targets.tsx', { defaultExport: empty });
mockModule('../hooks/use-access-control.ts', {
  defaultExport: () => ({
    openAccessControlModal: empty,
    closeAccessControlModal: empty,
    openAccessControlModalStatus: { open: false, currentData: null }
  })
});
mockModule('../hooks/use-create-route.ts', {
  defaultExport: () => ({
    openRouteModalStatus: {
      open: false,
      action: 'create',
      title: '',
      currentData: null
    },
    openRouteModal: empty,
    registerRouteModal: empty,
    closeRouteModal: empty
  })
});
mockModule('../hooks/use-open-playground.ts', {
  defaultExport: () => ({
    handleOpenPlayGround: empty,
    generateModelName: () => ''
  })
});
mockModule('../hooks/use-routes-columns.tsx', {
  defaultExport: () => []
});
mockModule('../hooks/use-target-source-models.tsx', {
  defaultExport: () => ({
    sourceModels: [],
    fetchSourceModels: async () => []
  })
});
mockModule('../hooks/use-view-api-info.ts', {
  defaultExport: () => ({
    apiAccessInfo: { open: false },
    openViewAPIInfo: empty,
    closeViewAPIInfo: empty
  })
});
mockModule('../plugin.tsx', {
  namedExports: {
    ModelRouteConfigActionMount: empty,
    getModelRouteConfigActions: () => []
  }
});

const { default: ModelRoutes } = await import('../index.tsx');

const makeRoute = (id: number, overrides: Record<string, any> = {}) => ({
  id,
  name: `route-${id}`,
  categories: ['llm'],
  targets: [],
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

test('Model Routes shows newly created rows on CREATE without replay duplicates or off-page rows', async (t: TestContext) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() });
  subscriptions.length = 0;
  latestTableProps = null;
  queryModelRoutes.mock.resetCalls();

  const r1 = makeRoute(1);
  const r2 = makeRoute(2);
  const r3 = makeRoute(3);
  const offPage = makeRoute(0);
  let currentPage = makePage([r2, r1], 3, 1, 2);

  queryModelRoutes.mock.mockImplementation(async () => currentPage);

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

  await act(async () => root.render(createElement(ModelRoutes)));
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
    { type: EventType.CREATE, data: r2 },
    { type: EventType.CREATE, data: r1 },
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

  // Newly created route via API appears with updated total.
  currentPage = makePage([r3, r2], 4, 1, 2);
  const callsBeforeCreate = queryModelRoutes.mock.callCount();
  await emit(subscriptions[0], [{ type: EventType.CREATE, data: r3 }]);
  await advance(1000);
  assert.equal(queryModelRoutes.mock.callCount(), callsBeforeCreate + 1);
  assert.deepEqual(
    latestTableProps.dataSource.map((r: any) => r.id),
    [3, 2]
  );
  assert.equal(latestTableProps.pagination.total, 4);
});
