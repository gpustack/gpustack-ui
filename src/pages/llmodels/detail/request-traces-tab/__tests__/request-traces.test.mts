import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, beforeEach, mock, test, type TestContext } from 'node:test';
import { act, createElement, StrictMode, type ReactNode } from 'react';
import type { TraceRecord } from '../requests';

const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' });
for (const key of [
  'window',
  'document',
  'navigator',
  'HTMLElement',
  'Element',
  'SVGElement',
  'HTMLBodyElement',
  'ShadowRoot',
  'Node'
]) {
  Object.defineProperty(globalThis, key, {
    configurable: true,
    value: key === 'window' ? dom.window : dom.window[key]
  });
}
globalThis.getComputedStyle = (element) => dom.window.getComputedStyle(element);
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
window.matchMedia = (media: string) => ({
  matches: false,
  media,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false
});
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', { value: true });
after(() => dom.window.close());

const { createRoot } = await import('react-dom/client');
const { ConfigProvider, Drawer, Pagination } = await import('antd');
const wrap = ({ children }: { children?: ReactNode }) => children;
const request =
  mock.fn<
    (
      path: string,
      options: { params?: Record<string, unknown>; signal: AbortSignal }
    ) => Promise<unknown>
  >();
let tenant = 'org-a';
beforeEach(() => {
  tenant = 'org-a';
  request.mock.resetCalls();
});
mock.module('@umijs/max', {
  namedExports: {
    request,
    useIntl: () => ({
      locale: 'en-US',
      formatMessage: ({ id }: { id: string }) => id
    }),
    FormattedMessage: ({ id }: { id: string }) => id
  }
});
mock.module(
  new URL('../../hooks/use-monitoring-data.ts', import.meta.url).href,
  { namedExports: { tenantKey: () => tenant } }
);
mock.module(new URL('../../config/context.ts', import.meta.url).href, {
  namedExports: { useDetail: () => ({ instances: { data: [] } }) }
});
for (const file of [
  '../trace-details.module.less',
  '../trace-filters.module.less',
  '../../../../_components/monitoring/time-range-presets.module.less'
]) {
  mock.module(new URL(file, import.meta.url).href, { defaultExport: {} });
}
mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: wrap,
    CardWrapper: wrap,
    OverlayScroller: wrap,
    SectionTitle: wrap,
    GSDrawer: Drawer,
    StatusDot: () => null,
    BaseSelect: () => null,
    CopyButton: () => null,
    NoResult: ({ title }: { title: string }) => title,
    Table: ({ dataSource, columns, empty, pagination }: any) =>
      createElement(
        'section',
        { 'data-pagination-size': pagination?.size },
        dataSource.length
          ? dataSource.map((row: TraceRecord) =>
              createElement(
                'div',
                { key: row.trace_id },
                columns[0].render(null, row)
              )
            )
          : empty,
        pagination && createElement(Pagination, pagination)
      )
  }
});
const { default: RequestTracesTab } = await import('../index');
const { getTraceDetail, getTraceRecords } = await import('../requests');
const enabled = { tracing_enabled: true, trace_query_configured: true };
const page = { items: [], cursor: 'first', next_cursor: null };
const row: TraceRecord = {
  request_id: 'trace-request',
  trace_id: 'abc',
  entry_span_id: 'entry',
  started_at_ms: 10,
  duration_ms: 2,
  outcome: 'success',
  observed_by: 'gateway',
  path: '/v1/chat/completions',
  status_code: 200,
  stream: false,
  instance_id: 1,
  has_engine: true,
  engine: null
};
const buttons = () =>
  Array.from(document.querySelectorAll<HTMLButtonElement>('button'));
const button = (text: string) => {
  const found = buttons().find(
    (item) =>
      item.textContent === text || item.getAttribute('aria-label') === text
  );
  assert.ok(found, text);
  return found;
};
const click = (element: HTMLElement) => act(async () => element.click());
const content = () => document.body.textContent ?? '';
const mount = async (t: TestContext, strict = false) => {
  const root = createRoot(document.getElementById('root')!);
  t.after(() => act(async () => root.unmount()));
  const render = (modelId: number) =>
    act(async () => {
      const tab = createElement(RequestTracesTab, {
        modelId,
        tenant,
        key: tenant + modelId
      });
      root.render(
        createElement(
          ConfigProvider,
          { theme: { token: { motion: false } } },
          strict ? createElement(StrictMode, {}, tab) : tab
        )
      );
    });
  await render(7);
  return render;
};
const listQueries = () =>
  request.mock.calls
    .filter(({ arguments: [path] }) => path.endsWith('/request-traces'))
    .map(({ arguments: [, options] }) => options.params);
