import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, Fragment } from 'react';
import type { DashboardResourceSummary } from '../../config/types';

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const navigated: string[] = [];

mock.module('@umijs/max', {
  namedExports: {
    history: {
      push: (path: string) => navigated.push(path)
    },
    useIntl: () => ({
      formatMessage: ({ id }: any, values?: Record<string, any>) => {
        const base = id.replace('dashboard.overview.', '');
        if (!values) return base;
        return `${base}:${JSON.stringify(values)}`;
      }
    })
  }
});

mock.module('@ant-design/icons', {
  namedExports: { RightOutlined: () => null }
});

mock.module('@gpustack/core-ui', {
  namedExports: {
    CardWrapper: ({ children }: any) =>
      createElement('section', null, children),
    IconFont: () => createElement('i', { className: 'icon-help' }),
    StatusDot: ({ statusValue }: any) =>
      createElement(
        'span',
        { className: 'status-dot', 'data-status': statusValue?.status },
        statusValue?.text
      )
  }
});

mock.module('antd', {
  namedExports: {
    Flex: ({ children }: any) => createElement(Fragment, null, children),
    Tag: ({ children }: any) =>
      createElement('span', { className: 'tag' }, children),
    Tooltip: ({ children, title }: any) =>
      createElement('div', { 'data-tooltip': String(title) }, children),
    Popover: ({ children, title, content }: any) =>
      createElement(
        'div',
        { 'data-popover-title': String(title) },
        children,
        createElement('div', { 'data-popover-content': 'true' }, content)
      ),
    Button: ({ children, onClick }: any) =>
      createElement('button', { type: 'button', onClick }, children),
    Typography: {
      Text: ({ children }: any) => createElement('span', null, children)
    }
  }
});

mock.module(new URL('../overview.module.less', import.meta.url).href, {
  defaultExport: {}
});

const { default: OverviewResources } =
  await import('../overview-resources.tsx');
const { createRoot } = await import('react-dom/client');

const sampleResources: DashboardResourceSummary = {
  clusters: {
    total: 2,
    unhealthy: 0,
    states: { ready: 2 },
    unhealthy_items: []
  },
  workers: {
    total: 5,
    unhealthy: 2,
    states: { ready: 3, error: 1, unreachable: 1 },
    unhealthy_items: [
      { id: 10, name: 'gpu-node-04', state: 'error' },
      { id: 11, name: 'gpu-node-05', state: 'unreachable' }
    ]
  },
  gpus: {
    total: 16,
    unhealthy: 16,
    states: { offline: 16 },
    unhealthy_items: []
  },
  deployments: {
    total: 6,
    unhealthy: 0,
    states: { running: 6 },
    unhealthy_items: []
  },
  replicas: {
    total: 8,
    unhealthy: 1,
    states: { running: 7, error: 1 },
    unhealthy_items: [{ id: 40, name: 'qwen-err-1', state: 'error' }]
  }
};

test('shows concise healthy/offline summaries, badges only for abnormal groups, and navigates on click', async () => {
  navigated.length = 0;
  const host = document.getElementById('root')!;
  const root = createRoot(host);
  try {
    await act(async () =>
      root.render(
        createElement(OverviewResources, { resources: sampleResources })
      )
    );
    assert.equal(host.querySelectorAll('[data-resource-key]').length, 5);
    assert.equal(
      host.querySelector('[data-testid="resource-badge-clusters"]'),
      null
    );
    assert.ok(host.querySelector('[data-testid="resource-badge-workers"]'));
    assert.ok(host.querySelector('[data-testid="resource-badge-gpus"]'));
    assert.equal(
      host.querySelector('[data-testid="resource-badge-deployments"]'),
      null
    );
    assert.ok(host.querySelector('[data-testid="resource-badge-replicas"]'));
    assert.ok(host.textContent?.includes('resources.allReady'));
    assert.ok(host.textContent?.includes('resources.allRunning'));
    assert.ok(host.textContent?.includes('resources.gpusAllOfflineReason'));
    assert.ok(host.textContent?.includes('gpu-node-04'));

    const workerTrigger = host.querySelector(
      '[data-resource-key="workers"] button'
    ) as HTMLButtonElement;
    await act(async () => workerTrigger.click());
    assert.deepEqual(navigated, ['/resources/workers']);
  } finally {
    await act(async () => root.unmount());
  }
});

