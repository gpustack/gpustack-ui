import type { ModelMetric } from '@/pages/llmodels/detail/config/types';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import type { RDMAPortStatus } from '../../config/types';

const enUS = (await import('@/locales/en-US/resource-detail.ts')).default;

const dom = new JSDOM('<!doctype html><div id="root"></div>', {
  url: 'http://localhost/'
});
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  Element: { configurable: true, value: dom.window.Element },
  Node: { configurable: true, value: dom.window.Node },
  SVGElement: { configurable: true, value: dom.window.SVGElement },
  ShadowRoot: { configurable: true, value: dom.window.ShadowRoot },
  getComputedStyle: {
    configurable: true,
    value: dom.window.getComputedStyle.bind(dom.window)
  },
  requestAnimationFrame: {
    configurable: true,
    value: (cb: FrameRequestCallback) => setTimeout(() => cb(0), 0)
  },
  cancelAnimationFrame: {
    configurable: true,
    value: (id: number) => clearTimeout(id)
  },
  ResizeObserver: {
    configurable: true,
    value: class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
Object.defineProperty(dom.window, 'matchMedia', {
  value: () => ({ matches: false, addListener() {}, removeListener() {} })
});
dom.window.HTMLElement.prototype.scrollIntoView = () => {};
after(() => dom.window.close());

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      locale: 'en-US',
      formatMessage: (
        { id }: { id: string },
        values: Record<string, string | number> = {}
      ) => {
        const template = (enUS as Record<string, string>)[id] || id;
        return template.replace(/\{(\w+)\}/g, (_, key) =>
          String(values[key] ?? `{${key}}`)
        );
      }
    })
  }
});

const wrap = ({ children }: any) => createElement('div', {}, children);
mock.module('@gpustack/core-ui', {
  namedExports: {
    CollapseContainer: ({ title, children, open }: any) =>
      createElement('section', {}, title, open ? children : null),
    StatusDot: ({ statusValue }: any) =>
      createElement(
        'span',
        { 'data-status': statusValue?.status },
        statusValue?.text
      ),
    ThemeTag: ({ children }: any) =>
      createElement('span', { 'data-theme-tag': 'true' }, children)
  }
});

const renderedCharts: { metricKey: string; title: string; metric?: any }[] = [];
mock.module(
  new URL('../../../../_components/monitoring/index.ts', import.meta.url).href,
  {
    namedExports: {
      ChartInteractionHelp: () => null,
      HelpTooltip: () => null,
      MetricChart: ({ metricKey, title, metric }: any) => {
        renderedCharts.push({ metricKey, title, metric });
        return createElement(
          'div',
          {
            'data-metric-chart': metricKey,
            'data-metric-status': metric?.status || 'none'
          },
          title
        );
      }
    }
  }
);

mock.module(
  new URL(
    '../../../../llmodels/detail/monitoring-tab/components/monitoring-section-card.tsx',
    import.meta.url
  ).href,
  {
    defaultExport: ({ sectionKey, title, expanded, onToggle, children }: any) =>
      createElement(
        'section',
        {
          'data-section-card': sectionKey,
          'data-monitoring-section': sectionKey,
          'data-expanded': String(expanded)
        },
        createElement(
          'button',
          {
            type: 'button',
            'data-monitoring-section-toggle': '',
            'aria-expanded': String(expanded),
            'aria-controls': `content-${sectionKey}`,
            onClick: () => onToggle?.(!expanded)
          },
          title
        ),
        createElement(
          'div',
          {
            id: `content-${sectionKey}`,
            ref: (el: HTMLDivElement | null) => {
              if (!el) return;
              el.getBoundingClientRect = () =>
                ({
                  height: expanded ? 240 : 0,
                  width: 800,
                  top: 100,
                  left: 0,
                  bottom: expanded ? 340 : 100,
                  right: 800,
                  x: 0,
                  y: 100,
                  toJSON: () => ({})
                }) as DOMRect;
            },
            ...(expanded ? {} : { inert: '' })
          },
          expanded ? children : null
        )
      )
  }
);
mock.module(
  new URL(
    '../../../../llmodels/detail/monitoring-tab/components/section-navigation.tsx',
    import.meta.url
  ).href,
  {
    defaultExport: ({ sections }: any) =>
      createElement(
        'nav',
        {},
        ...sections.map((s: any) =>
          createElement(
            'span',
            { key: s.key, 'data-nav-section': s.key },
            s.label
          )
        )
      )
  }
);
for (const path of [
  '../../../../llmodels/detail/monitoring-tab/components/section-navigation.module.less',
  '../../components/detail.module.less',
  '../components/network-link-health.module.less'
]) {
  mock.module(new URL(path, import.meta.url).href, { defaultExport: {} });
}
mock.module(
  new URL('../../components/collection-notice.tsx', import.meta.url).href,
  { defaultExport: () => null }
);
mock.module(
  new URL('../../components/scope-toolbar.tsx', import.meta.url).href,
  { defaultExport: () => createElement('div', { 'data-scope-toolbar': '' }) }
);

