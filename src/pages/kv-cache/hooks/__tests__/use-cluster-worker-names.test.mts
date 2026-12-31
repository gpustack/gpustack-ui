import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const fetchClusterList = mock.fn(async () => []);
const useQueryWorkerList = mock.fn(() => {
  throw new Error(
    'KV Cache must not call useQueryWorkerList / GET /workers?page=-1'
  );
});

mock.module('@/pages/cluster-management/services/use-query-cluster-list', {
  namedExports: {
    useQueryClusterList: () => ({
      clusterList: [
        { id: 1, name: 'prod-cluster', label: 'prod-cluster', value: 1 },
        { id: 2, name: 'dev-cluster', label: 'dev-cluster', value: 2 }
      ],
      fetchClusterList
    })
  }
});
mock.module('@/pages/resources/services/use-query-worker-list', {
  namedExports: {
    useQueryWorkerList
  }
});

const { default: useClusterWorkerNames } =
  await import('../use-cluster-worker-names.ts');

test('useClusterWorkerNames fetches only clusters and never calls fleet-wide worker list', async () => {
  fetchClusterList.mock.resetCalls();
  useQueryWorkerList.mock.resetCalls();

  let hookResult: any = null;
  const Harness = () => {
    hookResult = useClusterWorkerNames();
    return null;
  };

  const root = createRoot(document.getElementById('root')!);
  await act(async () => {
    root.render(createElement(Harness));
  });

  try {
    assert.equal(fetchClusterList.mock.callCount(), 1);
    assert.deepEqual(fetchClusterList.mock.calls[0].arguments, [{ page: -1 }]);
    assert.equal(useQueryWorkerList.mock.callCount(), 0);
    assert.deepEqual(hookResult.clusterNameMap, {
      1: 'prod-cluster',
      2: 'dev-cluster'
    });
    assert.equal('workerNameMap' in hookResult, false);
    assert.equal('workerIpMap' in hookResult, false);
  } finally {
    await act(async () => root.unmount());
  }
});
