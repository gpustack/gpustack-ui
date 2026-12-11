import { useQueryData } from '@/hooks/use-query-data-list';
import { queryUsageRequests } from '@/pages/usage/apis/usage-requests';
import type {
  UsageRequestsListParams,
  UsageRequestsResponse
} from '@/pages/usage/config/types';

/**
 * Wraps `queryUsageRequests` with shared loading state and in-flight
 * cancellation (the previous request is cancelled on each new fetch and on
 * unmount), so rapid filter / page changes can't race a stale response onto
 * the table.
 */
export default function useQuery() {
  const { detailData, loading, cancelRequest, fetchData } = useQueryData<
    UsageRequestsResponse,
    UsageRequestsListParams
  >({
    fetchDetail: queryUsageRequests,
    key: 'usageRequests'
  });

  return {
    detailData,
    loading,
    cancelRequest,
    fetchData
  };
}
