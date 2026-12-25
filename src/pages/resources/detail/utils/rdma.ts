import type {
  MetricComponentWarning,
  MetricSeries,
  MetricSummary,
  MetricView,
  ModelMetric
} from '@/pages/llmodels/detail/config/types';
import {
  finite,
  hasMetricSamples
} from '@/pages/llmodels/detail/utils/metrics';
import type {
  RDMAPortStatus,
  ResourceDetail,
  ResourceMetrics
} from '../config/types';

export const RDMA_COUNTER_SUPPORT_KEY: Record<string, string> = {
  rdma_link_down: 'link_down',
  rdma_pcs_symbol_errors: 'pcs_symbol_errors',
  rdma_fec_corrected_bits: 'fec_corrected_bits',
  rdma_fec_corrected_blocks: 'fec_corrected_blocks',
  rdma_fec_uncorrectable_blocks: 'fec_uncorrectable_blocks',
  rdma_port_rcv_errors: 'port_rcv_errors',
  rdma_port_xmit_discards: 'port_xmit_discards',
  rdma_excessive_buffer_overrun_errors: 'excessive_buffer_overrun_errors',
  rdma_np_cnp_sent: 'np_cnp_sent',
  rdma_rp_cnp_handled: 'rp_cnp_handled',
  rdma_out_of_buffer: 'out_of_buffer',
  rdma_rx_bytes: 'rx_bytes',
  rdma_tx_bytes: 'tx_bytes'
};

export const RDMA_PORT_STATE_BY_CODE: Record<number, string> = {
  0: 'UNKNOWN',
  1: 'DOWN',
  2: 'INIT',
  3: 'ARMED',
  4: 'ACTIVE',
  5: 'ACTIVE_DEFER'
};

export type PortSeverity = 'success' | 'error' | 'warning' | 'inactive';

export type CounterCell =
  | { status: 'unsupported' }
  | { status: 'available'; value: number }
  | { status: 'no_data' };

export type PortDegradedReason =
  | 'down'
  | 'active_defer'
  | 'non_active'
  | 'phys_state'
  | 'link_down'
  | 'pcs_symbol_errors'
  | 'fec_uncorrectable';

export const rdmaPortKey = (adapter: string, port: number | string) =>
  `${adapter}:${port}`;

export const rdmaPortRowId = (adapter: string, port: number | string) =>
  `rdma-port-${encodeURIComponent(adapter)}-${port}`;

export const effectiveRdmaPorts = (
  detail?: Pick<ResourceDetail, 'rdma_ports'> | null,
  metrics?: Pick<ResourceMetrics, 'rdma_ports'> | null
): RDMAPortStatus[] => {
  if (Array.isArray(detail?.rdma_ports) && detail.rdma_ports.length > 0)
    return detail.rdma_ports;
  if (Array.isArray(metrics?.rdma_ports) && metrics.rdma_ports.length > 0)
    return metrics.rdma_ports;
  return [];
};

const matchesPortDimensions = (
  dimensions: { adapter?: string; port?: string | number } | undefined,
  port: Pick<RDMAPortStatus, 'adapter' | 'port'>
) =>
  dimensions?.adapter === port.adapter &&
  String(dimensions?.port ?? '') === String(port.port);

export const findPortSummary = (
  metric: ModelMetric | undefined,
  port: Pick<RDMAPortStatus, 'adapter' | 'port'>
): MetricSummary | undefined =>
  metric?.summaries?.find((summary) =>
    matchesPortDimensions(summary.dimensions, port)
  );

export const findPortSeries = (
  metric: ModelMetric | undefined,
  port: Pick<RDMAPortStatus, 'adapter' | 'port'>
): MetricSeries[] =>
  (metric?.series || []).filter((series) =>
    matchesPortDimensions(series.dimensions, port)
  );

