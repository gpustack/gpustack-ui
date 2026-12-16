// Narrows the backend and version pickers to what can run on the accelerators
// the current user can see in the selected cluster.
//
// The backend list endpoint already limits built-in runner versions to the GPU
// types of the whole cluster, but versions added to a backend by hand are
// listed whatever framework they target, and the whole cluster may hold cards
// this user cannot deploy onto. The GPU list the form loads per cluster is the
// user's own view, so its device types (cuda / rocm / cann / ...) are the
// frameworks a deployment can actually land on.

// A version built for the CPU runs on any worker.
const ANY_ACCELERATOR = 'cpu';

export type VersionFrameworkMap = Record<string, Record<string, string[]>>;

interface CatalogVersionConfig {
  built_in_frameworks?: string[] | null;
  custom_framework?: string | null;
}

export interface CatalogBackend {
  backend_name: string;
  version_configs?: Record<string, CatalogVersionConfig> | null;
  built_in_version_configs?: Record<string, CatalogVersionConfig> | null;
}

/**
 * Frameworks each version targets, keyed by backend name and then version.
 * Rows sharing a backend name (a platform row and an organization's own) are
 * merged. A version without framework information is left out, which reads as
 * "unknown" below and is never filtered.
 */
export const buildVersionFrameworkMap = (
  backends: CatalogBackend[]
): VersionFrameworkMap => {
  const map: VersionFrameworkMap = {};
  for (const backend of backends || []) {
    if (!backend?.backend_name) {
      continue;
    }
    const versions = (map[backend.backend_name] ??= {});
    const configs = [
      backend.built_in_version_configs,
      backend.version_configs
    ].filter((item): item is Record<string, CatalogVersionConfig> => !!item);
    for (const config of configs) {
      for (const [version, item] of Object.entries(config)) {
        const frameworks = [
          ...(item?.built_in_frameworks || []),
          ...(item?.custom_framework ? [item.custom_framework] : [])
        ]
          .map((framework) => framework.toLowerCase())
          .filter(Boolean);
        if (!frameworks.length) {
          continue;
        }
        versions[version] = Array.from(
          new Set([...(versions[version] || []), ...frameworks])
        );
      }
    }
  }
  return map;
};

/**
 * Frameworks of the accelerators in a GPU list, or null when they cannot be
 * told: nothing loaded yet, no visible GPU (a CPU-only cluster, or none
 * allocated), or any device that does not report a type (it could be the one
 * a hidden version needs). Null turns filtering off.
 */
export const visibleFrameworks = (
  gpus: { type?: string | null }[]
): Set<string> | null => {
  const types = (gpus || []).map((gpu) => (gpu?.type || '').toLowerCase());
  if (!types.length || types.some((type) => !type)) {
    return null;
  }
  return new Set(types);
};

/** Whether a version targeting `frameworks` can run on `available`. */
export const runsOnFrameworks = (
  frameworks: string[] | undefined,
  available: Set<string> | null
): boolean => {
  if (!available || !frameworks?.length) {
    return true;
  }
  return frameworks.some(
    (framework) => framework === ANY_ACCELERATOR || available.has(framework)
  );
};

interface VersionLike {
  value: string;
  frameworks?: string[];
}

/**
 * The versions that can run on `available`. `keep` stays listed regardless,
 * so an existing deployment opened for editing still shows what it uses.
 */
export const filterRunnableVersions = <T extends VersionLike>(
  versions: T[],
  available: Set<string> | null,
  keep?: string | null
): T[] =>
  (versions || []).filter(
    (item) =>
      (!!keep && item.value === keep) ||
      runsOnFrameworks(item.frameworks, available)
  );

/**
 * A backend has nothing to offer here when it lists versions and none of them
 * can run on `available`. A backend without versions (deployed from an image)
 * is never ruled out.
 */
export const hasRunnableVersion = (
  versions: VersionLike[] | undefined,
  available: Set<string> | null
): boolean =>
  !versions?.length || filterRunnableVersions(versions, available).length > 0;
