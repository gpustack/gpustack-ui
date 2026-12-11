import { useQueryData } from '@/hooks/use-query-data-list';
import {
  queryUsageDetailsMeta,
  USAGE_DETAILS_META
} from '@/pages/usage/apis/usage-details';
import type {
  UsageDetailsFilters,
  UsageDetailsMeta
} from '@/pages/usage/config/types';

type MetaParams = Pick<
  UsageDetailsFilters,
  'start_date' | 'end_date' | 'scope'
>;

/**
 * Wraps `queryUsageDetailsMeta` with shared loading state and in-flight
 * cancellation. The options are derived from the visible rows in the date
 * range, so this is re-run whenever the range or scope changes.
 */
export default function useQueryMeta() {
  const { detailData, loading, cancelRequest, fetchData } = useQueryData<
    UsageDetailsMeta,
    MetaParams
  >({
    fetchDetail: queryUsageDetailsMeta,
    key: USAGE_DETAILS_META
  });

  return {
    detailData,
    loading,
    cancelRequest,
    fetchData
  };
}