export const portStateSeverity = (state: string): PortSeverity => {
  const normalized = state.toUpperCase();
  if (normalized === 'ACTIVE') return 'success';
  if (normalized === 'DOWN') return 'error';
  if (
    normalized === 'INIT' ||
    normalized === 'ARMED' ||
    normalized === 'ACTIVE_DEFER'
  )
    return 'warning';
  return 'inactive';
};

export const resolvePortState = (
  port: RDMAPortStatus,
  stateMetric?: ModelMetric
): { state: string; code: number; severity: PortSeverity } => {
  const summary = findPortSummary(stateMetric, port);
  const liveCode = finite(summary?.value);
  if (liveCode != null) {
    const code = Math.round(liveCode);
    const state = RDMA_PORT_STATE_BY_CODE[code] || 'UNKNOWN';
    return { state, code, severity: portStateSeverity(state) };
  }
  const state = (
    port.state ||
    RDMA_PORT_STATE_BY_CODE[port.state_code] ||
    'UNKNOWN'
  ).toUpperCase();
  return {
    state,
    code: port.state_code ?? 0,
    severity: portStateSeverity(state)
  };
};

export const formatLinkLayer = (linkLayer: string): string => {
  if (!linkLayer) return '—';
  if (linkLayer.toLowerCase() === 'ethernet') return 'RoCE';
  return linkLayer;
};

export const isCounterSupported = (
  port: Pick<RDMAPortStatus, 'supported_counters'>,
  metricKey: string,
  metric?: ModelMetric
): boolean => {
  if (metric?.status === 'unsupported') return false;
  const supportKey = RDMA_COUNTER_SUPPORT_KEY[metricKey];
  if (!supportKey) return true;
  return Array.isArray(port.supported_counters)
    ? port.supported_counters.includes(supportKey)
    : false;
};

export const resolveCounterCell = (
  port: RDMAPortStatus,
  metricKey: string,
  metrics?: Record<string, ModelMetric>
): CounterCell => {
  const metric = metrics?.[metricKey];
  if (!isCounterSupported(port, metricKey, metric)) {
    return { status: 'unsupported' };
  }
  const summary = findPortSummary(metric, port);
  // Rate-queried RDMA counters carry the windowed increase in `sample_count`
  // while `summary.value` holds the per-second rate.
  const count = finite(summary?.sample_count);
  if (count != null) {
    return { status: 'available', value: count };
  }
  return { status: 'no_data' };
};

export const formatCounterCount = (value: number, locale = 'en-US'): string =>
  value.toLocaleString(locale, {
    maximumFractionDigits: Number.isInteger(value) ? 0 : 1
  });

export const isPortDegraded = (
  port: RDMAPortStatus,
  metrics?: Record<string, ModelMetric>
): { degraded: boolean; reasons: PortDegradedReason[] } => {
  const reasons: PortDegradedReason[] = [];
  const { state } = resolvePortState(port, metrics?.rdma_port_state);
  if (state === 'DOWN') reasons.push('down');
  else if (state === 'ACTIVE_DEFER') reasons.push('active_defer');
  else if (state === 'INIT' || state === 'ARMED') reasons.push('non_active');

  const physState = (port.phys_state || '').trim();
  if (physState && physState.toLowerCase() !== 'linkup') {
    reasons.push('phys_state');
  }

  const linkDown = resolveCounterCell(port, 'rdma_link_down', metrics);
  if (linkDown.status === 'available' && linkDown.value > 0) {
    reasons.push('link_down');
  }
  const pcsSymbolErrors = resolveCounterCell(
    port,
    'rdma_pcs_symbol_errors',
    metrics
  );
  if (pcsSymbolErrors.status === 'available' && pcsSymbolErrors.value > 0) {
    reasons.push('pcs_symbol_errors');
  }
  const fecUncorrectable = resolveCounterCell(
    port,
    'rdma_fec_uncorrectable_blocks',
    metrics
  );
  if (fecUncorrectable.status === 'available' && fecUncorrectable.value > 0) {
    reasons.push('fec_uncorrectable');
  }
  // INIT/ARMED ('non_active') are transitional polling states rather than link
  // faults, so `degraded` intentionally excludes 'non_active' while keeping it
  // in `reasons` for diagnostic callers.
  return {
    degraded: reasons.some(
      (reason) =>
        reason === 'down' ||
        reason === 'active_defer' ||
        reason === 'phys_state' ||
        reason === 'link_down' ||
        reason === 'pcs_symbol_errors' ||
        reason === 'fec_uncorrectable'
    ),
    reasons
  };
};

