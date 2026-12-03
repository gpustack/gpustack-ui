import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { FormData } from '../../config/types';
import {
  generateGPUIds,
  generateGPUSelector,
  isDockerSliceComplete
} from '../index';

const dockerSlice = { memory_percent: 40, compute_percent: 25 };
const gpuId = 'worker:cuda:0';

test('an absent deployment has no GPU selection', () => {
  for (const data of [null, undefined]) {
    assert.deepEqual(generateGPUSelector(data), { gpu_selector: null });
  }
});

test('Docker software slicing submits one GPU and the two limits', () => {
  const values = {
    scheduleType: 'manual',
    manualGpuMode: 'docker_slice',
    gpu_selector: { gpu_ids: ['worker', gpuId], docker_slice: dockerSlice }
  } as FormData;

  assert.deepEqual(generateGPUIds(values), {
    gpu_selector: {
      gpu_ids: [gpuId],
      gpus_per_replica: 1,
      docker_slice: dockerSlice
    },
    gpu_type_selector: null,
    worker_selector: null
  });
});

test('reopening a Docker slice restores the single GPU and both limits', () => {
  const boundSlice = { ...dockerSlice, gpu_uuid: 'GPU-original' };
  const data = {
    gpu_selector: {
      gpu_ids: [gpuId],
      gpus_per_replica: 1,
      docker_slice: boundSlice
    }
  };

  assert.deepEqual(
    generateGPUSelector(data, [
      {
        label: 'Worker',
        value: 'worker',
        children: [{ label: 'GPU', value: gpuId, uuid: 'GPU-original' }]
      }
    ]),
    {
      gpu_selector: {
        gpu_ids: ['worker', gpuId],
        gpus_per_replica: 1,
        docker_slice: boundSlice
      }
    }
  );
});

test('an index-only draft reopens with its limits but requires an explicit GPU selection', () => {
  const selector = { gpu_ids: [gpuId], docker_slice: dockerSlice };
  assert.deepEqual(
    generateGPUSelector({ gpu_selector: selector }, [
      {
        label: 'Worker',
        value: 'worker',
        children: [{ label: 'GPU', value: gpuId, uuid: 'GPU-found' }]
      }
    ]).gpu_selector,
    { gpu_ids: [], gpus_per_replica: 1, docker_slice: dockerSlice }
  );
});

test('reopening a bound slice follows its physical GPU when indices change', () => {
  const saved = {
    gpu_selector: {
      gpu_ids: [gpuId],
      docker_slice: { ...dockerSlice, gpu_uuid: 'GPU-original' }
    }
  };
  const options = [
    {
      label: 'Worker',
      value: 'worker',
      children: [
        { label: 'Other', value: gpuId, uuid: 'GPU-other' },
        { label: 'Original', value: 'worker:cuda:1', uuid: 'GPU-original' }
      ]
    }
  ];
  assert.deepEqual(generateGPUSelector(saved, options).gpu_selector?.gpu_ids, [
    'worker',
    'worker:cuda:1'
  ]);
  options[0].children.pop();
  assert.deepEqual(
    generateGPUSelector(saved, options).gpu_selector?.gpu_ids,
    []
  );
});

test('selecting a whole GPU can explicitly clear an existing Docker slice', () => {
  const values = {
    scheduleType: 'manual',
    manualGpuMode: 'full_gpu',
    gpu_selector: { gpu_ids: ['worker', gpuId], docker_slice: null }
  } as FormData;

  assert.equal(generateGPUIds(values).gpu_selector?.docker_slice, null);
});

test('slice evaluation requires one CUDA GPU and two integer percentages', () => {
  const values = {
    gpu_selector: { gpu_ids: ['worker', gpuId], docker_slice: dockerSlice }
  } as FormData;
  assert.equal(isDockerSliceComplete(values), true);
  assert.equal(
    isDockerSliceComplete({
      ...values,
      gpu_selector: {
        ...values.gpu_selector,
        gpu_ids: [gpuId, 'worker:cuda:1']
      }
    }),
    false
  );
  for (const compute_percent of [0, 101, 12.5]) {
    assert.equal(
      isDockerSliceComplete({
        ...values,
        gpu_selector: {
          ...values.gpu_selector,
          docker_slice: { ...dockerSlice, compute_percent }
        }
      }),
      false
    );
  }
});

test('a legacy whole-GPU selector retains its previous request shape', () => {
  const values = {
    scheduleType: 'manual',
    manualGpuMode: 'full_gpu',
    gpu_selector: { gpu_ids: ['worker', gpuId], gpus_per_replica: 1 }
  } as FormData;

  assert.deepEqual(generateGPUIds(values).gpu_selector, {
    gpu_ids: [gpuId],
    gpus_per_replica: 1
  });
});
