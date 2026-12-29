import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import type {
  RDMAPortStatus,
  ResourceDetail,
  WorkerTopology
} from '../../config/types';

const enUS = (await import('@/locales/en-US/resource-detail.ts')).default;

const dom = new JSDOM('<!doctype html><div id="root"></div>', {
  url: 'http://localhost/'
});
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  SVGElement: { configurable: true, value: dom.window.SVGElement },
  ShadowRoot: { configurable: true, value: dom.window.ShadowRoot },
  getComputedStyle: {
    configurable: true,
    value: dom.window.getComputedStyle.bind(dom.window)
  },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
Object.defineProperty(dom.window, 'matchMedia', {
  value: () => ({ matches: false, addListener() {}, removeListener() {} })
});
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
    CardWrapper: wrap,
    SectionTitle: ({ children }: any) => createElement('h2', {}, children),
    StatusDot: ({ statusValue }: any) =>
      createElement(
        'span',
        { 'data-status': statusValue?.status },
        statusValue?.text
      ),
    ThemeTag: ({ children, color }: any) =>
      createElement('span', { 'data-tag-color': color || 'default' }, children)
  }
});
mock.module(
  new URL('../../../../_components/monitoring/index.ts', import.meta.url).href,
  { namedExports: { HelpTooltip: () => null } }
);
for (const path of [
  '../../components/detail.module.less',
  '../topology-tab.module.less'
]) {
  mock.module(new URL(path, import.meta.url).href, { defaultExport: {} });
}

const { createRoot } = await import('react-dom/client');
const { ResourceContext } = await import('../../config/context');
const { default: TopologyTab } = await import('../index');

const sampleTopology: WorkerTopology = {
  manufacturer: 'NVIDIA',
  devices: [
    {
      index: 0,
      bdf: '0000:1b:00.0',
      uuid: 'GPU-0',
      name: 'NVIDIA H100 80GB HBM3',
      cpu_affinity: '0-31',
      numa_affinity: '0',
      links_count: 18,
      links_active_count: 18,
      degraded: false
    },
    {
      index: 1,
      bdf: '0000:3d:00.0',
      uuid: 'GPU-1',
      name: 'NVIDIA H100 80GB HBM3',
      cpu_affinity: '0-31',
      numa_affinity: '0',
      links_count: 18,
      links_active_count: 12,
      degraded: true
    },
    {
      index: 2,
      bdf: '0000:8b:00.0',
      uuid: 'GPU-2',
      name: 'NVIDIA H100 80GB HBM3',
      cpu_affinity: '32-63',
      numa_affinity: '1',
      links_count: 18,
      links_active_count: 18,
      degraded: false
    }
  ],
  distances: [
    [0, 10, 50],
    [10, 0, 50],
    [50, 50, 0]
  ],
  tiers: [
    ['self', 'fast', 'cross_cpu'],
    ['fast', 'self', 'cross_cpu'],
    ['cross_cpu', 'cross_cpu', 'self']
  ],
  labels: [
    ['SELF', 'NV18', 'SYS'],
    ['NV18', 'SELF', 'SYS'],
    ['SYS', 'SYS', 'SELF']
  ],
  cross_cpu_pairs: [
    [0, 2],
    [1, 2]
  ],
  degraded_pairs: [[0, 1]],
  gpu_rdma_distances: [
    [20, 50],
    [20, 50],
    [50, 20]
  ],
  gpu_rdma_tiers: [
    ['switch', 'cross_cpu'],
    ['switch', 'cross_cpu'],
    ['cross_cpu', 'switch']
  ],
  gpu_rdma_labels: [
    ['PIX', 'SYS'],
    ['PIX', 'SYS'],
    ['SYS', 'PIX']
  ],
  collected_at: 1730000000
};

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
    pci_bdf: '0000:1c:00.0',
    numa_node: 0,
    supported_counters: ['link_down']
  },
  {
    adapter: 'mlx5_1',
    port: 2,
    link_layer: 'Ethernet',
    state: 'DOWN',
    state_code: 1,
    phys_state: 'Disabled',
    rate_gbps: 200,
    netdev: 'ens3f1',
    pci_bdf: '0000:8c:00.0',
    numa_node: 1,
    supported_counters: ['link_down']
  }
];