const { createRoot } = await import('react-dom/client');
const { ResourceContext } = await import('../../config/context');
const { default: MonitoringTab } = await import('../index');

const samplePorts: RDMAPortStatus[] = [
  {
    adapter: 'mlx5_0',
    port: 1,
    link_layer: 'InfiniBand',
    state: 'ACTIVE',
    state_code: 4,
    phys_state: 'LinkUp',
    rate_gbps: 400,
    netdev: 'ib0',
    pci_bdf: '0000:41:00.0',
    numa_node: 0,
    supported_counters: [
      'link_down',
      'pcs_symbol_errors',
      'fec_corrected_blocks',
      'fec_uncorrectable_blocks',
      'port_rcv_errors',
      'out_of_buffer',
      'rx_bytes',
      'tx_bytes'
    ]
  },
  {
    adapter: 'mlx5_1',
    port: 1,
    link_layer: 'Ethernet',
    state: 'DOWN',
    state_code: 1,
    phys_state: 'Disabled',
    rate_gbps: 200,
    netdev: 'ens3f0',
    pci_bdf: '0000:81:00.0',
    numa_node: 1,
    supported_counters: ['link_down']
  },
  {
    adapter: 'mlx5_2',
    port: 1,
    link_layer: 'InfiniBand',
    state: 'INIT',
    state_code: 2,
    phys_state: 'Polling',
    rate_gbps: null,
    netdev: null,
    pci_bdf: '0000:c1:00.0',
    numa_node: 1,
    supported_counters: ['link_down', 'pcs_symbol_errors']
  }
];

const counterMetric = (
  summaries: ModelMetric['summaries'],
  series: ModelMetric['series'] = [],
  unit = 'events'
): ModelMetric => ({
  kind: 'counter',
  unit,
  measurement_scope: 'rdma_port',
  status: 'available',
  reason: null,
  supported_statistics: ['rate'],
  series,
  summaries
});

const sampleMetrics: Record<string, ModelMetric> = {
  rdma_link_down: counterMetric(
    [
      {
        statistic: 'rate',
        dimensions: { worker_id: 7, adapter: 'mlx5_0', port: '1' },
        value: 0.001,
        sample_count: 3
      },
      {
        statistic: 'rate',
        dimensions: { worker_id: 7, adapter: 'mlx5_1', port: '1' },
        value: 0,
        sample_count: 0
      }
    ],
    [
      {
        name: 'mlx5_0:1',
        statistic: 'rate',
        dimensions: { worker_id: 7, adapter: 'mlx5_0', port: '1' },
        points: [[1000, 0.01]]
      }
    ]
  ),
  rdma_pcs_symbol_errors: counterMetric([
    {
      statistic: 'rate',
      dimensions: { worker_id: 7, adapter: 'mlx5_0', port: '1' },
      value: 0,
      sample_count: 0
    }
  ]),
  rdma_fec_corrected_blocks: counterMetric([
    {
      statistic: 'rate',
      dimensions: { worker_id: 7, adapter: 'mlx5_0', port: '1' },
      value: 0.1,
      sample_count: 120
    }
  ]),
  rdma_fec_uncorrectable_blocks: counterMetric([
    {
      statistic: 'rate',
      dimensions: { worker_id: 7, adapter: 'mlx5_0', port: '1' },
      value: 0.002,
      sample_count: 2
    }
  ]),
  rdma_rx_bytes: counterMetric(
    [
      {
        statistic: 'rate',
        dimensions: { worker_id: 7, adapter: 'mlx5_0', port: '1' },
        value: 1024 * 1024,
        sample_count: 1024 * 1024 * 60
      }
    ],
    [
      {
        name: 'mlx5_0:1',
        statistic: 'rate',
        dimensions: { worker_id: 7, adapter: 'mlx5_0', port: '1' },
        points: [[1000, 1024 * 1024]]
      }
    ],
    'bytes_per_second'
  )
};

