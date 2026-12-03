import { JSDOM } from 'jsdom';
import debounce from 'lodash/debounce';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const noOp = () => {};
let table: any;
let modelStream: any;
let rows = [
  { id: 7, replicas: 1 },
  { id: 8, replicas: 1 }
];
let lastPage = 2;
const removedSelections: number[] = [];
const queryModelsList = mock.fn(async ({ page }: { page: number }) => ({
  items: page === lastPage ? rows : [],
  pagination: { total: lastPage === 2 ? 11 : rows.length, totalPage: lastPage }
}));
const useLatestCallback = (callback: (...args: any[]) => any) => {
  const latest = useRef(callback);
  latest.current = callback;
  const [invoke] = useState(
    () =>
      (...args: any[]) =>
        latest.current(...args)
  );
  return invoke;
};
mock.module('ahooks', {
  namedExports: {
    useMemoizedFn: useLatestCallback,
    useDebounceFn: (callback: (...args: any[]) => any, options: any) => {
      const invoke = useLatestCallback(callback);
      const [run] = useState(() => debounce(invoke, options.wait, options));
      useEffect(() => () => run.cancel(), [run]);
      return { run, cancel: run.cancel };
    }
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    TableProvider: ({ children }: any) => children,
    useTableMultiSort: () => ({ sortOrder: [] }),
    useWatchList: () => ({
      watchDataList: [],
      resumeRequestsOnPageActive: noOp,
      cancelRequestsOnPageInactive: noOp
    }),
    useChunkRequest: () => ({
      createAxiosToken: () => ({ cancel: noOp }),
      setChunkRequest: (options: any) => {
        if (options.url.startsWith('/models?')) modelStream = options;
        return { current: { cancel: noOp } };
      }
    }),
    useUpdateChunkedList: ({ dataList }: any) => ({
      cacheDataListRef: { current: dataList },
      updateChunkedList: noOp
    })
  }
});
mock.module(
  new URL('../../../hooks/use-pagination-status.ts', import.meta.url).href,
  {
    namedExports: {
      usePaginationStatus: () => ({
        pagination: { page: 2 },
        setPagination: noOp
      })
    }
  }
);
mock.module(new URL('../../model-routes/apis/index.ts', import.meta.url).href, {
  namedExports: { MODEL_ROUTE_TARGETS: '/model-route-targets' }
});
mock.module(new URL('../apis/index.ts', import.meta.url).href, {
  namedExports: {
    MODELS_API: '/models',
    MODEL_INSTANCE_API: '/model-instances',
    queryModelsInstances: async () => ({ items: [] }),
    queryModelsList
  }
});
mock.module(new URL('../components/table-list.tsx', import.meta.url).href, {
  defaultExport: (props: any) => {
    table = props;
    useEffect(() => {
      removedSelections.push(...(props.deselectIds || []));
    }, [props.deselectIds]);
    return null;
  }
});

const { WatchEventType } = await import('../../../config/index.ts');
const { default: Deployments } = await import('../deployments.tsx');

test('model watch keeps pending deletes, removes them on confirmation and resyncs empty replays', async () => {
  const root = createRoot(dom.window.document.getElementById('root')!);
  let body = '';
  const emit = (type: number, data: Record<string, unknown>) => {
    body += `${JSON.stringify({ type, data })}\n`;
    modelStream.handler(body);
  };
  try {
    await act(async () => root.render(createElement(Deployments)));
    await act(async () => new Promise((resolve) => setTimeout(resolve, 1100)));
    assert.deepEqual(
      table.dataSource.map((row: any) => row.id),
      [7, 8]
    );
    assert.equal(modelStream.contentType, 'text');

    await act(async () =>
      emit(WatchEventType.UPDATE, {
        id: 7,
        replicas: 0,
        deleted_at: '2026-12-03T10:00:00Z'
      })
    );
    assert.ok(table.dataSource[0].deleted_at);
    await act(async () =>
      emit(WatchEventType.UPDATE, {
        id: 42,
        deleted_at: '2026-12-03T10:01:00Z'
      })
    );
    assert.deepEqual(removedSelections, [7, 42]);

    rows = [{ id: 2, replicas: 1 }];
    lastPage = 1;
    await act(async () => {
      emit(WatchEventType.DELETE, { id: 7 });
      emit(WatchEventType.UPDATE, { id: 8, replicas: 2 });
      emit(WatchEventType.DELETE, { id: 8 });
    });
    assert.deepEqual(table.dataSource, []);
    assert.deepEqual(removedSelections, [7, 42, 7, 8]);
    await act(async () => new Promise((resolve) => setTimeout(resolve, 250)));
    assert.deepEqual(
      queryModelsList.mock.calls
        .slice(-2)
        .map((call) => call.arguments[0].page),
      [2, 1]
    );
    assert.deepEqual(
      table.dataSource.map((row: any) => row.id),
      [2]
    );

    // The connection missed the deletion while down. A heartbeat is the only
    // response on reconnect because there are now no deployments to replay.
    rows = [];
    modelStream.beforeReconnect();
    await act(async () => modelStream.handler('\n'));
    await act(async () => new Promise((resolve) => setTimeout(resolve, 250)));
    assert.deepEqual(table.dataSource, []);
  } finally {
    await act(async () => root.unmount());
  }
});

test('a newly opened subscription reconciles its first heartbeat and clears an old name filter', async () => {
  rows = [{ id: 13, replicas: 0 }];
  lastPage = 2;
  const root = createRoot(dom.window.document.getElementById('root')!);
  const settle = async (milliseconds: number) => {
    await act(
      async () => new Promise((resolve) => setTimeout(resolve, milliseconds))
    );
  };
  try {
    await act(async () => root.render(createElement(Deployments)));
    await settle(1100);
    assert.equal(table.dataSource[0].id, 13);
    rows = [];
    await act(async () => modelStream.handler('\n'));
    await settle(250);
    assert.deepEqual(table.dataSource, []);

    await act(async () =>
      table.handleNameChange({ target: { value: 'old-filter' } })
    );
    await settle(400);
    assert.match(modelStream.url, /search=old-filter/);

    await act(async () => table.handleNameChange({ target: { value: '' } }));
    await settle(400);
    assert.doesNotMatch(modelStream.url, /search=/);
  } finally {
    await act(async () => root.unmount());
  }
});
