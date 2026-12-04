export type BackendKind = 'engine' | 'router' | 'kv-conductor';

export const mindieMotorBackend = 'MindIE-Motor';
export const kvConductorBackend = 'KV Conductor';

export function backendDisplayName(name: string, kind?: BackendKind) {
  if (kind !== 'router') return name;
  if (name === 'sgl-router') return 'SGLang Router';
  if (name === mindieMotorBackend) return 'MindIE-Motor Coordinator';
  return name;
}

export function isBuiltInRouter(record?: {
  backend_kind?: BackendKind;
  is_built_in?: boolean;
}) {
  return record?.backend_kind === 'router' && !!record.is_built_in;
}

export function isBuiltInRoleBackend(record?: {
  backend_kind?: BackendKind;
  is_built_in?: boolean;
}) {
  return (
    isBuiltInRouter(record) ||
    (record?.backend_kind === 'kv-conductor' && !!record.is_built_in)
  );
}

export const isEngineBackend = (kind?: BackendKind) =>
  !kind || kind === 'engine';

export function engineBackendGroups<
  T extends { options: { value: string; backend_kind?: BackendKind }[] }
>(groups: T[]) {
  return groups
    .map((group) => ({
      ...group,
      options: group.options.filter(({ backend_kind }) =>
        isEngineBackend(backend_kind)
      )
    }))
    .filter(({ options }) => options.length > 0);
}
