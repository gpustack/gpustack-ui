import type { BackendOption } from '../config/types';

/**
 * Find a backend definition by name.
 */
export function findBackendOption(
  options: readonly BackendOption[] | undefined,
  name?: string | null
): BackendOption | undefined {
  if (!name || !options?.length) return undefined;
  return options.find((item) => item.value === name);
}
