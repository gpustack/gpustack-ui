import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, mock, test } from 'node:test';
import { act, createElement, Fragment, useRef } from 'react';
import { createRoot } from 'react-dom/client';

const dom = new JSDOM('<div id="root"></div>');
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  IS_REACT_ACT_ENVIRONMENT: true
});
after(() => dom.window.close());

const passChildren = ({ children }: any) =>
  createElement(Fragment, null, children);
// Never settles unless a test says so, as a request that is still in flight.
const pending = () => new Promise<any>(() => {});
const queryGPUAllocations = mock.fn<(...args: any[]) => Promise<any>>(pending);

// The real request hooks, so that cancelling behaves as it does in the app.
// `tslib` is pinned to its CommonJS build: under the runner's import condition
// `require` would resolve to a wrapper that it cannot load.
const require = createRequire(import.meta.url);
const requireFromAhooks = createRequire(require.resolve('ahooks'));
mock.module(requireFromAhooks.resolve('tslib'), {
  namedExports: requireFromAhooks('tslib/tslib.js')
});
mock.module('ahooks', {
  namedExports: {
    useMemoizedFn: require('ahooks/lib/useMemoizedFn').default,
    useRequest: require('ahooks/lib/useRequest').default
  }
});
const { useQueryData } =
  await import('../../../../../node_modules/@gpustack/core-ui/dist/lib/hooks/use-query-data-list.es.js');
mock.module('@gpustack/core-ui', {
  namedExports: {
    useQueryData,
    AutoTooltip: passChildren,
    OverlayScroller: passChildren,
    ProgressBar: ({ percent }: any) => createElement('i', null, `${percent}%`),
    StatusDot: ({ statusValue }: any) =>
      createElement('em', null, statusValue.text)
  }
});
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module('antd', {
  namedExports: {
    Button: ({ children, onClick }: any) =>
      createElement('button', { 'data-retry': true, onClick }, children),
    Divider: () => null,
    Flex: ({ children, onClick }: any) =>
      createElement('div', { onClick }, children),
    // Keeps rendering its content after closing, as antd does while the popover
    // fades out.
    Popover: ({ children, content, open, onOpenChange }: any) => {
      const opened = useRef(false);
      opened.current ||= open;
      return createElement(
        Fragment,
        null,
        createElement(
          'div',
          { onClickCapture: () => onOpenChange(!open) },
          children
        ),
        opened.current
          ? createElement('section', { hidden: !open }, content)
          : null
      );
    },
    Spin: ({ children, spinning = true }: any) =>
      createElement(
        Fragment,
        null,
        spinning ? createElement('b', { 'data-spin': true }) : null,
        children
      ),
    Typography: {
      Link: ({ children, href }: any) => createElement('a', { href }, children),
      Text: passChildren
    }
  }
});
mock.module(
  new URL('../../../_components/monitoring/index.ts', import.meta.url).href,
  { namedExports: { HelpTooltip: () => null } }
);
mock.module(
  new URL('../../../llmodels/config/index.ts', import.meta.url).href,
  {
    namedExports: {
      InstanceStatusMapValue: { running: 'Running' },
      status: { running: 'success', unknown: 'inactive' }
    }
  }
);
mock.module(new URL('../../apis/index.ts', import.meta.url).href, {
  namedExports: { queryGPUAllocations }
});
mock.module(
  new URL('../gpu-allocation-cell.module.less', import.meta.url).href,
  { defaultExport: {} }
);

const GPUAllocationCell = (await import('../gpu-allocation-cell.tsx')).default;
const GiB = 1024 ** 3;
const memory = { total: 24 * GiB, allocated: 18 * GiB, allocatable: 6 * GiB };

const mount = async (t: any, props: any = {}, response = pending) => {
  queryGPUAllocations.mock.resetCalls();
  queryGPUAllocations.mock.mockImplementation(response);
  const onRowClick = mock.fn();
  const container = document.getElementById('root')!;
  const root = createRoot(container);
  const render = async (next: any = {}) =>
    act(async () =>
      root.render(
        createElement(
          'div',
          { onClick: onRowClick },
          createElement(GPUAllocationCell, {
            gpuId: 'w1:cuda:0',
            index: 0,
            memory,
            ...props,
            ...next
          })
        )
      )
    );
  await render();
  t.after(async () => act(async () => root.unmount()));
  const click = async (selector: string) =>
    act(async () => container.querySelector<HTMLElement>(selector)!.click());
  return { container, onRowClick, click, render };
};

