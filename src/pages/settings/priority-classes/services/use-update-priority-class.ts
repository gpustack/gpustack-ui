import { useQueryData } from '@gpustack/core-ui';
import { useCallback } from 'react';
import { updatePriorityClass } from '../apis';
import { FormData, ListItem } from '../config/types';

interface UpdateParams {
  id: number;
  data: FormData;
}

export default function useUpdatePriorityClass() {
  const fetchDetail = useCallback(
    (params: UpdateParams) =>
      updatePriorityClass({ id: params.id, data: params.data }),
    []
  );

  const { detailData, loading, cancelRequest, fetchData } = useQueryData<
    ListItem,
    UpdateParams
  >({ fetchDetail, key: 'updatePriorityClass' });

  return { detailData, loading, cancelRequest, fetchData };
}
