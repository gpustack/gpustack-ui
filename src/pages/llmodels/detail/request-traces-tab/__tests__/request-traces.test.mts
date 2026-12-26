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
      formatMessage: ({ id }: { id: string }) => id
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
mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: wrap,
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
        { 'data-pagination-size': pagination?.size },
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
const instanceOptions = () =>
  Array.from(selectField('instance')!.options, (option) => option.value);
const typeIdentifier = async (q: string) => {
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
};
const search = async (q: string) => {
  await typeIdentifier(q);
  await click(button('requestTracing.search'));
};
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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
      if (fail) throw { response: { status: 503 } };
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
  assert.ok(!content().includes('requestTracing.narrowSearch'));
  assert.ok(!content().includes('requestTracing.noRecords'));
  fail = false;
  await click(button('requestTracing.retry'));
  assert.equal(listQueries().at(-1)?.cursor, 'next');
  assert.ok(!content().includes('requestTracing.narrowSearch'));
  assert.ok(content().includes('requestTracing.noRecords'));
  await click(
    document.querySelector<HTMLElement>('.ant-pagination-prev button')!
  );
  assert.equal(listQueries().at(-1)?.cursor, 'first');
  assert.ok(content().includes('trace-request'));
});

test('an empty page with a next cursor keeps forward pagination available', async (t) => {
  request.mock.mockImplementation(async (path, { params }) => {
    if (path.endsWith('/capabilities')) return enabled;
    if (params?.cursor === 'next') return { ...page, items: [row] };
    return { ...page, next_cursor: 'next' };
  });
  await mount(t);
  assert.ok(!content().includes('requestTracing.noRecords'));
  assert.ok(content().includes('requestTracing.emptyPage'));
  await click(
    document.querySelector<HTMLElement>('.ant-pagination-next button')!
  );
  assert.equal(listQueries().at(-1)?.cursor, 'next');
  assert.ok(content().includes('trace-request'));
});

test('changing EPD scope filters the instances, closes the drawer, resets pagination, and retains applicable search conditions', async (t) => {
  roles = ['encoder', 'prefill', 'decode', 'router', 'kv-conductor'].map(
    (name) => ({ name })
  );
  instances = [
    { id: 1, name: 'Current instance', role: 'router' },
    { id: 2, name: 'Prefill', role: 'prefill' },
    { id: 3, name: 'Decode', role: 'decode' },
    { id: 4, name: 'Encoder', role: 'encoder' },
    { id: 5, name: 'KV Conductor', role: 'kv-conductor' },
    { id: 6, name: 'No role', role: null },
    { id: 7, name: 'Unknown', role: 'unknown' }
  ];
  const pendingDetail = Promise.withResolvers<unknown>();
  request.mock.mockImplementation(async (path) => {
    if (path.endsWith('/capabilities')) return enabled;
    if (path.endsWith('/request-traces')) {
      return { ...page, items: [row], next_cursor: 'next' };
    }
    return pendingDetail.promise;
  });
  await mount(t);
  assert.equal(listQueries()[0]?.scope, 'platform');
  assert.deepEqual(instanceOptions(), ['', '1']);
  await select('httpStatus', '5xx');
  await select('instance', '1');
  await select('window', '1h', 'modelMonitoring');
  await search('  Tenant-a/0012  ');
  await click(
    document.querySelector<HTMLElement>('.ant-pagination-next button')!
  );
  assert.equal(listQueries().at(-1)?.cursor, 'next');
  await click(button('trace-request'));
  const detailCall = request.mock.calls.at(-1)!.arguments;
  assert.deepEqual(detailCall[1].params, {
    scope: 'platform',
    entry_span_id: 'entry'
  });
  await select('scope', 'router');
  assert.ok(detailCall[1].signal.aborted);
  assert.equal(document.querySelector('[role="dialog"]'), null);
  assert.deepEqual(instanceOptions(), ['', '1']);
  assert.equal(selectField('instance')?.value, '1');
  assert.equal(selectField('httpStatus')?.value, '5xx');
  assert.deepEqual(JSON.parse(JSON.stringify(listQueries().at(-1))), {
    scope: 'router',
    q: '  Tenant-a/0012  ',
    instance_id: 1,
    http_status: '5xx',
    window: '1h',
    page_size: 10
  });
  await select('scope', 'engine');
  assert.deepEqual(instanceOptions(), ['', '2', '3', '4']);
  assert.equal(selectField('instance')?.value, '');
  assert.equal(selectField('httpStatus'), null);
  assert.deepEqual(JSON.parse(JSON.stringify(listQueries().at(-1))), {
    scope: 'engine',
    q: '  Tenant-a/0012  ',
    window: '1h',
    page_size: 10
  });
  await select('instance', '4');
  await click(button('requestTracing.search'));
  assert.equal(selectField('instance')?.value, '4');
  assert.equal(listQueries().at(-1)?.instance_id, 4);
  await select('scope', 'router');
  assert.equal(selectField('instance')?.value, '');
  assert.equal(selectField('httpStatus')?.value, '');
  assert.equal(listQueries().at(-1)?.scope, 'router');
  assert.equal(listQueries().at(-1)?.instance_id, undefined);
  assert.equal(listQueries().at(-1)?.http_status, undefined);
  assert.equal(listQueries().at(-1)?.cursor, undefined);
  await select('httpStatus', 'disconnected');
  await click(button('requestTracing.search'));
  assert.equal(listQueries().at(-1)?.http_status, 'disconnected');
  await click(button('trace-request'));
  assert.deepEqual(request.mock.calls.at(-1)?.arguments[1].params, {
    scope: 'router',
    entry_span_id: 'entry'
  });
  await click(button('Close'));
  await click(button('requestTracing.reset'));
  assert.equal(selectField('scope')?.value, 'platform');
  assert.equal(listQueries().at(-1)?.scope, 'platform');
  assert.equal(listQueries().at(-1)?.q, undefined);
});

