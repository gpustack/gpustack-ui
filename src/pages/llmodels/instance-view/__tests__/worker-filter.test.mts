import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test, type TestContext } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

let select: any;
const pages: {
  params: Record<string, unknown>;
  signal: AbortSignal;
  skipErrorHandler?: boolean;
  resolve: (response: object) => void;
  reject: () => void;
}[] = [];

mock.module('@gpustack/core-ui', {
  namedExports: {
    BaseSelect: (props: any) => {
      select = props;
      return props.notFoundContent ?? null;
    }
  }
});
mock.module('antd', {
  namedExports: {
    Button: ({ onClick, children }: any) =>
      createElement('button', { onClick }, children)
  }
});
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module(new URL('../../../resources/apis/index.ts', import.meta.url).href, {
  namedExports: {
    queryWorkersList: (params: any, { signal, skipErrorHandler }: any) =>
      new Promise((resolve, reject) =>
        pages.push({ params, signal, skipErrorHandler, resolve, reject })
      )
  }
});

const { default: WorkerFilter } = await import('../worker-filter.tsx');
const page = (id: number, totalPage = 1) => ({
  items: [{ name: 'worker-' + id, id }],
  pagination: { totalPage }
});
const scroll = () =>
  select.onPopupScroll({
    currentTarget: { scrollHeight: 600, scrollTop: 315, clientHeight: 280 }
  });

async function renderFilter(t: TestContext, clusterId = 7) {
  pages.length = 0;
  const dom = new JSDOM('<div id="root"></div>');
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true
  });
  const root = createRoot(document.getElementById('root')!);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.after(async () => {
    await act(async () => root.unmount());
    dom.window.close();
  });
  const render = (id: number) =>
    act(async () =>
      root.render(createElement(WorkerFilter, { clusterId: id, key: id }))
    );
  await render(clusterId);
  return render;
}

test('loads on open, debounces searches and ignores stale responses across clusters', async (t) => {
  const render = await renderFilter(t);
  assert.equal(pages.length, 0);
  await act(async () => select.onOpenChange(true));
  assert.deepEqual(pages[0].params, {
    page: 1,
    perPage: 20,
    sort_by: 'name',
    cluster_id: 7,
    search: undefined
  });
  assert.equal(select.showSearch.filterOption, false);
  await act(async () => {
    select.showSearch.onSearch('wo');
    select.showSearch.onSearch(' worker-9 ');
    t.mock.timers.tick(299);
  });
  assert.equal(pages.length, 1);
  assert.ok(pages[0].signal.aborted);
  await act(async () => t.mock.timers.tick(1));
  assert.deepEqual(pages[1].params, {
    ...pages[0].params,
    search: 'worker-9'
  });
  await act(async () => pages[1].resolve(page(9, 2)));
  await act(async () => pages[0].resolve(page(1)));
  assert.deepEqual(select.options, [{ label: 'worker-9', value: 9 }]);

  await act(async () => {
    select.showSearch.onSearch('discard');
    select.onOpenChange(false);
    select.showSearch.onSearch('');
    t.mock.timers.tick(300);
  });
  assert.equal(pages.length, 2);
  await act(async () => select.onOpenChange(true));
  assert.deepEqual(pages[2].params, pages[0].params);
  await render(8);
  assert.ok(pages[2].signal.aborted);
  await act(async () => pages[2].reject());
  assert.equal(pages.length, 3);
  assert.deepEqual(select.options, []);
  assert.equal(document.querySelector('[role=alert]'), null);
});

test('scroll retries a failed page and merges overlapping IDs in their first position', async (t) => {
  await renderFilter(t);
  await act(async () => select.onOpenChange(true));
  await act(async () => pages[0].resolve(page(9, 2)));
  await act(async () => {
    scroll();
    scroll();
  });
  assert.equal(pages.length, 2);
  assert.deepEqual(pages[1].params, { ...pages[0].params, page: 2 });
  assert.equal(pages[0].skipErrorHandler, true);
  assert.equal(pages[1].skipErrorHandler, false);
  await act(async () => pages[1].reject());
  assert.equal(select.loading, false);
  assert.equal(select.options.length, 1);
  await act(async () => scroll());
  assert.deepEqual(pages[2].params, pages[1].params);
  await act(async () =>
    pages[2].resolve({
      items: [
        { id: 99, name: 'worker-99' },
        { id: 9, name: 'worker-9-updated' }
      ],
      pagination: { totalPage: 2 }
    })
  );
  await act(async () => scroll());
  assert.equal(pages.length, 3);
  assert.deepEqual(select.options, [
    { label: 'worker-9-updated', value: 9 },
    { label: 'worker-99', value: 99 }
  ]);
});

test('a network error offers retry for the same query, an empty response ends pagination', async (t) => {
  await renderFilter(t, 8);
  await act(async () => {
    select.onOpenChange(true);
    select.showSearch.onSearch('worker-77');
    t.mock.timers.tick(300);
  });
  await act(async () => pages[1].reject());
  assert.match(
    document.querySelector('[role=alert]')!.textContent!,
    /workersLoadFailed/
  );
  await act(async () => document.querySelector('button')!.click());
  assert.deepEqual(pages[2].params, {
    ...pages[0].params,
    cluster_id: 8,
    search: 'worker-77'
  });
  assert.equal(document.querySelector('[role=alert]'), null);
  await act(async () => pages[2].resolve(page(77)));
  assert.deepEqual(select.options, [{ label: 'worker-77', value: 77 }]);

  await act(async () => {
    select.showSearch.onSearch('none');
    t.mock.timers.tick(300);
  });
  await act(async () => pages[3].resolve({}));
  await act(async () => scroll());
  assert.equal(pages.length, 4);
  assert.deepEqual(select.options, []);
  assert.equal(select.loading, false);
  assert.equal(document.querySelector('[role=alert]'), null);
});

test('typing while closed preserves the search query on open and retry aborts prior requests', async (t) => {
  await renderFilter(t, 9);
  await act(async () => {
    select.showSearch.onSearch(' worker-5 ');
    select.onOpenChange(true);
  });
  assert.equal(pages.length, 0);
  assert.equal(select.loading, true);
  await act(async () => t.mock.timers.tick(300));
  assert.equal(pages.length, 1);
  assert.deepEqual(pages[0].params, {
    page: 1,
    perPage: 20,
    sort_by: 'name',
    cluster_id: 9,
    search: 'worker-5'
  });
  assert.equal(pages[0].skipErrorHandler, true);
  await act(async () => pages[0].reject());
  const retry = document.querySelector('button')!;
  await act(async () => {
    retry.click();
    retry.click();
  });
  assert.equal(pages.length, 3);
  assert.ok(pages[1].signal.aborted);
  assert.equal(pages[2].signal.aborted, false);
  await act(async () => pages[2].resolve(page(5)));
  await act(async () => pages[1].resolve(page(99)));
  assert.deepEqual(select.options, [{ label: 'worker-5', value: 5 }]);
});
