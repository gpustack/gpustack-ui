import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

const calls: unknown[][] = [];
mock.module('@umijs/max', {
  namedExports: {
    request: async (...args: unknown[]) => {
      calls.push(args);
      return {
        status: 'resolved',
        plan: null,
        candidates: [],
        reasons: [],
        preview_token: null
      };
    }
  }
});

const { resolvePDDeployment, queryPDRecipes } =
  await import('../pd-deployments');

test('passes the draft intent and edit identity through the v2 preview transport', async () => {
  const controller = new AbortController();
  const deployment = {
    source: 'local_path',
    local_path: '/model',
    cluster_id: 2,
    disaggregation: {
      mode: 'vllm-nixl',
      topology: 'epd' as const,
      features: ['kv_event_routing']
    },
    roles: [{ name: 'encoder', replicas: 1 }]
  };
  await resolvePDDeployment({ deployment, model_id: 7 }, controller.signal);
  assert.deepEqual(calls.pop(), [
    '/pd-deployments/resolve',
    {
      method: 'POST',
      data: { deployment, model_id: 7 },
      skipErrorHandler: true,
      signal: controller.signal
    }
  ]);
});

test('catalog filtering uses v2 query parameters without changing the payload', async () => {
  await queryPDRecipes({ topology: 'epd', feature: 'kv_event_routing' });
  assert.deepEqual(calls.pop(), [
    '/pd-recipes',
    {
      method: 'GET',
      params: { topology: 'epd', feature: 'kv_event_routing' },
      skipErrorHandler: true,
      signal: undefined
    }
  ]);
});
