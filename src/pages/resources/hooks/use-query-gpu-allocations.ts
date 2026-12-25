import { useQueryData } from '@gpustack/core-ui';
import { useMemoizedFn } from 'ahooks';
import { useState } from 'react';
import { queryGPUAllocations } from '../apis';
import type { GPUAllocations } from '../config/types';

export default function useQueryGPUAllocations() {
  // Tracked on its own, because a cancelled request also ends without data. It
  // never settles, so it does not reach the catch below.
  const [failed, setFailed] = useState(false);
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
    setFailed(false);
    try {
      await fetchData(id);
    } catch {
      setFailed(true);
    }
  });

  return {
    allocations: detailData?.items ? (detailData as GPUAllocations) : null,
    loading,
    failed,
    fetchAllocations,
    cancelRequest
  };
}
