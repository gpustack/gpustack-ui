// Mounts a real list page on a mocked network. Importing this module mocks the
// packages every list page shares; each test file mocks its page's own modules
// before importing the page.
import { JSDOM } from 'jsdom';
import _ from 'lodash';
import assert from 'node:assert/strict';
import { after, mock, test, type TestContext } from 'node:test';
import {
  act,
  createElement,
  forwardRef,
  useEffect,
  useImperativeHandle,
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

export const EventType = { CREATE: 1, UPDATE: 2, DELETE: 3 };
export const empty = () => null;
export const PER_PAGE = 2;

type Subscription = {
  url: string;
  handler: (events: any) => void;
  contentType?: string;
  beforeReconnect?: () => void;
  response?: string;
  cancel: ReturnType<typeof mock.fn>;
};
export const subscriptions: Subscription[] = [];
let tableProps: any;
let deleteDialog: any;

/** Stands in for the page's table: records what the page asks it to render. */
export const CapturedTable = (props: any) => {
  tableProps = props;
  return null;
};
export const latestTable = () => tableProps;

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

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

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
// Atom modules are mocked with plain values, so an atom is its own state.
mock.module('jotai', {
  namedExports: {
    useAtom: (value: any) => [value, empty],
    useSetAtom: () => empty
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useAccess: () => ({ canSeeOrgAdmin: true }),
    useIntl: () => ({ formatMessage: ({ id }: any) => id }),
    useNavigate: () => empty,
    useSearchParams: () => [new URLSearchParams(), empty]
  }
});
mock.module('@ant-design/icons', { namedExports: { PlusOutlined: empty } });
mock.module('antd', {
  namedExports: {
    Button: empty,
    Modal: { useModal: () => [null, null] },
    Space: empty,
    message: { error: empty, success: empty }
  }
});
const children = ({ children }: any) => createElement('div', null, children);
mock.module('@gpustack/core-ui', {
  namedExports: {
    DeleteModal: forwardRef((_props, ref) => {
      useImperativeHandle(ref, () => ({
        show: (options: any) => {
          deleteDialog = options;
        }
      }));
      return null;
    }),
    DropdownButtons: empty,
    FilterBar: empty,
    IconFont: empty,
    NoResult: empty,
    Table: CapturedTable,
    TableProvider: children,
    createAxiosToken: () => ({ token: {}, cancel: empty }),
    useChunkRequest: () => {
      const current = useRef<any>(null);
      return {
        createAxiosToken: () => ({ token: {}, cancel: empty }),
        setChunkRequest: (config: any) => {
          const subscription = { ...config, cancel: mock.fn() };
          current.current = subscription;
          subscriptions.push(subscription);
          return { current: subscription };
        }
      };
    },
    useExpandedRowKeys: () => ({ expandedRowKeys: [] }),
    usePageVisibility: empty,
    useTableMultiSort: () => ({
      sortOrder: [],
      handleMultiSortChange: (order: any) =>
        [order]
          .flat()
          .map((item) =>
            item.order === 'descend' ? `-${item.columnKey}` : item.columnKey
          )
    }),
    useTableRowSelection: () => ({
      selectedRowKeys: [],
      removeSelectedKeys: empty
    }),
    useUpdateChunkedList,
    useWatchList: () => ({
      watchDataList: [],
      cancelRequestsOnPageInactive: empty,
      resumeRequestsOnPageActive: empty
    })
  }
});
mock.module('@/config', {
  namedExports: {
    PageAction: { CREATE: 'create', EDIT: 'edit' },
    WatchEventType: EventType
  }
});
mock.module('@/config/settings', {
  namedExports: { PaginationKey: {}, TABLE_SORT_DIRECTIONS: [] }
});
mock.module('@/utils', { namedExports: { handleBatchRequest: empty } });
mock.module('@/hooks/use-pagination-status', {
  namedExports: {
    usePaginationStatus: () => ({
      pagination: { perPage: PER_PAGE },
      setPagination: empty
    })
  }
});
mock.module('@/pages/_components/page-box', { defaultExport: children });

/** Mocks modules relative to the test file, by default as an empty component. */
export const stubModules = (
  base: string,
  modules: Record<string, object | null>
) => {
  for (const [path, exports] of Object.entries(modules)) {
    mock.module(new URL(path, base).href, exports ?? { defaultExport: empty });
  }
};

export const record = (id: number, overrides: object = {}) => ({
  id,
  name: `record-${id}`,
  created_at: `2026-12-28T00:00:${String(id).padStart(2, '0')}Z`,
  ...overrides
});
export const watchEvent = (type: number, data: any, extra: object = {}) => ({
  type,
  data,
  collection: [data],
  ids: type === EventType.DELETE ? [data.id] : [],
  ...extra
});
export const httpError = (status: number) =>
  Object.assign(new Error(`HTTP ${status}`), { response: { status } });
export function deferred<T = any>() {
  let resolve!: (value: T) => void;
  let reject!: (error: any) => void;
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

// The list endpoint: newest first, paginated, so rows and total always agree.
let records: any[] = [];
const page = (params: any) => {
  const { page = 1, perPage = PER_PAGE } = params;
  const sorted = _.orderBy(records, 'id', 'desc');
  return {
    items: sorted.slice((page - 1) * perPage, page * perPage),
    pagination: {
      page,
      perPage,
      total: sorted.length,
      totalPage: Math.ceil(sorted.length / perPage)
    }
  };
};
let respond: (params: any) => any = page;
export const queryList = mock.fn(async (params: any) => respond(params));

export async function mountPage(
  t: TestContext,
  Page: any,
  options: {
    records: any[];
    respond?: (params: any) => any;
    watchDelay?: number;
    ref?: any;
  }
) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() });
  subscriptions.length = 0;
  queryList.mock.resetCalls();
  records = options.records;
  respond = options.respond ?? page;

  const root = createRoot(document.getElementById('root')!);
  let disposed = false;
  const dispose = async () => {
    if (disposed) return;
    disposed = true;
    await act(async () => root.unmount());
  };
  t.after(dispose);
  const advance = async (milliseconds: number) => {
    await act(async () => t.mock.timers.tick(milliseconds));
  };
  await act(async () => root.render(createElement(Page, { ref: options.ref })));
  await advance(200);
  await advance(options.watchDelay ?? 200);

  return {
    advance,
    dispose,
    page,
    get rows() {
      return tableProps.dataSource as any[];
    },
    get ids() {
      return tableProps.dataSource.map((item: any) => item.id);
    },
    get total() {
      return tableProps.pagination?.total ?? tableProps.total;
    },
    get requests() {
      return queryList.mock.callCount();
    },
    setRecords(next: any[]) {
      records = next;
    },
    respond(next: ((params: any) => any) | null) {
      respond = next ?? page;
    },
    async confirmDelete() {
      await act(async () => deleteDialog.onOk());
    },
    /** Drops the list watch, then resumes it with these replayed events. */
    async reconnect(...events: any[]) {
      const subscription = subscriptions.findLast((item) =>
        item.url.includes('?')
      )!;
      subscription.beforeReconnect?.();
      subscription.response = '';
      await this.emit(...events);
    },
    async emit(...events: any[]) {
      // Only the list watch has a query string.
      const subscription = subscriptions.findLast((item) =>
        item.url.includes('?')
      )!;
      await act(async () => {
        if (subscription.contentType === 'text') {
          subscription.response =
            (subscription.response || '') +
            events
              .map((event) =>
                JSON.stringify(_.omit(event, ['collection', 'ids']))
              )
              .join('\n\n') +
            '\n\n';
          subscription.handler(subscription.response);
        } else {
          subscription.handler(events);
        }
      });
    }
  };
}

