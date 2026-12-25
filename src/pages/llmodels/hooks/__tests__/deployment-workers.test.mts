import { atom, getDefaultStore, useAtom, useAtomValue, useStore } from 'jotai';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { ModelInstanceListItem } from '../../config/types';

const { DeploymentsContext } =
  await import('../../config/deploments-context.ts');
const {
  createWorkerLookup,
  useInstanceWorkers,
  usePrimaryWorkerName,
  workerIdentity
} = await import('../use-instance-workers.ts');

const dom = new JSDOM('<div id="root"></div>');
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  IS_REACT_ACT_ENVIRONMENT: true
});
const workerSignals: (AbortSignal | undefined)[] = [];
const workers = mock.fn(async ({ cluster_id }: any, options?: any) => {
  workerSignals.push(options?.signal);
  return {
    items: [
      {
        name: 'w' + cluster_id,
        state: 'ready',
        labels: { zone: 'z' + cluster_id }
      }
    ]
  };
});
const device = (id: number, vendor: string) => ({
  items: [{ worker_name: 'w' + id, name: 'gpu', id: 'gpu-0', index: 0, vendor }]
});
let releaseFirst!: (result: ReturnType<typeof device>) => void;
const gpuSignals: (AbortSignal | undefined)[] = [];
const gpus = mock.fn(async ({ cluster_id }: any, options?: any) => {
  gpuSignals.push(options?.signal);
  return cluster_id === 1
    ? new Promise<ReturnType<typeof device>>((resolve) => {
        releaseFirst = resolve;
      })
    : device(cluster_id, 'NVIDIA');
});

const mockModule = (path: string, namedExports: object) =>
  mock.module(new URL(path, import.meta.url).href, { namedExports });
mock.module('jotai', {
  namedExports: { atom, useAtom, useAtomValue, useStore }
});
const clusterListAtom = atom<any[]>([]);
mockModule('../../../../atoms/models.ts', { clusterListAtom });
const clusters = async () => ({
  items: [{ id: 1, name: 'cluster', workers: 1000, ready_workers: 0 }]
});
mockModule('../../../cluster-management/apis/index.ts', {
  queryClusterList: clusters
});
mockModule('../../../resources/apis/index.ts', { queryWorkersList: workers });
mockModule('../../../resources/config/index.ts', {
  WorkerStatusMap: { ready: 'ready' },
  WorkerStatusMapValue: {}
});
const evaluate = mock.fn(async () => ({ results: [{ compatible: true }] }));
mockModule('../../apis/index.ts', {
  queryGPUList: gpus,
  evaluationsModelSpec: evaluate
});

const { default: useFormInitialValues, useGenerateGPUOptions } =
  await import('../use-form-initial-values.ts');

