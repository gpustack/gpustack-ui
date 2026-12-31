import { JSDOM } from 'jsdom';
import _ from 'lodash';
import assert from 'node:assert/strict';
import { after, mock, test, type TestContext } from 'node:test';
import {
  act,
  createElement,
  createRef,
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
let latestTableListProps: any = null;
let childrenSnapshot: any[] = [];
const queryModelsList = mock.fn<(...args: any[]) => Promise<any>>();
const queryModelsInstances = mock.fn<(...args: any[]) => Promise<any>>();
const queryRouteTargets = mock.fn<(...args: any[]) => Promise<any>>(
  async () => ({ items: [] })
);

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

mock.module('@/config', {
  namedExports: { WatchEventType: EventType }
});
mock.module('@/config/settings', {
  namedExports: { PaginationKey: { Deployments: 'deployments' } }
});
mock.module('@/hooks/use-pagination-status', {
  namedExports: {
    usePaginationStatus: () => ({
      pagination: { perPage: 2 },
      setPagination() {}
    })
  }
});
mock.module('@/pages/model-routes/apis', {
  namedExports: {
    MODEL_ROUTE_TARGETS: '/model-route-targets',
    queryRouteTargets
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
    TableProvider: ({ children, value }: any) => {
      childrenSnapshot = value.allChildren;
      return createElement('div', null, children);
    },
    useChunkRequest: () => {
      const current = useRef<any>(null);
      return {
        createAxiosToken: () => ({ token: {}, cancel: mock.fn() }),
        setChunkRequest: (config: any) => {
          const subscription = { ...config, cancel: mock.fn() };
          current.current = subscription;
          subscriptions.push(subscription);
          return current;
        }
      };
    },
    useTableMultiSort: () => ({
      sortOrder: [],
      handleMultiSortChange: (order: any) => {
        const list = Array.isArray(order) ? order : [order];
        return list
          .filter((item) => item?.order)
          .map(
            (item) => `${item.order === 'descend' ? '-' : ''}${item.columnKey}`
          );
      }
    }),
    useUpdateChunkedList
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useAccess: () => ({ canSeeOrgAdmin: true })
  }
});
mockModule('../apis/index.ts', {
  namedExports: {
    MODELS_API: '/models',
    MODEL_INSTANCE_API: '/model-instances',
    queryModelsInstances,
    queryModelsList
  }
});
mockModule('../components/table-list.tsx', {
  defaultExport: (props: any) => {
    latestTableListProps = props;
    return null;
  }
});
mockModule('../config/deploments-context.ts', {
  namedExports: {
    useDeploymentsContext: () => ({
      deploymentResourcesStatus: 'ready',
      refreshDeploymentResources: empty
    })
  }
});
mockModule('../utils/deployment-lifecycle.ts', {
  namedExports: {
    shouldRefreshPDListStatus: () => false
  }
});

const { default: Deployments } = await import('../deployments.tsx');

const makeModel = (id: number, overrides: Record<string, any> = {}) => ({
  id,
  name: `model-${id}`,
  replicas: 1,
  ready_replicas: 1,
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

const findModelWatch = () =>
  subscriptions.filter((sub) => sub.url.startsWith('/models')).at(-1)!;

test('Deployments shows newly created rows on CREATE, preserves pagination & pd_revision_status on replay, and cancels pending refetch when hidden', async (t: TestContext) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() });
  subscriptions.length = 0;
  latestTableListProps = null;
  queryModelsList.mock.resetCalls();
  queryModelsInstances.mock.resetCalls();

  const pdSummary = { revision: 2, ready: 1, total: 1 };
  const m1 = makeModel(1, {
    disaggregation: { mode: 'prefill_decode' },
    pd_revision_status: pdSummary,
    pd_membership_update: 'restart'
  });
  const m2 = makeModel(2);
  const m3 = makeModel(3);
  const offPage = makeModel(0);
  let currentPage = makePage([m2, m1], 3, 1, 2);

  queryModelsList.mock.mockImplementation(async () => currentPage);
  queryModelsInstances.mock.mockImplementation(async () => ({ items: [] }));

  const pageRef = createRef<any>();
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

  await act(async () =>
    root.render(createElement(Deployments, { ref: pageRef }))
  );
  await advance(1000);

  const watch = findModelWatch();
  assert.ok(watch);
  assert.equal(watch.contentType, 'text');
  assert.deepEqual(
    latestTableListProps.dataSource.map((r: any) => r.id),
    [2, 1]
  );
  assert.equal(latestTableListProps.total, 3);

  // Replay of existing + off-page rows must not duplicate or leak off-page rows,
  // and must preserve calculated pd_revision_status when watch omits it.
  await emit(watch, [
    { type: EventType.CREATE, data: m2 },
    {
      type: EventType.CREATE,
      data: makeModel(1, {
        disaggregation: { mode: 'prefill_decode' },
        ready_replicas: 2
      })
    },
    { type: EventType.CREATE, data: offPage }
  ]);
  assert.deepEqual(
    latestTableListProps.dataSource.map((r: any) => r.id),
    [2, 1]
  );
  assert.equal(latestTableListProps.dataSource[1].ready_replicas, 2);
  assert.deepEqual(
    latestTableListProps.dataSource[1].pd_revision_status,
    pdSummary
  );
  assert.equal(
    latestTableListProps.dataSource[1].pd_membership_update,
    'restart'
  );
  await advance(1000);
  assert.deepEqual(
    latestTableListProps.dataSource.map((r: any) => r.id),
    [2, 1]
  );
  assert.equal(latestTableListProps.total, 3);

  // Newly created deployment via API appears with updated total.
  currentPage = makePage([m3, m2], 4, 1, 2);
  const callsBeforeCreate = queryModelsList.mock.callCount();
  await emit(watch, [{ type: EventType.CREATE, data: m3 }]);
  await advance(1000);
  assert.equal(queryModelsList.mock.callCount(), callsBeforeCreate + 1);
  assert.deepEqual(
    latestTableListProps.dataSource.map((r: any) => r.id),
    [3, 2]
  );
  assert.equal(latestTableListProps.total, 4);

  // Hiding the page cancels pending CREATE refetch; resuming fetches before reconnecting watch.
  const callsBeforeHide = queryModelsList.mock.callCount();
  await emit(watch, [{ type: EventType.CREATE, data: makeModel(4) }]);
  await act(async () => pageRef.current.cancelRequestsOnPageInactive());
  await advance(1500);
  assert.equal(queryModelsList.mock.callCount(), callsBeforeHide);

  currentPage = makePage([makeModel(4), m3], 5, 1, 2);
  await act(async () => {
    await pageRef.current.resumeRequestsOnPageActive();
  });
  assert.equal(queryModelsList.mock.callCount(), callsBeforeHide + 1);
  assert.deepEqual(
    latestTableListProps.dataSource.map((r: any) => r.id),
    [4, 3]
  );
  assert.equal(latestTableListProps.total, 5);
});