/** The watch CREATE behavior every list page shares. */
export function testWatchCreate(
  name: string,
  Page: any,
  options: { watchDelay?: number } = {}
) {
  test(`${name}: a record created elsewhere appears on the current page`, async (t) => {
    const h = await mountPage(t, Page, {
      ...options,
      records: [1, 2, 3].map((id) => record(id))
    });
    assert.deepEqual(h.ids, [3, 2]);
    assert.equal(h.total, 3);

    h.setRecords([1, 2, 3, 4].map((id) => record(id)));
    await h.emit(watchEvent(EventType.CREATE, record(4)));
    assert.deepEqual(h.ids, [3, 2]);
    await h.advance(1000);
    assert.deepEqual(h.ids, [4, 3]);
    assert.equal(h.total, 4);
    assert.equal(h.requests, 2);
  });

  test(`${name}: a replay adds no duplicates and no off-page rows`, async (t) => {
    const records = [1, 2, 3, 4, 5].map((id) => record(id));
    const h = await mountPage(t, Page, { ...options, records });
    await h.emit(...records.map((item) => watchEvent(EventType.CREATE, item)));
    for (const wait of [0, 200, 800, 3000]) {
      await h.advance(wait);
      assert.deepEqual(h.ids, [5, 4]);
      assert.equal(h.total, 5);
    }
    assert.equal(h.requests, 2);
  });
}
