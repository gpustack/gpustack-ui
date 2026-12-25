import assert from 'node:assert/strict';
import { test } from 'node:test';
import type {
  RDMAPortStatus,
  ResourceDetail,
  WorkerTopology
} from '../../config/types';
import {
  buildDegradedPairSet,
  countDegradedPairs,
  countFastLinkPairs,
  extractNumaNodes,
  formatCellDisplayLabel,
  formatPairLinkSummary,
  hasGpuRdmaAffinity,
  isMatrixCellDegraded,
  maxLabelLengthInMatrices,
  maxMatrixTableWidth,
  minSingleRowMatrixWidth,
  resolveFastLinkLegendLabel,
  shortDeviceIdentity,
  shouldCompactCellLabels,
  shouldShowGpuMatrix,
  shouldUseSingleRowLayout,
  summarizeTopologyHardware
} from '../utils';

const sampleTopology = (): WorkerTopology => ({
  manufacturer: 'NVIDIA',
  devices: [
    {
      index: 0,
      bdf: '0000:1b:00.0',
      uuid: 'GPU-0000',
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
      uuid: 'GPU-1111',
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
      uuid: 'GPU-2222',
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
});

const samplePorts = (): RDMAPortStatus[] => [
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
    supported_counters: ['link_down', 'fec_uncorrectable_blocks']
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
    pci_bdf: '0000:8c:00.0',
    numa_node: 1,
    supported_counters: ['link_down']
  }
];

test('isMatrixCellDegraded excludes SELF and unrelated SYS pairs, and falls back only on fast links when degraded_pairs is empty', () => {
  const topo = sampleTopology();
  const pairs = buildDegradedPairSet(topo);
  assert.equal(isMatrixCellDegraded(0, 1, topo, pairs), true);
  assert.equal(isMatrixCellDegraded(1, 0, topo, pairs), true);
  // SELF and unrelated cross-CPU SYS cells must NOT be flagged as degraded links
  assert.equal(isMatrixCellDegraded(1, 1, topo, pairs), false);
  assert.equal(isMatrixCellDegraded(0, 0, topo, pairs), false);
  assert.equal(isMatrixCellDegraded(0, 2, topo, pairs), false);
  assert.equal(isMatrixCellDegraded(1, 2, topo, pairs), false);
  assert.equal(isMatrixCellDegraded(2, 1, topo, pairs), false);

  // Fallback when degraded_pairs is empty: only fast-tier pairs touching a degraded endpoint
  const fallbackTopo = { ...topo, degraded_pairs: [] as [number, number][] };
  const emptyPairs = buildDegradedPairSet(fallbackTopo);
  assert.equal(isMatrixCellDegraded(0, 1, fallbackTopo, emptyPairs), true);
  assert.equal(isMatrixCellDegraded(1, 0, fallbackTopo, emptyPairs), true);
  assert.equal(isMatrixCellDegraded(1, 1, fallbackTopo, emptyPairs), false);
  assert.equal(isMatrixCellDegraded(1, 2, fallbackTopo, emptyPairs), false);
});

test('formatPairLinkSummary is symmetric across (i, j) and (j, i) and omitted on non-fast healthy cells', () => {
  const topo = sampleTopology();
  const [g0, g1, g2] = topo.devices;
  const fmt = (active: number, total: number) =>
    `Active links: ${active} / ${total}`;

  // Asymmetric degraded fast pair shows both endpoints identically in both directions
  assert.equal(
    formatPairLinkSummary(g0, g1, 'fast', true, fmt),
    'G0: 18/18 · G1: 12/18'
  );
  assert.equal(
    formatPairLinkSummary(g1, g0, 'fast', true, fmt),
    'G0: 18/18 · G1: 12/18'
  );
  // Healthy fast pair with matching counts uses formatted symmetric label
  assert.equal(
    formatPairLinkSummary(g0, g2, 'fast', false, fmt),
    'Active links: 18 / 18'
  );
  // Non-fast healthy cells and SELF omit high-speed active links
  assert.equal(formatPairLinkSummary(g0, g2, 'cross_cpu', false, fmt), null);
  assert.equal(formatPairLinkSummary(g0, g0, 'self', false, fmt), null);
});

test('countFastLinkPairs counts unique upper-triangular fast and degraded fallback link pairs', () => {
  const topo = sampleTopology();
  assert.equal(countFastLinkPairs(topo), 1);

  // When a card loses all NVLinks and falls back to PHB/SYS, its degraded pairs
  // still count toward total high-speed pairs so degraded never exceeds total.
  const deadFallback: WorkerTopology = {
    ...topo,
    tiers: [
      ['self', 'host', 'fast'],
      ['host', 'self', 'host'],
      ['fast', 'host', 'self']
    ],
    degraded_pairs: [
      [0, 1],
      [1, 2]
    ]
  };
  assert.equal(countFastLinkPairs(deadFallback), 3);
});

test('extractNumaNodes returns sorted unique NUMA nodes across GPUs and RDMA ports', () => {
  const topo = sampleTopology();
  const ports = samplePorts();
  assert.deepEqual(extractNumaNodes(topo.devices, ports), ['0', '1']);
});

test('hasGpuRdmaAffinity enforces exact N × M dimensions across distances, tiers, and labels', () => {
  const topo = sampleTopology();
  const ports = samplePorts();
  assert.equal(hasGpuRdmaAffinity(topo, ports), true);
  assert.equal(hasGpuRdmaAffinity(topo, []), false);
  assert.equal(
    hasGpuRdmaAffinity({ ...topo, gpu_rdma_distances: [] }, ports),
    false
  );
  // Column count mismatch (only 1 column for 2 ports)
  assert.equal(
    hasGpuRdmaAffinity(
      { ...topo, gpu_rdma_labels: [['PIX'], ['PIX'], ['SYS']] },
      ports
    ),
    false
  );
  // Missing tiers matrix
  assert.equal(
    hasGpuRdmaAffinity({ ...topo, gpu_rdma_tiers: [] }, ports),
    false
  );
  assert.equal(hasGpuRdmaAffinity(null, ports), false);
});

test('summarizeTopologyHardware aggregates GPU model, fast/degraded pairs, RDMA ports, and host specs', () => {
  const topo = sampleTopology();
  const ports = samplePorts();
  const detail: ResourceDetail = {
    worker: {
      id: 7,
      name: 'worker-a',
      status: {
        cpu: { total: 128 },
        memory: { total: 1024 * 1024 ** 3 },
        kernel: {
          name: 'Linux',
          release: '6.8.0-45-generic',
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
    rdma_ports: ports,
    topology: topo
  };

  const summary = summarizeTopologyHardware(detail, ports, {});
  assert.equal(summary.gpuCount, 3);
  assert.equal(summary.gpuModel, 'NVIDIA H100 80GB HBM3');
  assert.equal(summary.fastLinkPairs, 1);
  assert.equal(summary.degradedPairs, 1);
  assert.equal(summary.rdmaPortCount, 2);
  assert.equal(summary.rdmaAdapterCount, 2);
  assert.equal(summary.degradedRdmaPorts, 1);
  assert.equal(summary.cpuCores, 128);
  assert.equal(summary.memoryBytes, 1024 * 1024 ** 3);
  assert.equal(summary.kernelRelease, '6.8.0-45-generic');
});

test('shouldUseSingleRowLayout keeps GPU and RDMA in one row when wide enough and folds when narrow', () => {
  const min8x8 = minSingleRowMatrixWidth(8, 8);
  assert.equal(shouldUseSingleRowLayout(min8x8, 8, 8), true);
  assert.equal(shouldUseSingleRowLayout(min8x8 + 200, 8, 8), true);
  assert.equal(shouldUseSingleRowLayout(min8x8 - 1, 8, 8), false);
  // Zero-RDMA, single-GPU + RDMA, or unmeasured initial container stays in single-row mode
  assert.equal(shouldUseSingleRowLayout(600, 8, 0), true);
  assert.equal(shouldUseSingleRowLayout(400, 1, 1), true);
  assert.equal(shouldUseSingleRowLayout(0, 8, 8), true);
});

test('shouldShowGpuMatrix hides redundant 1x1 GPU matrix when RDMA ports are present and maxMatrixTableWidth caps small tables', () => {
  assert.equal(shouldShowGpuMatrix(1, 1), false);
  assert.equal(shouldShowGpuMatrix(1, 0), true);
  assert.equal(shouldShowGpuMatrix(2, 1), true);
  assert.equal(shouldShowGpuMatrix(8, 8), true);

  assert.equal(maxMatrixTableWidth(0, 0), undefined);
  const w1Nic = maxMatrixTableWidth(0, 1)!;
  const w2Gpu = maxMatrixTableWidth(2, 0)!;
  assert.ok(w1Nic > 180 && w1Nic < 260);
  assert.ok(w2Gpu > 300 && w2Gpu < 380);
});

test('shouldCompactCellLabels switches to centered initial letters only when cell width cannot fit full label', () => {
  // 16 GPUs with 7-char "ICNLink" in a 900px container (~41px per cell) compacts to initial letter
  assert.equal(shouldCompactCellLabels(900, 16, 0, 7), true);
  assert.equal(formatCellDisplayLabel('ICNLink', true), 'I');
  assert.equal(formatCellDisplayLabel('SELF', true), 'S');
  assert.equal(formatCellDisplayLabel('PIX', true), 'P');

  // Wide container (1400px -> ~72px per cell) keeps full "ICNLink" label
  assert.equal(shouldCompactCellLabels(1400, 16, 0, 7), false);
  assert.equal(formatCellDisplayLabel('ICNLink', false), 'ICNLink');
  assert.equal(
    maxLabelLengthInMatrices([['SELF', 'ICNLink']], [['PIX', 'SYS']]),
    7
  );

  // Duplicate symmetric pairs and out-of-range indices are deduplicated and ignored.
  const duplicatePairsTopology: WorkerTopology = {
    ...sampleTopology(),
    degraded_pairs: [
      [0, 1],
      [1, 0],
      [0, 99],
      [-1, 1]
    ]
  };
  assert.equal(countDegradedPairs(duplicatePairsTopology), 1);

  // When degraded_pairs is empty, degraded fast-linked devices still match matrix cells.
  const deviceFallbackTopology: WorkerTopology = {
    ...sampleTopology(),
    degraded_pairs: []
  };
  assert.equal(countDegradedPairs(deviceFallbackTopology), 1);
  const fallbackSummary = summarizeTopologyHardware(
    {
      worker: { id: 7, name: 'worker-7', status: {} } as any,
      can_edit: false,
      cluster_name: 'prod',
      selected_device_id: null,
      devices: [],
      instances: [],
      rdma_ports: [],
      topology: deviceFallbackTopology
    },
    []
  );
  assert.equal(fallbackSummary.degradedPairs, 1);

  // UUID fallback stays short enough to avoid overflowing sticky row headers
  assert.equal(
    shortDeviceIdentity({
      uuid: 'SIM-MTHREADS-S5000-00'
    }),
    'SIM-MTHR…'
  );
});

test('resolveFastLinkLegendLabel resolves vendor interconnect names and falls back to null when generic', () => {
  const base = sampleTopology();
  // NVIDIA NV18 cells normalize to NVLink
  assert.equal(resolveFastLinkLegendLabel(base), 'NVLink');
  // Vendor-specific cell labels like HCCS / MetaXLink / ICNLink / XGMI are preserved verbatim
  assert.equal(
    resolveFastLinkLegendLabel({
      ...base,
      manufacturer: 'ascend',
      labels: [
        ['SELF', 'HCCS', 'SYS'],
        ['HCCS', 'SELF', 'SYS'],
        ['SYS', 'SYS', 'SELF']
      ]
    }),
    'HCCS'
  );
  assert.equal(
    resolveFastLinkLegendLabel({
      ...base,
      manufacturer: 'metax',
      labels: [
        ['SELF', 'MetaXLink', 'SYS'],
        ['MetaXLink', 'SELF', 'SYS'],
        ['SYS', 'SYS', 'SELF']
      ]
    }),
    'MetaXLink'
  );
  // Generic LINK label with unknown manufacturer falls back to null (localized "High-speed link")
  assert.equal(
    resolveFastLinkLegendLabel({
      ...base,
      manufacturer: 'custom-vendor',
      labels: [
        ['SELF', 'LINK', 'SYS'],
        ['LINK', 'SELF', 'SYS'],
        ['SYS', 'SYS', 'SELF']
      ]
    }),
    null
  );
});