test('Deployments restores watch streams on Retry after a transient filter or resume fetch failure', async (t: TestContext) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() });
  subscriptions.length = 0;
  latestTableListProps = null;
  queryModelsList.mock.resetCalls();
  queryModelsInstances.mock.resetCalls();
  queryRouteTargets.mock.resetCalls();

  const m1 = makeModel(1);
  const m2 = makeModel(2);
  const m3 = makeModel(3);
  let shouldFail = false;
  let currentPage = makePage([m1], 1, 1, 2);

  queryModelsList.mock.mockImplementation(async () => {
    if (shouldFail) throw new Error('Network Error');
    return currentPage;
  });
  queryModelsInstances.mock.mockImplementation(async () => ({ items: [] }));

  const pageRef = createRef<any>();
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

  await act(async () =>
    root.render(createElement(Deployments, { ref: pageRef }))
  );
  await advance(1000);
  assert.equal(
    subscriptions.filter((sub) => sub.url.startsWith('/models')).length,
    1
  );

  // 1. Transient failure on filter change keeps models watch closed until Retry succeeds.
  shouldFail = true;
  await act(async () => {
    await latestTableListProps.handleCategoryChange(['llm']);
  });
  assert.equal(latestTableListProps.loadError, 'failed');
  assert.equal(
    subscriptions.filter((sub) => sub.url.startsWith('/models')).length,
    1
  );

  shouldFail = false;
  await act(async () => {
    await latestTableListProps.handleSearch();
  });
  assert.equal(latestTableListProps.loadError, undefined);
  assert.equal(
    subscriptions.filter((sub) => sub.url.startsWith('/models')).length,
    2
  );

  // Recreated models watch handles live CREATE events.
  currentPage = makePage([m2, m1], 2, 1, 2);
  await emit(findModelWatch(), [{ type: EventType.CREATE, data: m2 }]);
  await advance(1000);
  assert.deepEqual(
    latestTableListProps.dataSource.map((r: any) => r.id),
    [2, 1]
  );

  // 2. Transient failure on resume skips streams until Retry recovers active streams.
  await act(async () => {
    latestTableListProps.onExpandedRowsChange(true);
    await Promise.resolve();
    await Promise.resolve();
  });
  await act(async () => pageRef.current.cancelRequestsOnPageInactive());
  shouldFail = true;
  const instancesBeforeResume = queryModelsInstances.mock.callCount();
  const instanceWatchesBeforeResume = subscriptions.filter(
    (sub) => sub.url === '/model-instances'
  ).length;
  const modelWatchesBeforeResume = subscriptions.filter((sub) =>
    sub.url.startsWith('/models')
  ).length;
  const targetsBeforeResume = queryRouteTargets.mock.callCount();
  await act(async () => {
    await pageRef.current.resumeRequestsOnPageActive();
  });
  assert.equal(latestTableListProps.loadError, 'failed');
  assert.equal(queryModelsInstances.mock.callCount(), instancesBeforeResume);
  assert.equal(
    subscriptions.filter((sub) => sub.url === '/model-instances').length,
    instanceWatchesBeforeResume
  );
  assert.equal(
    subscriptions.filter((sub) => sub.url.startsWith('/models')).length,
    modelWatchesBeforeResume
  );
  assert.equal(queryRouteTargets.mock.callCount(), targetsBeforeResume);

  shouldFail = false;
  await act(async () => {
    await latestTableListProps.handleSearch();
  });
  assert.equal(
    queryModelsInstances.mock.callCount(),
    instancesBeforeResume + 1
  );
  assert.equal(
    subscriptions.filter((sub) => sub.url === '/model-instances').length,
    instanceWatchesBeforeResume + 1
  );
  assert.equal(
    subscriptions.filter((sub) => sub.url.startsWith('/models')).length,
    modelWatchesBeforeResume + 1
  );
  assert.ok(queryRouteTargets.mock.callCount() > targetsBeforeResume);

  currentPage = makePage([m3, m2], 3, 1, 2);
  await emit(findModelWatch(), [{ type: EventType.CREATE, data: m3 }]);
  await advance(1000);
  assert.deepEqual(
    latestTableListProps.dataSource.map((r: any) => r.id),
    [3, 2]
  );
  assert.equal(latestTableListProps.total, 3);
});

