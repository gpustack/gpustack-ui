import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import type { TimeScope } from '../config/types';

const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' });
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
mock.method(globalThis, 'setInterval', () => 0 as any);
mock.method(globalThis, 'clearInterval', () => {});

let tenant = 'scope-a';
mock.module(
  new URL(
    '../../../../llmodels/detail/hooks/use-monitoring-data.ts',
    import.meta.url
  ).href,
  { namedExports: { tenantKey: () => tenant } }
);

const clusters: Record<number, any> = {
  1: {
    id: 1,
    name: 'cluster-1',
    owner_principal_id: 10,
    gpus: 8,
    workers: 2,
    ready_workers: 2
  },
  2: {
    id: 2,
    name: 'cluster-2',
    owner_principal_id: 10,
    gpus: 4,
    workers: 1,
    ready_workers: 1
  }
};

let detailError: any = null;
let deferDetail = false;
let deferMetrics = false;
const pendingDetails: {
  clusterId: number;
  resolve: (value: any) => void;
  reject: (err: any) => void;
  signal: AbortSignal;
}[] = [];
const pendingMetrics: {
  clusterId: number;
  scope: TimeScope;
  resolve: (value: any) => void;
  signal: AbortSignal;
}[] = [];

const metricsResponse = (clusterId: number, scope: TimeScope) => ({
  cluster_id: clusterId,
  source: 'hardware' as const,
  available: true,
  reason: null,
  start: scope.start ?? 1000,
  end: scope.end ?? (scope.window === '6h' ? 22600 : 4600),
  step: scope.window === '6h' ? 90 : 15,
  last_refreshed_at: 4600,
  history_scope: 'owner_qualified_cluster_resources',
  worker_count: 1,
  ready_worker_count: 1,
  gpu_count: 4,
  metrics: {}
});

mock.module(new URL('../../services/requests.ts', import.meta.url).href, {
  namedExports: {
    queryClusterDetailItem: async (clusterId: number, signal: AbortSignal) => {
      if (detailError) throw detailError;
      if (deferDetail) {
        return new Promise((resolve, reject) =>
          pendingDetails.push({ clusterId, resolve, reject, signal })
        );
      }
      return structuredClone(clusters[clusterId]);
    },
    queryClusterCapabilities: async () => ({
      min_query_seconds: 1,
      max_query_seconds: 604800,
      supports_custom_range: true
    }),
    queryClusterMetrics: async (
      clusterId: number,
      scope: TimeScope,
      signal: AbortSignal
    ) =>
      deferMetrics
        ? new Promise((resolve) =>
            pendingMetrics.push({ clusterId, scope, resolve, signal })
          )
        : metricsResponse(clusterId, scope)
  }
});

const { createRoot } = await import('react-dom/client');
const { useClusterDetailData } = await import('../use-cluster-detail-data');

let state: ReturnType<typeof useClusterDetailData>;
const Harness = ({
  clusterId,
  initialScope
}: {
  clusterId: number;
  initialScope: TimeScope;
}) => {
  state = useClusterDetailData(clusterId, 'scope-a', initialScope);
  return null;
};

let root: ReturnType<typeof createRoot> | null = null;
const mount = async (
  clusterId = 1,
  initialScope: TimeScope = { window: '1h' }
) => {
  if (root) await act(async () => root!.unmount());
  detailError = null;
  deferDetail = false;
  deferMetrics = false;
  pendingDetails.length = 0;
  pendingMetrics.length = 0;
  tenant = 'scope-a';
  root = createRoot(document.getElementById('root')!);
  await act(async () =>
    root!.render(createElement(Harness, { clusterId, initialScope }))
  );
};

after(async () => {
  if (root) await act(async () => root!.unmount());
  mock.restoreAll();
  dom.window.close();
});

test('cluster switch retains previous detail and metrics while loading and updates cleanly', async () => {
  await mount(1, { window: '1h' });
  assert.equal(state.detail.data?.id, 1);
  assert.equal(state.metrics.data?.cluster_id, 1);
  assert.equal(state.switching, false);

  deferDetail = true;
  deferMetrics = true;
  await act(async () =>
    root!.render(createElement(Harness, { clusterId: 2, initialScope: { window: '1h' } }))
  );
  assert.equal(state.switching, true);
  assert.equal(state.detail.data?.id, 1);
  assert.equal(state.metrics.data?.cluster_id, 1);

  await act(async () =>
    pendingDetails.at(-1)!.resolve(structuredClone(clusters[2]))
  );
  assert.equal(state.switching, false);
  assert.equal(state.detail.data?.id, 2);
  assert.equal(state.metricsTransitioning, true);
  assert.equal(state.metrics.data?.cluster_id, 1);

  await act(async () =>
    pendingMetrics.at(-1)!.resolve(metricsResponse(2, { window: '1h' }))
  );
  assert.equal(state.metricsTransitioning, false);
  assert.equal(state.metrics.data?.cluster_id, 2);
});

test('changing URL initialScope on the same cluster synchronizes scope and refetches metrics', async () => {
  await mount(1, { window: '1h' });
  assert.equal(state.scope.window, '1h');
  assert.equal(state.metrics.data?.step, 15);

  await act(async () =>
    root!.render(
      createElement(Harness, {
        clusterId: 1,
        initialScope: { window: '6h' }
      })
    )
  );
  assert.equal(state.scope.window, '6h');
  assert.equal(state.metrics.data?.step, 90);

  await act(async () =>
    root!.render(
      createElement(Harness, {
        clusterId: 1,
        initialScope: { window: '1h', start: 2000, end: 5600 }
      })
    )
  );
  assert.equal(state.scope.start, 2000);
  assert.equal(state.scope.end, 5600);
  assert.equal(state.metrics.data?.start, 2000);
  assert.equal(state.metrics.data?.end, 5600);
});

test('a slower earlier metrics response cannot overwrite a newer fixed scope', async () => {
  await mount(1, { window: '1h' });
  deferMetrics = true;

  await act(async () => state.changeScope({ window: '6h' }));
  await act(async () =>
    state.changeScope({ start: 3000, end: 6600 })
  );
  assert.equal(pendingMetrics.length, 2);
  assert.equal(pendingMetrics[0].signal.aborted, true);

  await act(async () =>
    pendingMetrics[1].resolve(
      metricsResponse(1, { window: '6h', start: 3000, end: 6600 })
    )
  );
  await act(async () =>
    pendingMetrics[0].resolve(metricsResponse(1, { window: '6h' }))
  );
  assert.equal(state.metrics.data?.start, 3000);
  assert.equal(state.metrics.data?.end, 6600);
});

test('detail 403 error clears retained detail and metrics immediately', async () => {
  await mount(1, { window: '1h' });
  assert.equal(state.detail.data?.id, 1);
  assert.equal(state.metrics.data?.cluster_id, 1);

  detailError = { response: { status: 403 } };
  await act(async () =>
    root!.render(
      createElement(Harness, { clusterId: 2, initialScope: { window: '1h' } })
    )
  );
  assert.equal(state.detail.data, null);
  assert.equal(state.metrics.data, null);
  assert.equal(state.switching, false);
});

test('tenant change prevents a late metrics response from publishing', async () => {
  await mount(1, { window: '1h' });
  deferMetrics = true;
  await act(async () => state.changeScope({ window: '6h' }));
  tenant = 'scope-b';
  await act(async () =>
    pendingMetrics.at(-1)!.resolve(metricsResponse(1, { window: '6h' }))
  );
  assert.equal(state.metrics.data, null);
});
