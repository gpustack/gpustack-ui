import dayjs from 'dayjs';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, beforeEach, mock, test, type TestContext } from 'node:test';
import { act, createElement as h } from 'react';
import type {
  ObservationWindow,
  UsageEvidence
} from '../../config/observations';

const dom = new JSDOM('<div id="root"></div>', { pretendToBeVisual: true });
const win = dom.window;
win.matchMedia = (media) => ({
  matches: false,
  media,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false
});
Object.assign(globalThis, {
  window: win,
  document: win.document,
  HTMLElement: win.HTMLElement,
  SVGElement: win.SVGElement,
  ShadowRoot: win.ShadowRoot,
  Element: win.Element,
  Node: win.Node,
  matchMedia: win.matchMedia,
  getComputedStyle: win.getComputedStyle,
  IS_REACT_ACT_ENVIRONMENT: true
});
after(() => win.close());

type RequestOptions = {
  signal: AbortSignal;
  params: { window_minutes: ObservationWindow; retry_timeout?: boolean };
};
const request = mock.fn(
  async (
    _url: string,
    { params: { window_minutes: size } }: RequestOptions
  ): Promise<unknown> => {
    const counts = {
      requests: 1,
      primary_success: 1,
      backup_requests: 0,
      backup_success: 0,
      no_success: 0,
      unknown: 0
    };
    const end = Date.parse('2026-12-23T01:30:00Z');
    const minutes = Array.from({ length: size }, (_, i) => ({
      ...counts,
      start: new Date(end - (size - i) * 60000).toISOString()
    }));
    return {
      route_id: 9,
      usage: {
        status: 'available',
        start: minutes[0].start,
        end: new Date(end).toISOString()
      },
      window: { ...counts, requests: size, primary_success: size },
      minutes,
      targets: []
    };
  }
);
const onClose = mock.fn();
beforeEach(() => {
  request.mock.resetCalls();
  onClose.mock.resetCalls();
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    GSDrawer: ({ title, onClose, children }: any) =>
      h(
        'section',
        null,
        h('header', null, title, h('button', { onClick: onClose }, 'close')),
        children
      ),
    ThemeTag: 'span',
    useBodyScroll: () => ({ saveScrollHeight() {}, restoreScrollHeight() {} })
  }
});
mock.module('@umijs/max', {
  namedExports: {
    request,
    Link: 'a',
    useAccess: () => ({}),
    useIntl: () => ({
      formatMessage: (
        { id }: { id: string },
        args: Record<string, unknown> = {}
      ) => [id, ...Object.values(args)].join(' ')
    })
  }
});
mock.module(
  new URL('../../../llmodels/hooks/use-monitoring-tenant.ts', import.meta.url)
    .href,
  { namedExports: { useMonitoringTenant: () => 'org' } }
);
mock.module(
  new URL('../../../llmodels/model-changes.ts', import.meta.url).href,
  {
    namedExports: { modelTenantKey: () => 'org' }
  }
);
mock.module(
  new URL('../../../../hooks/use-cool-colors.ts', import.meta.url).href,
  {
    defaultExport: () => () => ['blue', 'green']
  }
);
mock.module(new URL('../observation-cells.tsx', import.meta.url).href, {
  namedExports: { CapacityCell: () => null, StateCell: () => null }
});

const { createRoot } = await import('react-dom/client');
const { default: ObservationDrawer } =
  await import('../observation-drawer.tsx');

const container = document.getElementById('root')!;
async function openDrawer(t: TestContext) {
  const root = createRoot(container);
  t.after(async () => {
    await act(async () => root.unmount());
  });
  await act(async () =>
    root.render(
      h(ObservationDrawer, {
        routeId: 9,
        name: 'large-model',
        modelList: [],
        onClose
      })
    )
  );
}

function windowOption(minutes: ObservationWindow) {
  const label = [...container.querySelectorAll('label')].find(
    (el) => el.textContent === 'routes.observe.minutes ' + minutes
  );
  const option = label?.querySelector<HTMLInputElement>('input[type="radio"]');
  assert.ok(option);
  return option;
}

function requestedWindows() {
  return request.mock.calls.map(({ arguments: [url, options] }) => {
    assert.equal(url, '/model-route-observations/9');
    return options.params.window_minutes;
  });
}

function limited(limit_reason: UsageEvidence['limit_reason']) {
  return {
    route_id: 9,
    usage: {
      status: 'limited',
      limit_reason,
      start: '2026-12-23T01:15:00Z',
      end: '2026-12-23T01:30:00Z'
    }
  };
}

test('a timeout keeps both time bounds and waits for an explicit retry', async (t) => {
  const timers = t.mock.method(win, 'setInterval', () => 1);
  const response = limited('timeout');
  request.mock.mockImplementationOnce(async () => response);
  await openDrawer(t);
  const interval = [response.usage.start, response.usage.end]
    .map((value) => dayjs(value).format('YYYY-MM-DD HH:mm:ss'))
    .join(' – ');
  assert.ok(container.textContent!.includes(interval));
  const tick = timers.mock.calls.find((call) => call.arguments[1] === 60000)!
    .arguments[0] as () => void;
  await act(async () => {
    tick();
    document.dispatchEvent(new win.Event('visibilitychange'));
  });
  assert.equal(request.mock.callCount(), 1);
  assert.equal(
    request.mock.calls[0].arguments[1].params.retry_timeout,
    undefined
  );
  await act(async () =>
    container
      .querySelector<HTMLButtonElement>(
        'header [aria-label="routes.observe.refresh"]'
      )!
      .click()
  );
  assert.equal(request.mock.calls[1].arguments[1].params.retry_timeout, true);
  assert.match(container.textContent!, /routes\.observe\.trend/);
});