test('late instance snapshots cannot replace a newer generation or restart a hidden watch', async (t) => {
  subscriptions.length = 0;
  const pageRef = createRef<any>();
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });
  queryModelsList.mock.mockImplementation(async () => makePage([makeModel(1)]));
  const stale = Promise.withResolvers<any>();
  const hidden = Promise.withResolvers<any>();
  const fresh = [{ id: 2, model_id: 1 }];
  queryModelsInstances.mock.resetCalls();
  queryModelsInstances.mock.mockImplementationOnce(() => stale.promise, 0);
  queryModelsInstances.mock.mockImplementationOnce(
    async () => ({ items: fresh }),
    1
  );
  queryModelsInstances.mock.mockImplementationOnce(() => hidden.promise, 2);
  await act(async () =>
    root.render(createElement(Deployments, { ref: pageRef }))
  );
  const toggle = latestTableListProps.onExpandedRowsChange;
  await act(async () => {
    toggle(true);
    toggle(false);
    toggle(true);
  });
  const watches = () =>
    subscriptions.filter(({ url }) => url === '/model-instances');
  assert.deepEqual(childrenSnapshot, fresh);
  assert.equal(watches().length, 1);
  await act(async () => {
    stale.resolve({ items: [] });
  });
  assert.deepEqual(childrenSnapshot, fresh);
  assert.equal(watches().length, 1);
  await act(async () => {
    toggle(false);
    toggle(true);
    pageRef.current.cancelRequestsOnPageInactive();
    hidden.resolve({ items: [] });
  });
  assert.deepEqual(childrenSnapshot, fresh);
  assert.equal(watches().length, 1);
});

test('watch filters follow partial host and plugin edits and individual clears', async (t) => {
  subscriptions.length = 0;
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });
  queryModelsList.mock.mockImplementation(async () => makePage([]));
  await act(async () => root.render(createElement(Deployments)));
  await act(async () => {
    latestTableListProps.onFilterChange({ scaling_mode: 'autoscaling' });
    latestTableListProps.onFilterChange({ run_mode: 'pool' });
    await latestTableListProps.handleClusterChange(7);
    await latestTableListProps.onStatusChange('running');
  });
  const filters = () =>
    Object.fromEntries(
      new URL(findModelWatch().url, 'https://example.org').searchParams
    );
  const host = { cluster_id: '7', state: 'running' };
  assert.deepEqual(filters(), {
    ...host,
    scaling_mode: 'autoscaling',
    run_mode: 'pool'
  });
  await act(async () => {
    latestTableListProps.onFilterChange({ scaling_mode: undefined });
  });
  assert.deepEqual(filters(), { ...host, run_mode: 'pool' });
  await act(async () => {
    await latestTableListProps.onStatusChange(undefined);
  });
  assert.deepEqual(filters(), { cluster_id: '7', run_mode: 'pool' });
  const params = queryModelsList.mock.calls.at(-1)!.arguments[0];
  assert.equal(params.run_mode, 'pool');
  assert.equal(params.scaling_mode, undefined);
});