const allocations = {
  total: 24 * GiB,
  system_reserved: 0,
  allocated: 18 * GiB,
  allocatable: 6 * GiB,
  items: [
    {
      model_id: 7,
      model_name: 'qwen',
      model_instance_id: 70,
      model_instance_name: 'qwen-abc',
      state: 'running',
      vram: 12 * GiB
    }
  ],
  hidden_vram: 6 * GiB
};

const isCancelled = (call: number) =>
  Boolean(queryGPUAllocations.mock.calls[call].arguments[1].token.reason);

test('the holders are requested only when the cell is opened', async (t) => {
  const { container, click, onRowClick } = await mount(t);
  assert.match(container.textContent!, /75%/);
  assert.equal(queryGPUAllocations.mock.callCount(), 0);

  await click('button');
  assert.equal(queryGPUAllocations.mock.calls[0].arguments[0], 'w1:cuda:0');
  assert.equal(onRowClick.mock.callCount(), 0);

  await click('button');
  assert.equal(queryGPUAllocations.mock.callCount(), 1);
});

test('visible holders are listed, the others are only summed up', async (t) => {
  const { container, click } = await mount(t, {}, async () => allocations);
  await click('button');
  const text = container.querySelector('section')!.textContent!;
  assert.match(text, /qwen-abcRunning12 GiB/);
  assert.match(text, /allocation\.hidden6 GiB/);
  assert.match(text, /allocatable6 GiB/);
  assert.doesNotMatch(text, /allocation\.empty/);
  assert.equal(container.querySelector('[data-spin]'), null);
  assert.equal(
    container.querySelector('a')!.getAttribute('href'),
    '#/models/deployments/detail?id=7'
  );
});

test('an unallocated GPU says so, and an unknown allocatable amount is not 0', async (t) => {
  const { container, click } = await mount(t, {}, async () => ({
    ...allocations,
    allocated: 0,
    allocatable: null,
    items: [],
    hidden_vram: 0
  }));
  await click('button');
  const text = container.querySelector('section')!.textContent!;
  assert.match(text, /allocation\.empty/);
  assert.match(text, /table\.allocatable-/);
  assert.doesNotMatch(text, /allocation\.hidden/);
});

test('a failed request can be retried in place', async (t) => {
  const { container, click } = await mount(t, {}, async () => {
    throw new Error('unavailable');
  });
  await click('button');
  assert.match(container.textContent!, /allocation\.failed/);

  queryGPUAllocations.mock.mockImplementation(pending);
  await click('[data-retry]');
  assert.equal(queryGPUAllocations.mock.callCount(), 2);
  assert.ok(container.querySelector('[data-spin]'));
  assert.doesNotMatch(container.textContent!, /allocation\.failed/);
});

test('closing during a request cancels it without reporting a failure', async (t) => {
  const { container, click } = await mount(t);
  await click('button');
  assert.ok(container.querySelector('[data-spin]'));
  assert.doesNotMatch(container.textContent!, /allocation\.failed/);

  await click('button');
  assert.ok(isCancelled(0));
  assert.ok(container.querySelector('section[hidden]'));
  assert.doesNotMatch(container.textContent!, /allocation\.failed/);
});

test('reopening marks the previous holders as being refreshed', async (t) => {
  const { container, click } = await mount(t, {}, async () => allocations);
  await click('button');
  await click('button');

  queryGPUAllocations.mock.mockImplementation(pending);
  await click('button');
  assert.match(container.textContent!, /qwen-abc/);
  assert.ok(container.querySelector('[data-spin]'));
});

for (const [name, props] of [
  ['its share becomes unknown', { memory: null }],
  ['the device can no longer be addressed', { gpuId: null }]
] as const) {
  test(`an open cell is reset when ${name}`, async (t) => {
    const { container, click, render } = await mount(t);
    await click('button');
    await render(props);
    assert.ok(isCancelled(0));

    await render();
    assert.equal(container.querySelector('section'), null);
    assert.equal(
      container.querySelector('button')!.getAttribute('aria-expanded'),
      'false'
    );
  });
}

for (const [name, props] of [
  [
    'the server does not report allocatable VRAM',
    { memory: { total: 100, allocated: 50 } }
  ],
  ['the device cannot be addressed', { gpuId: null }]
] as const) {
  test(`the bar is read-only when ${name}`, async (t) => {
    const { container } = await mount(t, props);
    assert.match(container.textContent!, /%/);
    assert.equal(container.querySelector('button'), null);
  });
}

test('an unknown share shows a placeholder', async (t) => {
  const { container } = await mount(t, { memory: null });
  assert.equal(container.textContent, '-');
});
