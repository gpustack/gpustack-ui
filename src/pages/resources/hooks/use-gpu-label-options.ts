import { useQueryData } from '@gpustack/core-ui';
import { useMemoizedFn } from 'ahooks';
import { queryGPULabelOptions } from '../apis';
import { buildWorkerLabelOptions } from '../utils/worker-labels';

interface LabelOptionsQuery {
  cluster_id?: number;
}

interface LabelOptionsData {
  clusterId: number | null;
  options: Global.BaseOption<string>[];
}

export default function useGPULabelOptions(clusterId?: number) {
  const { detailData, loading, fetchData } = useQueryData<
    LabelOptionsData,
    LabelOptionsQuery
  >({
    key: 'gpu-label-options',
    fetchDetail: async (query, options) => {
      const response = await queryGPULabelOptions(
        {
          ...(query.cluster_id == null ? {} : { cluster_id: query.cluster_id })
        },
        options
      );
      return {
        clusterId: query.cluster_id ?? null,
        options: buildWorkerLabelOptions(response)
      };
    }
  });

  const fetchLabelOptions = useMemoizedFn(async (scope: number | undefined) => {
    try {
      await fetchData({ cluster_id: scope });
    } catch {
      // The shared request handler reports errors and clears the cached detail.
    }
  });

  return {
    labelOptions:
      detailData?.clusterId === (clusterId ?? null)
        ? detailData?.options || []
        : [],
    labelOptionsLoading: loading,
    fetchLabelOptions
  };
}
