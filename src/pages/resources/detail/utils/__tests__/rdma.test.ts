import type { ModelMetric } from '@/pages/llmodels/detail/config/types';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RDMAPortStatus } from '../../config/types';
import { parseResourceTab, resourceHref } from '../navigation';
import {
  buildPortGroupMetric,
  effectiveRdmaPorts,
  formatCounterCount,
  formatLinkLayer,
  isPortDegraded,
  rdmaPortKey,
  resolveCounterCell,
  resolvePortState
} from '../rdma';

const makePort = (overrides: Partial<RDMAPortStatus> = {}): RDMAPortStatus => ({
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
    'fec_corrected_bits',
    'fec_corrected_blocks',
    'fec_uncorrectable_blocks',
    'rx_bytes',
    'tx_bytes'
  ],
  ...overrides
});

const makeCounterMetric = (
  overrides: Partial<ModelMetric> = {}
): ModelMetric => ({
  kind: 'counter',
  unit: 'events',
  measurement_scope: 'rdma_port',
  status: 'available',
  reason: null,
  supported_statistics: ['rate'],
  series: [
    {
      name: 'mlx5_0:1',
      statistic: 'rate',
      dimensions: {
        worker_id: 7,
        adapter: 'mlx5_0',
        port: '1',
        link_layer: 'InfiniBand'
      },
      points: [
        [1000, 0],
        [1060, 0.05]
      ]
    }
  ],
  summaries: [
    {
      statistic: 'rate',
      dimensions: {
        worker_id: 7,
        adapter: 'mlx5_0',
        port: '1',
        link_layer: 'InfiniBand'
      },
      value: 0.001,
      sample_count: 3
    }
  ],
  ...overrides
});

test('parseResourceTab allows topology on workers and falls back to overview on single-GPU pages', () => {
  assert.equal(parseResourceTab('topology', 'worker'), 'topology');
  assert.equal(parseResourceTab('monitoring', 'worker'), 'monitoring');
  assert.equal(parseResourceTab('topology', 'gpu'), 'overview');
  assert.equal(parseResourceTab('unknown', 'worker'), 'overview');
  assert.equal(
    resourceHref(
      { kind: 'gpu', id: '7', deviceId: 'gpu-0' },
      undefined,
      'topology'
    ),
    '#/resources/gpus/detail?worker_id=7&device_id=gpu-0'
  );
  assert.equal(
    resourceHref({ kind: 'worker', id: '7' }, undefined, 'topology'),
    '#/resources/workers/detail?id=7&tab=topology'
  );
});

test('resolveCounterCell joins numeric port to string dimension and extracts sample_count delta', () => {
  const port = makePort({ adapter: 'mlx5_0', port: 1 });
  const linkDown = makeCounterMetric({
    summaries: [
      {
        statistic: 'rate',
        dimensions: { adapter: 'mlx5_0', port: '1', link_layer: 'InfiniBand' },
        value: 0.00083,
        sample_count: 3
      },
      {
        statistic: 'rate',
        dimensions: { adapter: 'mlx5_0', port: '2', link_layer: 'InfiniBand' },
        value: 0.02,
        sample_count: 10
      }
    ]
  });

  const cell = resolveCounterCell(port, 'rdma_link_down', {
    rdma_link_down: linkDown
  });
  assert.deepEqual(cell, { status: 'available', value: 3 });
  assert.equal(formatCounterCount(3), '3');
});

