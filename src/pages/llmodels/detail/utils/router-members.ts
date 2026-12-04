import type { ModelInstanceListItem } from '../../config/types';
import type { ModelMetric } from '../config/types';
import { finite } from './metrics';

interface RouterMemberRow {
  id: string;
  instance: string;
  role: string | null;
  observer: string;
  dpRank: string | null;
  value: number | null;
  inflight: number | null;
  load: number | null;
}

export const routerMemberRows = (
  metric: ModelMetric | undefined,
  instances: Pick<ModelInstanceListItem, 'id' | 'name' | 'role'>[],
  unresolved: string,
  endpoint: { inflight?: ModelMetric; load?: ModelMetric } = {}
) => {
  const byId = new Map(instances.map((instance) => [instance.id, instance]));
  const members = new Map<string, RouterMemberRow>();
  for (const [field, observation] of [
    ['value', metric],
    ['inflight', endpoint.inflight],
    ['load', endpoint.load]
  ] as const) {
    observation?.summaries.forEach((summary, index) => {
      const {
        model_instance_id: routerId,
        model_instance_name: routerName,
        upstream_instance_id: upstreamId,
        endpoint_dp_rank: rank
      } = summary.dimensions;
      const value = finite(summary.value);
      const resolved = routerId != null && upstreamId != null;
      if (
        field !== 'value' &&
        (!resolved || summary.statistic !== 'current' || value == null)
      )
        return;
      const dpRank = rank == null ? null : String(rank);
      const identity = [routerId, upstreamId, dpRank];
      const id = JSON.stringify(
        resolved ? identity : [...identity, index, field]
      );
      const existing = members.get(id);
      if (existing && field !== 'value') {
        existing[field] = value;
        return;
      }
      const member = upstreamId == null ? undefined : byId.get(upstreamId);
      const observer = routerId == null ? undefined : byId.get(routerId);
      // Several legacy worker addresses can resolve to the same member.
      const rowId = existing ? JSON.stringify([...identity, index]) : id;
      members.set(rowId, {
        id: rowId,
        instance:
          member?.name || (upstreamId != null ? `#${upstreamId}` : unresolved),
        role: member ? member.role || 'inference' : null,
        observer:
          routerName ||
          observer?.name ||
          (routerId != null ? `#${routerId}` : '—'),
        dpRank,
        value: null,
        inflight: null,
        load: null,
        [field]: value
      });
    });
  }
  return [...members.values()];
};
