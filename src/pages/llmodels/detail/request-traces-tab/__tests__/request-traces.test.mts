import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, beforeEach, mock, test, type TestContext } from 'node:test';
import {
  act,
  createElement,
  StrictMode,
  type ChangeEvent,
  type ReactNode
} from 'react';
import type { TraceRecord } from '../requests';

const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' });
for (const key of [
  'window',
  'innerWidth',
  'innerHeight',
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
let roles: { name: string }[] | null;
let instances: { id: number; name: string; role?: string | null }[];
let lastPagination: any;
let plugin: any;
beforeEach(() => {
  plugin = undefined;
  tenant = 'org-a';
  roles = null;
  instances = [{ id: 1, name: 'Current instance' }];
  lastPagination = undefined;
  request.mock.resetCalls();
});
mock.module('@umijs/max', {
  namedExports: {
    request,
    useIntl: () => ({
      locale: 'en-US',
      formatMessage: ({ id }: { id: string }, values?: { name?: string }) =>
        id === 'requestTracing.instanceName' ? values?.name : id
    }),
    FormattedMessage: ({ id }: { id: string }) => id
  }
});
mock.module(
  new URL('../../hooks/use-monitoring-data.ts', import.meta.url).href,
  { namedExports: { tenantKey: () => tenant } }
);
mock.module(new URL('../../../../../plugins/index.ts', import.meta.url).href, {
  namedExports: { getGPUStackPlugin: () => plugin }
});
mock.module(new URL('../../config/context.ts', import.meta.url).href, {
  namedExports: {
    useDetail: () => ({
      model: { data: { roles } },
      instances: { data: instances }
    })
  }
});
for (const file of [
  '../request-http-status.module.less',
  '../trace-details.module.less',
  '../trace-filters.module.less',
  '../../../../_components/monitoring/time-range-presets.module.less'
]) {
  mock.module(new URL(file, import.meta.url).href, { defaultExport: {} });
}
mock.module(new URL('../trace-table.module.less', import.meta.url).href, {
  defaultExport: { scrollClass: 'seal-table-scroll-y' }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: ({ children }: { children: ReactNode }) =>
      createElement('span', { 'data-auto-tooltip': true }, children),
    CardWrapper: wrap,
    OverlayScroller: wrap,
    SectionTitle: wrap,
    GSDrawer: Drawer,
    StatusDot: ({
      statusValue
    }: {
      statusValue: { status: string; text: string };
    }) =>
      createElement(
        'span',
        { 'data-tone': statusValue.status },
        statusValue.text
      ),
    BaseSelect: ({
      'aria-label': label,
      options,
      value,
      onChange,
      placeholder
    }: {
      'aria-label': string;
      options: { value: string | number; label: string }[];
      value?: string | number;
      onChange?: (value?: string | number) => void;
      placeholder?: string;
    }) =>
      createElement(
        'select',
        {
          'aria-label': label,
          value: value ?? '',
          onChange: (event: ChangeEvent<HTMLSelectElement>) =>
            onChange?.(
              options.find(
                (option) => String(option.value) === event.target.value
              )?.value
            )
        },
        createElement('option', { value: '' }, placeholder),
        ...options.map(({ value, label }) =>
          createElement('option', { key: value, value }, label)
        )
      ),
    CopyButton: () => null,
    NoResult: ({ title }: { title: string }) => title,
    Table: ({ dataSource, columns, empty, pagination }: any) => {
      lastPagination = pagination;
      return createElement(
        'section',
        {
          className: 'seal-table-scroll-y',
          'data-pagination-size': pagination?.size
        },
        ...columns.map(({ title }: { title: string }) =>
          createElement('div', { key: title, 'data-column': title }, title)
        ),
        dataSource.length
          ? dataSource.map((row: TraceRecord & { key: string }) =>
              createElement(
                'div',
                { key: row.key, 'data-entry': row.entry_span_id },
                ...columns.map((column: any) =>
                  createElement(
                    'div',
                    { key: column.dataIndex, 'data-cell': column.dataIndex },
                    column.render(null, row)
                  )
                )
              )
            )
          : empty,
        pagination && createElement(Pagination, pagination)
      );
    }
  }
});
const { default: RequestTracesTab } = await import('../index');
const { getTraceDetail, getTraceRecords } = await import('../requests');
const enabled = { tracing_enabled: true, trace_query_configured: true };
const page = { items: [] };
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
const selectField = (key: string, namespace = 'requestTracing') =>
  document.querySelector<HTMLSelectElement>(
    `select[aria-label="${namespace}.${key}"]`
  );
const select = async (key: string, value: string, namespace?: string) => {
  const field = selectField(key, namespace);
  assert.ok(field, key);
  await act(async () => {
    field.value = value;
    field.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  });
};
const typeInput = async (field: string, q: string) => {
  const input = document.querySelector<HTMLInputElement>(
    `input[aria-label="requestTracing.${field}"]`
  );
  assert.ok(input, field);
  await act(async () => {
    Object.getOwnPropertyDescriptor(
      dom.window.HTMLInputElement.prototype,
      'value'
    )!.set!.call(input, q);
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  });
};
const typeIdentifier = (q: string) => typeInput('identifier', q);
const typeDuration = (value: string) => typeInput('minDuration', value);
const search = async (q: string) => {
  await typeIdentifier(q);
  await click(button('requestTracing.search'));
};
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Ant Design defers rendering validation messages until after focus moves.
const expectValidation = (t: TestContext, key: string) =>
  t.waitFor(async () => {
    await act(async () => wait(0));
    assert.ok(content().includes('requestTracing.' + key));
  });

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

test('the platform request sample defaults to 24 hours without scopes or page numbers', async (t) => {
  request.mock.mockImplementation(async (path) =>
    path.endsWith('/capabilities') ? enabled : page
  );
  await mount(t);
  assert.deepEqual(JSON.parse(JSON.stringify(listQueries())), [
    { window: '24h' }
  ]);
  assert.equal(selectField('scope'), null);
  assert.deepEqual(
    Array.from(selectField('instance')!.options, (item) => item.value),
    ['', '1']
  );
  assert.equal(lastPagination, undefined);
  assert.ok(!content().includes('requestTracing.sampleNote'));
  assert.ok(!content().includes('requestTracing.recentRecords'));
  assert.ok(!content().includes('requestTracing.loaded'));
  assert.ok(content().includes('requestTracing.noRecords'));
});

test('platform filters list only router instances for a split deployment and can clear the selection', async (t) => {
  roles = ['router', 'prefill', 'decode'].map((name) => ({ name }));
  instances = [
    { id: 1, name: 'Router', role: 'router' },
    { id: 2, name: 'Prefill', role: 'prefill' },
    { id: 3, name: 'Decode', role: 'decode' },
    { id: 4, name: 'Unassigned', role: null }
  ];
  request.mock.mockImplementation(async (path) =>
    path.endsWith('/capabilities') ? enabled : page
  );
  await mount(t);
  assert.deepEqual(
    Array.from(selectField('instance')!.options, (item) => item.value),
    ['', '1']
  );
  await select('instance', '1');
  assert.equal(listQueries().at(-1)?.instance_id, 1);
  await select('instance', '');
  assert.equal(listQueries().at(-1)?.instance_id, undefined);
});

test('instance options and row labels follow instance and deployment changes', async (t) => {
  request.mock.mockImplementation(async (path) =>
    path.endsWith('/capabilities') ? enabled : { items: [row] }
  );
  const render = await mount(t);
  const names = () =>
    Array.from(selectField('instance')!.options, (option) => option.text);
  const label = () =>
    document.querySelector('[data-cell="request_id"]')?.textContent;
  assert.ok(names().includes('Current instance'));
  instances = [
    { id: 1, name: 'Renamed' },
    { id: 2, name: 'Router', role: 'router' }
  ];
  await render(7);
  assert.ok(names().includes('Renamed'));
  assert.ok(label()?.includes('Renamed'));
  roles = ['router', 'prefill', 'decode'].map((name) => ({ name }));
  await render(7);
  assert.deepEqual(names().slice(1), ['Router']);
  assert.ok(label()?.includes('Renamed'));
  assert.equal(listQueries().length, 1);
});

test('load more keeps the filters and merges overlapping seconds by entry', async (t) => {
  const next = { start: 100, end: 120, original_end: 140, page_size: 40 };
  request.mock.mockImplementation(async (path, options) => {
    if (path.endsWith('/capabilities')) return enabled;
    if (options.params?.page_size)
      return {
        items: [row, { ...row, entry_span_id: 'second' }],
        truncated: true
      };
    return { items: [row], next_query: next };
  });
  await mount(t);
  await select('httpStatus', '2xx');
  await select('instance', '1');
  assert.equal(content().split('requestTracing.loaded').length, 2);
  await click(button('requestTracing.loadMore'));
  assert.deepEqual(JSON.parse(JSON.stringify(listQueries().at(-1))), {
    ...next,
    instance_id: 1,
    http_status: '2xx'
  });
  assert.equal(document.querySelectorAll('[data-entry]').length, 2);
  assert.equal(document.querySelectorAll('[data-entry="entry"]').length, 1);
  assert.ok(content().includes('requestTracing.partialResults'));
  assert.equal(content().split('requestTracing.loaded').length, 2);
  assert.ok(!content().includes('requestTracing.recentRecords'));
  assert.ok(!content().includes('requestTracing.sampleNote'));
  assert.ok(!content().includes('requestTracing.loadMore'));
  await click(button('requestTracing.reset'));
  assert.equal(document.querySelectorAll('[data-entry]').length, 1);
  assert.ok(!content().includes('requestTracing.partialResults'));
  assert.deepEqual(JSON.parse(JSON.stringify(listQueries().at(-1))), {
    window: '24h'
  });
});

test('missing item lists do not drop retained rows or clear an earlier truncation', async (t) => {
  const next = { start: 10, end: 30, original_end: 60, page_size: 20 };
  const batches = [
    { next_query: next },
    { items: [row], truncated: true, next_query: { ...next, end: 20 } },
    { items: null, truncated: false }
  ];
  request.mock.mockImplementation(async (path) =>
    path.endsWith('/capabilities') ? enabled : batches.shift()
  );
  await mount(t);
  await click(button('requestTracing.loadMore'));
  assert.ok(content().includes(row.request_id!));
  await click(button('requestTracing.loadMore'));
  assert.ok(content().includes(row.request_id!));
  assert.ok(content().includes('requestTracing.partialResults'));
  assert.ok(!content().includes('requestTracing.appendFailed'));
});

for (const status of [401, 403]) {
  test(`load more clears retained rows on ${status}`, async (t) => {
    request.mock.mockImplementation(async (path, { params }) => {
      if (path.endsWith('/capabilities')) return enabled;
      if (params?.page_size) throw { response: { status } };
      return {
        items: [row],
        next_query: { start: 10, end: 30, original_end: 60, page_size: 20 }
      };
    });
    await mount(t);
    assert.ok(content().includes(row.request_id!));
    await click(button('requestTracing.loadMore'));
    assert.ok(!content().includes(row.request_id!));
    assert.ok(!content().includes('requestTracing.appendFailed'));
    assert.ok(content().includes('requestTracing.queryFailed'));
  });
}

for (const action of ['loadMore', 'retry']) {
  test(`${action} applies pending text filters before continuing a batch`, async (t) => {
    request.mock.mockImplementation(async (path, options) => {
      if (path.endsWith('/capabilities')) return enabled;
      if (options.params?.page_size) throw { response: { status: 503 } };
      if (options.params?.q) return page;
      return {
        items: [row],
        next_query: { start: 10, end: 30, original_end: 60, page_size: 20 }
      };
    });
    await mount(t);
    if (action === 'retry') await click(button('requestTracing.loadMore'));
    const before = listQueries().length;
    await typeDuration('120');
    await typeIdentifier('new-request');
    await click(button('requestTracing.' + action));
    await act(async () => wait(420));
    assert.deepEqual(JSON.parse(JSON.stringify(listQueries().slice(before))), [
      { window: '24h', q: 'new-request', min_duration_ms: 120 }
    ]);
    assert.equal(content().includes(row.request_id!), false);
  });
}

test('a failed load more retries the same batch and a filter change cancels it', async (t) => {
  const pending = Promise.withResolvers<unknown>();
  let attempt = 0;
  request.mock.mockImplementation(async (path, options) => {
    if (path.endsWith('/capabilities')) return enabled;
    if (options.params?.http_status) return page;
    if (options.params?.page_size) {
      if (++attempt === 1) throw { response: { status: 503 } };
      return pending.promise;
    }
    return {
      items: [row],
      next_query: { start: 10, end: 30, original_end: 60, page_size: 20 }
    };
  });
  await mount(t);
  await click(button('requestTracing.loadMore'));
  assert.ok(content().includes(row.request_id!));
  const alert = document.querySelector('.ant-alert')!;
  const table = document.querySelector('section')!;
  assert.ok(
    table.compareDocumentPosition(alert) & Node.DOCUMENT_POSITION_FOLLOWING,
    'append failure appears after the table'
  );
  await typeDuration('-2');
  await click(button('requestTracing.retry'));
  assert.equal(attempt, 1);
  assert.equal(document.activeElement?.id, 'min_duration_ms');
  await expectValidation(t, 'invalidDuration');
  await typeDuration('');
  await click(button('requestTracing.retry'));
  assert.equal(attempt, 2);
  assert.deepEqual(listQueries().at(-1), listQueries()[1]);
  assert.equal(listQueries().at(-1)?.original_end, 60);
  const signal = request.mock.calls.at(-1)!.arguments[1].signal;
  await select('httpStatus', '5xx');
  assert.ok(signal.aborted);
  await act(async () => pending.resolve({ items: [row] }));
  assert.ok(!content().includes(row.request_id!));
  assert.ok(!content().includes('requestTracing.loadMore'));
});

test('duration and ID edits coalesce, keep milliseconds, and reset together', async (t) => {
  request.mock.mockImplementation(async (path) =>
    path.endsWith('/capabilities') ? enabled : page
  );
  await mount(t);
  await typeDuration('5');
  await typeDuration('5000');
  await typeIdentifier('req-1');
  assert.equal(listQueries().length, 1);
  await act(async () => wait(420));
  assert.equal(listQueries().length, 2);
  assert.equal(listQueries().at(-1)?.min_duration_ms, 5000);
  assert.equal(listQueries().at(-1)?.q, 'req-1');
  await typeDuration('750');
  await select('httpStatus', 'disconnected');
  assert.equal(listQueries().at(-1)?.min_duration_ms, 750);
  assert.equal(listQueries().at(-1)?.http_status, 'disconnected');
  await typeDuration('');
  await click(button('requestTracing.search'));
  assert.equal(listQueries().at(-1)?.min_duration_ms, undefined);
  await typeDuration('1');
  await click(button('requestTracing.reset'));
  await act(async () => wait(420));
  assert.equal(listQueries().length, 5);
  assert.deepEqual(JSON.parse(JSON.stringify(listQueries().at(-1))), {
    window: '24h'
  });
});

test('retrying a failed search reveals an invalid edit before querying again', async (t) => {
  request.mock.mockImplementation(async (path) => {
    if (path.endsWith('/capabilities')) return enabled;
    throw { response: { status: 503 } };
  });
  await mount(t);
  await typeIdentifier('x'.repeat(256));
  await click(button('requestTracing.retry'));
  assert.equal(document.activeElement?.id, 'q');
  await expectValidation(t, 'invalidIdentifier');
  assert.equal(listQueries().length, 1);
  await typeIdentifier('corrected');
  await click(button('requestTracing.retry'));
  await act(async () => wait(420));
  assert.equal(listQueries().length, 2);
  assert.equal(listQueries().at(-1)?.q, 'corrected');
});

test('blocked filter changes and load more focus invalid fields and retain all edits', async (t) => {
  request.mock.mockImplementation(async (path) =>
    path.endsWith('/capabilities')
      ? enabled
      : {
          items: [row],
          next_query: { start: 10, end: 30, original_end: 60, page_size: 20 }
        }
  );
  await mount(t);
  await typeIdentifier('x'.repeat(256));
  await select('window', '1h', 'modelMonitoring');
  assert.equal(document.activeElement?.id, 'q');
  await expectValidation(t, 'invalidIdentifier');
  await typeDuration('-1');
  await typeIdentifier('corrected');
  await select('instance', '1');
  assert.equal(document.activeElement?.id, 'min_duration_ms');
  await select('httpStatus', '5xx');
  await act(async () => button('requestTracing.loadMore').focus());
  await click(button('requestTracing.loadMore'));
  assert.equal(document.activeElement?.id, 'min_duration_ms');
  await expectValidation(t, 'invalidDuration');
  assert.equal(listQueries().length, 1);
  await typeDuration('100');
  await act(async () => wait(420));
  assert.deepEqual(listQueries().slice(1), [
    {
      window: '1h',
      instance_id: 1,
      http_status: '5xx',
      q: 'corrected',
      min_duration_ms: 100
    }
  ]);
});

test('editing the other text filter preserves focus, validation and both drafts', async (t) => {
  request.mock.mockImplementation(async (path) =>
    path.endsWith('/capabilities') ? enabled : page
  );
  await mount(t);
  await typeDuration('-1');
  const identifier = document.querySelector<HTMLInputElement>('#q')!;
  await act(async () => identifier.focus());
  await typeIdentifier('pending-id');
  await act(async () => wait(420));
  await expectValidation(t, 'invalidDuration');
  assert.equal(document.activeElement, identifier);
  assert.equal(listQueries().length, 1);

  await typeDuration('150');
  await act(async () => wait(420));
  assert.equal(listQueries().length, 2);
  assert.equal(listQueries()[1]?.q, 'pending-id');
  assert.equal(listQueries()[1]?.min_duration_ms, 150);
});

test('invalid millisecond values do not run a broader query', async (t) => {
  request.mock.mockImplementation(async (path) =>
    path.endsWith('/capabilities') ? enabled : page
  );
  await mount(t);
  for (const value of ['0', '-1', '3.5', 'abc', '2147483648']) {
    await typeDuration(value);
    await click(button('requestTracing.search'));
    await expectValidation(t, 'invalidDuration');
  }
  await select('httpStatus', '5xx');
  await act(async () => wait(420));
  assert.equal(listQueries().length, 1);
  await typeDuration('2147483647');
  await click(button('requestTracing.search'));
  assert.equal(listQueries().at(-1)?.min_duration_ms, 2147483647);
  assert.equal(listQueries().at(-1)?.http_status, '5xx');
});

test('distinct entries with the same request ID open their own details and filter edits close the drawer', async (t) => {
  const pendingDetail = Promise.withResolvers<unknown>();
  request.mock.mockImplementation(async (path) => {
    if (path.endsWith('/capabilities')) return enabled;
    if (path.endsWith('/request-traces'))
      return { items: [row, { ...row, entry_span_id: 'another' }] };
    return pendingDetail.promise;
  });
  await mount(t);
  const matches = buttons().filter(
    (item) => item.textContent === row.request_id
  );
  assert.equal(matches.length, 2);
  await click(matches[1]);
  const call = request.mock.calls.at(-1)!.arguments;
  assert.deepEqual(call[1].params, {
    scope: 'platform',
    entry_span_id: 'another'
  });
  assert.ok(document.querySelector('[role="dialog"]'));
  await select('httpStatus', 'disconnected');
  assert.ok(call[1].signal.aborted);
  assert.equal(document.querySelector('[role="dialog"]'), null);
});

test('request filters and scoped detail IDs use separate query contracts', async () => {
  request.mock.mockImplementation(async () => ({}));
  const signal = new AbortController().signal;
  await getTraceRecords(4, { range: { window: '24h' } }, signal);
  await getTraceRecords(
    4,
    { range: { start: 12, end: 34 }, http_status: '3xx', min_duration_ms: 100 },
    signal
  );
  await getTraceDetail(4, row, signal);
  await getTraceDetail(4, { ...row, entry_span_id: null }, signal);
  const args = request.mock.calls.map(({ arguments: [path, options] }) => [
    path,
    JSON.parse(JSON.stringify(options.params))
  ]);
  assert.deepEqual(args, [
    ['/models/4/request-traces', { window: '24h' }],
    [
      '/models/4/request-traces',
      { start: 12, end: 34, http_status: '3xx', min_duration_ms: 100 }
    ],
    [
      '/models/4/request-traces/abc',
      { scope: 'platform', entry_span_id: 'entry' }
    ],
    ['/models/4/request-traces/abc', { request_id: 'trace-request' }]
  ]);
});

test('HTTP cells show a dot and code, or that the client left, with the rest available on focus', async (t) => {
  const items = [
    { ...row, response_flags: 'DC, UT' },
    { ...row, entry_span_id: 'second', status_code: 0, response_flags: 'DC' },
    {
      ...row,
      entry_span_id: 'third',
      status_code: 499,
      response_flags: 'DCC, UTC'
    },
    { ...row, entry_span_id: 'fourth', status_code: null, outcome: null },
    { ...row, entry_span_id: 'ok', outcome: null },
    { ...row, entry_span_id: 'redirect', status_code: 302 },
    {
      ...row,
      entry_span_id: 'timeout',
      status_code: 504,
      response_flags: 'URX,UT'
    },
    { ...row, entry_span_id: 'interrupted', response_flags: 'DC' }
  ];
  request.mock.mockImplementation(async (path) =>
    path.endsWith('/capabilities') ? enabled : { ...page, items }
  );
  await mount(t);
  assert.deepEqual(
    Array.from(
      document.querySelectorAll('[data-column]'),
      (el) => el.textContent
    ),
    ['request', 'endpoint', 'httpStatus', 'elapsed', 'tokens', 'startedAt'].map(
      (key) => `requestTracing.${key}`
    )
  );
  const statuses = document.querySelectorAll('[data-cell="status_code"]');
  assert.deepEqual(
    Array.from(statuses, (cell) => [
      cell.textContent,
      cell.querySelector('[data-tone]')?.getAttribute('data-tone')
    ]),
    [
      ['requestTracing.disconnected', 'warning'],
      ['requestTracing.disconnected', 'warning'],
      ['499', 'error'],
      ['—', undefined],
      ['200', 'success'],
      ['302', 'inactive'],
      ['504', 'error'],
      ['requestTracing.disconnected', 'warning']
    ]
  );
  assert.ok(!content().includes('requestTracing.success'));
  assert.equal(statuses[2].querySelector('[tabindex]'), null);
  for (const [index, notes] of [
    [0, ['requestTracing.httpStatus: 200', 'requestTracing.upstreamTimeout']],
    [1, ['requestTracing.disconnectedBeforeHeaders']],
    [6, ['requestTracing.upstreamTimeout']],
    [7, ['requestTracing.httpStatus: 200']]
  ] as const) {
    const trigger =
      statuses[index].querySelector<HTMLElement>('[tabindex="0"]');
    assert.ok(trigger);
    await act(async () => trigger.focus());
    await t.waitFor(() => {
      const tip = document.querySelector('[role="tooltip"]');
      for (const note of notes) {
        assert.ok(tip?.textContent?.includes(note));
      }
    });
    await act(async () => trigger.blur());
  }
});

test('a detail loading from a list row shows HTTP status before the computed business outcome', async (t) => {
  const pendingDetail = Promise.withResolvers<unknown>();
  request.mock.mockImplementation(async (path) => {
    if (path.endsWith('/capabilities')) return enabled;
    if (path.endsWith('/request-traces')) return { ...page, items: [row] };
    return pendingDetail.promise;
  });
  await mount(t);
  await click(button('trace-request'));
  const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
  assert.ok(dialog.textContent?.includes('200'));
  assert.ok(!dialog.textContent?.includes('requestTracing.success'));
  assert.ok(!dialog.textContent?.includes('requestTracing.error'));
  await act(async () =>
    pendingDetail.resolve({
      request: { ...row, outcome: 'error' },
      spans: [],
      span_count: 0
    })
  );
  assert.ok(dialog.textContent?.includes('requestTracing.error 200'));
});

test('a plugin can add to the top of a request once its spans are read', async (t) => {
  const pendingDetail = Promise.withResolvers<unknown>();
  plugin = {
    components: {
      RequestTraceSummary: ({ context }: any) =>
        createElement('p', null, `spans: ${context.detail.span_count}`)
    }
  };
  request.mock.mockImplementation(async (path) => {
    if (path.endsWith('/capabilities')) return enabled;
    if (path.endsWith('/request-traces')) return { ...page, items: [row] };
    return pendingDetail.promise;
  });
  await mount(t);
  await click(button('trace-request'));
  const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
  assert.ok(!dialog.textContent?.includes('spans:'));
  await act(async () =>
    pendingDetail.resolve({ request: row, spans: [], span_count: 0 })
  );
  const shown = dialog.textContent!;
  assert.ok(shown.includes('spans: 0'));
  assert.ok(
    shown.indexOf('requestTracing.requestMetrics') < shown.indexOf('spans: 0')
  );
  assert.ok(
    shown.indexOf('spans: 0') < shown.indexOf('requestTracing.traceWaterfall')
  );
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

test('an oversized request ID cannot trigger a search or silently lose characters', async (t) => {
  request.mock.mockImplementation(async (path, options) => {
    if (path.endsWith('/capabilities')) return enabled;
    if (!options.params?.q) return page;
    throw {
      response: {
        status: 400,
        data: { details: { code: 'trace_request_id_too_long' } }
      }
    };
  });
  await mount(t);
  await search('a'.repeat(256));
  await act(async () => wait(420));
  assert.equal(listQueries().length, 1);
  await expectValidation(t, 'invalidIdentifier');
  await search('中'.repeat(255));
  assert.equal(listQueries().length, 2);
  assert.ok(content().includes('requestTracing.identifierTooLong'));
});

test('an empty batch with a continuation offers more samples', async (t) => {
  request.mock.mockImplementation(async (path, options) => {
    if (path.endsWith('/capabilities')) return enabled;
    if (options.params?.page_size) return { items: [row] };
    return {
      items: [],
      next_query: { start: 30, end: 60, original_end: 90, page_size: 40 }
    };
  });
  await mount(t);
  assert.ok(content().includes('requestTracing.emptyBatch'));
  assert.ok(!content().includes('requestTracing.noRecords'));
  await click(button('requestTracing.loadMore'));
  assert.ok(content().includes(row.request_id!));
});

test('duration cells truncate only the labels and keep both measurements visible', async (t) => {
  const items = [
    { ...row, duration_ms: 123000, request_metrics: { ttft_ms: 0 } }
  ];
  request.mock.mockImplementation(async (path) =>
    path.endsWith('/capabilities') ? enabled : { items }
  );
  await mount(t);
  const cell = document.querySelector('[data-cell="duration_ms"]')!;
  assert.deepEqual(
    Array.from(cell.querySelectorAll('[data-auto-tooltip]'), (label) => [
      label.textContent,
      label.nextElementSibling?.textContent
    ]),
    [
      ['requestTracing.duration', '123 s'],
      ['requestTracing.ttft', '0 ms']
    ]
  );
});

test('large samples keep a bounded number of rows mounted and preserve scroll access', async (t) => {
  const items = Array.from({ length: 200 }, (_, i) => ({
    ...row,
    entry_span_id: String(i),
    request_id: 'req-' + i
  }));
  request.mock.mockImplementation(async (path) =>
    path.endsWith('/capabilities') ? enabled : { items }
  );
  await mount(t);
  const visible = () =>
    Array.from(document.querySelectorAll('[data-entry]'), (el) =>
      el.getAttribute('data-entry')
    );
  assert.ok(visible().length < 50);
  assert.equal(visible()[0], '0');
  const scroll = async (top: number) => {
    const table = document.querySelector('section')!;
    await act(async () => {
      table.scrollTop = top;
      table.dispatchEvent(new dom.window.Event('scroll'));
    });
  };
  const viewport = document.querySelector('section')!.parentElement!;
  const height = parseFloat(
    viewport.style.getPropertyValue('--trace-row-height')
  );
  assert.ok(height > 0);
  await scroll(height * 24);
  assert.equal(visible()[0], '16');
  assert.equal(
    viewport.style.getPropertyValue('--trace-before'),
    16 * height + 'px'
  );
  assert.equal(
    viewport.style.getPropertyValue('--trace-after'),
    (200 - 16 - visible().length) * height + 'px'
  );
  await scroll(height * 25);
  assert.equal(visible()[0], '16');
  const table = document.querySelector('section')!;
  await act(async () => {
    for (const index of [50, 24]) {
      table.scrollTop = height * index;
      table.dispatchEvent(new dom.window.Event('scroll'));
    }
  });
  assert.equal(visible()[0], '16');
  await scroll(height * 195);
  assert.equal(visible().at(-1), '199');
  await scroll(0);
  assert.equal(visible()[0], '0');
  assert.equal(listQueries().length, 1);
});

test('load more preserves the scroll position and an unchanged search resets it immediately', async (t) => {
  const items = Array.from({ length: 100 }, (_, i) => ({
    ...row,
    entry_span_id: String(i)
  }));
  const refresh = Promise.withResolvers<typeof page>();
  const batches = [
    {
      items,
      next_query: { start: 10, end: 30, original_end: 60, page_size: 20 }
    },
    { items: [row] },
    refresh.promise
  ];
  request.mock.mockImplementation(async (path) =>
    path.endsWith('/capabilities') ? enabled : batches.shift()
  );
  await mount(t);
  const table = () => document.querySelector('section')!;
  const firstEntry = () =>
    table().querySelector('[data-entry]')?.getAttribute('data-entry');
  await act(async () => {
    table().scrollTop = 3200;
    table().dispatchEvent(new dom.window.Event('scroll'));
  });
  const scrolledEntry = firstEntry();
  assert.notEqual(scrolledEntry, '0');
  await click(button('requestTracing.loadMore'));
  assert.equal(table().scrollTop, 3200);
  assert.equal(firstEntry(), scrolledEntry);
  await click(button('requestTracing.search'));
  assert.deepEqual(listQueries()[2], listQueries()[0]);
  assert.equal(table().scrollTop, 0);
  assert.equal(firstEntry(), '0');
  await act(async () => refresh.resolve(page));
  assert.ok(content().includes('requestTracing.noRecords'));
});

test('dropdown filters requery immediately on selection, abort superseded queries, and Search still refreshes explicitly', async (t) => {
  const pendingQueries: ReturnType<
    typeof Promise.withResolvers<typeof page>
  >[] = [];
  request.mock.mockImplementation(async (path) => {
    if (path.endsWith('/capabilities')) return enabled;
    const deferred = Promise.withResolvers<typeof page>();
    pendingQueries.push(deferred);
    return deferred.promise;
  });
  await mount(t);
  const listCalls = () =>
    request.mock.calls.filter(({ arguments: [path] }) =>
      path.endsWith('/request-traces')
    );
  assert.equal(listCalls().length, 1);

  await select('httpStatus', '5xx');
  assert.equal(listCalls().length, 2);
  assert.ok(listCalls()[0].arguments[1].signal.aborted);
  assert.equal(listQueries().at(-1)?.http_status, '5xx');

  await typeDuration('2500');
  await select('window', '1h', 'modelMonitoring');
  assert.equal(listCalls().length, 3);
  assert.ok(listCalls()[1].arguments[1].signal.aborted);
  assert.equal(listQueries().at(-1)?.window, '1h');

  await act(async () =>
    pendingQueries.at(-1)!.resolve({ ...page, items: [row] })
  );

  // Clearing a dropdown also applies immediately without clicking Search.
  await select('httpStatus', '');
  assert.equal(listCalls().length, 4);
  assert.equal(listQueries().at(-1)?.http_status, undefined);
  await act(async () =>
    pendingQueries.at(-1)!.resolve({ ...page, items: [row] })
  );

  // Clicking Search without changing filters acts as an explicit refresh.
  await click(button('requestTracing.search'));
  assert.equal(listCalls().length, 5);
  assert.equal(listQueries().at(-1)?.min_duration_ms, 2500);
  assert.equal(listQueries().at(-1)?.window, '1h');
});

test('identifier input debounces edits, skips no-op reverts, and cancels pending timers on immediate actions', async (t) => {
  request.mock.mockImplementation(async (path) =>
    path.endsWith('/capabilities') ? enabled : { ...page, items: [row] }
  );
  await mount(t);
  assert.equal(listQueries().length, 1);

  // Rapid keystrokes coalesce into a single debounced request.
  await typeIdentifier('req-');
  await typeIdentifier('req-1');
  await typeIdentifier('req-123');
  assert.equal(listQueries().length, 1);
  await act(async () => {
    await wait(420);
  });
  assert.equal(listQueries().length, 2);
  assert.equal(listQueries().at(-1)?.q, 'req-123');

  // Clearing back to empty triggers a debounced unfiltered query.
  await typeIdentifier('');
  assert.equal(listQueries().length, 2);
  await act(async () => {
    await wait(420);
  });
  assert.equal(listQueries().length, 3);
  assert.equal(listQueries().at(-1)?.q, undefined);

  // Typing and reverting back to the active value within the debounce window skips a redundant scan.
  await typeIdentifier('tmp');
  await typeIdentifier('');
  await act(async () => {
    await wait(420);
  });
  assert.equal(listQueries().length, 3);

  // Selecting a dropdown cancels a pending identifier debounce and sends both values in one query.
  await typeIdentifier('req-combined');
  await select('httpStatus', '4xx');
  assert.equal(listQueries().length, 4);
  assert.equal(listQueries().at(-1)?.q, 'req-combined');
  assert.equal(listQueries().at(-1)?.http_status, '4xx');
  await act(async () => {
    await wait(420);
  });
  assert.equal(listQueries().length, 4);

  // Reset filters cancels a pending identifier debounce.
  await typeIdentifier('req-stale');
  await click(button('requestTracing.reset'));
  assert.equal(listQueries().length, 5);
  assert.equal(listQueries().at(-1)?.q, undefined);
  assert.equal(listQueries().at(-1)?.http_status, undefined);
  await act(async () => {
    await wait(420);
  });
  assert.equal(listQueries().length, 5);
});

test('changing modelId without remounting resets local filters and open details', async (t) => {
  request.mock.mockImplementation(async (path) => {
    if (path.endsWith('/capabilities')) return enabled;
    if (!path.endsWith('/request-traces')) {
      return { request: row, spans: [], span_count: 0 };
    }
    return { items: [row] };
  });
  const root = createRoot(document.getElementById('root')!);
  t.after(() => act(async () => root.unmount()));
  const renderWithoutKey = (modelId: number) =>
    act(async () => {
      root.render(
        createElement(
          ConfigProvider,
          { theme: { token: { motion: false } } },
          createElement(RequestTracesTab, { modelId, tenant })
        )
      );
    });

  await renderWithoutKey(7);
  await select('httpStatus', '5xx');
  await typeDuration('300');
  await search('req-old');
  await click(button('trace-request'));
  assert.ok(document.querySelector('[role="dialog"]'));

  // Switch modelId in place (no key change): local UI state resets to match the fresh fetch.
  await renderWithoutKey(8);
  assert.equal(document.querySelector('[role="dialog"]'), null);
  assert.equal(selectField('httpStatus')?.value, '');
  assert.equal(
    document.querySelector<HTMLInputElement>(
      'input[placeholder="requestTracing.identifierPlaceholder"]'
    )?.value,
    ''
  );
  assert.equal(listQueries().at(-1)?.http_status, undefined);
  assert.equal(listQueries().at(-1)?.q, undefined);
  assert.equal(listQueries().at(-1)?.min_duration_ms, undefined);
  assert.equal(listQueries().at(-1)?.window, '24h');
});

test('a link looks for its request once, not after a reset or on another deployment', async (t) => {
  request.mock.mockImplementation(async (path) =>
    path.endsWith('/capabilities') ? enabled : page
  );
  const root = createRoot(document.getElementById('root')!);
  t.after(() => act(async () => root.unmount()));
  const open = (modelId: number) =>
    act(async () => {
      root.render(
        createElement(RequestTracesTab, {
          modelId,
          tenant,
          initialQuery: 'req-linked'
        })
      );
    });
  const identifier = () =>
    document.querySelector<HTMLInputElement>(
      'input[placeholder="requestTracing.identifierPlaceholder"]'
    )?.value;

  await open(7);
  assert.equal(listQueries().at(-1)?.q, 'req-linked');
  assert.equal(identifier(), 'req-linked');

  await open(8);
  assert.equal(listQueries().at(-1)?.q, undefined);
  assert.equal(identifier(), '');

  await search('req-other');
  await click(button('requestTracing.reset'));
  assert.equal(listQueries().at(-1)?.q, undefined);
  assert.equal(identifier(), '');
});