const search = async (q: string) => {
  const input = document.querySelector<HTMLInputElement>(
    'input[placeholder="requestTracing.identifierPlaceholder"]'
  )!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(
      dom.window.HTMLInputElement.prototype,
      'value'
    )!.set!.call(input, q);
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  });
  await click(button('requestTracing.search'));
};

test('a search supersedes an in-flight query without button loading, preserves pasted identifier whitespace, and omits refresh', async (t) => {
  const initialQuery = Promise.withResolvers<typeof page>();
  let listCount = 0;
  request.mock.mockImplementation(async (path) => {
    if (path.endsWith('/capabilities')) return enabled;
    listCount += 1;
    return listCount === 1 ? initialQuery.promise : page;
  });
  await mount(t);
  assert.equal(listQueries().length, 1);
  assert.equal(
    buttons().find(
      (item) => item.getAttribute('aria-label') === 'requestTracing.refresh'
    ),
    undefined
  );
  assert.ok(!button('requestTracing.search').className.includes('loading'));
  assert.ok(button('requestTracing.reset').className.includes('default'));
  await search('  Tenant-a/0012  ');
  await act(async () => initialQuery.resolve({ ...page, items: [row] }));
  assert.equal(listQueries().at(-1)?.q, '  Tenant-a/0012  ');
  assert.equal(listQueries().length, 2);
  assert.ok(!content().includes('trace-request'));
});

test('superseded capability responses cannot start or clear queries after remount', async (t) => {
  const probes: ReturnType<typeof Promise.withResolvers<typeof enabled>>[] = [];
  request.mock.mockImplementation(async (path) => {
    if (!path.endsWith('/capabilities')) return page;
    const probe = Promise.withResolvers<typeof enabled>();
    probes.push(probe);
    return probe.promise;
  });
  const render = await mount(t, true);
  assert.equal(probes.length, 2);
  assert.ok(request.mock.calls[0].arguments[1].signal.aborted);
  await act(async () => probes[1].resolve(enabled));
  await act(async () => probes[0].resolve(enabled));
  assert.equal(listQueries().length, 1);
  await render(8);
  tenant = 'org-b';
  await render(9);
  await act(async () => {
    for (const probe of probes.slice(2))
      probe.resolve({ ...enabled, tracing_enabled: false });
  });
  assert.equal(listQueries().length, 1);
  assert.ok(content().includes('requestTracing.tracingDisabled'));
});

test('an unavailable trace query endpoint and a failed capability check skip list requests', async (t) => {
  request.mock.mockImplementation(async () => {
    throw new Error('unavailable');
  });
  await mount(t);
  assert.ok(content().includes('requestTracing.queryFailed'));
  request.mock.mockImplementation(async () => ({
    ...enabled,
    trace_query_configured: false
  }));
  await click(button('requestTracing.retry'));
  assert.ok(content().includes('requestTracing.traceQueryMissing'));
  assert.equal(listQueries().length, 0);
});

test('a failed second page keeps its cursor for retry and the original first page for back navigation', async (t) => {
  let fail = true;
  request.mock.mockImplementation(async (path, options) => {
    if (path.endsWith('/capabilities')) return enabled;
    if (options.params?.cursor === 'next') {
      if (fail) throw new Error('backend unavailable');
      return { ...page, cursor: 'next' };
    }
    return { ...page, items: [row], next_cursor: 'next' };
  });
  await mount(t);
  assert.equal(
    document
      .querySelector('section[data-pagination-size]')
      ?.getAttribute('data-pagination-size'),
    'middle'
  );
  await click(
    document.querySelector<HTMLElement>('.ant-pagination-next button')!
  );
  assert.ok(content().includes('requestTracing.queryFailed'));
  assert.ok(!content().includes('requestTracing.noRecords'));
  fail = false;
  await click(button('requestTracing.retry'));
  assert.equal(listQueries().at(-1)?.cursor, 'next');
  assert.ok(content().includes('requestTracing.noRecords'));
  await click(
    document.querySelector<HTMLElement>('.ant-pagination-prev button')!
  );
  assert.equal(listQueries().at(-1)?.cursor, 'first');
  assert.ok(content().includes('trace-request'));
});

