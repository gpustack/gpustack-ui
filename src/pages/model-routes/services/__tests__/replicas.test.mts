import assert from 'node:assert/strict';
import { test } from 'node:test';
const { deploymentReplicas, poolReplicas } = await import('../replicas.ts');

test('role sums count each deployment once, including shared LoRA targets', () => {
  const a = { model_id: 12, ready_replicas: 2, replicas: 4 };
  const b = { model_id: 23, ready_replicas: 0, replicas: 3 };
  const pool = [a, b, a];
  assert.deepEqual(poolReplicas(pool), { ready: 2, total: 7 });
  assert.deepEqual(poolReplicas(pool, 12), { ready: 2, total: 4 });
  assert.deepEqual(poolReplicas(pool, 23), { ready: 0, total: 3 });
  assert.equal(poolReplicas(pool, 99), null);
  assert.equal(poolReplicas([a, { ...b, replicas: null }]), null);
  assert.equal(poolReplicas([a, { ...b, ready_replicas: null }]), null);
  assert.equal(poolReplicas(null), null);
  assert.equal(poolReplicas([]), null);
});

test('deployment picker uses the declared PD group size and preserves unknown values', () => {
  const model = {
    ready_replicas: 2,
    replicas: 1,
    roles: [{ replicas: 1 }, { replicas: 3 }]
  };
  assert.deepEqual(deploymentReplicas(model), { ready: 2, total: 4 });
  assert.deepEqual(
    deploymentReplicas({
      ...model,
      role_status: { a: { ready: 1, desired: 2 }, b: { ready: 2, desired: 3 } }
    }),
    { ready: 3, total: 5 }
  );
  assert.deepEqual(deploymentReplicas({ ready_replicas: 0, replicas: 0 }), {
    ready: 0,
    total: 0
  });
  assert.equal(deploymentReplicas({ replicas: 4 }), null);
  assert.equal(deploymentReplicas({ ready_replicas: 0 }), null);
});
