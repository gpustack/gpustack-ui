import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, beforeEach, mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

const empty = () => null;
const activeStreams = new Map<string, { cancel: ReturnType<typeof mock.fn> }>();
const startedStreams: string[] = [];
const queryRouteTargetsMock = mock.fn(async () => ({
  items: [{ id: 10, model_id: 1, route_name: 'demo-route' }]
}));
const queryModelsListMock = mock.fn(async () => ({
  items: [{ id: 1, name: 'demo-autoscaling', replicas: 1 }],
  pagination: { total: 1, totalPage: 1 }
}));
const queryModelsInstancesMock = mock.fn(async () => ({
  items: [{ id: 19, model_id: 1, name: 'demo-autoscaling-e895q' }]
}));

let latestTableProps: any;

mock.module('@umijs/max', {
  namedExports: { useAccess: () => ({ canSeeOrgAdmin: false }) }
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

mock.module('@gpustack/core-ui', {
  namedExports: {
    TableProvider: ({ children }: any) => children,
    useChunkRequest: () => ({
      setChunkRequest: ({ url }: { url: string }) => {
        startedStreams.push(url);
        const cancel = mock.fn(() => {
          activeStreams.delete(url);
        });
        activeStreams.set(url, { cancel });
        return { current: { cancel } };
      },
      createAxiosToken: () => ({ token: {}, cancel: empty })
    }),
    useTableMultiSort: () => ({
      sortOrder: [],
      handleMultiSortChange: () => []
    }),
    useUpdateChunkedList: ({ setDataList }: any) => ({
      updateChunkedList: empty,
      cacheDataListRef: { current: [] },
      setDataList
    })
  }
});

const moduleMock = (path: string, exports: any) =>
  mock.module(new URL(path, import.meta.url).href, exports);

moduleMock('../../../config/settings.ts', {
  namedExports: { PaginationKey: { Deployments: 'deployments' } }
});
moduleMock('../../../hooks/use-pagination-status.ts', {
  namedExports: {
    usePaginationStatus: () => ({ pagination: {}, setPagination: empty })
  }
});
moduleMock('../../../plugins/deployments.ts', {
  namedExports: { opensWithoutReplicas: () => false }
});
moduleMock('../../model-routes/apis/index.ts', {
  namedExports: {
    queryRouteTargets: queryRouteTargetsMock
  }
});
moduleMock('../apis/index.ts', {
  namedExports: {
    MODELS_API: '/models',
    MODEL_INSTANCE_API: '/model-instances',
    queryModelsInstances: queryModelsInstancesMock,
    queryModelsList: queryModelsListMock
  }
});
moduleMock('../config/deploments-context.ts', {
  namedExports: {
    useDeploymentsContext: () => ({
      deploymentResourcesStatus: 'ready',
      refreshDeploymentResources: empty
    })
  }
});
moduleMock('../components/table-list.tsx', {
  defaultExport: (props: any) => {
    latestTableProps = props;
    return null;
  }
});

const { default: Deployments } = await import('../deployments.tsx');

const dom = new JSDOM('<!doctype html><html><body></body></html>');
const prevWindow = globalThis.window;
const prevDocument = globalThis.document;
const prevSelf = (globalThis as any).IS_REACT_ACT_ENVIRONMENT;

Object.defineProperty(globalThis, 'window', {
  value: dom.window,
  configurable: true
});
Object.defineProperty(globalThis, 'document', {
  value: dom.window.document,
  configurable: true
});
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

after(() => {
  Object.defineProperty(globalThis, 'window', {
    value: prevWindow,
    configurable: true
  });
  Object.defineProperty(globalThis, 'document', {
    value: prevDocument,
    configurable: true
  });
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = prevSelf;
});

beforeEach(() => {
  activeStreams.clear();
  startedStreams.length = 0;
  latestTableProps = undefined;
  queryRouteTargetsMock.mock.resetCalls();
  queryModelsListMock.mock.resetCalls();
  queryModelsInstancesMock.mock.resetCalls();
});

test('deployments keeps watch streams within HTTP/1.1 budget and streams instances only while rows are expanded', async () => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  try {
    await act(async () => {
      root.render(createElement(Deployments));
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 1100));
    });

    // Route targets are fetched once rather than holding a 3rd watch stream.
    assert.equal(queryRouteTargetsMock.mock.callCount(), 1);
    assert.deepEqual(latestTableProps.targetList, [
      { id: 10, model_id: 1, route_name: 'demo-route' }
    ]);

    // With no rows expanded, only the models watch stream is open (1 stream).
    assert.deepEqual([...activeStreams.keys()], ['/models?']);
    assert.equal(queryModelsInstancesMock.mock.callCount(), 0);

    // Expanding a row seeds instances and opens the instances watch (2 streams).
    await act(async () => {
      latestTableProps.onExpandedRowsChange(true);
      await Promise.resolve();
      await Promise.resolve();
    });
    assert.equal(queryModelsInstancesMock.mock.callCount(), 1);
    assert.deepEqual([...activeStreams.keys()].sort(), [
      '/model-instances',
      '/models?'
    ]);

    // Collapsing all rows closes the instances watch, dropping back to 1 stream.
    await act(async () => {
      latestTableProps.onExpandedRowsChange(false);
    });
    assert.deepEqual([...activeStreams.keys()], ['/models?']);
  } finally {
    await act(async () => {
      root.unmount();
    });
    container.remove();
  }
});
