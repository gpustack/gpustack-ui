import { clusterListAtom, workerListAtom } from '@/atoms/models';
import { queryClusterList } from '@/pages/cluster-management/apis';
import { ClusterListItem } from '@/pages/cluster-management/config/types';
import { queryWorkersList } from '@/pages/resources/apis';
import {
  WorkerStatusMap,
  WorkerStatusMapValue
} from '@/pages/resources/config';
import { ListItem as WorkerListItem } from '@/pages/resources/config/types';
import { useAtom } from 'jotai';
import { useState } from 'react';

import { queryGPUList } from '../apis';
import { ManualGPUModeMap, ScheduleValueMap } from '../config';
import { GPUListItem, ListItem } from '../config/types';
import { rolesSpecToForm } from '../forms/roles/transform';

/**
 * The one shape of a worker option, shared by both writers of
 * `workerListAtom`.
 *
 * 🔴 There are two, and that is what this exists for: `getWorkerOptionList`
 * (deploy form) and `getWorkerList` (model-file flow) both overwrite the same
 * atom. When only one of them carried `vendors`, whichever ran last decided
 * whether the PD-mode gate had any accelerator facts to work with — and with
 * an empty set the gate passes everything, so an Ascend-only recipe stayed
 * selectable on an NVIDIA cluster with no error anywhere.
 */
const toWorkerOption = (item: WorkerListItem) => ({
  label: item.name,
  value: item.id,
  cluster_id: item.cluster_id,
  state: item.state,
  id: item.id,
  labels: item.labels || {},
  name: item.name,
  // Accelerator manufacturer slugs, from `status.gpu_devices[].vendor`. The
  // cluster list only carries `provider` (Docker / Kubernetes), which is the
  // infrastructure provider rather than the vendor, so this is the only place
  // a form can learn what the cluster actually has.
  vendors: Array.from(
    new Set(
      (item.status?.gpu_devices || [])
        .map((device) => (device.vendor || '').toLowerCase())
        .filter(Boolean)
    )
  )
});

type EmptyObject = Record<never, never>;

export type CascaderOption<T extends object = EmptyObject> = {
  label: string;
  value: string | number;
  parent?: boolean;
  disabled?: boolean;
  index?: number;
  children?: CascaderOption<T>[];
} & Partial<T>;

export const useGenerateGPUOptions = () => {
  const [gpuOptions, setGpuOptions] = useState<CascaderOption[]>([]);
  const [workerLabelOptions, setWorkerLabelOptions] = useState<
    CascaderOption[]
  >([]);
  const [gpuLabelOptions, setGpuLabelOptions] = useState<CascaderOption[]>([]);

  const generateCascaderGPUOptions = (
    gpuList: GPUListItem[],
    workerList: WorkerListItem[]
  ) => {
    // pick the worker fields from gpuList
    const workerFields = new Set(['worker_name', 'worker_id', 'worker_ip']);

    // generate a map for workerList by name to data
    const workerDataMap = new Map<string, WorkerListItem>();
    for (const worker of workerList) {
      workerDataMap.set(worker.name, worker);
    }

    const workersMap = new Map<string, GPUListItem[]>();
    for (const gpu of gpuList) {
      if (!workersMap.has(gpu.worker_name)) {
        workersMap.set(gpu.worker_name, []);
      }
      workersMap.get(gpu.worker_name)!.push(gpu);
    }

    const gpuSelectorList = Array.from(workersMap.entries()).map(
      ([workerName, items]) => {
        const firstItem = items[0];
        const currentState = workerDataMap.get(workerName)?.state || '';
        const disDisabled = WorkerStatusMap.ready !== currentState;
        return {
          label: disDisabled
            ? `${workerName} [${WorkerStatusMapValue[currentState]}]`
            : workerName,
          value: workerName,
          parent: true,
          disabled: disDisabled,
          children: items
            .map((item) => ({
              label: item.name,
              value: item.id,
              index: item.index,
              disabled: Boolean(item.maintenance?.enabled),
              ...Object.fromEntries(
                Object.entries(item).filter(([key]) => !workerFields.has(key))
              )
            }))
            .sort((a, b) => a.index - b.index),
          ...Object.fromEntries(
            Object.entries(firstItem).filter(([key]) => workerFields.has(key))
          )
        };
      }
    );

    return gpuSelectorList;
  };

  const generateWorkerSelectorOptions = (workerList: WorkerListItem[]) => {
    // each worker may have multiple labels,the labels is object as: {key: value, key2: value2}
    // different workers may have a same label key but different values
    // we need to extract a list as: [{label: key, value: key, children: [{label: value, value: value}]}]
    const labelMap = new Map<string, Set<string>>();
    workerList.forEach((worker) => {
      const labels = worker.labels || {};
      Object.entries(labels).forEach(([key, value]) => {
        if (!labelMap.has(key)) {
          labelMap.set(key, new Set());
        }
        labelMap.get(key)!.add(value);
      });
    });

    const labelOptions: CascaderOption[] = Array.from(labelMap.entries()).map(
      ([key, values]) => ({
        label: key,
        value: key,
        parent: true,
        children: Array.from(values).map((value) => ({
          label: value,
          value: value
        }))
      })
    );
    return labelOptions;
  };

  const generateGPULabelSelectorOptions = (gpuList: GPUListItem[]) => {
    const labelMap = new Map<string, Set<string>>();
    gpuList.forEach((gpu) => {
      const labels = gpu.labels || {};
      Object.entries(labels).forEach(([key, value]) => {
        if (!labelMap.has(key)) {
          labelMap.set(key, new Set());
        }
        labelMap.get(key)!.add(value);
      });
    });

    return Array.from(labelMap.entries()).map(([key, values]) => ({
      label: key,
      value: key,
      parent: true,
      children: Array.from(values).map((value) => ({
        label: value,
        value: value
      }))
    }));
  };

  const getGPUOptionList = async (params?: {
    clusterId: number;
    signal?: AbortSignal;
  }): Promise<CascaderOption[]> => {
    const { clusterId, signal } = params || {};
    const query = { page: -1, cluster_id: clusterId };
    const [gpuData, workerData] = await Promise.all([
      queryGPUList(query, { signal }),
      queryWorkersList(query, { signal })
    ]);
    signal?.throwIfAborted();
    const gpuList = generateCascaderGPUOptions(gpuData.items, workerData.items);
    const labelOptions = generateWorkerSelectorOptions(workerData.items);
    const gpuLabels = generateGPULabelSelectorOptions(gpuData.items);
    setGpuOptions(gpuList);
    setWorkerLabelOptions(labelOptions);
    setGpuLabelOptions(gpuLabels);
    return gpuList;
  };

  return {
    getGPUOptionList,
    gpuOptions,
    workerLabelOptions,
    gpuLabelOptions
  };
};

