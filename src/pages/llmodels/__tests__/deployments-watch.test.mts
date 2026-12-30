import assert from 'node:assert/strict';
import { mock, test, type TestContext } from 'node:test';
import { act, createRef } from 'react';
import {
  CapturedTable,
  deferred,
  EventType,
  httpError,
  latestTable,
  mountPage,
  queryList,
  record,
  stubModules,
  subscriptions,
  testWatchCreate,
  watchEvent
} from '../../../hooks/__tests__/helpers/list-page.mts';

mock.module('@/pages/model-routes/apis', {
  namedExports: { MODEL_ROUTE_TARGETS: '/model-route-targets' }
});
stubModules(import.meta.url, {
  '../apis/index.ts': {
    namedExports: {
      MODELS_API: '/models',
      MODEL_INSTANCE_API: '/model-instances',
      queryModelsInstances: async () => ({ items: [] }),
      queryModelsList: queryList
    }
  },
  '../components/table-list.tsx': { defaultExport: CapturedTable },
  '../config/deploments-context.ts': {
    namedExports: { useDeploymentsContext: () => ({}) }
  }
});

const { default: Deployments } = await import('../deployments.tsx');

// The watch opens one second after the first load.
const watchDelay = 1000;
testWatchCreate('Deployments', Deployments, { watchDelay });

const ids = (...values: number[]) => values.map((id) => record(id));
const created = (id: number) => watchEvent(EventType.CREATE, record(id));

async function mount(
  t: TestContext,
  records = ids(1, 2, 3),
  respond?: (params: any) => any
) {
  const ref = createRef<any>();
  const h = await mountPage(t, Deployments, {
    records,
    respond,
    watchDelay,
    ref
  });
  assert.equal(h.requests, 1);
  return Object.assign(h, {
    hidePage: () => act(async () => ref.current.cancelRequestsOnPageInactive()),
    showPage: () => act(async () => ref.current.resumeRequestsOnPageActive())
  });
}
const watchUrl = () =>
  subscriptions.findLast((item) => item.url.startsWith('/models?'))!.url;

test('a burst of CREATE events shares one refresh, at most 3s after the first', async (t) => {
  const h = await mount(t);
  for (let id = 4; id < 8; id += 1) {
    await h.emit(created(id));
    await h.advance(500);
  }
  assert.equal(h.requests, 1);
  await h.advance(500);
  assert.equal(h.requests, 2);

  for (let i = 0; i < 4; i += 1) {
    await h.emit(created(10 + i));
    await h.advance(800);
  }
  assert.equal(h.requests, 3);
});

test('a background refresh leaves the loading state and the page alone', async (t) => {
  const h = await mount(t, ids(1, 2, 3, 4, 5));
  await act(async () => latestTable().handlePageChange(2, 2));
  assert.deepEqual(h.ids, [3, 2]);
  const slow = deferred();
  h.respond(() => slow.promise);
  await h.emit(created(6));
  await h.advance(1000);
  assert.equal(queryList.mock.calls.at(-1)!.arguments[0].page, 2);
  assert.equal(latestTable().loading, false);
  h.setRecords(ids(1, 2, 3, 4, 5, 6));
  slow.resolve(h.page({ page: 2 }));
  await h.advance(0);
  assert.deepEqual(h.ids, [4, 3]);
  assert.equal(h.total, 6);
  assert.equal(latestTable().queryParams.page, 2);
});

for (const leave of ['hidePage', 'dispose'] as const) {
  test(`nothing is requested after ${leave === 'dispose' ? 'unmount' : 'the page is hidden'}`, async (t) => {
    const h = await mount(t);
    await h.emit(created(4));
    await h[leave]();
    await h.advance(5000);
    // A late event of the cancelled stream does not schedule a refresh.
    await h.emit(created(5));
    await h.advance(5000);
    assert.equal(h.requests, 1);
  });
}

const pd = (id: number, overrides: object = {}) =>
  record(id, { disaggregation: { mode: 'pd' }, ...overrides });
const pdChanged = (id: number) =>
  watchEvent(EventType.UPDATE, pd(id), {
    changed_fields: { pd_revision_state: [['old'], ['new']] }
  });

for (const order of ['CREATE first', 'PD first']) {
  test(`CREATE and PD changes share one refresh after 350 ms (${order})`, async (t) => {
    const h = await mount(t, [pd(1), pd(2)]);
    const events = [created(3), pdChanged(2)];
    if (order === 'PD first') events.reverse();
    await h.emit(events[0]);
    await h.emit(events[1]);
    await h.advance(349);
    assert.equal(h.requests, 1);
    await h.advance(1);
    assert.equal(h.requests, 2);
    await h.advance(5000);
    assert.equal(h.requests, 2);
  });
}

