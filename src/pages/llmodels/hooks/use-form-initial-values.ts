import { clusterListAtom } from '@/atoms/models';
import { queryClusterList } from '@/pages/cluster-management/apis';
import { ClusterListItem } from '@/pages/cluster-management/config/types';
import { queryWorker, queryWorkersList } from '@/pages/resources/apis';
import {
  WorkerStatusMap,
  WorkerStatusMapValue
} from '@/pages/resources/config';
import { ListItem as WorkerListItem } from '@/pages/resources/config/types';
import { useAtom } from 'jotai';
import { useEffect, useRef, useState } from 'react';

import { queryGPUList } from '../apis';
import { ManualGPUModeMap, ScheduleValueMap } from '../config';
import { normalizeModelCategories } from '../config/categories';
import { ClusterOption, GPUListItem, ListItem } from '../config/types';
import { rolesSpecToForm } from '../forms/roles/transform';
import { getGPULabelSelector } from '../utils';

const toWorkerOption = (item: WorkerListItem) => ({
  label: item.name,
  value: item.id,
  cluster_id: item.cluster_id,
  state: item.state,
  id: item.id,
  labels: item.labels || {},
  name: item.name
});

const toClusterOption = (item: ClusterListItem) => ({
  label: item.name,
  value: item.id,
  provider: item.provider as string,
  state: item.state,
  is_default: item.is_default,
  owner_principal_id: item.owner_principal_id,
  workers: item.workers,
  ready_workers: item.ready_workers,
  gpus: item.gpus
});

export type WorkerOption = ReturnType<typeof toWorkerOption>;
export type ResolvedClusterOption = ReturnType<typeof toClusterOption>;

export type ResolveWorkerForDeployResult =
  | {
      status: 'ok';
      worker: WorkerOption;
      cluster: ResolvedClusterOption;
      clusterList: ResolvedClusterOption[];
    }
  | {
      status: 'worker_not_found' | 'cluster_not_found' | 'fetch_failed';
    };

const DEPLOYABLE_CLUSTER_QUERY = {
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
};

type EmptyObject = Record<never, never>;

const EMPTY_CLUSTER_LIST: ClusterOption[] = [];

export type CascaderOption<T extends object = EmptyObject> = {
  label: string;
  value: string | number;
  parent?: boolean;
  disabled?: boolean;
  index?: number;
  children?: CascaderOption<T>[];
} & Partial<T>;

export const useGenerateGPUOptions = () => {
  const inventoryRequest = useRef(0);
  const inventoryController = useRef<AbortController>();
  const [vendorsByCluster, setVendorsByCluster] = useState<
    Record<number, string[]>
  >({});
  const [gpuOptions, setGpuOptions] = useState<CascaderOption[]>([]);
  const [workerLabelOptions, setWorkerLabelOptions] = useState<
    CascaderOption[]
  >([]);
  const [gpuLabelOptions, setGpuLabelOptions] = useState<CascaderOption[]>([]);

  useEffect(() => () => inventoryController.current?.abort(), []);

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
    const request = ++inventoryRequest.current;
    inventoryController.current?.abort();
    const controller = new AbortController();
    inventoryController.current = controller;
    setGpuOptions([]);
    setWorkerLabelOptions([]);
    setGpuLabelOptions([]);
    setVendorsByCluster({});
    if (!clusterId) return [];
    if (signal?.aborted) {
      controller.abort(signal.reason);
      signal.throwIfAborted();
    }
    const onAbort = () => controller.abort(signal?.reason);
    signal?.addEventListener('abort', onAbort, { once: true });
    try {
      const query = { page: -1, cluster_id: clusterId };
      const [gpuData, workerData] = await Promise.all([
        queryGPUList(query, { signal: controller.signal }),
        queryWorkersList(query, { signal: controller.signal })
      ]);
      signal?.throwIfAborted();
      if (controller.signal.aborted || request !== inventoryRequest.current)
        return [];
      // The deployment drawer owns this inventory. An unrelated model-file
      // picker must not change which PD transports the selected cluster permits.
      const gpuItems = gpuData?.items ?? [];
      const workerItems = workerData?.items ?? [];
      const vendors = gpuItems
        .map((device) => device.vendor?.toLowerCase())
        .filter(Boolean);
      setVendorsByCluster({ [clusterId]: [...new Set(vendors)] });
      const gpuList = generateCascaderGPUOptions(gpuItems, workerItems);
      const labelOptions = generateWorkerSelectorOptions(workerItems);
      const gpuLabels = generateGPULabelSelectorOptions(gpuItems);
      setGpuOptions(gpuList);
      setWorkerLabelOptions(labelOptions);
      setGpuLabelOptions(gpuLabels);
      return gpuList;
    } catch (error) {
      if (signal?.aborted) throw error;
      if (controller.signal.aborted) return [];
      throw error;
    } finally {
      signal?.removeEventListener('abort', onAbort);
    }
  };

  return {
    getGPUOptionList,
    vendorsByCluster,
    gpuOptions,
    workerLabelOptions,
    gpuLabelOptions
  };
};

