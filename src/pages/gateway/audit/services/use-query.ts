import { useQueryData } from '@/hooks/use-query-data-list';
import { queryUsageDetails } from '@/pages/usage/apis/usage-details';
import type {
  UsageDetailsListParams,
  UsageDetailsResponse
} from '@/pages/usage/config/types';

/**
 * Wraps `queryUsageDetails` with shared loading state and in-flight
 * cancellation (the previous request is cancelled on each new fetch and on
 * unmount), so rapid filter / page changes can't race a stale response onto
 * the table.
 */
export default function useQuery() {
  const { detailData, loading, cancelRequest, fetchData } = useQueryData<
    UsageDetailsResponse,
    UsageDetailsListParams
  >({
    fetchDetail: queryUsageDetails,
    key: 'usageDetails'
  });

  return {
    detailData,
    loading,
    cancelRequest,
    fetchData
  };
}