mock.module('@gpustack/core-ui', {
  namedExports: { createAxiosToken: () => ({ cancel: () => {} }) }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
const { useCheckCompatibility } = await import('../index.ts');

after(() => dom.window.close());

test('visible placements share only missing workers and discard stale results', async () => {
  let resolvePeer!: (worker: any) => void;
  const query = mock.fn(
    (id: number) =>
      new Promise<any>((resolve) => {
        resolvePeer = resolve;
      })
  );
  const lookupWorker = createWorkerLookup(query);
  const primary = {
    worker_id: 1,
    worker_name: 'primary',
    worker_ip: '10.0.0.1'
  };
  const peer = { worker_id: 2, worker_name: 'peer', worker_ip: '10.0.0.2' };
  const Row = ({ placement }: any) => {
    const workers = useInstanceWorkers({
      ...primary,
      distributed_servers: {
        subordinate_workers: [placement],
        workloads: [1, 2, undefined, null, 0, -1, 'bad'].map((worker_id) => ({
          worker_id
        }))
      }
    } as ModelInstanceListItem);
    return createElement('span', null, workerIdentity(placement, workers).name);
  };
  const root = createRoot(document.getElementById('root')!);
  const render = (placement: any) =>
    act(async () =>
      root.render(
        createElement(
          DeploymentsContext.Provider,
          {
            value: {
              clusterList: [],
              lookupWorker,
              generateFormValues: () => ({})
            }
          },
          createElement(Row, { placement }),
          createElement(Row, { placement })
        )
      )
    );
  try {
    await render(peer);
    assert.equal(query.mock.callCount(), 0);
    await render({ worker_id: 2 });
    assert.equal(query.mock.callCount(), 1);
    assert.equal(query.mock.calls[0].arguments[0], 2);
    assert.equal(document.querySelector('span')?.textContent, 'Worker 2');
    await render(peer);
    await act(async () =>
      resolvePeer({ id: 2, name: 'lookup', ip: peer.worker_ip })
    );
    assert.equal(document.querySelector('span')?.textContent, 'peer');
    await render({ worker_id: 2 });
    assert.equal(document.querySelector('span')?.textContent, 'lookup');
    assert.equal(query.mock.callCount(), 1);
  } finally {
    await act(async () => root.unmount());
  }
});

test('an unavailable worker leaves its ID visible and retries transient errors but caches 404s', async () => {
  const fetchWorker = mock.fn(async (id: number) => ({
    id,
    name: 'available',
    ip: '10.0.0.8'
  }));
  fetchWorker.mock.mockImplementationOnce(async () => {
    throw new Error('Unavailable');
  });
  const lookup = createWorkerLookup(fetchWorker);
  assert.equal(await lookup(8), undefined);
  assert.equal(workerIdentity({ worker_id: 8 }, []).name, 'Worker 8');
  assert.equal((await lookup(8))?.name, 'available');

  fetchWorker.mock.mockImplementationOnce(async () => {
    throw { response: { status: 404 } };
  });
  assert.equal(await lookup(9), undefined);
  assert.equal(await lookup(9), undefined);
  assert.equal(fetchWorker.mock.callCount(), 3);
});

test('cluster counts need no worker inventory and late responses cannot change PD vendors or scheduling options', async () => {
  let initial!: ReturnType<typeof useFormInitialValues>;
  let inventory!: ReturnType<typeof useGenerateGPUOptions>;
  const Harness = () => {
    initial = useFormInitialValues();
    inventory = useGenerateGPUOptions();
    return null;
  };
  const root = createRoot(document.getElementById('root')!);
  try {
    await act(async () => root.render(createElement(Harness)));
    const initialEmptyList = initial.clusterList;
    await act(async () => root.render(createElement(Harness)));
    assert.equal(initial.clusterList, initialEmptyList);
    await act(async () => {
      await initial.getClusterList();
      await inventory.getGPUOptionList();
    });
    assert.equal(initial.clusterList[0].workers, 1000);
    assert.equal(initial.clusterList[0].ready_workers, 0);
    assert.equal(workers.mock.callCount(), 0);
    assert.equal(gpus.mock.callCount(), 0);
    let first!: ReturnType<typeof inventory.getGPUOptionList>;
    await act(async () => {
      first = inventory.getGPUOptionList({ clusterId: 1 });
      await inventory.getGPUOptionList({ clusterId: 2 });
    });
    assert.equal(workerSignals[0]?.aborted, true);
    assert.equal(gpuSignals[0]?.aborted, true);
    assert.equal(workerSignals[1]?.aborted, false);
    assert.equal(gpuSignals[1]?.aborted, false);
    await act(async () => {
      releaseFirst(device(1, 'Ascend'));
      assert.deepEqual(await first, []);
    });
    assert.deepEqual(
      workers.mock.calls.map((call) => call.arguments[0].cluster_id),
      [1, 2]
    );
    assert.deepEqual(inventory.vendorsByCluster, { 2: ['nvidia'] });
    assert.equal(inventory.gpuOptions[0].value, 'w2');
    assert.equal(inventory.gpuOptions[0].disabled, false);
    assert.equal(inventory.workerLabelOptions[0].children?.[0].value, 'z2');
    await act(async () => {
      await inventory.getGPUOptionList();
    });
    assert.deepEqual(inventory.vendorsByCluster, {});
    assert.deepEqual(inventory.gpuOptions, []);
    assert.equal(workers.mock.callCount(), 2);
  } finally {
    await act(async () => root.unmount());
  }
});

test('only a confirmed zero count rules out a selected cluster before evaluation', async () => {
  const root = createRoot(document.getElementById('root')!);
  const store = getDefaultStore();
  let compatibility!: ReturnType<typeof useCheckCompatibility>;
  const Harness = () => {
    compatibility = useCheckCompatibility();
    return null;
  };
  const run = async (id?: number) =>
    act(async () => {
      await compatibility.handleEvaluate({ cluster_id: id });
    });
  try {
    store.set(clusterListAtom, [
      { value: 1, workers: 0 },
      { value: 2, workers: 1000, ready_workers: 0 }
    ]);
    await act(async () => root.render(createElement(Harness)));
    await run();
    assert.equal(
      compatibility.warningStatus.message,
      'noresult.resources.cluster'
    );
    await run(1);
    assert.equal(
      compatibility.warningStatus.message,
      'noresult.resources.worker'
    );
    assert.equal(evaluate.mock.callCount(), 0);
    await run(2);
    assert.equal(evaluate.mock.callCount(), 1);
    await run(3);
    assert.equal(evaluate.mock.callCount(), 2);
  } finally {
    await act(async () => root.unmount());
  }
});

test('a row only fetches a missing primary name and reordering tooltip placements keeps resolved labels', async () => {
  const query = mock.fn(async (id: number) => ({
    id,
    name: 'node-' + id,
    ip: '10.0.0.' + id
  }));
  const lookupWorker = createWorkerLookup(query);
  const calls = () => query.mock.calls.map(({ arguments: [id] }) => id);
  const commits: string[] = [];
  const Cell = ({ record }: any) =>
    createElement('span', null, usePrimaryWorkerName(record));
  const Tooltip = ({ record }: any) => {
    const workers = useInstanceWorkers(record);
    const names = workers.map(({ name }) => name).join(',');
    commits.push(names);
    return createElement('aside', null, names);
  };
  const root = createRoot(document.getElementById('root')!);
  const render = async (name: string | null, open = false, reverse = false) => {
    const peers = [{ worker_id: 10 }, { worker_id: 2 }];
    const workloads = [{ worker_id: 10 }, { worker_id: 3 }, { worker_id: 2 }];
    const record = {
      worker_id: 1,
      worker_name: name,
      distributed_servers: {
        subordinate_workers: reverse ? peers.reverse() : peers,
        workloads: reverse ? workloads.reverse() : workloads
      }
    };
    await act(async () =>
      root.render(
        createElement(
          DeploymentsContext.Provider,
          {
            value: {
              clusterList: [],
              lookupWorker,
              generateFormValues: () => ({})
            }
          },
          createElement(Cell, { record }),
          open ? createElement(Tooltip, { record }) : null
        )
      )
    );
  };
  try {
    await render('known');
    assert.equal(document.querySelector('span')?.textContent, 'known');
    assert.deepEqual(calls(), []);
    await render(null);
    assert.equal(document.querySelector('span')?.textContent, 'node-1');
    assert.deepEqual(calls(), [1]);
    await render(null, true);
    assert.deepEqual(calls(), [1, 2, 3, 10]);
    const resolved = 'node-1,node-2,node-3,node-10';
    assert.equal(document.querySelector('aside')?.textContent, resolved);
    commits.length = 0;
    await render(null, true, true);
    assert.ok(commits.length > 0);
    assert.ok(commits.every((names) => names === resolved));
    assert.deepEqual(calls(), [1, 2, 3, 10]);

    let releaseNew!: (worker: any) => void;
    query.mock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          releaseNew = resolve;
        })
    );
    commits.length = 0;
    const expandedRecord = {
      worker_id: 1,
      worker_name: null,
      distributed_servers: {
        subordinate_workers: [
          { worker_id: 10 },
          { worker_id: 2 },
          { worker_id: 11 }
        ],
        workloads: [{ worker_id: 3 }]
      }
    };
    await act(async () =>
      root.render(
        createElement(
          DeploymentsContext.Provider,
          {
            value: {
              clusterList: [],
              lookupWorker,
              generateFormValues: () => ({})
            }
          },
          createElement(Cell, { record: expandedRecord }),
          createElement(Tooltip, { record: expandedRecord })
        )
      )
    );
    assert.equal(document.querySelector('aside')?.textContent, resolved);
    assert.ok(commits.every((names) => names === resolved));
    await act(async () =>
      releaseNew({ id: 11, name: 'node-11', ip: '10.0.0.11' })
    );
    assert.equal(
      document.querySelector('aside')?.textContent,
      'node-1,node-2,node-3,node-10,node-11'
    );
  } finally {
    await act(async () => root.unmount());
  }
});
