import assert from 'node:assert/strict';
import test from 'node:test';
import { generateGPUIds, generateGPUSelector } from '../../../utils';
import {
  rehydrateRoleGpuIds,
  rolesFormToPayload,
  rolesSpecToForm
} from '../transform';

const gpuOptions = [
  {
    value: 'worker-a',
    children: [
      { value: 'worker-a:cuda:0' },
      { value: 'worker-a:cuda:1' }
    ]
  }
];

test('a selector without GPU IDs does not crash and normalizes to automatic scheduling', () => {
  for (const gpu_ids of [null, []]) {
    const data = { gpu_selector: { gpu_ids, gpus_per_replica: 8 } };
    assert.deepEqual(generateGPUSelector(data, []), { gpu_selector: null });
    assert.deepEqual(generateGPUSelector(data, gpuOptions), {
      gpu_selector: null
    });
    assert.deepEqual(generateGPUIds(data as any), {
      gpu_selector: null,
      gpu_type_selector: null
    });

    for (const options of [[], gpuOptions]) {
      const [role] = rolesSpecToForm(
        [{ name: 'prefill', replicas: 1, gpu_selector: data.gpu_selector as any }],
        options
      );
      assert.equal((role as any).scheduleType, 'auto');
      assert.equal(role.gpu_selector, null);
      assert.equal(role.overrides?.scheduling, false);
      assert.equal(rehydrateRoleGpuIds([role], gpuOptions), null);
      assert.equal(rolesFormToPayload([role])?.[0].gpu_selector, null);
    }

    assert.equal(
      rolesFormToPayload([
        {
          name: 'prefill',
          replicas: 1,
          gpu_selector: data.gpu_selector as any
        } as any
      ])?.[0].gpu_selector,
      null
    );
  }
});

test('a role with explicit GPU IDs stays in manual scheduling and preserves gpus_per_replica', () => {
  const wireSelector = {
    gpu_ids: ['worker-a:cuda:0', 'worker-a:cuda:1'],
    gpus_per_replica: 2
  };
  const [deferredRole] = rolesSpecToForm(
    [{ name: 'prefill', replicas: 1, gpu_selector: wireSelector }],
    []
  );
  assert.equal((deferredRole as any).scheduleType, 'manual');
  assert.equal(deferredRole.overrides?.scheduling, true);

  const hydrated = rehydrateRoleGpuIds([deferredRole], gpuOptions);
  assert.ok(hydrated);
  assert.deepEqual(hydrated[0].gpu_selector, {
    gpu_ids: [
      ['worker-a', 'worker-a:cuda:0'],
      ['worker-a', 'worker-a:cuda:1']
    ],
    gpus_per_replica: 2
  });
  assert.deepEqual(rolesFormToPayload(hydrated)?.[0].gpu_selector, wireSelector);
});
