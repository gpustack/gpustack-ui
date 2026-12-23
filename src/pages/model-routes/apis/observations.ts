import { request } from '@umijs/max';
import type { RouteAttention, RouteObservation } from '../config/observations';
import type { RouteItem } from '../config/types';
import { splitIDs } from '../services/observations';

const observationsURL = '/model-route-observations';
export const observe = <T>(
  path: string,
  signal: AbortSignal,
  params?: Record<string, unknown>
) =>
  request<T>(observationsURL + path, {
    method: 'GET',
    signal,
    skipErrorHandler: true,
    params
  });

export async function summaries(
  ids: number[],
  signal: AbortSignal,
  includeUsage: boolean
) {
  const batches = await Promise.all(
    splitIDs(ids).map((batch) => {
      const q = new URLSearchParams({ include_usage: String(includeUsage) });
      batch.forEach((id) => q.append('route_id', String(id)));
      return observe<{ items: RouteObservation[] }>('?' + q.toString(), signal);
    })
  );
  return new Map(
    batches.flatMap((batch) =>
      batch.items.map((row) => [row.route_id, row] as const)
    )
  );
}

export type AttentionRow = RouteItem & { observation?: RouteObservation };
export async function attentionPage(
  kind: string,
  params: Global.Pagination & { search?: string },
  token?: any
): Promise<Global.PageResponse<AttentionRow>> {
  const { page, perPage = 10 } = params;
  const result = await request<RouteAttention>(observationsURL + '/attention', {
    params: { ...params, kind, sort_by: undefined },
    cancelToken: token
  });
  const total = result.counts.control;
  return {
    items: result.items.map((x) => ({ ...x.route, observation: x.summary })),
    pagination: { total, page, perPage, totalPage: Math.ceil(total / perPage) }
  };
}
