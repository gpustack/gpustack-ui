import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, Fragment } from 'react';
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
const query: any = {
  allocations: null,
  loading: false,
  fetchAllocations: mock.fn(),
  cancelRequest: mock.fn()
};

mock.module('@gpustack/core-ui', {
  namedExports: {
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
    Popover: ({ children, content, open, onOpenChange }: any) =>
      createElement(
        'div',
        { 'data-popover': true, onClickCapture: () => onOpenChange(!open) },
        children,
        open ? createElement('section', null, content) : null
      ),
    Spin: () => createElement('b', { 'data-spin': true }),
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
mock.module(
  new URL('../../hooks/use-query-gpu-allocations.ts', import.meta.url).href,
  { defaultExport: () => query }
);
mock.module(
  new URL('../gpu-allocation-cell.module.less', import.meta.url).href,
  { defaultExport: {} }
);

const GPUAllocationCell = (await import('../gpu-allocation-cell.tsx')).default;
const GiB = 1024 ** 3;
const memory = { total: 24 * GiB, allocated: 18 * GiB, allocatable: 6 * GiB };

const mount = async (t: any, props: any = {}, state: any = {}) => {
  Object.assign(query, { allocations: null, loading: false }, state);
  query.fetchAllocations.mock.resetCalls();
  query.cancelRequest.mock.resetCalls();
  const onRowClick = mock.fn();
  const container = document.getElementById('root')!;
  const root = createRoot(container);
  await act(async () =>
    root.render(
      createElement(
        'div',
        { onClick: onRowClick },
        createElement(GPUAllocationCell, {
          gpuId: 'w1:cuda:0',
          index: 0,
          memory,
          ...props
        })
      )
    )
  );
  t.after(async () => act(async () => root.unmount()));
  const click = async (selector: string) =>
    act(async () => container.querySelector<HTMLElement>(selector)!.click());
  return { container, onRowClick, click };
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

test('the holders are requested only when the cell is opened', async (t) => {
  const { container, click, onRowClick } = await mount(t, {}, { allocations });
  assert.match(container.textContent!, /75%/);
  assert.equal(query.fetchAllocations.mock.callCount(), 0);

  await click('button');
  assert.deepEqual(query.fetchAllocations.mock.calls[0].arguments, [
    'w1:cuda:0'
  ]);
  assert.equal(onRowClick.mock.callCount(), 0);

  await click('button');
  assert.equal(query.fetchAllocations.mock.callCount(), 1);
  assert.equal(query.cancelRequest.mock.callCount(), 1);
});

test('visible holders are listed, the others are only summed up', async (t) => {
  const { container, click } = await mount(t, {}, { allocations });
  await click('button');
  const text = container.querySelector('section')!.textContent!;
  assert.match(text, /qwen-abcRunning12 GiB/);
  assert.match(text, /allocation\.hidden6 GiB/);
  assert.match(text, /allocatable6 GiB/);
  assert.doesNotMatch(text, /allocation\.empty/);
  assert.equal(
    container.querySelector('a')!.getAttribute('href'),
    '#/models/deployments/detail?id=7'
  );
});

test('an unallocated GPU says so, and an unknown allocatable amount is not 0', async (t) => {
  const { container, click } = await mount(
    t,
    {},
    {
      allocations: {
        ...allocations,
        allocated: 0,
        allocatable: null,
        items: [],
        hidden_vram: 0
      }
    }
  );
  await click('button');
  const text = container.querySelector('section')!.textContent!;
  assert.match(text, /allocation\.empty/);
  assert.match(text, /table\.allocatable-/);
  assert.doesNotMatch(text, /allocation\.hidden/);
});

test('a failed request can be retried in place', async (t) => {
  const { container, click } = await mount(t);
  await click('button');
  assert.match(container.textContent!, /allocation\.failed/);
  await click('[data-retry]');
  assert.equal(query.fetchAllocations.mock.callCount(), 1 + 1);
});

test('loading is not reported as a failure', async (t) => {
  const { container, click } = await mount(t, {}, { loading: true });
  await click('button');
  assert.ok(container.querySelector('[data-spin]'));
  assert.doesNotMatch(container.textContent!, /allocation\.failed/);
});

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
