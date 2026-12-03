import _ from 'lodash';
import { ManualGPUModeMap, ScheduleValueMap } from '../config';
import { CascaderOption, FormData } from '../config/types';
import { backendOptionsMap } from '../constants/backend-parameters';

export const dockerSliceGPUId = (selection: unknown): string | undefined => {
  if (!Array.isArray(selection)) return undefined;
  if (selection.length === 1 && Array.isArray(selection[0])) {
    return dockerSliceGPUId(selection[0]);
  }
  const [first, second] = selection;
  const id = selection.length === 1 ? first : second;
  if (typeof id !== 'string' || !/^.+:cuda:\d+$/.test(id)) return undefined;
  if (selection.length === 1) return id;
  if (selection.length === 2 && id.startsWith(`${first}:cuda:`)) return id;
  return undefined;
};

export const findDockerSliceGpu = (
  selection: unknown,
  options: CascaderOption[] = [],
  uuid?: string
) => {
  const id = dockerSliceGPUId(selection);
  if (!id) return undefined;
  const workerName = id.slice(0, id.lastIndexOf(':cuda:'));
  const gpu = options
    .find((worker) => worker.value === workerName)
    ?.children?.find((option) =>
      uuid ? option.uuid === uuid : option.value === id
    );
  if (typeof gpu?.value !== 'string' || !gpu.uuid) return undefined;
  return { workerName, gpuId: gpu.value, uuid: gpu.uuid, gpu };
};

export const isDockerSlicePercent = (value: number | null | undefined) =>
  value != null && Number.isInteger(value) && value >= 1 && value <= 100;

export const isDockerSliceComplete = (values: FormData) => {
  const selector = values.gpu_selector;
  return (
    !!dockerSliceGPUId(selector?.gpu_ids) &&
    isDockerSlicePercent(selector?.docker_slice?.memory_percent) &&
    isDockerSlicePercent(selector?.docker_slice?.compute_percent)
  );
};

// generate the gpu_selector field for form initial values, when eidting a model
export const generateGPUSelector = (
  data: any,
  gpuOptions?: CascaderOption[]
) => {
  const gpu_ids = data?.gpu_selector?.gpu_ids || [];
  if (data?.gpu_selector?.docker_slice) {
    const { gpu_uuid } = data.gpu_selector.docker_slice;
    const binding = gpu_uuid
      ? findDockerSliceGpu(gpu_ids, gpuOptions, gpu_uuid)
      : undefined;
    return {
      gpu_selector: {
        gpu_ids: binding ? [binding.workerName, binding.gpuId] : [],
        gpus_per_replica: 1,
        docker_slice: data.gpu_selector.docker_slice
      }
    };
  }
  if (gpu_ids.length === 0) {
    return {
      gpu_selector: null
    };
  }

  const valueMap = new Map<string, string>();
  gpuOptions?.forEach((item) => {
    item.children?.forEach((child) => {
      if (typeof item.value === 'string' && typeof child.value === 'string') {
        valueMap.set(child.value, item.value);
      }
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

  const gpu_ids = data.gpu_selector?.gpu_ids || [];
  if (
    data.scheduleType === ScheduleValueMap.Manual &&
    data.manualGpuMode === ManualGPUModeMap.DockerSlice
  ) {
    const id = dockerSliceGPUId(gpu_ids);
    return {
      gpu_selector: {
        gpu_ids: id ? [id] : [],
        gpus_per_replica: 1,
        docker_slice: data.gpu_selector?.docker_slice ?? null
      },
      gpu_type_selector: null,
      worker_selector: null
    };
  }

  if (!gpu_ids.length) {
    return {
      gpu_selector: null,
      gpu_type_selector: null
    };
  }

  const result = _.reduce(
    gpu_ids,
    (acc: string[], item: string | string[], index: number) => {
      if (Array.isArray(item)) {
        acc.push(item[1]);
      } else if (index === 1) {
        acc.push(item);
      }
      return acc;
    },
    []
  );

  return {
    gpu_selector: {
      gpu_ids: result || [],
      gpus_per_replica: data.gpu_selector?.gpus_per_replica || null,
      ...(data.gpu_selector?.docker_slice !== undefined
        ? { docker_slice: null }
        : {})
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
