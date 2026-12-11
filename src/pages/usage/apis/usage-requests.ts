import { request } from '@umijs/max';
import type {
  UsageRequestsFilters,
  UsageRequestsListParams,
  UsageRequestsMeta,
  UsageRequestsResponse
} from '../config/types';

export const USAGE_REQUESTS = '/usage/requests';
export const USAGE_REQUESTS_META = '/usage/requests/meta';
export const USAGE_REQUESTS_EXPORT = '/usage/requests/export';
export const USAGE_REQUESTS_EXPORT_ESTIMATE = '/usage/requests/export/estimate';

export async function queryUsageRequests(
  params: UsageRequestsListParams,
  options?: any
): Promise<UsageRequestsResponse> {
  return request<UsageRequestsResponse>(USAGE_REQUESTS, {
    params,
    method: 'GET',
    cancelToken: options?.token
  });
}

// Takes only the date range: the options are what the filters are chosen
// from, so accepting the filters here would hide every option but the
// selected one. The server refuses anything else.
export async function queryUsageRequestsMeta(
  params: Pick<UsageRequestsFilters, 'start_date' | 'end_date'>,
  options?: any
): Promise<UsageRequestsMeta> {
  return request<UsageRequestsMeta>(USAGE_REQUESTS_META, {
    params,
    method: 'GET',
    cancelToken: options?.token
  });
}