test('resolveCounterCell strictly distinguishes unsupported, zero, and no_data', () => {
  const partialPort = makePort({
    supported_counters: ['link_down', 'fec_corrected_blocks']
  });

  // 1. Unsupported via supported_counters omission -> unsupported (never 0 or no_data)
  assert.deepEqual(
    resolveCounterCell(partialPort, 'rdma_fec_corrected_bits', {
      rdma_fec_corrected_bits: makeCounterMetric({
        summaries: [
          {
            statistic: 'rate',
            dimensions: { adapter: 'mlx5_0', port: '1' },
            value: 0,
            sample_count: 0
          }
        ]
      })
    }),
    { status: 'unsupported' }
  );

  // 2. Unsupported via metric status='unsupported' -> unsupported
  assert.deepEqual(
    resolveCounterCell(partialPort, 'rdma_link_down', {
      rdma_link_down: makeCounterMetric({
        status: 'unsupported',
        reason: 'metric_not_provided',
        summaries: []
      })
    }),
    { status: 'unsupported' }
  );

  // 3. Supported with numeric 0 sample_count -> available with value 0
  assert.deepEqual(
    resolveCounterCell(partialPort, 'rdma_link_down', {
      rdma_link_down: makeCounterMetric({
        summaries: [
          {
            statistic: 'rate',
            dimensions: { adapter: 'mlx5_0', port: '1' },
            value: 0,
            sample_count: 0
          }
        ]
      })
    }),
    { status: 'available', value: 0 }
  );

  // 4. Supported with missing/null sample_count -> no_data (never 0)
  assert.deepEqual(
    resolveCounterCell(partialPort, 'rdma_fec_corrected_blocks', {
      rdma_fec_corrected_blocks: makeCounterMetric({
        status: 'no_data',
        reason: 'no_samples',
        summaries: []
      })
    }),
    { status: 'no_data' }
  );
  assert.deepEqual(
    resolveCounterCell(partialPort, 'rdma_fec_corrected_blocks', {
      rdma_fec_corrected_blocks: makeCounterMetric({
        summaries: [
          {
            statistic: 'rate',
            dimensions: { adapter: 'mlx5_0', port: '1' },
            value: null,
            sample_count: null
          }
        ]
      })
    }),
    { status: 'no_data' }
  );
});

test('resolvePortState uses live rdma_port_state gauge when present and falls back to inventory', () => {
  const port = makePort({ state: 'ACTIVE', state_code: 4 });
  const liveDown: ModelMetric = {
    kind: 'gauge',
    unit: 'state',
    measurement_scope: 'rdma_port',
    status: 'available',
    reason: null,
    supported_statistics: ['current'],
    series: [],
    summaries: [
      {
        statistic: 'current',
        dimensions: { adapter: 'mlx5_0', port: '1' },
        value: 1
      }
    ]
  };
  assert.deepEqual(resolvePortState(port, liveDown), {
    state: 'DOWN',
    code: 1,
    severity: 'error'
  });
  assert.deepEqual(resolvePortState(port, undefined), {
    state: 'ACTIVE',
    code: 4,
    severity: 'success'
  });
  assert.deepEqual(
    resolvePortState(makePort({ state: 'INIT', state_code: 2 }), undefined),
    {
      state: 'INIT',
      code: 2,
      severity: 'warning'
    }
  );
  assert.deepEqual(
    resolvePortState(
      makePort({ state: 'ACTIVE_DEFER', state_code: 5 }),
      undefined
    ),
    {
      state: 'ACTIVE_DEFER',
      code: 5,
      severity: 'warning'
    }
  );
  // Out-of-range live code must not mix stale inventory state with unrecognized code
  const unknownLive: ModelMetric = {
    ...liveDown,
    summaries: [
      {
        statistic: 'current',
        dimensions: { adapter: 'mlx5_0', port: '1' },
        value: 99
      }
    ]
  };
  assert.deepEqual(resolvePortState(port, unknownLive), {
    state: 'UNKNOWN',
    code: 99,
    severity: 'inactive'
  });
  assert.equal(formatLinkLayer('Ethernet'), 'RoCE');
  assert.equal(formatLinkLayer('InfiniBand'), 'InfiniBand');
});