export const useGenerateWorkerOptions = () => {
  const [workerOptions, setWorkerOptions] = useState<
    CascaderOption<{ state: string }>[]
  >([]);
  const [clusterList, setClusterList] = useState<ResolvedClusterOption[]>([]);
  const [workersList, setWorkersList] = useState<WorkerOption[]>([]);
  const [, setClusterListAtom] = useAtom(clusterListAtom);
  const workersListRef = useRef<WorkerOption[]>([]);
  const clusterListRef = useRef<ResolvedClusterOption[]>([]);
  const workerListVersionRef = useRef(0);
  const clusterVersionRef = useRef(0);

  const buildCascaderWorkerOptions = (
    workerList: Array<
      Pick<WorkerListItem, 'id' | 'name' | 'cluster_id' | 'state'>
    >,
    clusters: Array<
      Pick<ClusterOption, 'value' | 'label' | 'owner_principal_id'>
    >
  ) => {
    const readyByCluster = new Map<
      number,
      CascaderOption<{ state: string }>[]
    >();
    for (const worker of workerList) {
      if (worker.state !== WorkerStatusMap.ready) {
        continue;
      }
      const list = readyByCluster.get(worker.cluster_id) || [];
      list.push({
        disabled: false,
        state: worker.state,
        label: worker.name,
        value: worker.id
      });
      readyByCluster.set(worker.cluster_id, list);
    }

    return clusters
      .map((cluster) => ({
        label: cluster.label,
        value: cluster.value,
        parent: true,
        // Carried so the download form can scope the worker picker to a
        // chosen org (admin "All" view). A model file's owner is derived
        // from the target worker's cluster, so filtering by the cluster's
        // owner keeps them aligned.
        owner_principal_id: cluster.owner_principal_id,
        children: readyByCluster.get(cluster.value) || []
      }))
      .filter((cluster) => cluster.children.length > 0); // Filter out clusters with no workers
  };

  const getDataList = async (): Promise<
    [WorkerListItem[], ClusterListItem[]]
  > => {
    const [workerRes, clusterRes] = await Promise.all([
      queryWorkersList({
        page: -1
      }),
      queryClusterList(DEPLOYABLE_CLUSTER_QUERY)
    ]);
    const workerList = workerRes.items || ([] as WorkerListItem[]);
    const clusterList = clusterRes.items || ([] as ClusterListItem[]);
    return [workerList, clusterList];
  };

  const mergeWorkerOption = (nextWorker: WorkerOption) => {
    const existingIndex = workersListRef.current.findIndex(
      (item) => item.value === nextWorker.value
    );
    const nextWorkers =
      existingIndex >= 0
        ? workersListRef.current.map((item, index) =>
            index === existingIndex ? nextWorker : item
          )
        : [...workersListRef.current, nextWorker];
    workersListRef.current = nextWorkers;
    setWorkersList(nextWorkers);
    return nextWorkers;
  };

  const getWorkerOptionList = async () => {
    const workerVersion = ++workerListVersionRef.current;
    const clusterVersion = ++clusterVersionRef.current;
    const [workerList, clusterItems] = await getDataList();
    if (workerVersion !== workerListVersionRef.current) {
      return;
    }
    const fetchedWorkerOptions = workerList.map(toWorkerOption);
    const fetchedClusterOptions = clusterItems.map(toClusterOption);

    const hasNewerClusterVersion = clusterVersion !== clusterVersionRef.current;
    const mergedById = new Map<number, WorkerOption>();
    for (const item of fetchedWorkerOptions) {
      mergedById.set(item.value, item);
    }
    for (const item of workersListRef.current) {
      if (hasNewerClusterVersion || !mergedById.has(item.value)) {
        mergedById.set(item.value, item);
      }
    }
    const nextWorkers = Array.from(mergedById.values());
    workersListRef.current = nextWorkers;
    setWorkersList(nextWorkers);

    const nextClusters = hasNewerClusterVersion
      ? clusterListRef.current
      : fetchedClusterOptions;
    if (!hasNewerClusterVersion) {
      clusterListRef.current = fetchedClusterOptions;
      setClusterList(fetchedClusterOptions);
      setClusterListAtom(fetchedClusterOptions);
    }
    setWorkerOptions(buildCascaderWorkerOptions(nextWorkers, nextClusters));
  };

  const resolveWorkerForDeploy = async (
    workerId: number
  ): Promise<ResolveWorkerForDeployResult> => {
    const cachedWorker = workersListRef.current.find(
      (worker) => worker.value === workerId
    );
    const cachedCluster = cachedWorker
      ? clusterListRef.current.find(
          (cluster) => cluster.value === cachedWorker.cluster_id
        )
      : undefined;
    if (cachedWorker && cachedCluster && cachedCluster.workers !== 0) {
      return {
        status: 'ok',
        worker: cachedWorker,
        cluster: cachedCluster,
        clusterList: clusterListRef.current
      };
    }

    const version = ++clusterVersionRef.current;
    const [workerResult, clusterResult] = await Promise.allSettled([
      queryWorker(workerId, { skipErrorHandler: true }),
      queryClusterList(DEPLOYABLE_CLUSTER_QUERY, { skipErrorHandler: true })
    ]);

    let freshClusters: ResolvedClusterOption[] | null = null;
    if (clusterResult.status === 'fulfilled') {
      freshClusters = (clusterResult.value?.items || []).map(toClusterOption);
      if (version === clusterVersionRef.current) {
        clusterListRef.current = freshClusters;
        setClusterList(freshClusters);
        setClusterListAtom(freshClusters);
      }
    }

    if (workerResult.status === 'rejected') {
      const statusCode =
        workerResult.reason?.response?.status ?? workerResult.reason?.status;
      return {
        status: statusCode === 404 ? 'worker_not_found' : 'fetch_failed'
      };
    }

    if (
      !workerResult.value ||
      workerResult.value.id === undefined ||
      workerResult.value.id === null
    ) {
      return { status: 'worker_not_found' };
    }

    const workerOption = toWorkerOption(workerResult.value);
    const nextWorkers = mergeWorkerOption(workerOption);

    if (!freshClusters) {
      return { status: 'fetch_failed' };
    }

    if (version === clusterVersionRef.current) {
      setWorkerOptions(buildCascaderWorkerOptions(nextWorkers, freshClusters));
    }

    const matchedCluster = freshClusters.find(
      (cluster) => cluster.value === workerOption.cluster_id
    );
    if (!matchedCluster) {
      return { status: 'cluster_not_found' };
    }

    return {
      status: 'ok',
      worker: workerOption,
      cluster: matchedCluster,
      clusterList: freshClusters
    };
  };

  return {
    getWorkerOptionList,
    resolveWorkerForDeploy,
    workerOptions,
    clusterList,
    workersList
  };
};

