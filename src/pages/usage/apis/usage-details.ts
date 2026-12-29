import { request } from '@umijs/max';
import qs from 'query-string';
import type {
  UsageDetailsFilters,
  UsageDetailsListParams,
  UsageDetailsMeta,
  UsageDetailsResponse
} from '../config/types';

export const USAGE_DETAILS = '/usage/details';
export const USAGE_DETAILS_META = '/usage/details/meta';
export const USAGE_DETAILS_EXPORT = '/usage/details/export';
export const USAGE_DETAILS_EXPORT_ESTIMATE = '/usage/details/export/estimate';

export async function queryUsageDetails(
  params: UsageDetailsListParams,
  options?: any
): Promise<UsageDetailsResponse> {
  return request<UsageDetailsResponse>(USAGE_DETAILS, {
    params,
    paramsSerializer: (query) => qs.stringify(query),
    method: 'GET',
    cancelToken: options?.token
  });
}

// Takes only the date range and scope: the options are what the entity
// filters are chosen from, so accepting the filters here would hide every
// option but the selected one.
export async function queryUsageDetailsMeta(
  params: Pick<UsageDetailsFilters, 'start_date' | 'end_date' | 'scope'>,
  options?: any
): Promise<UsageDetailsMeta> {
  return request<UsageDetailsMeta>(USAGE_DETAILS_META, {
    params,
    method: 'GET',
    cancelToken: options?.token
  });
}