test('a user request absorbs a pending refresh', async (t) => {
  const h = await mount(t);
  await h.emit(created(4));
  await act(async () => latestTable().handleSearch());
  await h.advance(5000);
  assert.equal(h.requests, 2);
});

test('UPDATE and DELETE events survive an older pending response', async (t) => {
  const h = await mount(
    t,
    [1, 2, 3, 4].map((id) => pd(id))
  );
  const slow = deferred();
  h.respond(() => slow.promise);
  await act(async () => latestTable().handlePageChange(2, 2));
  await h.emit(
    watchEvent(EventType.UPDATE, pd(2, { ready_replicas: 3 })),
    watchEvent(EventType.DELETE, pd(1))
  );
  slow.resolve({
    items: [
      pd(2, { ready_replicas: 0, pd_revision_status: 'from response' }),
      pd(1)
    ],
    pagination: { page: 2, perPage: 2, total: 4, totalPage: 2 }
  });
  await h.advance(0);
  assert.deepEqual(h.rows, [
    pd(2, { ready_replicas: 3, pd_revision_status: 'from response' })
  ]);
  await h.advance(300);
  assert.deepEqual(h.ids, [2]);
  // The response counted the deleted row, so the page is read again.
  assert.equal(h.total, 4);
  h.setRecords([2, 3, 4, 5].map((id) => pd(id)));
  h.respond(null);
  await h.advance(700);
  assert.equal(h.requests, 3);
  assert.deepEqual(h.ids, [3, 2]);
  assert.equal(h.total, 4);
});

test('a row deleted while its page is loading is replaced and leaves the total', async (t) => {
  const h = await mount(t, ids(1, 2, 3, 4, 5));
  const slow = deferred();
  h.respond(() => slow.promise);
  await act(async () => latestTable().handlePageChange(2, 2));
  const older = h.page({ page: 2 });
  h.setRecords(ids(1, 2, 4, 5));
  await h.emit(watchEvent(EventType.DELETE, record(3)));
  slow.resolve(older);
  await h.advance(0);
  assert.deepEqual(h.ids, [2]);
  h.respond(null);
  await h.advance(1000);
  assert.deepEqual(h.ids, [2, 1]);
  assert.equal(h.total, 4);
  assert.equal(h.requests, 3);
});

test('deleting a deployment of another page updates the total', async (t) => {
  const h = await mount(t);
  h.setRecords(ids(2, 3));
  await h.emit(watchEvent(EventType.DELETE, record(1)));
  await h.advance(1000);
  assert.deepEqual(h.ids, [3, 2]);
  assert.equal(h.total, 2);
  assert.equal(h.requests, 2);
});

for (const status of [undefined, 500]) {
  test(`a failed background refresh keeps the rows (${status ?? 'network error'})`, async (t) => {
    const h = await mount(t);
    h.respond(() => {
      throw status ? httpError(status) : new Error('Network Error');
    });
    await h.emit(created(4));
    await h.advance(1000);
    assert.equal(h.requests, 2);
    assert.deepEqual(h.ids, [3, 2]);
    assert.equal(h.total, 3);
    assert.equal(latestTable().loading, false);
    assert.equal(latestTable().loadError, undefined);
    await h.emit(watchEvent(EventType.UPDATE, record(2, { state: 'running' })));
    await h.advance(200);
    assert.equal(h.rows[1].state, 'running');
  });
}

test('a forbidden background refresh and a failed user request clear the rows', async (t) => {
  const h = await mount(t);
  h.respond(() => {
    throw httpError(403);
  });
  await h.emit(created(4));
  await h.advance(1000);
  assert.deepEqual(h.ids, []);
  assert.equal(latestTable().loadError, 'forbidden');

  h.respond(null);
  await act(async () => latestTable().handleSearch());
  assert.deepEqual(h.ids, [3, 2]);
  assert.equal(latestTable().loadError, undefined);
  h.respond(() => {
    throw httpError(500);
  });
  await act(async () => latestTable().handleSearch());
  assert.deepEqual(h.ids, []);
  assert.equal(latestTable().loadError, 'failed');
});

test('a failed resume keeps the rows and retries once to drop deleted ones', async (t) => {
  const h = await mount(t);
  await h.hidePage();
  h.setRecords(ids(1, 2));
  h.respond(() => {
    throw httpError(500);
  });
  await h.showPage();
  assert.deepEqual(h.ids, [3, 2]);
  h.respond(null);
  await h.advance(1000);
  assert.deepEqual(h.ids, [2, 1]);
  assert.equal(h.total, 2);
  assert.equal(h.requests, 3);
});

