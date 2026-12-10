import { getTenantHeaders } from '@/request.extensions';

export const modelTenantKey = () =>
  JSON.stringify(Object.entries(getTenantHeaders('GET')).sort());

type ModelChange = { id: number; tenant: string };
const listeners = new Set<(change: ModelChange) => void>();

export function announceModelChange(id: number, tenant: string) {
  if (tenant !== modelTenantKey()) return;
  listeners.forEach((handler) => handler({ id, tenant }));
}

export function subscribeModelChanges(handler: (change: ModelChange) => void) {
  listeners.add(handler);
  return () => {
    listeners.delete(handler);
  };
}
