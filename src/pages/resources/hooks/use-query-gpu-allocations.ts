import { useQueryData } from '@gpustack/core-ui';
import { useMemoizedFn } from 'ahooks';
import { queryGPUAllocations } from '../apis';
import type { GPUAllocations } from '../config/types';

export default function useQueryGPUAllocations() {
  // The hook resets the data to an empty object when a request fails.
  const { detailData, loading, fetchData, cancelRequest } = useQueryData<
    Partial<GPUAllocations>,
    string
  >({
    key: 'gpu-allocations',
    fetchDetail: (id, options) =>
      queryGPUAllocations(id, { ...options, skipErrorHandler: true })
  });

  const fetchAllocations = useMemoizedFn(async (id: string) => {
    try {
      await fetchData(id);
    } catch {
      // The caller shows the failure in place, with a retry.
    }
  });

  return {
    allocations: detailData?.items ? (detailData as GPUAllocations) : null,
    loading,
    fetchAllocations,
    cancelRequest
  };
}
