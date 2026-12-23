import type {
  RouteDetails,
  RouteObservation,
  UsageEvidence
} from '../config/observations';

export const parseRouteQuery = (params: URLSearchParams) => {
  const ids: Record<string, number> = {};
  for (const key of ['model_id', 'provider_id', 'route_id']) {
    const value = Number(params.get(key));
    if (Number.isSafeInteger(value) && value > 0) ids[key] = value;
  }
  const kind = params.get('attention') || '';
  return {
    ids,
    attention: kind === 'control' || kind === 'all' ? 'control' : ''
  };
};

export const percent = (part: number, total: number) =>
  total > 0
    ? new Intl.NumberFormat(undefined, {
        style: 'percent',
        maximumFractionDigits: 1
      }).format(part / total)
    : '—';

// Readiness belongs to the current target configuration. Even if every
// deployment is ready, individual calls can still use the backup.
export function observedState({ control }: RouteObservation) {
  const issue = [
    'invalid',
    'empty',
    'no_ready_target',
    'no_primary',
    'primary_unready',
    'primary_partial',
    'backup_unready'
  ].find((key) => control.flags.includes(key));
  if (issue) return issue;
  if (control.primary.external_total) return 'externalEnabled';
  return control.primary.local_ready ? 'primary_ready' : 'unready';
}

export function tone(state: string) {
  if (['empty', 'no_ready_target'].includes(state)) return 'error';
  if (state === 'primary_ready') return 'success';
  if (state === 'externalEnabled') return 'inactive';
  return 'warning';
}

export function trafficState({ control, usage }: RouteObservation) {
  if (!usage)
    return control.backup.local_total || control.backup.external_total
      ? 'unavailable'
      : 'noBackup';
  if (usage.status === 'limited' || usage.status === 'insufficient')
    return usage.status;
  if (usage.last_backup_at) return 'backupObserved';
  if (usage.status === 'partial') return 'partial';
  return usage.last_primary_at ? 'noBackupObserved' : 'noReports';
}

export function reportedCounts({ usage, window }: RouteDetails) {
  return usage && ['available', 'partial'].includes(usage.status)
    ? window
    : null;
}

export function usageHint(usage: UsageEvidence) {
  if (usage.status === 'partial' && usage.attempts_may_be_missing)
    return 'hint.attempts';
  return 'hint.' + (usage.limit_reason ?? usage.status);
}

export function splitIDs(ids: number[]) {
  const sorted = [...new Set(ids)].sort((a, b) => a - b);
  const batches: number[][] = [];
  for (let i = 0; i < sorted.length; i += 100)
    batches.push(sorted.slice(i, i + 100));
  return batches;
}
