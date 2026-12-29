import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { ModelMetric } from '../../config/types';
import {
  useStableAvailability,
  useStableVisibilityMetrics
} from '../use-stable-visibility-metrics';

const dom = new JSDOM('<!doctype html><div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const sampleMetric = (
  status: ModelMetric['status'] = 'available'
): ModelMetric => ({
  status,
  reason: null,
  kind: 'gauge',
  unit: 'ms',
  measurement_scope: 'instance',
  supported_statistics: [],
  series: [],
  summaries: []
});

test('retains previous visibility metrics while reloading the same identity, and clears on error or identity change', async () => {
  let latest: Record<string, ModelMetric> = {};
  const Probe = ({
    identity,
    resource
  }: {
    identity: string;
    resource: {
      data?: { metrics?: Record<string, ModelMetric> } | null;
      loading?: boolean;
    };
  }) => {
    latest = useStableVisibilityMetrics(identity, resource);
    return null;
  };

  const container = document.getElementById('root')!;
  const root = createRoot(container);
  try {
    const initialMetrics = {
      ingress_ttft: sampleMetric('available'),
      kv_usage: sampleMetric('unsupported')
    };

    // Initial load before any data returns empty
    await act(async () => {
      root.render(
        createElement(Probe, {
          identity: '5:owner-a',
          resource: { data: null, loading: true }
        })
      );
    });
    assert.deepEqual(latest, {});

    // First resolved response caches metrics
    await act(async () => {
      root.render(
        createElement(Probe, {
          identity: '5:owner-a',
          resource: { data: { metrics: initialMetrics }, loading: false }
        })
      );
    });
    assert.equal(latest, initialMetrics);

    // View/window switch clears data while loading -> keeps previous metrics
    await act(async () => {
      root.render(
        createElement(Probe, {
          identity: '5:owner-a',
          resource: { data: null, loading: true }
        })
      );
    });
    assert.equal(latest, initialMetrics);

    // Failed or revoked response (loading: false, data: null) clears cache
    await act(async () => {
      root.render(
        createElement(Probe, {
          identity: '5:owner-a',
          resource: { data: null, loading: false }
        })
      );
    });
    assert.deepEqual(latest, {});

    // Repopulate then switch deployment/owner identity -> resets immediately
    await act(async () => {
      root.render(
        createElement(Probe, {
          identity: '5:owner-a',
          resource: { data: { metrics: initialMetrics }, loading: false }
        })
      );
    });
    assert.equal(latest, initialMetrics);

    await act(async () => {
      root.render(
        createElement(Probe, {
          identity: '6:owner-a',
          resource: { data: null, loading: true }
        })
      );
    });
    assert.deepEqual(latest, {});
  } finally {
    await act(async () => root.unmount());
  }
});

test('useStableAvailability preserves notice state while reloading the same identity and clears on failure or switch', async () => {
  let latest: { available?: boolean; reason?: string | null } = {};
  const Probe = ({
    identity,
    resource
  }: {
    identity: string;
    resource: {
      data?: { available?: boolean; reason?: string | null } | null;
      loading?: boolean;
    };
  }) => {
    latest = useStableAvailability(identity, resource);
    return null;
  };

  const container = document.getElementById('root')!;
  const root = createRoot(container);
  try {
    await act(async () => {
      root.render(
        createElement(Probe, {
          identity: '5:owner-a',
          resource: {
            data: { available: false, reason: 'prometheus_unavailable' },
            loading: false
          }
        })
      );
    });
    assert.deepEqual(latest, {
      available: false,
      reason: 'prometheus_unavailable'
    });

    await act(async () => {
      root.render(
        createElement(Probe, {
          identity: '5:owner-a',
          resource: { data: null, loading: true }
        })
      );
    });
    assert.deepEqual(latest, {
      available: false,
      reason: 'prometheus_unavailable'
    });

    await act(async () => {
      root.render(
        createElement(Probe, {
          identity: '5:owner-a',
          resource: { data: null, loading: false }
        })
      );
    });
    assert.deepEqual(latest, {});

    await act(async () => {
      root.render(
        createElement(Probe, {
          identity: '6:owner-a',
          resource: { data: null, loading: true }
        })
      );
    });
    assert.deepEqual(latest, {});
  } finally {
    await act(async () => root.unmount());
  }
});
