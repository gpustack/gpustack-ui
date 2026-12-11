import _ from 'lodash';
import { ManualGPUModeMap, ScheduleValueMap } from '../config';
import { FormData } from '../config/types';
import { backendOptionsMap } from '../constants/backend-parameters';

const fallbackGpuSelector = (selector: any) => {
  if (!selector?.gpus_per_replica) {
    return null;
  }
  return {
    ...(selector.gpu_ids === null ? { gpu_ids: null } : {}),
    gpus_per_replica: selector.gpus_per_replica
  };
};

// generate the gpu_selector field for form initial values, when eidting a model
export const generateGPUSelector = (data: any, gpuOptions: any[]) => {
  const gpu_ids = _.get(data, 'gpu_selector.gpu_ids', []) || [];
  const label_selector = _.get(data, 'gpu_selector.label_selector', null);
  if (!gpu_ids.length) {
    if (label_selector && Object.keys(label_selector).length > 0) {
      return {
        gpu_selector: {
          label_selector,
          ...(data?.gpu_selector?.gpus_per_replica
            ? { gpus_per_replica: data.gpu_selector.gpus_per_replica }
            : {})
        }
      };
    }
    return {
      gpu_selector: fallbackGpuSelector(data.gpu_selector)
    };
  }

  const valueMap = new Map<string, string>();
  gpuOptions?.forEach((item) => {
    item.children?.forEach((child: any) => {
      valueMap.set(child.value, item.value);
    });
  });

  const gpuids: string[][] = gpu_ids
    .map((id: string) => {
      const parent = valueMap.get(id);
      return parent ? [parent, id] : null;
    })
    .filter(Boolean) as string[][];

  const result = data.backend === backendOptionsMap.voxBox ? gpuids[0] : gpuids;

  return {
    gpu_selector: {
      gpu_ids: result
    }
  };
};

/**
 * build the gpu_type_selector payload field from the form values. Normalizes
 * the four API keys: a partition profile zeroes the percentages, anything
 * else nulls the profile, missing percentages become 0 (whole card).
 * @param data
 * @returns
 */
export const generateGPUTypeSelector = (data: FormData) => {
  const selector = data.gpu_type_selector;

  if (!selector?.type) {
    return {
      gpu_type_selector: null
    };
  }

  const partitionedProfile = selector.accelerator_partitioned_profile || null;

  return {
    gpu_type_selector: {
      type: selector.type,
      accelerator_sliced_memory_percentage: partitionedProfile
        ? 0
        : _.toNumber(selector.accelerator_sliced_memory_percentage) || 0,
      accelerator_sliced_cores_percentage: partitionedProfile
        ? 0
        : _.toNumber(selector.accelerator_sliced_cores_percentage) || 0,
      accelerator_partitioned_profile: partitionedProfile
    }
  };
};

/**
 * before submit the form, generate the gpu_selector field, and clear worker_selector if needed
 * @param data
 * @returns
 */
export const generateGPUIds = (data: FormData) => {
  // The manual mode's vGPU tab: mutually exclusive with the whole-card
  // gpu_selector — null it and emit gpu_type_selector instead.
  if (
    data.scheduleType === ScheduleValueMap.Manual &&
    data.manualGpuMode === ManualGPUModeMap.VGPU
  ) {
    return {
      gpu_selector: null,
      worker_selector: null,
      ...generateGPUTypeSelector(data)
    };
  }

  const gpu_ids = _.get(data, 'gpu_selector.gpu_ids', []) || [];
  const label_selector = _.get(data, 'gpu_selector.label_selector', null);

  if (!gpu_ids.length) {
    if (
      data.scheduleType !== ScheduleValueMap.Manual &&
      label_selector &&
      Object.keys(label_selector).length > 0
    ) {
      return {
        gpu_selector: {
          label_selector,
          ...(data.gpu_selector?.gpus_per_replica
            ? { gpus_per_replica: data.gpu_selector.gpus_per_replica }
            : {})
        },
        gpu_type_selector: null
      };
    }
    return {
      gpu_selector: fallbackGpuSelector(data.gpu_selector),
      gpu_type_selector: null
    };
  }

  const result = _.reduce(
    gpu_ids,
    (acc: string[], item: string | string[], index: number) => {
      if (Array.isArray(item) && item[1]) {
        acc.push(item[1]);
      } else if (
        typeof item === 'string' &&
        (data.backend !== backendOptionsMap.voxBox ||
          gpu_ids.length !== 2 ||
          index === 1)
      ) {
        acc.push(item);
      }
      return acc;
    },
    []
  );

  return {
    gpu_selector: {
      gpu_ids: result || [],
      gpus_per_replica: data.gpu_selector?.gpus_per_replica || null
    },
    worker_selector: null,
    gpu_type_selector: null
  };
};

export const calcTotalVram = (record: any) => {
  const vramInMain = _.sum(
    _.values(record.computed_resource_claim?.vram || {})
  );
  const vramInDistributed = _.sum(
    _.values(record.distributed_servers?.subordinate_workers || []).map(
      (item: any) => _.sum(_.values(item.computed_resource_claim?.vram || {}))
    )
  );
  return vramInMain + vramInDistributed;
};

// Whether a backend's default image implements the Anthropic Messages API
// itself, which is what `native_anthropic_api` declares to the gateway.
//
// Shared by the two paths that settle a backend without the user typing it:
// the backend dropdown (forms/index.tsx) and picking a model from a search
// list, which resolves one from the model's own shape (hooks/index.ts). They
// have to agree — otherwise the same deployment answers differently depending
// on whether the dropdown was ever touched.
//
// Only the built-in vLLM image qualifies, and only at its default version:
// this reads `backend`, and no version is pinned at the moment either caller
// runs. A user who pins an older vLLM afterwards is on their own — the box
// stays theirs to untick, which is the point of declaring it rather than
// deriving it server-side.
export const derivesNativeAnthropicApi = (
  backend?: string,
  option?: { isBuiltIn?: boolean }
) => {
  return Boolean(option?.isBuiltIn && backend === backendOptionsMap.vllm);
};