const makeDetail = (
  topology: WorkerTopology | null = sampleTopology,
  rdmaPorts: RDMAPortStatus[] = samplePorts
): ResourceDetail => ({
  worker: {
    id: 7,
    name: 'worker-7',
    status: {
      cpu: { total: 128 },
      memory: { total: 1024 * 1024 ** 3 },
      kernel: {
        name: 'Linux',
        release: '6.8.0',
        version: '',
        architecture: 'x86_64'
      }
    }
  } as any,
  can_edit: false,
  cluster_name: 'prod',
  selected_device_id: null,
  devices: [],
  instances: [],
  rdma_ports: rdmaPorts,
  topology
});

async function renderTopology(
  detail: ResourceDetail,
  onNavigate: (adapter: string, port: number) => void = () => {}
) {
  const root = createRoot(document.getElementById('root')!);
  await act(async () =>
    root.render(
      createElement(
        ResourceContext.Provider,
        {
          value: {
            detail: { data: detail, loading: false },
            metrics: { data: { metrics: {} }, loading: false },
            target: { kind: 'worker', id: '7' },
            scope: { window: '1h' },
            tab: 'topology',
            setTab: () => {},
            monitoringFocus: null,
            navigateToMonitoringPort: onNavigate,
            clearMonitoringFocus: () => {}
          } as any
        },
        createElement(TopologyTab)
      )
    )
  );
  return { unmount: () => act(async () => root.unmount()) };
}

test('TopologyTab renders hardware summary, cross-CPU warning, N×N GPU matrix + N×M GPU-RDMA strip without NIC×NIC quadrant, and deep-links degraded NIC clicks', async () => {
  const navigated: [string, number][] = [];
  const view = await renderTopology(makeDetail(), (adapter, port) =>
    navigated.push([adapter, port])
  );
  try {
    // Summary strip
    assert.match(document.body.textContent!, /3×/);
    assert.match(document.body.textContent!, /NVIDIA H100 80GB HBM3/);
    assert.match(document.body.textContent!, /128/);
    assert.match(document.body.textContent!, /6\.8\.0/);
    assert.match(document.body.textContent!, /1 degraded/);

    // Cross-CPU warning banner
    assert.ok(document.querySelector('[data-topology-cross-cpu-alert]'));
    assert.match(document.body.textContent!, /2 GPU pairs traverse CPU/);

    // Legend shows concrete fast-link bus name (NVLink) and omits self-explanatory Self swatch
    const legend = document.querySelector('[data-topology-legend]')!;
    assert.match(legend.textContent!, /NVLink/);
    assert.doesNotMatch(legend.textContent!, /\bSelf\b/);

    // Matrix has exactly N=3 body rows (NO NIC×NIC quadrant!)
    const matrix = document.querySelector('[data-topology-matrix]')!;
    assert.equal(matrix.querySelectorAll('tbody tr').length, 3);
    assert.ok(document.querySelector('[data-topology-rdma-strip]'));

    // GPU×GPU cell values, tiers, degraded markers, and accessible <button>
    const fastCell = document.querySelector(
      '[data-topology-cell="0-1"]'
    ) as HTMLButtonElement;
    assert.equal(fastCell.tagName, 'BUTTON');
    assert.equal(fastCell.type, 'button');
    assert.equal(fastCell.textContent, 'NV18');
    assert.equal(fastCell.dataset.tier, 'fast');
    assert.equal(fastCell.dataset.degraded, 'true');

    const selfCell = document.querySelector(
      '[data-topology-cell="0-0"]'
    ) as HTMLButtonElement;
    assert.equal(selfCell.textContent, 'SELF');
    assert.equal(selfCell.dataset.tier, 'self');
    assert.equal(selfCell.dataset.degraded, undefined);

    // Degraded GPU's SELF and unrelated cross-CPU SYS cells stay undegraded
    const degradedGpuSelfCell = document.querySelector(
      '[data-topology-cell="1-1"]'
    ) as HTMLButtonElement;
    assert.equal(degradedGpuSelfCell.dataset.degraded, undefined);
    const unrelatedSysCell = document.querySelector(
      '[data-topology-cell="1-2"]'
    ) as HTMLButtonElement;
    assert.equal(unrelatedSysCell.textContent, 'SYS');
    assert.equal(unrelatedSysCell.dataset.degraded, undefined);

    // Clicking degraded RDMA port header navigates to Monitoring -> Network / Link Health
    const degradedNicHeader = document.querySelector(
      '[data-topology-rdma-header="mlx5_1:2"]'
    ) as HTMLButtonElement;
    assert.ok(degradedNicHeader);
    assert.equal(degradedNicHeader.dataset.degraded, 'true');
    await act(async () => degradedNicHeader.click());

    // Clicking GPU×RDMA cell does not navigate; only the NIC header jumps to Monitoring
    const degradedRdmaCell = document.querySelector(
      '[data-topology-rdma-cell="2-mlx5_1:2"]'
    ) as HTMLButtonElement;
    assert.ok(degradedRdmaCell);
    assert.equal(degradedRdmaCell.textContent, 'PIX');
    assert.equal(degradedRdmaCell.dataset.degraded, 'true');
    await act(async () => degradedRdmaCell.click());

    assert.deepEqual(navigated, [['mlx5_1', 2]]);
  } finally {
    await view.unmount();
  }
});