export default function useFormInitialValues() {
  const [, setClusterListAtom] = useAtom(clusterListAtom);

  const [clusterList, setClusterList] = useState<ClusterOption[] | null>();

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
      setClusterList(null);
      setClusterListAtom([]);
      if (options?.reportFailure) throw error;
      console.error('Failed to fetch cluster list:', error);
      return [];
    }
  };

  /**
   * before set the form initial values, generate the form values
   * @param data
   * @param gpuOptions
   * @returns
   */
  const generateFormValues = (data: ListItem, gpuOptions: any[]) => {
    // Explicit GPU IDs and vGPU types select manual mode. Labels filter automatic placement.
    const isVGPU = !!data?.gpu_type_selector?.type;
    const hasGPUIds = !!data?.gpu_selector?.gpu_ids?.length;
    const formData = {
      ...data,
      gpu_selector: hasGPUIds
        ? data.gpu_selector
        : getGPULabelSelector(data.gpu_selector),
      categories: normalizeModelCategories(data?.categories),
      scheduleType:
        isVGPU || hasGPUIds ? ScheduleValueMap.Manual : ScheduleValueMap.Auto,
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
    generateFormValues,
    getClusterList,
    clusterList: clusterList ?? EMPTY_CLUSTER_LIST,
    clustersLoading: clusterList === undefined,
    clustersLoaded: Array.isArray(clusterList)
  };
}