async function renderMonitoring({
  kind = 'worker',
  ports = samplePorts,
  metrics = sampleMetrics,
  monitoringFocus = null,
  clearMonitoringFocus = () => {}
}: {
  kind?: 'worker' | 'gpu';
  ports?: RDMAPortStatus[];
  metrics?: Record<string, ModelMetric>;
  monitoringFocus?: { section: string; portKey?: string } | null;
  clearMonitoringFocus?: () => void;
} = {}) {
  renderedCharts.length = 0;
  const root = createRoot(document.getElementById('root')!);
  await act(async () =>
    root.render(
      createElement(
        ResourceContext.Provider,
        {
          value: {
            detail: {
              data: {
                worker: { id: 7, name: 'worker-7' },
                devices: [{ id: 'gpu-0', name: 'H100', index: 0 }],
                instances: [],
                rdma_ports: ports
              },
              loading: false
            },
            metrics: {
              data: {
                worker_id: 7,
                start: 1000,
                end: 4600,
                step: 15,
                rdma_ports: ports,
                metrics
              },
              loading: false
            },
            metricsTransitioning: false,
            target: { kind, id: '7' },
            scope: { window: '1h' },
            tab: 'monitoring',
            setTab: () => {},
            monitoringFocus,
            navigateToMonitoringPort: () => {},
            clearMonitoringFocus
          } as any
        },
        createElement(MonitoringTab)
      )
    )
  );
  return { unmount: () => act(async () => root.unmount()) };
}