export const useGenerateWorkerOptions = () => {
  const [workerOptions, setWorkerOptions] = useState<
    CascaderOption<{ state: string }>[]
  >([]);
  const [clusterList, setClusterList] = useState<
    Global.BaseOption<
      number,
      { provider: string; state: string | number; owner_principal_id?: number }
    >[]
  >([]);
  const [workersList, setWorkersList] = useState<
    Global.BaseOption<
      number,
      {
        state: string;
        labels: Record<string, string>;
        cluster_id: number;
        // Accelerator manufacturer slugs this worker reports, from
        // `status.gpu_devices[].vendor`. Carried so a form can tell which
        // accelerators a cluster actually has — the cluster list itself only
        // has `provider` (Docker / Kubernetes), which is the infrastructure
        // provider, not the vendor.
        vendors: string[];
      }
    >[]
  >([]);
  const [, setClusterListAtom] = useAtom(clusterListAtom);
  const [, setWorkerListAtom] = useAtom(workerListAtom);

  const generateCascaderWorkerOptions = (
    workerList: WorkerListItem[],
    clusterList: ClusterListItem[]
  ) => {
    const options = clusterList
      .map((cluster) => ({
        label: cluster.name,
        value: cluster.id,
        parent: true,
        // Carried so the download form can scope the worker picker to a
        // chosen org (admin "All" view). A model file's owner is derived
        // from the target worker's cluster, so filtering by the cluster's
        // owner keeps them aligned.
        owner_principal_id: cluster.owner_principal_id,
        children: workerList
          .filter(
            (worker) =>
              worker.cluster_id === cluster.id &&
              worker.state === WorkerStatusMap.ready
          )
          .map((worker) => ({
            disabled: WorkerStatusMap.ready !== worker.state,
            state: worker.state,
            label: worker.name,
            value: worker.id
          }))
      }))
      .filter((cluster) => cluster.children.length > 0); // Filter out clusters with no workers
    setWorkerOptions(options);
    return options;
  };

  const getDataList = async (): Promise<
    [WorkerListItem[], ClusterListItem[]]
  > => {
    const [workerRes, clusterRes] = await Promise.all([
      queryWorkersList({
        page: -1
      }),
      queryClusterList({
        page: -1,
        // Exclude clusters that opt in to GPU-instance handling
        // (k8s_options.gpu_instance_options set) — those are for the
        // GPU-service flow, not model deployment. This feeds the
        // deploy-from-model-file cluster picker, so a GPU Service cluster
        // must not appear here either.
        gpu_instance_enabled: false,
        // Own-org clusters only. Feeds the deploy-from-model-file cluster
        // picker, which must not offer another org's cluster (e.g. the
        // Default org's "shared with everyone" clusters). The worker
        // cascader on this page is already own-org via the owner-scoped
        // worker list.
        mine: true
      })
    ]);
    const workerList = workerRes.items || ([] as WorkerListItem[]);
    const clusterList = clusterRes.items || ([] as ClusterListItem[]);
    return [workerList, clusterList];
  };

  const getWorkerOptionList = async () => {
    const data = await getDataList();
    const [workerList, clusterList] = data;
    generateCascaderWorkerOptions(workerList, clusterList);

    const workerOptions = workerList.map(toWorkerOption);
    const clusterOptions = clusterList.map((item) => ({
      label: item.name,
      value: item.id,
      provider: item.provider as string,
      state: item.state,
      is_default: item.is_default,
      owner_principal_id: item.owner_principal_id,
      workers: item.workers,
      ready_workers: item.ready_workers,
      gpus: item.gpus
    }));

    setWorkersList(workerOptions);
    setClusterList(clusterOptions);
    setWorkerListAtom(workerOptions);
    setClusterListAtom(clusterOptions);
  };
  return {
    getWorkerOptionList,
    workerOptions,
    clusterList,
    workersList
  };
};

