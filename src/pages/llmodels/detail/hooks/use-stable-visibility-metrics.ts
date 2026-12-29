import { useRef } from 'react';
import type { ModelMetric } from '../config/types';

interface MetricResourceLike {
  data?: {
    metrics?: Record<string, ModelMetric>;
    available?: boolean;
    reason?: string | null;
  } | null;
  loading?: boolean;
}

/**
 * Keeps the last resolved metric metadata for the same deployment identity
 * while a scope switch (e.g. aggregate <-> instances or time window) is
 * loading with cleared data, so section navigation, omitted-metric cards,
 * compact empty heights, and omitted-metric notes do not flash or jump.
 */
export const useStableVisibilityMetrics = (
  identity: string | number,
  resource: MetricResourceLike
): Record<string, ModelMetric> => {
  const cached = useRef<{
    identity: string | number;
    metrics?: Record<string, ModelMetric>;
  }>({ identity });

  if (cached.current.identity !== identity) {
    cached.current = { identity };
  }

  const liveMetrics = resource.data?.metrics;
  if (liveMetrics) {
    cached.current.metrics = liveMetrics;
    return liveMetrics;
  }

  if (resource.loading && cached.current.metrics) {
    return cached.current.metrics;
  }

  cached.current.metrics = undefined;
  return {};
};

/**
 * Keeps the last resolved availability notice state while reloading the same
 * deployment identity so the top AvailabilityNotice alert does not unmount and
 * remount on every scope switch.
 */
export const useStableAvailability = (
  identity: string | number,
  resource: MetricResourceLike
): { available?: boolean; reason?: string | null } => {
  const cached = useRef<{
    identity: string | number;
    state?: { available?: boolean; reason?: string | null };
  }>({ identity });

  if (cached.current.identity !== identity) {
    cached.current = { identity };
  }

  if (resource.data) {
    const state = {
      available: resource.data.available,
      reason: resource.data.reason
    };
    cached.current.state = state;
    return state;
  }

  if (resource.loading && cached.current.state) {
    return cached.current.state;
  }

  cached.current.state = undefined;
  return {};
};