test('Network / Link Health renders ACTIVE, DOWN, and INIT ports, distinguishes Unavailable vs 0 vs no_data, and expands 4 port trend charts', async () => {
  const view = await renderMonitoring();
  try {
    assert.ok(document.querySelector('[data-section-card="network"]'));
    assert.ok(document.querySelector('[data-rdma-port="mlx5_0:1"]'));
    assert.ok(document.querySelector('[data-rdma-port="mlx5_1:1"]'));
    assert.ok(document.querySelector('[data-rdma-port="mlx5_2:1"]'));

    const row0 = document.querySelector('[data-rdma-port="mlx5_0:1"]')!;
    assert.match(row0.textContent!, /ACTIVE/);
    assert.match(row0.textContent!, /InfiniBand/);
    assert.match(row0.textContent!, /400 Gbps/);
    // phys_state tooltip trigger is keyboard-focusable
    const stateTrigger = row0.querySelector(
      'span[tabindex="0"][aria-label*="Physical state: LinkUp"]'
    );
    assert.ok(stateTrigger, 'expected keyboard-focusable phys_state trigger');
    // fec_corrected_bits is unsupported on every port -> column is omitted completely
    assert.ok(!document.body.textContent!.includes('FEC corrected bits'));
    // pcs_symbol_errors is supported with sample_count=0 -> renders 0
    const availableValues = [
      ...row0.querySelectorAll('[data-counter-state="available"]')
    ].map((el) => el.textContent);
    assert.ok(
      availableValues.includes('3'),
      'expected link_down sample_count=3'
    );
    assert.ok(availableValues.includes('0'), 'expected pcs_symbol_errors=0');
    assert.ok(
      availableValues.includes('120'),
      'expected fec_corrected_blocks=120'
    );
    assert.ok(
      availableValues.includes('2'),
      'expected fec_uncorrectable_blocks=2'
    );

    // mlx5_2 supports link_down & pcs_symbol_errors but has no summary samples -> renders dash (no_data), not 0
    const row2 = document.querySelector('[data-rdma-port="mlx5_2:1"]')!;
    assert.match(row2.textContent!, /INIT/);
    assert.ok(row2.querySelector('[data-counter-state="no_data"]'));

    // mlx5_1 is DOWN and Ethernet -> RoCE; lacks FEC columns that mlx5_0 supports -> renders Unavailable
    const row1 = document.querySelector('[data-rdma-port="mlx5_1:1"]')!;
    assert.match(row1.textContent!, /DOWN/);
    assert.match(row1.textContent!, /RoCE/);
    assert.ok(row1.querySelector('[data-counter-state="unsupported"]'));
    assert.match(row1.textContent!, /Unavailable/);

    // Expand mlx5_0:1 row via accessible button
    renderedCharts.length = 0;
    const expandButton = row0.querySelector(
      'button[aria-label="Expand trend charts for mlx5_0:1"]'
    ) as HTMLButtonElement;
    assert.ok(expandButton);
    assert.equal(expandButton.getAttribute('aria-expanded'), 'false');
    await act(async () => expandButton.click());

    assert.ok(document.querySelector('[data-rdma-port-trends="mlx5_0:1"]'));
    const portCharts = [
      ...document.querySelectorAll(
        '[data-rdma-port-trends="mlx5_0:1"] [data-metric-chart]'
      )
    ].map((el) => el.textContent);
    assert.deepEqual(portCharts, [
      'PCS & FEC error trends',
      'RDMA port errors',
      'RoCE congestion',
      'Port throughput'
    ]);
  } finally {
    await view.unmount();
  }
});

test('0-RDMA-port worker renders informative empty state without hiding Host/GPU/Storage charts', async () => {
  const view = await renderMonitoring({ ports: [], metrics: {} });
  try {
    assert.ok(document.querySelector('[data-rdma-empty]'));
    assert.match(
      document.body.textContent!,
      /No physical InfiniBand or RoCE adapters detected on this Worker/
    );
    assert.ok(document.querySelector('[data-metric-chart="host_cpu"]'));
    assert.ok(document.querySelector('[data-metric-chart="gpu_utilization"]'));
    assert.ok(document.querySelector('[data-metric-chart="filesystem_usage"]'));
  } finally {
    await view.unmount();
  }
});

test('single-GPU MonitoringTab omits Network / Link Health section', async () => {
  const view = await renderMonitoring({ kind: 'gpu' });
  try {
    assert.equal(document.querySelector('[data-section-card="network"]'), null);
    assert.ok(document.querySelector('[data-section-card="gpu"]'));
  } finally {
    await view.unmount();
  }
});

test('cross-tab monitoringFocus auto-expands targeted port row, focuses expand button, and clears one-shot focus', async () => {
  let cleared = 0;
  const view = await renderMonitoring({
    monitoringFocus: { section: 'network', portKey: 'mlx5_1:1' },
    clearMonitoringFocus: () => {
      cleared++;
    }
  });
  try {
    assert.ok(document.querySelector('[data-rdma-port-trends="mlx5_1:1"]'));
    assert.equal(cleared, 1);
    // Allow rAF settle loop to complete and move keyboard focus to the expand button
    for (let i = 0; i < 6; i++) {
      await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
    }
    const expandButton = document.querySelector(
      '[data-rdma-port-expand="mlx5_1:1"]'
    );
    assert.equal(document.activeElement, expandButton);
  } finally {
    await view.unmount();
  }
});

