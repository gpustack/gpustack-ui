import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ManualGPUModeMap, ScheduleValueMap } from '../../config';
import {
  rolesFormToPayload,
  rolesSpecToForm
} from '../../forms/roles/transform';
import { generateGPUIds, generateGPUSelector } from '../index';

test('generateGPUIds preserves gpu_selector.label_selector in Auto mode', () => {
  const result = generateGPUIds({
    scheduleType: ScheduleValueMap.Auto,
    gpu_selector: {
      label_selector: { tier: 'high-mem', biz: 'search' },
      gpus_per_replica: 2
    }
  } as any);

  assert.deepEqual(result, {
    gpu_selector: {
      label_selector: { tier: 'high-mem', biz: 'search' },
      gpus_per_replica: 2
    },
    gpu_type_selector: null
  });
});

test('generateGPUIds emits null gpu_selector when label_selector is empty in Auto mode', () => {
  const result = generateGPUIds({
    scheduleType: ScheduleValueMap.Auto,
    gpu_selector: {
      label_selector: {}
    }
  } as any);

  assert.deepEqual(result, {
    gpu_selector: null,
    gpu_type_selector: null
  });
});

test('generateGPUIds drops label_selector when switching to Manual FullGPU or vGPU', () => {
  const manualFull = generateGPUIds({
    scheduleType: ScheduleValueMap.Manual,
    manualGpuMode: ManualGPUModeMap.FullGPU,
    gpu_selector: {
      gpu_ids: [['worker-1', 'worker-1:cuda:0']],
      label_selector: { tier: 'stale' },
      gpus_per_replica: 1
    }
  } as any);

  assert.deepEqual(manualFull, {
    gpu_selector: {
      gpu_ids: ['worker-1:cuda:0'],
      gpus_per_replica: 1
    },
    worker_selector: null,
    gpu_type_selector: null
  });

  const manualVgpu = generateGPUIds({
    scheduleType: ScheduleValueMap.Manual,
    manualGpuMode: ManualGPUModeMap.VGPU,
    gpu_selector: {
      label_selector: { tier: 'stale' }
    },
    gpu_type_selector: {
      type: 'a100-slice',
      accelerator_sliced_memory_percentage: 50
    }
  } as any);

  assert.equal(manualVgpu.gpu_selector, null);
  assert.equal(manualVgpu.worker_selector, null);
  assert.equal(manualVgpu.gpu_type_selector?.type, 'a100-slice');
});

test('generateGPUSelector preserves label_selector when editing an Auto-scheduled model', () => {
  const hydrated = generateGPUSelector(
    {
      gpu_selector: {
        label_selector: { tier: 'prod' },
        gpus_per_replica: 2
      }
    },
    []
  );

  assert.deepEqual(hydrated, {
    gpu_selector: {
      label_selector: { tier: 'prod' },
      gpus_per_replica: 2
    }
  });
});

test('generateGPUIds drops stale label_selector in Manual mode even when gpu_ids is empty', () => {
  const manualCountOnly = generateGPUIds({
    scheduleType: ScheduleValueMap.Manual,
    manualGpuMode: ManualGPUModeMap.FullGPU,
    gpu_selector: {
      gpu_ids: [],
      label_selector: { tier: 'stale' },
      gpus_per_replica: 2
    }
  } as any);

  assert.deepEqual(manualCountOnly, {
    gpu_selector: null,
    gpu_type_selector: null
  });
});

test('generateGPUIds strips empty label_selector when gpus_per_replica is set', () => {
  const result = generateGPUIds({
    scheduleType: ScheduleValueMap.Auto,
    gpu_selector: {
      label_selector: {},
      gpus_per_replica: 2
    }
  } as any);

  assert.deepEqual(result, {
    gpu_selector: null,
    gpu_type_selector: null
  });
});

test('rolesSpecToForm keeps count-only and label-based roles in Auto mode', () => {
  const roles = rolesSpecToForm(
    [
      {
        name: 'prefill',
        replicas: 1,
        gpu_selector: { gpus_per_replica: 2 }
      },
      {
        name: 'decode',
        replicas: 1,
        gpu_selector: {
          gpu_ids: null,
          label_selector: { tier: 'prod' },
          gpus_per_replica: 2
        }
      }
    ],
    []
  );

  assert.equal((roles[0] as any).scheduleType, ScheduleValueMap.Auto);
  assert.equal(roles[0].gpu_selector, null);
  assert.equal((roles[1] as any).scheduleType, ScheduleValueMap.Auto);
  const expected = {
    label_selector: { tier: 'prod' },
    gpus_per_replica: 2
  };
  assert.deepEqual(roles[1].gpu_selector, expected);
  assert.deepEqual(rolesFormToPayload(roles)?.[1].gpu_selector, expected);
});