test('trace requests send the selected time range and prefer the entry span when identifying a detail', async () => {
  request.mock.mockImplementation(async () => ({}));
  const signal = new AbortController().signal;
  await getTraceRecords(4, { range: { window: '24h' } }, signal);
  await getTraceRecords(4, { range: { start: 12, end: 34 } }, signal);
  await getTraceDetail(4, row, signal);
  await getTraceDetail(4, { ...row, entry_span_id: null }, signal);
  const args = request.mock.calls.map(({ arguments: [path, options] }) => [
    path,
    JSON.parse(JSON.stringify(options.params))
  ]);
  assert.deepEqual(args, [
    ['/models/4/request-traces', { window: '24h', page_size: 10 }],
    ['/models/4/request-traces', { start: 12, end: 34, page_size: 10 }],
    ['/models/4/request-traces/abc', { entry_span_id: 'entry' }],
    ['/models/4/request-traces/abc', { request_id: 'trace-request' }]
  ]);
});

test('the trace range dialog shows its query limits and trace history note', async (t) => {
  request.mock.mockImplementation(async (path) =>
    path.endsWith('/capabilities') ? enabled : page
  );
  await mount(t);
  assert.equal(document.querySelectorAll('form label').length, 0);
  assert.equal(
    document
      .querySelector(
        'input[placeholder="requestTracing.identifierPlaceholder"]'
      )
      ?.getAttribute('aria-label'),
    'requestTracing.identifier'
  );
  await click(button('modelMonitoring.customTimeRange'));
  const dialog = document.querySelector('[role="dialog"]')!;
  assert.ok(dialog.textContent?.includes('modelMonitoring.queryRangeLimit'));
  assert.ok(dialog.textContent?.includes('requestTracing.historyNote'));
  assert.ok(!dialog.textContent?.includes('modelMonitoring.retention'));
  assert.ok(
    !dialog.textContent?.includes('modelMonitoring.historicalScopeNote')
  );
});

test('retrying a missing detail shows the waterfall, with child toggling and Escape confined to the top overlay', async (t) => {
  const span = {
    id: 'parent',
    name: 'Dispatch',
    role: 'proxy',
    service: 'router',
    phase: 'prefill',
    start_offset_ms: 0,
    duration_ms: 2,
    status: 'error'
  };
  let expired = true;
  request.mock.mockImplementation(async (path) => {
    if (path.endsWith('/capabilities')) return enabled;
    if (path.endsWith('/request-traces')) return { ...page, items: [row] };
    if (expired) throw { response: { status: 404 } };
    return {
      request: row,
      span_count: 2,
      spans: [
        span,
        {
          ...span,
          id: 'child',
          parent_id: 'parent',
          name: 'Compute',
          role: 'engine',
          phase: null
        }
      ]
    };
  });
  await mount(t);
  await click(button('trace-request'));
  const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
  assert.ok(dialog.textContent?.includes('requestTracing.traceNotFound'));
  assert.ok(dialog.textContent?.includes('2 ms'));
  expired = false;
  await click(button('requestTracing.retry'));
  const toggle = buttons().find((btn) =>
    btn
      .getAttribute('aria-label')
      ?.startsWith('requestTracing.collapseSpanChildren')
  )!;
  await click(toggle);
  assert.ok(!dialog.textContent?.includes('Compute'));
  await click(toggle);
  assert.ok(dialog.textContent?.includes('Compute'));
  const dispatch = buttons().find((btn) =>
    btn.textContent?.includes('Dispatch')
  )!;
  assert.ok(
    !dispatch.querySelector('div'),
    'span buttons only contain phrasing content'
  );
  assert.equal(
    dispatch.querySelector('[role="img"]')?.getAttribute('aria-label'),
    'Prefill'
  );
  await click(dispatch);
  const popup = document.querySelector<HTMLElement>('[role="tooltip"]')!;
  assert.ok(popup.textContent?.includes('requestTracing.spanStatus'));
  popup.tabIndex = -1;
  popup.focus();
  const escape = (el: HTMLElement) =>
    act(async () => {
      el.dispatchEvent(
        new dom.window.KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true
        })
      );
    });
  await escape(popup);
  await t.waitFor(() => assert.ok(!document.body.contains(popup)));
  assert.ok(
    document.body.contains(dialog),
    'Escape leaves the underlying drawer open'
  );
  await escape(document.activeElement as HTMLElement);
  await t.waitFor(() => assert.ok(!document.body.contains(dialog)));
});
