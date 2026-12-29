import type { UsageDetailsStatus } from '@/pages/usage/config/types';
import type dayjs from 'dayjs';
import type { FilterPatch } from '../components/filter-bar';

// The page's own query state: the filters, plus the page being shown.
export type AuditQueryParams = {
  dateRange: [dayjs.Dayjs, dayjs.Dayjs];
  routeId?: number;
  modelName?: string;
  providerId?: number;
  clusterId?: number;
  apiKeyId?: number;
  userId?: number;
  status?: UsageDetailsStatus;
  statusCode?: number;
  operations?: string[];
  requestPath?: string;
  requestMethod?: string;
  tagKey?: string;
  tagValue: string;
  requestId: string;
  page: number;
  perPage: number;
};

/**
 * The query one change from the filter bar produces.
 *
 * The bar reports only the fields the user touched, and everything else
 * stays as it was: narrowing the date range must not drop the status the
 * caller had already picked. Two filters arrive packed and are unpacked
 * here.
 *
 * - Status is one control carrying a class (`success`) or one exact code
 *   (`code:500`); the bar names both and leaves the unused one empty. A
 *   change that does not mention the status leaves it alone.
 * - A tag filter is a key and a value that are sent together or not at
 *   all. Picking a key keeps the key and clears the value, since a value
 *   typed for another key would be matched against the new one; clearing
 *   the key drops the pair.
 */
export const applyFilterPatch = (
  params: AuditQueryParams,
  patch: FilterPatch
): AuditQueryParams => {
  const { tagKey, statusCode, status, ...rest } = patch;
  const next: AuditQueryParams = { ...params, ...rest };
  if ('statusCode' in patch || 'status' in patch) {
    // A cleared status (``null`` from the bar) is no filter, not a null.
    next.statusCode = statusCode ?? undefined;
    next.status = status;
  }
  if ('tagKey' in patch) {
    next.tagKey = tagKey || undefined;
    next.tagValue = '';
  }
  return next;
};

// Whether a patch from the bar replaced the tag filter, so the value input
// is cleared in step with the query.
export const patchTouchesTag = (patch: FilterPatch): boolean =>
  'tagKey' in patch;