export default function useFormInitialValues() {
  const { getGPUOptionList, gpuOptions } = useGenerateGPUOptions();
  const [, setClusterListAtom] = useAtom(clusterListAtom);
  const [, setWorkerListAtom] = useAtom(workerListAtom);

  const [clusterList, setClusterList] = useState<
    Global.BaseOption<
      number,
      {
        provider: string;
        state: string;
        is_default: boolean;
        gpu_instance_enabled?: boolean;
        owner_principal_id?: number;
      }
    >[]
  >([]);

  const [workerList, setWorkerList] = useState<WorkerListItem[]>([]);

  const getClusterList = async (options?: {
    reportFailure?: boolean;
  }): Promise<Global.BaseOption<number>[]> => {
    try {
      const response = await queryClusterList(
        {
          page: -1,
          // Exclude clusters that opt in to GPU-instance handling
          // (k8s_options.gpu_instance_options set) — those are for the
          // GPU-service flow, not model deployment. A model-service cluster
          // is the deploy target for both GPU sources: whole cards and the
          // sliced GPUs its operator publishes as InstanceTypes.
          gpu_instance_enabled: false,
          // Only clusters owned by the current org. Drops cross-org grants
          // (e.g. the Default org's "shared with everyone" clusters) so a
          // tenant can't deploy onto another org's infrastructure. Platform
          // admin in the "All" view bypasses this and is scoped instead by
          // the org picker (see basic.tsx).
          mine: true
        },
        { skipErrorHandler: options?.reportFailure }
      );
      const list = (response.items || []).map((item) => ({
        label: item.name,
        value: item.id,
        provider: item.provider as string,
        state: item.state,
        is_default: item.is_default,
        // Carried so the deploy form can scope the cluster dropdown to a
        // chosen org (admin "All" view). The created deployment's owner is
        // derived from the picked cluster, so filtering to owned clusters
        // keeps owner and cluster aligned.
        owner_principal_id: item.owner_principal_id,
        workers: item.workers,
        ready_workers: item.ready_workers,
        gpus: item.gpus
      }));
      setClusterList(list);
      setClusterListAtom(list);
      return list;
    } catch (error) {
      setClusterList([]);
      setClusterListAtom([]);
      if (options?.reportFailure) throw error;
      console.error('Failed to fetch cluster list:', error);
      return [];
    }
  };

  // get worker list
  const getWorkerList = async (options?: { reportFailure?: boolean }) => {
    try {
      const data = await queryWorkersList(
        { page: -1 },
        { skipErrorHandler: options?.reportFailure }
      );
      const list = data.items?.map(toWorkerOption) || [];
      setWorkerList(data.items || []);
      setWorkerListAtom(list);
      return data;
    } catch (error) {
      setWorkerList([]);
      setWorkerListAtom([]);
      if (options?.reportFailure) throw error;
      return {};
    }
  };

  /**
   * before set the form initial values, generate the form values
   * @param data
   * @param gpuOptions
   * @returns
   */
  const generateFormValues = (data: ListItem, gpuOptions: any[]) => {
    // Either selector means the GPUs were picked by hand, so both hydrate the
    // manual mode; which one was used selects its tab.
    const isVGPU = !!data?.gpu_type_selector?.type;
    const hasManualGPUIds = Boolean(data?.gpu_selector?.gpu_ids?.length);
    const hasManualGPUCountOnly =
      Boolean(data?.gpu_selector?.gpus_per_replica) &&
      Object.keys(data?.gpu_selector?.label_selector || {}).length === 0;
    const formData = {
      ...data,
      categories: data?.categories?.length ? data.categories[0] : null,
      scheduleType:
        isVGPU || hasManualGPUIds || hasManualGPUCountOnly
          ? ScheduleValueMap.Manual
          : ScheduleValueMap.Auto,
      manualGpuMode: isVGPU ? ManualGPUModeMap.VGPU : ManualGPUModeMap.FullGPU,
      // A stored group's roles arrive in wire shape: every field a role does
      // not override is null, which is what the backend reads as inherit. The
      // form needs the override switches derived back from those nulls, or a
      // group that inherits everything would open with every switch on and
      // submit the inherited values as overrides. `roles` absent stays absent —
      // a plain model must hydrate exactly as it does today.
      ...(data?.roles?.length
        ? { roles: rolesSpecToForm(data.roles, gpuOptions) }
        : {})
    };
    return formData;
  };

  return {
    getGPUOptionList,
    generateFormValues,
    getClusterList,
    getWorkerList,
    workerList,
    clusterList,
    gpuOptions
  };
}
