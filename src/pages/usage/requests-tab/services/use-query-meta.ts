import { useQueryData } from '@/hooks/use-query-data-list';
import {
  queryUsageRequestsMeta,
  USAGE_REQUESTS_META
} from '@/pages/usage/apis/usage-requests';
import type {
  UsageRequestsFilters,
  UsageRequestsMeta
} from '@/pages/usage/config/types';

type MetaParams = Pick<UsageRequestsFilters, 'start_date' | 'end_date'>;

/**
 * Wraps `queryUsageRequestsMeta` with shared loading state and in-flight
 * cancellation. The options are derived from the caller's own rows in the
 * date range, so this is re-run whenever the range changes.
 */
export default function useQueryMeta() {
  const { detailData, loading, cancelRequest, fetchData } = useQueryData<
    UsageRequestsMeta,
    MetaParams
  >({
    fetchDetail: queryUsageRequestsMeta,
    key: USAGE_REQUESTS_META
  });

  return {
    detailData,
    loading,
    cancelRequest,
    fetchData
  };
}
