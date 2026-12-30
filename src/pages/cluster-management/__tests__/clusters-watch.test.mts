import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { act } from 'react';
import {
  deferred,
  empty,
  EventType,
  latestTable,
  mountPage,
  queryList,
  record,
  stubModules,
  testWatchCreate,
  watchEvent
} from '../../../hooks/__tests__/helpers/list-page.mts';

let handleSelect: (action: string, row: any) => void;
const deleteCluster = mock.fn(async () => ({}));

mock.module('@/atoms/clusters', {
  namedExports: { clusterSessionAtom: null, expandKeysAtom: [] }
});
mock.module('@/plugins', { namedExports: { getGPUStackPlugin: empty } });
mock.module('@/utils/access-probes', {
  namedExports: { refreshGpuServiceClusterAccess: empty }
});
stubModules(import.meta.url, {
  '../../resources/hooks/use-grafana-link.tsx': {
    defaultExport: () => ({ goToGrafana: empty, ActionButton: empty })
  },
  '../apis/index.ts': {
    namedExports: {
      CLUSTERS_API: '/clusters',
      WORKER_POOLS_API: '/worker-pools',
      createWorkerPool: empty,
      deleteCluster,
      queryClusterItem: empty,
      queryClusterList: queryList,
      queryCredentialList: empty,
      queryWorkerPools: empty,
      setDefaultCluster: empty,
      updateCluster: empty
    }
  },
  '../cluster-modal.tsx': null,
  '../components/add-cluster.tsx': null,
  '../components/add-pool.tsx': null,
  '../components/add-worker/config.ts': {
    namedExports: { DockerStepsFromCluster: [], K8sStepsFromCluter: [] }
  },
  '../components/credentials-drawer.tsx': null,
  '../components/pool-rows.tsx': null,
  '../components/right-actions.tsx': null,
  '../components/topology/index.tsx': null,
  '../config/index.ts': {
    namedExports: { isCloudProvider: () => false, ProviderValueMap: {} }
  },
  '../hooks/use-add-worker.tsx': {
    defaultExport: () => ({ AddWorkerModal: null })
  },
  '../hooks/use-cluster-columns.tsx': {
    defaultExport: (onSelect: typeof handleSelect) => {
      handleSelect = onSelect;
      return [];
    }
  },
  '../hooks/use-create-cluster.tsx': {
    defaultExport: () => ({ clusterModalStatus: {} })
  },
  '../utils/credentials.ts': { namedExports: { toCredentialOption: empty } }
});

const { default: Clusters } = await import('../clusters.tsx');

// List rows carry `load`; watch rows never do.
const listRow = (id: number, overrides: object = {}) =>
  record(id, {
    workers: 1,
    ready_workers: 1,
    gpus: 2,
    models: 1,
    load: { gpu_utilization: id * 10 },
    ...overrides
  });
const watchRow = (id: number, overrides: object = {}) =>
  listRow(id, { load: null, ...overrides });

testWatchCreate('Clusters', Clusters);

for (const [name, type] of [
  ['a replay', EventType.CREATE],
  ['an UPDATE', EventType.UPDATE]
] as const) {
  test(`Clusters: ${name} keeps utilization and takes the counts of the event`, async (t) => {
    const h = await mountPage(t, Clusters, {
      records: [listRow(1), listRow(2)]
    });
    const counts = { workers: 5, ready_workers: 4, gpus: 16, models: 0 };
    const { load: _load, ...withoutLoad } = watchRow(1, counts);
    await h.emit(
      watchEvent(type, watchRow(2, counts)),
      watchEvent(type, withoutLoad)
    );
    assert.deepEqual(h.rows, [listRow(2, counts), listRow(1, counts)]);
    await h.advance(3000);
    assert.equal(h.requests, 1);
  });
}

test('Clusters: sorting by load does not refetch on every watch event', async (t) => {
  const h = await mountPage(t, Clusters, { records: [listRow(1), listRow(2)] });
  await act(async () =>
    latestTable().onTableSort({
      columnKey: 'load.gpu_utilization',
      order: 'descend'
    })
  );
  const before = h.requests;
  assert.equal(
    queryList.mock.calls.at(-1)!.arguments[0].sort_by,
    '-load.gpu_utilization'
  );
  for (let i = 0; i < 3; i += 1) {
    await h.emit(
      watchEvent(EventType.CREATE, watchRow(2)),
      watchEvent(EventType.UPDATE, watchRow(1, { ready_workers: i }))
    );
    await h.advance(3000);
  }
  assert.equal(h.requests, before);
});

test('Clusters: a changed GPU count refetches a page sorted by it', async (t) => {
  const h = await mountPage(t, Clusters, { records: [listRow(1), listRow(2)] });
  await act(async () =>
    latestTable().onTableSort({ columnKey: 'gpus', order: 'descend' })
  );
  const before = h.requests;
  await h.emit(watchEvent(EventType.UPDATE, watchRow(1)));
  await h.advance(3000);
  assert.equal(h.requests, before);
  await h.emit(watchEvent(EventType.UPDATE, watchRow(1, { gpus: 16 })));
  await h.advance(1000);
  assert.equal(h.requests, before + 1);
});

test('Clusters: an event received during a request keeps the load of the response', async (t) => {
  const h = await mountPage(t, Clusters, { records: [listRow(1), listRow(2)] });
  const slow = deferred();
  h.respond(() => slow.promise);
  // An unknown record starts the background request.
  await h.emit(watchEvent(EventType.CREATE, watchRow(3)));
  await h.advance(1000);
  await h.emit(watchEvent(EventType.UPDATE, watchRow(2, { ready_workers: 0 })));
  h.setRecords([listRow(2, { load: { gpu_utilization: 99 } }), listRow(3)]);
  slow.resolve(h.page({}));
  await h.advance(0);
  assert.deepEqual(h.rows, [
    listRow(3),
    listRow(2, { ready_workers: 0, load: { gpu_utilization: 99 } })
  ]);
});

test('Clusters: a deleted cluster leaves the page without a DELETE event', async (t) => {
  const h = await mountPage(t, Clusters, {
    records: [listRow(1), listRow(2), listRow(3)]
  });
  handleSelect('delete', h.rows[0]);
  h.setRecords([listRow(1), listRow(2)]);
  await h.confirmDelete();
  assert.equal(deleteCluster.mock.callCount(), 1);
  await h.advance(1000);
  assert.deepEqual(h.ids, [2, 1]);
  assert.equal(h.total, 2);
  assert.equal(h.requests, 2);
});