test('updating time-window metrics updates windowed RDMA link-down counts', async () => {
  const root = createRoot(document.getElementById('root')!);
  const makeValue = (linkDownCount: number, windowLabel: string) =>
    ({
      detail: {
        data: {
          worker: { id: 7, name: 'worker-7' },
          devices: [],
          instances: [],
          rdma_ports: [samplePorts[0]]
        },
        loading: false
      },
      metrics: {
        data: {
          worker_id: 7,
          start: 1000,
          end: 4600,
          step: 15,
          rdma_ports: [samplePorts[0]],
          metrics: {
            rdma_link_down: counterMetric([
              {
                statistic: 'rate',
                dimensions: { worker_id: 7, adapter: 'mlx5_0', port: '1' },
                value: linkDownCount / 3600,
                sample_count: linkDownCount
              }
            ])
          }
        },
        loading: false
      },
      metricsTransitioning: false,
      target: { kind: 'worker', id: '7' },
      scope: { window: windowLabel },
      tab: 'monitoring',
      setTab: () => {},
      monitoringFocus: null,
      navigateToMonitoringPort: () => {},
      clearMonitoringFocus: () => {}
    }) as any;

  try {
    await act(async () =>
      root.render(
        createElement(
          ResourceContext.Provider,
          { value: makeValue(1, '15m') },
          createElement(MonitoringTab)
        )
      )
    );
    const row = () => document.querySelector('[data-rdma-port="mlx5_0:1"]')!;
    assert.equal(
      row().querySelector('[data-counter-state="available"]')?.textContent,
      '1'
    );

    await act(async () =>
      root.render(
        createElement(
          ResourceContext.Provider,
          { value: makeValue(7, '24h') },
          createElement(MonitoringTab)
        )
      )
    );
    assert.equal(
      row().querySelector('[data-counter-state="available"]')?.textContent,
      '7'
    );
  } finally {
    await act(async () => root.unmount());
  }
});

test('deep-link focus waits while loading and clears once target arrives or settles missing', async () => {
  let cleared = 0;
  const root = createRoot(document.getElementById('root')!);
  const makeValue = (
    ports: RDMAPortStatus[],
    loading: boolean,
    portKey = 'mlx5_1:1'
  ) =>
    ({
      detail: {
        data: {
          worker: { id: 7, name: 'worker-7' },
          devices: [],
          instances: [],
          rdma_ports: ports
        },
        loading
      },
      metrics: {
        data: {
          worker_id: 7,
          start: 1000,
          end: 4600,
          step: 15,
          rdma_ports: ports,
          metrics: sampleMetrics
        },
        loading
      },
      metricsTransitioning: false,
      target: { kind: 'worker', id: '7' },
      scope: { window: '1h' },
      tab: 'monitoring',
      setTab: () => {},
      monitoringFocus: { section: 'network', portKey },
      navigateToMonitoringPort: () => {},
      clearMonitoringFocus: () => {
        cleared += 1;
      }
    }) as any;

  try {
    // Initial render while data is still loading shows spinner (no false empty flash) and keeps monitoringFocus
    await act(async () =>
      root.render(
        createElement(
          ResourceContext.Provider,
          { value: makeValue([], true) },
          createElement(MonitoringTab)
        )
      )
    );
    assert.equal(cleared, 0);
    assert.ok(document.querySelector('[data-rdma-loading]'));
    assert.equal(document.querySelector('[data-rdma-empty]'), null);

    // Once ports arrive, the row expands and monitoringFocus is cleared
    await act(async () =>
      root.render(
        createElement(
          ResourceContext.Provider,
          { value: makeValue(samplePorts, false) },
          createElement(MonitoringTab)
        )
      )
    );
    assert.equal(cleared, 1);
    const expandButton = document.querySelector(
      '[data-rdma-port-expand="mlx5_1:1"]'
    ) as HTMLButtonElement;
    assert.equal(expandButton.getAttribute('aria-expanded'), 'true');

    // Once settled, a missing port also clears stale focus instead of lingering
    await act(async () =>
      root.render(
        createElement(
          ResourceContext.Provider,
          { value: makeValue(samplePorts, false, 'mlx5_9:1') },
          createElement(MonitoringTab)
        )
      )
    );
    assert.equal(cleared, 2);
  } finally {
    await act(async () => root.unmount());
  }
});