test('TopologyTab falls back to standalone RDMA ports card when gpu_rdma_* column dimensions do not match detail.rdma_ports', async () => {
  const mismatchedTopology: WorkerTopology = {
    ...sampleTopology,
    gpu_rdma_labels: [['PIX'], ['PIX'], ['SYS']]
  };
  const navigated: [string, number][] = [];
  const view = await renderTopology(
    makeDetail(mismatchedTopology, samplePorts),
    (adapter, port) => navigated.push([adapter, port])
  );
  try {
    assert.equal(document.querySelector('[data-topology-rdma-strip]'), null);
    const chipButton = document.querySelector(
      'button[aria-label="Inspect mlx5_1:2 link health in Monitoring"]'
    ) as HTMLButtonElement;
    assert.ok(chipButton);
    await act(async () => chipButton.click());
    assert.deepEqual(navigated, [['mlx5_1', 2]]);
  } finally {
    await view.unmount();
  }
});

test('TopologyTab shows informative unavailable state when topology is null', async () => {
  const view = await renderTopology(makeDetail(null, []));
  try {
    assert.ok(document.querySelector('[data-topology-unavailable]'));
    assert.match(
      document.body.textContent!,
      /Single-node interconnect topology is unavailable on this Worker/
    );
  } finally {
    await view.unmount();
  }
});

test('TopologyTab focuses on NIC Affinity with capped table width on single-GPU + RDMA workers', async () => {
  const singleGpuTopology: WorkerTopology = {
    manufacturer: 'NVIDIA',
    devices: [
      {
        index: 0,
        bdf: '0000:01:00.0',
        uuid: 'GPU-0',
        name: 'NVIDIA GeForce RTX 5090 D',
        cpu_affinity: '0-31',
        numa_affinity: '0',
        degraded: false
      }
    ],
    distances: [[0]],
    tiers: [['self']],
    labels: [['SELF']],
    cross_cpu_pairs: [],
    degraded_pairs: [],
    gpu_rdma_distances: [[10]],
    gpu_rdma_tiers: [['switch']],
    gpu_rdma_labels: [['PIX']],
    collected_at: 1730000000
  };
  const navigated: [string, number][] = [];
  const view = await renderTopology(
    makeDetail(singleGpuTopology, [samplePorts[0]]),
    (adapter, port) => navigated.push([adapter, port])
  );
  try {
    // No redundant 1x1 GPU SELF cell or high-speed link pairs summary
    assert.equal(document.querySelector('[data-topology-cell="0-0"]'), null);
    assert.doesNotMatch(
      document.body.textContent!,
      /High-speed link pairs/i
    );
    // NIC Affinity cell renders cleanly with capped table maxWidth
    const matrix = document.querySelector(
      '[data-topology-matrix]'
    ) as HTMLTableElement;
    assert.ok(matrix.style.maxWidth);
    const rdmaCell = document.querySelector(
      '[data-topology-rdma-cell="0-mlx5_0:1"]'
    ) as HTMLButtonElement;
    assert.equal(rdmaCell.textContent, 'PIX');
    const nicHeader = document.querySelector(
      '[data-topology-rdma-header="mlx5_0:1"]'
    ) as HTMLButtonElement;
    await act(async () => nicHeader.click());
    assert.deepEqual(navigated, [['mlx5_0', 1]]);
  } finally {
    await view.unmount();
  }
});

test('TopologyTab tolerates missing cross_cpu_pairs and empty numa_affinity strings', async () => {
  const partialTopology = {
    ...sampleTopology,
    devices: sampleTopology.devices.map((device) => ({
      ...device,
      numa_affinity: '   '
    })),
    cross_cpu_pairs: undefined as any
  };
  const view = await renderTopology(makeDetail(partialTopology, []));
  try {
    assert.equal(
      document.querySelector('[data-topology-cross-cpu-alert]'),
      null
    );
    assert.ok(document.querySelector('[data-topology-matrix]'));
  } finally {
    await view.unmount();
  }
});