const derivePortGroupStatus = (
  hasPoints: boolean,
  availableCount: number,
  staleCount: number,
  errorReason: string | null,
  restrictedReason: string | null
): { status: MetricView['status']; reason: string | null } => {
  if (hasPoints) {
    // Keep the chart available when series points exist even if metric-level
    // freshness counters are zero (e.g. mixed partial states).
    if (availableCount > 0) return { status: 'available', reason: null };
    if (staleCount > 0) {
      return { status: 'stale', reason: 'no_recent_samples' };
    }
    return { status: 'available', reason: null };
  }
  if (errorReason) return { status: 'query_error', reason: errorReason };
  if (restrictedReason) {
    return { status: 'restricted', reason: restrictedReason };
  }
  return { status: 'no_data', reason: 'no_samples' };
};

export const buildPortGroupMetric = (
  port: RDMAPortStatus,
  metrics: Record<string, ModelMetric> | undefined,
  items: { key: string; label: string }[],
  unit: string
): MetricView => {
  const series: MetricSeries[] = [];
  const summaries: MetricSummary[] = [];
  const unsupportedWarnings: MetricComponentWarning[] = [];
  const errorWarnings: MetricComponentWarning[] = [];
  let supportedCount = 0;
  let staleCount = 0;
  let availableCount = 0;
  let errorReason: string | null = null;
  let restrictedReason: string | null = null;

  for (const item of items) {
    const metric = metrics?.[item.key];
    if (!isCounterSupported(port, item.key, metric)) {
      unsupportedWarnings.push({
        label: item.label,
        status: 'unsupported',
        reason: 'metric_not_provided'
      });
      continue;
    }
    supportedCount++;
    if (!metric) continue;
    if (metric.status === 'query_error') {
      errorReason = errorReason || metric.reason || 'query_failed';
      errorWarnings.push({
        label: item.label,
        status: 'query_error',
        reason: metric.reason || 'query_failed'
      });
      continue;
    }
    if (metric.status === 'restricted') {
      restrictedReason = restrictedReason || metric.reason || 'restricted';
      continue;
    }
    const matchingSeries = findPortSeries(metric, port);
    for (const s of matchingSeries) {
      series.push({
        ...s,
        compositionKey: JSON.stringify([item.key, s.dimensions, s.statistic]),
        name: item.label
      });
    }
    const summary = findPortSummary(metric, port);
    if (summary) summaries.push(summary);
    if (hasMetricSamples({ series: matchingSeries })) {
      if (metric.status === 'stale') staleCount++;
      else availableCount++;
    }
  }

  if (supportedCount === 0) {
    return {
      kind: 'counter',
      unit,
      measurement_scope: 'rdma_port',
      status: 'unsupported',
      reason: 'metric_not_provided',
      supported_statistics: ['rate'],
      series: [],
      summaries: []
    };
  }

  const hasPoints = hasMetricSamples({ series });
  const { status, reason } = derivePortGroupStatus(
    hasPoints,
    availableCount,
    staleCount,
    errorReason,
    restrictedReason
  );

  const componentWarnings = hasPoints
    ? [...unsupportedWarnings, ...errorWarnings]
    : undefined;

  return {
    kind: 'counter',
    unit,
    measurement_scope: 'rdma_port',
    status,
    reason,
    supported_statistics: ['rate'],
    series,
    summaries,
    ...(componentWarnings?.length ? { componentWarnings } : {})
  };
};
