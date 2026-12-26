import { request } from '@umijs/max';
import type { QUICK_TIME_RANGES } from '../config';

export type TraceWindow = (typeof QUICK_TIME_RANGES)[number][0];
export type TraceTimeRange =
  | { window: TraceWindow }
  | { start: number; end: number };
export type TraceScope = 'platform' | 'router' | 'engine';
export type TraceHttpStatusFilter =
  | '2xx'
  | '3xx'
  | '4xx'
  | '5xx'
  | 'disconnected';
export type TraceOutcome = 'success' | 'error' | 'cancelled' | 'unknown';
export interface TraceFilters {
  scope: TraceScope;
  q?: string;
  range: TraceTimeRange;
  http_status?: TraceHttpStatusFilter;
  instance_id?: number;
}
export interface TraceCapabilities {
  tracing_enabled: boolean;
  trace_query_configured: boolean;
}
export interface TraceRequestMetrics {
  ttft_ms?: number | null;
  input_tokens?: number | null;
  output_tokens?: number | null;
}
export interface TraceEngineMetrics extends TraceRequestMetrics {
  queue_ms?: number | null;
  prefill_ms?: number | null;
  decode_ms?: number | null;
  tpot_ms?: number | null;
}
export interface TraceEngineMetricsByPhase {
  prefill?: TraceEngineMetrics | null;
  decode?: TraceEngineMetrics | null;
}
export interface TraceRecord {
  request_id: string | null;
  trace_id: string;
  entry_span_id?: string | null;
  observation_source?: TraceScope;
  engine_phase?: 'prefill' | 'decode' | null;
  started_at_ms: number;
  duration_ms: number;
  observed_by: string;
  path: string | null;
  status_code: number | null;
  response_flags?: string | null;
  outcome: TraceOutcome | null;
  stream: boolean | null;
  instance_id: number | null;
  instance_name?: string | null;
  has_engine: boolean | null;
  engine: TraceEngineMetrics | null;
  engine_by_phase?: TraceEngineMetricsByPhase | null;
  request_metrics?: TraceRequestMetrics | null;
}
export interface TracePage {
  items: TraceRecord[];
  cursor: string;
  next_cursor: string | null;
}

export interface TraceSpan {
  id: string;
  parent_id: string | null;
  name: string;
  service: string;
  reported_service?: string | null;
  role: 'gateway' | 'proxy' | 'engine' | 'other';
  start_offset_ms: number;
  duration_ms: number;
  status: string;
  engine?: TraceEngineMetrics | null;
  phase?: 'prefill' | 'decode' | null;
  /** What the server lets through of the attributes of the span. */
  attributes?: Record<string, unknown> | null;
}
export interface TraceDetail {
  request: TraceRecord & { outcome: TraceOutcome; has_engine: boolean };
  spans: TraceSpan[];
  span_count: number;
}

const tracePath = (modelId: number) => `/models/${modelId}/request-traces`;
const options = (signal: AbortSignal) => ({
  method: 'GET',
  signal,
  skipErrorHandler: true
});

export const getTraceCapabilities = (modelId: number, signal: AbortSignal) =>
  request<TraceCapabilities>(
    `${tracePath(modelId)}/capabilities`,
    options(signal)
  );

export const tracePageSize = 10;
// The backend caps request-trace page_size at 50 (Query(ge=1, le=50)).
export const tracePageSizeOptions = [10, 20, 50];

export const getTraceRecords = (
  modelId: number,
  { scope, q, range, http_status, instance_id }: TraceFilters,
  signal: AbortSignal,
  cursor?: string,
  pageSize = tracePageSize
) =>
  request<TracePage>(tracePath(modelId), {
    ...options(signal),
    params: {
      scope,
      q,
      ...range,
      http_status: scope === 'engine' ? undefined : http_status,
      instance_id,
      page_size: pageSize,
      cursor
    }
  });

export const getTraceDetail = (
  modelId: number,
  row: TraceRecord,
  scope: TraceScope,
  signal: AbortSignal
) =>
  request<TraceDetail>(`${tracePath(modelId)}/${row.trace_id}`, {
    ...options(signal),
    params: row.entry_span_id
      ? { scope, entry_span_id: row.entry_span_id }
      : { request_id: row.request_id ?? undefined }
  });