test('isPortDegraded flags DOWN, ACTIVE_DEFER, non-LinkUp phys_state, link_down, pcs_symbol_errors, and uncorrectable FEC', () => {
  const activePort = makePort({
    state: 'ACTIVE',
    state_code: 4,
    phys_state: 'LinkUp'
  });
  assert.deepEqual(isPortDegraded(activePort, {}), {
    degraded: false,
    reasons: []
  });

  const downPort = makePort({
    state: 'DOWN',
    state_code: 1,
    phys_state: 'LinkUp'
  });
  assert.deepEqual(isPortDegraded(downPort, {}), {
    degraded: true,
    reasons: ['down']
  });

  const activeDeferPort = makePort({
    state: 'ACTIVE_DEFER',
    state_code: 5,
    phys_state: 'LinkUp'
  });
  assert.deepEqual(isPortDegraded(activeDeferPort, {}), {
    degraded: true,
    reasons: ['active_defer']
  });

  const pollingPhysPort = makePort({
    state: 'ACTIVE',
    state_code: 4,
    phys_state: 'Polling'
  });
  assert.deepEqual(isPortDegraded(pollingPhysPort, {}), {
    degraded: true,
    reasons: ['phys_state']
  });

  const flappedPort = makePort({
    state: 'ACTIVE',
    state_code: 4,
    phys_state: 'LinkUp'
  });
  assert.deepEqual(
    isPortDegraded(flappedPort, {
      rdma_link_down: makeCounterMetric({
        summaries: [
          {
            statistic: 'rate',
            dimensions: { adapter: 'mlx5_0', port: '1' },
            value: 0.001,
            sample_count: 2
          }
        ]
      }),
      rdma_pcs_symbol_errors: makeCounterMetric({
        summaries: [
          {
            statistic: 'rate',
            dimensions: { adapter: 'mlx5_0', port: '1' },
            value: 0.05,
            sample_count: 4
          }
        ]
      }),
      rdma_fec_uncorrectable_blocks: makeCounterMetric({
        summaries: [
          {
            statistic: 'rate',
            dimensions: { adapter: 'mlx5_0', port: '1' },
            value: 0.01,
            sample_count: 5
          }
        ]
      })
    }),
    {
      degraded: true,
      reasons: ['link_down', 'pcs_symbol_errors', 'fec_uncorrectable']
    }
  );
});

test('buildPortGroupMetric filters series strictly to (adapter, String(port)) and preserves unsupported status', () => {
  const port1 = makePort({
    adapter: 'mlx5_0',
    port: 1,
    supported_counters: ['rx_bytes', 'tx_bytes']
  });
  const rxMetric = makeCounterMetric({
    unit: 'bytes_per_second',
    series: [
      {
        name: 'mlx5_0:1',
        statistic: 'rate',
        dimensions: { worker_id: 7, adapter: 'mlx5_0', port: '1' },
        points: [[1000, 1024 * 1024]]
      },
      {
        name: 'mlx5_1:1',
        statistic: 'rate',
        dimensions: { worker_id: 7, adapter: 'mlx5_1', port: '1' },
        points: [[1000, 999999]]
      }
    ]
  });
  const txMetric = makeCounterMetric({
    unit: 'bytes_per_second',
    series: [
      {
        name: 'mlx5_0:1',
        statistic: 'rate',
        dimensions: { worker_id: 7, adapter: 'mlx5_0', port: '1' },
        points: [[1000, 2048 * 1024]]
      }
    ]
  });

  const combined = buildPortGroupMetric(
    port1,
    { rdma_rx_bytes: rxMetric, rdma_tx_bytes: txMetric },
    [
      { key: 'rdma_rx_bytes', label: 'RX throughput' },
      { key: 'rdma_tx_bytes', label: 'TX throughput' }
    ],
    'bytes_per_second'
  );
  assert.equal(combined.status, 'available');
  assert.equal(combined.series.length, 2);
  assert.deepEqual(
    combined.series.map((s) => s.name),
    ['RX throughput', 'TX throughput']
  );
  assert.equal(combined.series[0].points[0][1], 1024 * 1024);

  // All unsupported -> status='unsupported'
  const unsupportedGroup = buildPortGroupMetric(
    makePort({ supported_counters: [] }),
    { rdma_rx_bytes: rxMetric, rdma_tx_bytes: txMetric },
    [
      { key: 'rdma_rx_bytes', label: 'RX throughput' },
      { key: 'rdma_tx_bytes', label: 'TX throughput' }
    ],
    'bytes_per_second'
  );
  assert.equal(unsupportedGroup.status, 'unsupported');
  assert.equal(unsupportedGroup.reason, 'metric_not_provided');
  assert.equal(unsupportedGroup.series.length, 0);
});

test('effectiveRdmaPorts handles older servers omitting rdma_ports defensively', () => {
  assert.deepEqual(effectiveRdmaPorts(null, null), []);
  assert.deepEqual(effectiveRdmaPorts({} as any, {} as any), []);
  const port = makePort();
  assert.equal(
    effectiveRdmaPorts({ rdma_ports: [port] } as any, null).length,
    1
  );
  assert.equal(
    effectiveRdmaPorts({ rdma_ports: [] } as any, { rdma_ports: [port] } as any)
      .length,
    1
  );
  assert.equal(rdmaPortKey('mlx5_0', 1), 'mlx5_0:1');
});