for (const attempts of [true, false]) {
  test(`partial data hides unconfirmed backup totals (missing attempts: ${attempts})`, async (t) => {
    const counts = {
      requests: 1,
      primary_success: 0,
      no_success: 1,
      backup_requests: 0,
      backup_success: 0,
      unknown: 0
    };
    const { start, end } = limited(null).usage;
    request.mock.mockImplementationOnce(async () => ({
      route_id: 9,
      usage: {
        status: 'partial',
        start,
        end,
        attempts_may_be_missing: attempts
      },
      window: counts,
      minutes: [{ start, ...counts }],
      targets: []
    }));
    await openDrawer(t);
    assert.ok(
      container.textContent!.includes(
        'routes.observe.hint.' + (attempts ? 'attempts' : 'partial')
      )
    );
    assert.deepEqual(
      [...container.querySelectorAll('.ant-statistic-content')].map(
        (el) => el.textContent
      ),
      ['1', '—', '—']
    );
    assert.doesNotMatch(
      container.textContent!,
      /0%|routes\.observe\.backup_success 0/
    );
  });
}

test('refresh follows the route name in the shared drawer title and does not close it', async (t) => {
  await openDrawer(t);
  const refresh = container.querySelector<HTMLButtonElement>(
    'header [aria-label="routes.observe.refresh"]'
  );
  assert.ok(refresh);
  assert.match(refresh.previousElementSibling!.textContent!, /large-model$/);
  assert.equal(request.mock.callCount(), 1);
  await act(async () => refresh.click());
  assert.equal(request.mock.callCount(), 2);
  assert.equal(onClose.mock.callCount(), 0);
  await act(async () =>
    container.querySelector<HTMLButtonElement>('header > button')!.click()
  );
  assert.equal(onClose.mock.callCount(), 1);
});

test('a one-minute result shows outcomes instead of a single-point trend', async (t) => {
  await openDrawer(t);
  assert.match(container.textContent!, /routes\.observe\.trend/);
  await act(async () => windowOption(1).click());
  assert.match(container.textContent!, /routes\.observe\.outcomes/);
  assert.doesNotMatch(container.textContent!, /routes\.observe\.trend/);
  await act(async () => windowOption(5).click());
  assert.match(container.textContent!, /routes\.observe\.trend/);
  assert.doesNotMatch(container.textContent!, /routes\.observe\.outcomes/);
  assert.deepEqual(requestedWindows(), [15, 1, 5]);
});

test('the drawer scopes data to the selected window and ignores a late response', async (t) => {
  let finishFive!: (result: unknown) => void;
  const pending = new Promise((resolve) => {
    finishFive = resolve;
  });
  request.mock.mockImplementationOnce(async () => limited('volume'), 0);
  request.mock.mockImplementationOnce(() => pending, 1);
  request.mock.mockImplementationOnce(async () => limited('timeout'), 2);
  await openDrawer(t);
  assert.equal(windowOption(15).checked, true);
  assert.deepEqual(requestedWindows(), [15]);
  assert.match(container.textContent!, /routes\.observe\.hint\.volume/);
  await act(async () => windowOption(5).click());
  assert.equal(windowOption(5).checked, true);
  assert.doesNotMatch(container.textContent!, /routes\.observe\.hint\.volume/);
  const signal = request.mock.calls[1].arguments[1].signal;
  assert.equal(signal.aborted, false);
  await act(async () => windowOption(1).click());
  assert.equal(signal.aborted, true);
  assert.deepEqual(requestedWindows(), [15, 5, 1]);
  await act(async () => finishFive(limited('volume')));
  assert.equal(windowOption(1).checked, true);
  assert.match(container.textContent!, /routes\.observe\.hint\.timeout/);
  assert.doesNotMatch(container.textContent!, /routes\.observe\.hint\.volume/);
  await act(async () =>
    container
      .querySelector<HTMLButtonElement>(
        'header [aria-label="routes.observe.refresh"]'
      )!
      .click()
  );
  assert.deepEqual(requestedWindows(), [15, 5, 1, 1]);
});

test('volume and timeout limits offer only smaller windows, without an automatic retry', async (t) => {
  const shortcuts = () =>
    [...container.querySelectorAll('button')].filter((button) =>
      button.textContent?.startsWith('routes.observe.viewMinutes')
    );
  request.mock.mockImplementationOnce(async () => limited('volume'), 0);
  request.mock.mockImplementationOnce(async () => limited('timeout'), 1);
  request.mock.mockImplementationOnce(async () => limited(null), 2);
  await openDrawer(t);
  assert.deepEqual(requestedWindows(), [15]);
  assert.deepEqual(
    shortcuts().map((button) => button.textContent),
    ['routes.observe.viewMinutes 5', 'routes.observe.viewMinutes 1']
  );
  await act(async () => shortcuts()[0].click());
  assert.equal(windowOption(5).checked, true);
  assert.match(container.textContent!, /routes\.observe\.hint\.timeout/);
  assert.deepEqual(
    shortcuts().map((button) => button.textContent),
    ['routes.observe.viewMinutes 1']
  );
  await act(async () => shortcuts()[0].click());
  assert.equal(windowOption(1).checked, true);
  assert.match(container.textContent!, /routes\.observe\.hint\.limited/);
  assert.equal(shortcuts().length, 0);
  assert.deepEqual(requestedWindows(), [15, 5, 1]);
});
