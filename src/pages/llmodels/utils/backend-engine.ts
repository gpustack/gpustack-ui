import type { BackendOption } from '../config/types';
import { backendOptionsMap } from '../constants/backend-parameters';

// Only capability checks and engine-specific lookups use this name. The
// deployment and its roles still reference the selected backend definition.
export const resolveBackendEngine = (
  backend?: string | null,
  option?: Pick<BackendOption, 'backend_family'>
) => option?.backend_family ?? backend;

export const supportsDistributedInference = (
  option?: Pick<BackendOption, 'backend_family' | 'isBuiltIn'>
) => Boolean(option?.isBuiltIn || option?.backend_family);

export const supportsEnginePerformance = (
  backend?: string | null,
  option?: Pick<BackendOption, 'backend_family' | 'isBuiltIn'>
) => {
  const engine = resolveBackendEngine(backend, option);
  return (
    supportsDistributedInference(option) &&
    (engine === backendOptionsMap.vllm || engine === backendOptionsMap.SGLang)
  );
};
