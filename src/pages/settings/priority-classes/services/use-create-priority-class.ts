import { useQueryData } from '@gpustack/core-ui';
import { useCallback } from 'react';
import { createPriorityClass } from '../apis';
import { FormData, ListItem } from '../config/types';

interface CreateParams {
  data: FormData;
}

export default function useCreatePriorityClass() {
  const fetchDetail = useCallback(
    (params: CreateParams) => createPriorityClass({ data: params.data }),
    []
  );

  const { detailData, loading, cancelRequest, fetchData } = useQueryData<
    ListItem,
    CreateParams
  >({ fetchDetail, key: 'createPriorityClass' });

  return { detailData, loading, cancelRequest, fetchData };
}