test('shows allocated and total VRAM with scope help on the GPU card and keeps utilization in tooltip', async () => {
  const host = document.getElementById('root')!;
  const root = createRoot(host);
  const gib = 1024 ** 3;
  try {
    const withVram: DashboardResourceSummary = {
      ...sampleResources,
      gpus: {
        total: 8,
        unhealthy: 2,
        states: { online: 6, offline: 2 },
        unhealthy_items: []
      },
      gpu_utilization: 64.3,
      vram_utilization: 72.1,
      vram_allocated: 180 * gib,
      vram_total: 480 * gib
    };
    await act(async () =>
      root.render(createElement(OverviewResources, { resources: withVram }))
    );
    const gpuCard = host.querySelector('[data-resource-key="gpus"]')!;
    assert.ok(gpuCard.textContent?.includes('"allocated":"180 GiB"'));
    assert.ok(gpuCard.textContent?.includes('"total":"480 GiB"'));
    const helpEl = gpuCard.querySelector('[data-testid="resource-help-gpus"]');
    assert.ok(helpEl);
    assert.equal(
      helpEl.getAttribute('aria-label'),
      'resources.gpuVramAllocationHelp'
    );
    const tooltipEl = gpuCard.querySelector('[data-tooltip]')!;
    assert.ok(
      tooltipEl.getAttribute('data-tooltip')?.includes('"percent":"37.5%"')
    );
    assert.ok(
      tooltipEl.getAttribute('data-tooltip')?.includes('"gpu":"64.3%"')
    );
    assert.ok(
      tooltipEl.getAttribute('data-tooltip')?.includes('"vram":"72.1%"')
    );

    const withoutVram: DashboardResourceSummary = {
      ...withVram,
      vram_allocated: null,
      vram_total: null
    };
    await act(async () =>
      root.render(createElement(OverviewResources, { resources: withoutVram }))
    );
    assert.ok(
      host
        .querySelector('[data-resource-key="gpus"]')
        ?.textContent?.includes('resources.gpuVramAllocationUnavailable')
    );
  } finally {
    await act(async () => root.unmount());
  }
});

test('carries rounded VRAM across unit boundaries in the card and tooltip', async () => {
  const host = document.getElementById('root')!;
  const root = createRoot(host);
  const gib = 1024 ** 3;
  const tib = 1024 ** 4;
  const cases: [number, string][] = [
    [1023.4, '1023 B'],
    [1023.6, '1 KiB'],
    [1024, '1 KiB'],
    [1048063, '1023 KiB'],
    [1048064, '1 MiB'],
    [1048570, '1 MiB'],
    [1048575, '1 MiB'],
    [1073217536, '1 GiB'],
    [1073741000, '1 GiB'],
    [1.5 * gib, '1.5 GiB'],
    [12 * gib, '12 GiB'],
    [1023.49 * gib, '1023 GiB'],
    [1023.5 * gib, '1 TiB'],
    [5.5 * tib, '5.5 TiB'],
    [1024 * tib, '1024 TiB']
  ];
  try {
    for (const [bytes, expected] of cases) {
      const resources: DashboardResourceSummary = {
        ...sampleResources,
        vram_allocated: bytes,
        vram_total: bytes
      };
      await act(async () =>
        root.render(createElement(OverviewResources, { resources }))
      );
      const card = host.querySelector('[data-resource-key="gpus"]')!;
      const tooltip = card.querySelector('[data-tooltip]')!;
      for (const field of ['allocated', 'total']) {
        const value = `"${field}":"${expected}"`;
        assert.ok(card.textContent?.includes(value), `${bytes}: ${field}`);
        assert.ok(tooltip.getAttribute('data-tooltip')?.includes(value));
      }
    }
    for (const allocated of [0, -1]) {
      await act(async () =>
        root.render(
          createElement(OverviewResources, {
            resources: {
              ...sampleResources,
              vram_allocated: allocated,
              vram_total: gib
            }
          })
        )
      );
      assert.ok(host.textContent?.includes('"allocated":"0 GiB"'));
    }
  } finally {
    await act(async () => root.unmount());
  }
});
