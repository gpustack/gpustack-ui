import { atom } from 'jotai';

export type SchedulerValidation = 'strict' | 'warn';
type SchedulerValidationState =
  | SchedulerValidation
  | 'unavailable'
  | null
  | undefined;

// null means the public API leaves the choice to the model.
export const schedulerValidationAtom =
  atom<SchedulerValidationState>(undefined);

export const effectiveSchedulerValidation = (
  state: SchedulerValidationState
) => (state === 'unavailable' ? undefined : state);

export interface SystemConfig {
  grafana_url: string;
  disable_builtin_observability: boolean;
  debug: boolean;
  grafana_model_dashboard_uid: string;
  grafana_worker_dashboard_uid: string;
  grafana_cache_service_dashboard_uid: string;
  system_default_container_registry: string | null;
  server_external_url: string | null;
  showMonitoring?: boolean;
  // Platform-wide business timezone (IANA name) resolved by the server from
  // GPUSTACK_TIMEZONE; used to render schedule/usage times in the server's
  // calendar. May be absent on older servers.
  timezone?: string;
}

export const systemConfigAtom = atom<SystemConfig>({} as SystemConfig);