test('expanding a port with no supported counters renders an empty notice instead of a blank panel', async () => {
  const unsupportedPort: RDMAPortStatus = {
    adapter: 'mlx5_9',
    port: 1,
    link_layer: 'Ethernet',
    state: 'ACTIVE',
    state_code: 4,
    phys_state: 'LinkUp',
    rate_gbps: 100,
    netdev: 'ens9f0',
    pci_bdf: '0000:e1:00.0',
    numa_node: 0,
    supported_counters: []
  };
  const view = await renderMonitoring({
    ports: [unsupportedPort],
    metrics: {}
  });
  try {
    const expandButton = document.querySelector(
      '[data-rdma-port-expand="mlx5_9:1"]'
    ) as HTMLButtonElement;
    assert.ok(expandButton);
    await act(async () => expandButton.click());
    assert.ok(document.querySelector('[data-rdma-trends-empty]'));
  } finally {
    await view.unmount();
  }
});

test('cross-tab monitoringFocus expands a collapsed Network section before expanding and focusing the target port row', async () => {
  let cleared = 0;
  const root = createRoot(document.getElementById('root')!);
  const makeValue = (
    monitoringFocus: { section: 'network'; portKey?: string } | null
  ) =>
    ({
      detail: {
        data: {
          worker: { id: 7, name: 'worker-7' },
          devices: [],
          instances: [],
          rdma_ports: samplePorts
        },
        loading: false
      },
      metrics: {
        data: {
          worker_id: 7,
          start: 1000,
          end: 4600,
          step: 15,
          rdma_ports: samplePorts,
          metrics: sampleMetrics
        },
        loading: false
      },
      metricsTransitioning: false,
      target: { kind: 'worker', id: '7' },
      scope: { window: '1h' },
      tab: 'monitoring',
      setTab: () => {},
      monitoringFocus,
      navigateToMonitoringPort: () => {},
      clearMonitoringFocus: () => {
        cleared += 1;
      }
    }) as any;

  try {
    await act(async () =>
      root.render(
        createElement(
          ResourceContext.Provider,
          { value: makeValue(null) },
          createElement(MonitoringTab)
        )
      )
    );
    const networkToggle = document.querySelector(
      '[data-section-card="network"] [data-monitoring-section-toggle]'
    ) as HTMLButtonElement;
    assert.equal(networkToggle.getAttribute('aria-expanded'), 'true');

    // User collapses Network / Link Health
    await act(async () => networkToggle.click());
    assert.equal(networkToggle.getAttribute('aria-expanded'), 'false');

    // Mock non-zero section content height once expanded so readiness check passes
    const contentEl = document.getElementById('content-network')!;
    contentEl.getBoundingClientRect = () =>
      ({
        height: 240,
        width: 800,
        top: 100,
        left: 0,
        bottom: 340,
        right: 800,
        x: 0,
        y: 100,
        toJSON: () => ({})
      }) as DOMRect;

    // Cross-tab navigation arrives with a target port
    await act(async () =>
      root.render(
        createElement(
          ResourceContext.Provider,
          {
            value: makeValue({ section: 'network', portKey: 'mlx5_1:1' })
          },
          createElement(MonitoringTab)
        )
      )
    );
    assert.equal(networkToggle.getAttribute('aria-expanded'), 'true');
    assert.ok(document.querySelector('[data-rdma-port-trends="mlx5_1:1"]'));
    assert.equal(cleared, 1);

    for (let i = 0; i < 12; i++) {
      await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
    }
    const expandButton = document.querySelector(
      '[data-rdma-port-expand="mlx5_1:1"]'
    );
    assert.equal(document.activeElement, expandButton);
  } finally {
    await act(async () => root.unmount());
  }
});
