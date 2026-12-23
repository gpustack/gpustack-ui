import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

const summaries = mock.fn(async (_ids: number[]) => new Map());
mock.module(new URL('../../apis/observations.ts', import.meta.url).href, {
  namedExports: { summaries }
});
mock.module(
  new URL('../../../llmodels/hooks/use-monitoring-tenant.ts', import.meta.url)
    .href,
  { namedExports: { useMonitoringTenant: () => 'org' } }
);
mock.module(
  new URL('../../../llmodels/model-changes.ts', import.meta.url).href,
  { namedExports: { modelTenantKey: () => 'org' } }
);

const dom = new JSDOM('<div id="root"></div>', { pretendToBeVisual: true });
const { window } = dom;
Object.defineProperties(globalThis, {
  window: { configurable: true, value: window },
  document: { configurable: true, value: window.document },
  navigator: { configurable: true, value: window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => window.close());

const { useRouteObservations } = await import('../use-observation.ts');

test('only explicit refreshes, new IDs and visible minute ticks query the route summary', async () => {
  const timers = mock.method(window, 'setInterval', () => 1);
  const timeouts = mock.method(window, 'setTimeout', () => 1);
  const Harness = ({ id, token }: { id: number; token: number }) => {
    useRouteObservations([id], token);
    return null;
  };
  const root = createRoot(document.getElementById('root')!);
  const render = async (id: number, token: number) =>
    act(async () => {
      root.render(createElement(Harness, { id, token }));
    });
  await render(4, 1);
  await render(4, 1);
  await render(4, 1);
  assert.equal(summaries.mock.callCount(), 1);
  assert.equal(timeouts.mock.callCount(), 0);
  assert.equal(timers.mock.calls[0].arguments[1], 60000);
  const tick = timers.mock.calls[0].arguments[0] as () => void;
  Object.defineProperty(document, 'hidden', {
    value: true,
    configurable: true
  });
  await act(async () => {
    tick();
  });
  assert.equal(summaries.mock.callCount(), 1);
  Object.defineProperty(document, 'hidden', {
    value: false,
    configurable: true
  });
  await act(async () => {
    tick();
  });
  assert.equal(summaries.mock.callCount(), 2);
  await render(4, 2);
  assert.equal(timeouts.mock.callCount(), 1);
  const refresh = timeouts.mock.calls[0].arguments[0] as () => void;
  await act(async () => {
    refresh();
  });
  assert.equal(summaries.mock.callCount(), 3);
  await render(5, 3);
  assert.equal(summaries.mock.callCount(), 4);
  assert.equal(timeouts.mock.callCount(), 1);
  await act(async () => root.unmount());
});