test('a watch reconnect drops deleted rows after the resume and its retry failed', async (t) => {
  const h = await mount(t);
  await h.hidePage();
  h.setRecords(ids(2));
  h.respond(() => {
    throw httpError(500);
  });
  await h.showPage();
  await h.advance(5000);
  assert.equal(h.requests, 3);
  assert.deepEqual(h.ids, [3, 2]);

  h.respond(null);
  await h.reconnect(created(2));
  assert.deepEqual(h.ids, [2]);
  assert.equal(h.total, 1);
  await h.advance(5000);
  assert.equal(h.requests, 4);
});

test('a cancelled or replaced stream cannot change the list', async (t) => {
  const h = await mount(t);
  const late = (stream: (typeof subscriptions)[number]) =>
    act(async () => {
      stream.beforeReconnect?.();
      const events = [
        created(9),
        watchEvent(EventType.UPDATE, record(3, { state: 'late' }))
      ];
      stream.handler(
        stream.contentType === 'text'
          ? events.map((event) => JSON.stringify(event) + '\n\n').join('')
          : events
      );
    });
  const modelStreams = () =>
    subscriptions.filter((item) => item.url.startsWith('/models?'));

  await act(async () => latestTable().handleClusterChange(7));
  await late(modelStreams()[0]);
  await h.advance(5000);
  assert.equal(h.requests, 2);
  assert.equal(h.rows[0].state, undefined);

  await h.hidePage();
  await late(modelStreams()[1]);
  await h.advance(5000);
  assert.equal(h.requests, 2);
  assert.equal(h.rows[0].state, undefined);
});

test('hiding the page while it resumes opens no watch', async (t) => {
  const h = await mount(t);
  await h.hidePage();
  const before = subscriptions.length;
  await act(async () => {
    void h.showPage();
    void h.hidePage();
  });
  await h.advance(5000);
  assert.equal(
    subscriptions.slice(before).some((item) => item.url.includes('?')),
    false
  );
});

test('the watch follows the cluster filter and drops cleared filters', async (t) => {
  await mount(t);
  assert.equal(watchUrl(), '/models?');
  await act(async () => latestTable().handleClusterChange(7));
  assert.equal(watchUrl(), '/models?cluster_id=7');
  await act(async () => latestTable().onStatusChange('ready'));
  assert.equal(watchUrl(), '/models?cluster_id=7');
  await act(async () => latestTable().handleCategoryChange(['llm']));
  assert.equal(watchUrl(), '/models?categories=llm&cluster_id=7');
  await act(async () => latestTable().handleClusterChange(undefined));
  assert.equal(watchUrl(), '/models?categories=llm');
  await act(async () => latestTable().handleCategoryChange(undefined));
  assert.equal(watchUrl(), '/models?');
});

const failWith = (status: number) => () => {
  throw httpError(status);
};
const modelWatches = () =>
  subscriptions.filter((item) => item.url.startsWith('/models?')).length;

for (const [status, opened] of [
  [403, 0],
  [500, 1]
]) {
  test(`HTTP ${status} on the initial load opens ${opened} list watches`, async (t) => {
    const h = await mount(t, undefined, failWith(status));
    await h.advance(20000);
    assert.equal(modelWatches(), opened);
    assert.equal(h.requests, 1);
  });

  test(`HTTP ${status} on resume opens ${opened} list watches`, async (t) => {
    const h = await mount(t);
    const before = modelWatches();
    await h.hidePage();
    h.respond(failWith(status));
    await h.showPage();
    await h.advance(20000);
    assert.equal(modelWatches(), before + opened);
    // Only the 500 keeps rows, which need the retry.
    assert.equal(h.requests, 2 + opened);

    h.respond(null);
    await act(async () => latestTable().handleClusterChange(7));
    assert.equal(modelWatches(), before + opened + 1);
  });
}

for (const start of ['initial load', 'resume'] as const) {
  test(`a replaced forbidden request of the ${start} does not block the watch`, async (t) => {
    const slow = deferred();
    const pending = () => slow.promise;
    const h = await mount(
      t,
      undefined,
      start === 'initial load' ? pending : undefined
    );
    const before = modelWatches();
    if (start === 'resume') {
      await h.hidePage();
      h.respond(pending);
      await h.showPage();
    }
    h.respond(null);
    await act(async () => latestTable().handleSearch());
    await act(async () => slow.reject(httpError(403)));
    await h.advance(1000);
    assert.deepEqual(h.ids, [3, 2]);
    assert.equal(modelWatches(), before + 1);
  });
}

test('a forbidden refetch leaves the running watch alone', async (t) => {
  const h = await mount(t);
  h.respond(failWith(403));
  await act(async () => latestTable().handleSearch());
  h.respond(null);
  h.setRecords(ids(1, 2, 3, 4));
  await h.emit(created(4));
  await h.advance(1000);
  assert.equal(modelWatches(), 1);
  assert.deepEqual(h.ids, [4, 3]);
});
