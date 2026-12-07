import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, useRef, useState } from 'react';
import type { DashboardOverview } from '../../config/types';

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const requests: {
  signal: AbortSignal;
  resolve: (value: DashboardOverview) => void;
  reject: (error: Error) => void;
}[] = [];
mock.module('ahooks', {
  namedExports: {
    useMemoizedFn: (fn: (...args: any[]) => any) => {
      const latest = useRef(fn);
      latest.current = fn;
      return useState(
        () =>
          (...args: any[]) =>
            latest.current(...args)
      )[0];
    }
  }
});
mock.module('@umijs/max', {
  namedExports: {
    request: (_url: string, options: { signal: AbortSignal }) =>
      new Promise<DashboardOverview>((resolve, reject) =>
        requests.push({ signal: options.signal, resolve, reject })
      )
  }
});
const { default: useDashboardOverview } =
  await import('../use-dashboard-overview.ts');
const { createRoot } = await import('react-dom/client');

function response(tokens: number): DashboardOverview {
  const counts = {
    input_tokens: tokens,
    input_cached_tokens: 0,
    output_tokens: 0,
    total_tokens: tokens,
    api_requests: 1,
    active_users: 1
  };
  return {
    period: '7d',
    timezone: 'UTC',
    start: '2026-10-21T00:00:00Z',
    end: '2026-10-27T14:32:00Z',
    previous_start: '2026-10-14T00:00:00Z',
    previous_end: '2026-10-20T14:32:00Z',
    generated_at: '2026-10-27T14:32:00Z',
    current: counts,
    previous: counts,
    today: counts,
    lifetime: counts,
    buckets: [],
    routes_by_tokens: [],
    routes_by_requests: [],
    route_count: 0,
    users_by_tokens: [],
    users_by_requests: [],
    active_models: [],
    clusters: [{ id: 3, name: 'Cluster A' }],
    unassigned_cluster_requests: 0
  };
}

test('a late response cannot restore values from a different cluster', async (t) => {
  requests.length = 0;
  let state!: ReturnType<typeof useDashboardOverview>;
  function Harness() {
    state = useDashboardOverview();
    return null;
  }
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });
  await act(async () => root.render(createElement(Harness)));
  await act(async () => requests[0].resolve(response(10)));
  assert.equal(state.data?.current.total_tokens, 10);
  await act(async () => {
    void state.load({ period: '7d', cluster_id: 7 });
  });
  assert.equal(state.data?.current.total_tokens, 10);
  assert.equal(state.loading, true);
  await act(async () => {
    void state.load({ period: '7d', cluster_id: 8 });
  });
  assert.equal(requests[1].signal.aborted, true);
  await act(async () => requests[2].resolve(response(20)));
  await act(async () => requests[1].resolve(response(999)));
  assert.equal(state.filters.cluster_id, 8);
  assert.equal(state.data?.current.total_tokens, 20);
});

test('errors clear values and retry recovers while preserving filter options', async (t) => {
  requests.length = 0;
  let state!: ReturnType<typeof useDashboardOverview>;
  function Harness() {
    state = useDashboardOverview();
    return null;
  }
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });
  await act(async () => root.render(createElement(Harness)));
  await act(async () => requests[0].resolve(response(10)));
  await act(async () => {
    void state.load({ period: '24h' });
  });
  await act(async () => requests[1].reject(new Error('unavailable')));
  assert.equal(state.data, null);
  assert.equal(state.error, true);
  assert.equal(state.options.clusters[0].name, 'Cluster A');
  await act(async () => {
    void state.load(state.filters);
  });
  await act(async () => requests[2].resolve(response(30)));
  assert.equal(state.error, false);
  assert.equal(state.data?.current.total_tokens, 30);
});

test('refresh retains the mounted snapshot while pending and replaces it on success', async (t) => {
  requests.length = 0;
  let state!: ReturnType<typeof useDashboardOverview>;
  function Harness() {
    state = useDashboardOverview();
    return null;
  }
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });
  await act(async () => root.render(createElement(Harness)));
  assert.equal(state.loading, true);
  assert.equal(state.data, null);
  await act(async () => requests[0].resolve(response(10)));
  const snapshot = state.data;
  await act(async () => {
    void state.load(state.filters);
  });
  assert.equal(state.loading, true);
  assert.strictEqual(state.data, snapshot);
  assert.equal(state.error, false);
  await act(async () => requests[1].resolve(response(20)));
  assert.equal(state.loading, false);
  assert.equal(state.data?.current.total_tokens, 20);
});

test('an injected overview request receives only the common filter lifecycle', async (t) => {
  let state!: ReturnType<typeof useDashboardOverview>;
  let received: { filters: unknown; signal: AbortSignal } | undefined;
  const query = async (filters: unknown, signal: AbortSignal) => {
    received = { filters, signal };
    return response(55);
  };
  function Harness() {
    state = useDashboardOverview(query);
    return null;
  }
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });
  await act(async () => root.render(createElement(Harness)));
  assert.deepEqual(received?.filters, { period: '7d' });
  assert.equal(state.data?.current.total_tokens, 55);
  await act(async () => {
    await state.load({ period: '30d', cluster_id: 3 });
  });
  assert.deepEqual(received?.filters, { period: '30d', cluster_id: 3 });
});