test('a non-PD instance remains selected across platform and engine scopes', async (t) => {
  request.mock.mockImplementation(async (path) =>
    path.endsWith('/capabilities') ? enabled : page
  );
  await mount(t);
  assert.deepEqual(instanceOptions(), ['', '1']);
  await select('instance', '1');
  await select('scope', 'engine');
  assert.deepEqual(instanceOptions(), ['', '1']);
  assert.equal(selectField('instance')?.value, '1');
  assert.equal(listQueries().at(-1)?.instance_id, 1);
  await select('scope', 'router');
  assert.deepEqual(instanceOptions(), ['']);
  assert.equal(selectField('instance')?.value, '');
  assert.equal(listQueries().at(-1)?.instance_id, undefined);
});

test('trace requests send the selected time range and identify details by scope and entry span', async () => {
  request.mock.mockImplementation(async () => ({}));
  const signal = new AbortController().signal;
  await getTraceRecords(
    4,
    { scope: 'platform', range: { window: '24h' } },
    signal
  );
  await getTraceRecords(
    4,
    { scope: 'router', range: { start: 12, end: 34 }, http_status: '3xx' },
    signal
  );
  await getTraceDetail(4, row, 'router', signal);
  await getTraceDetail(4, { ...row, entry_span_id: null }, 'platform', signal);
  const args = request.mock.calls.map(({ arguments: [path, options] }) => [
    path,
    JSON.parse(JSON.stringify(options.params))
  ]);
  assert.deepEqual(args, [
    [
      '/models/4/request-traces',
      { scope: 'platform', window: '24h', page_size: 10 }
    ],
    [
      '/models/4/request-traces',
      { scope: 'router', start: 12, end: 34, http_status: '3xx', page_size: 10 }
    ],
    [
      '/models/4/request-traces/abc',
      { scope: 'router', entry_span_id: 'entry' }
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

test('only a list 503 with the trace search limit code asks users to narrow their search', async (t) => {
  let code = 'trace_query_unavailable';
  request.mock.mockImplementation(async (path) => {
    if (path.endsWith('/capabilities')) return enabled;
    throw { response: { status: 503, data: { details: { code } } } };
  });
  await mount(t);
  assert.ok(content().includes('requestTracing.queryFailed'));
  assert.ok(!content().includes('requestTracing.narrowSearch'));

  code = 'trace_search_limit';
  await click(button('requestTracing.retry'));
  assert.ok(content().includes('requestTracing.queryFailed'));
  assert.ok(content().includes('requestTracing.narrowSearch'));
  assert.ok(button('requestTracing.retry'));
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

  await select('instance', '1');
  assert.equal(listCalls().length, 3);
  assert.ok(listCalls()[1].arguments[1].signal.aborted);
  assert.equal(listQueries().at(-1)?.instance_id, 1);

  await select('window', '1h', 'modelMonitoring');
  assert.equal(listCalls().length, 4);
  assert.ok(listCalls()[2].arguments[1].signal.aborted);
  assert.equal(listQueries().at(-1)?.window, '1h');

  await act(async () =>
    pendingQueries.at(-1)!.resolve({ ...page, items: [row] })
  );

  // Clearing a dropdown also applies immediately without clicking Search.
  await select('httpStatus', '');
  assert.equal(listCalls().length, 5);
  assert.equal(listQueries().at(-1)?.http_status, undefined);
  await act(async () =>
    pendingQueries.at(-1)!.resolve({ ...page, items: [row] })
  );

  // Clicking Search without changing filters acts as an explicit refresh.
  await click(button('requestTracing.search'));
  assert.equal(listCalls().length, 6);
  assert.equal(listQueries().at(-1)?.instance_id, 1);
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

test('pagination exposes a bounded page-size selector, resets cursors on size change, and stays visible for non-default sizes', async (t) => {
  request.mock.mockImplementation(async (path, { params }) => {
    if (path.endsWith('/capabilities')) return enabled;
    if (!path.endsWith('/request-traces')) {
      return { request: row, spans: [], span_count: 0 };
    }
    if (params?.page_size === 20) {
      return { items: [row], cursor: 'first-20', next_cursor: null };
    }
    if (params?.cursor === 'next-10') {
      return { items: [row], cursor: 'next-10', next_cursor: null };
    }
    return { items: [row], cursor: 'first-10', next_cursor: 'next-10' };
  });
  await mount(t);
  assert.equal(lastPagination?.showSizeChanger, true);
  assert.deepEqual(lastPagination?.pageSizeOptions, [10, 20, 50]);
  assert.equal(lastPagination?.hideOnSinglePage, true);
  assert.ok(document.querySelector('.ant-pagination-options-size-changer'));

  // Advance to page 2, open details, then change page size to 20.
  await click(
    document.querySelector<HTMLElement>('.ant-pagination-next button')!
  );
  assert.equal(listQueries().at(-1)?.cursor, 'next-10');
  assert.equal(listQueries().at(-1)?.page_size, 10);
  await click(button('trace-request'));
  assert.ok(document.querySelector('[role="dialog"]'));

  await act(async () => {
    lastPagination.onChange(2, 20);
  });
  assert.equal(document.querySelector('[role="dialog"]'), null);
  assert.equal(listQueries().at(-1)?.page_size, 20);
  assert.equal(listQueries().at(-1)?.cursor, undefined);
  assert.equal(lastPagination?.current, 1);
  assert.equal(lastPagination?.pageSize, 20);
  // Even when a larger page size fits on one page, keep the pager visible so the user can switch back.
  assert.equal(lastPagination?.hideOnSinglePage, false);
  assert.ok(document.querySelector('.ant-pagination'));

  // Switching back to the default page size on a single-page response hides the pager again.
  request.mock.mockImplementation(async (path) =>
    path.endsWith('/capabilities')
      ? enabled
      : { items: [row], cursor: 'only-10', next_cursor: null }
  );
  await act(async () => {
    lastPagination.onChange(1, 10);
  });
  assert.equal(listQueries().at(-1)?.page_size, 10);
  assert.equal(lastPagination?.hideOnSinglePage, true);
  assert.equal(document.querySelector('.ant-pagination'), null);
});

test('changing modelId without remounting resets local filters, pagination, and open details', async (t) => {
  request.mock.mockImplementation(async (path, { params }) => {
    if (path.endsWith('/capabilities')) return enabled;
    if (!path.endsWith('/request-traces')) {
      return { request: row, spans: [], span_count: 0 };
    }
    return {
      items: [row],
      cursor: `first-${params?.page_size ?? 10}`,
      next_cursor: 'next'
    };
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
  await typeIdentifier('req-old');
  await act(async () => {
    lastPagination.onChange(1, 20);
  });
  await click(
    document.querySelector<HTMLElement>('.ant-pagination-next button')!
  );
  await click(button('trace-request'));
  assert.ok(document.querySelector('[role="dialog"]'));
  assert.equal(lastPagination?.current, 2);
  assert.equal(lastPagination?.pageSize, 20);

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
  assert.equal(lastPagination?.current, 1);
  assert.equal(lastPagination?.pageSize, 10);
  assert.equal(listQueries().at(-1)?.http_status, undefined);
  assert.equal(listQueries().at(-1)?.q, undefined);
  assert.equal(listQueries().at(-1)?.page_size, 10);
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
