/**
 * Access probes used to gate Kubernetes-only menus (GPU Service / the
 * full Usage page).
 *
 * These live outside `src/app.tsx` because umi treats every export from
 * the runtime-config file as a registration key — exporting helpers from
 * there throws "register failed, invalid key". `getInitialState` (in
 * app.tsx) and the login flow both import from here.
 */
import { hasGpuServiceClusterAtom } from '@/atoms/clusters';
import { setAtomStorage } from '@/atoms/utils';
import { queryClusterList } from '@/pages/cluster-management/apis';
import { ProviderValueMap } from '@/pages/cluster-management/config';
import { queryResourceEvents } from '@/pages/usage/apis/resource';
import { nsSession } from '@gpustack/core-ui/utils';

type ClusterGpuServiceShape = {
  provider?: string | null;
  k8s_options?: {
    gpuInstanceOptions?: unknown;
    gpu_instance_options?: unknown;
  } | null;
};

/**
 * Matches backend `is_gpu_service_cluster`: a Kubernetes cluster has GPU
 * Instance Service enabled when `k8s_options.gpuInstanceOptions` (or its
 * snake_case form) is present and non-null.
 */
export const hasGpuInstanceServiceEnabled = (
  cluster?: ClusterGpuServiceShape | null
): boolean => {
  if (cluster?.provider !== ProviderValueMap.Kubernetes) {
    return false;
  }
  const k8sOptions = cluster.k8s_options;
  return (
    k8sOptions?.gpuInstanceOptions != null ||
    k8sOptions?.gpu_instance_options != null
  );
};

// Monotonic counters so an older in-flight probe cannot overwrite a newer
// probe's result or repopulate session state after logout.
let clusterProbeSeq = 0;
let resourceEventsProbeSeq = 0;

// Probes the caller's cluster list once so access predicates can gate
// GPU Service (Kubernetes-only). Cheap (one list request) and never
// blocks login — any failure just falls back to `undefined`, which
// the predicate treats as "unknown / don't restrict beyond role".
// The result is also mirrored into sessionStorage so access extensions
// that run without the initialState argument can read it (e.g. to
// override the admin shortcut in scopes where the menu shouldn't
// show even for admins).
const HAS_K8S_CLUSTER_KEY = 'hasKubernetesCluster';
export const probeHasKubernetesCluster = async (): Promise<
  boolean | undefined
> => {
  const seq = ++clusterProbeSeq;
  try {
    const res = await queryClusterList(
      { page: -1 },
      {
        skipErrorHandler: true
      }
    );
    const items = res?.items ?? [];
    const value = items.some(
      (c) => c?.provider === ProviderValueMap.Kubernetes
    );
    const hasGpuService = items.some(hasGpuInstanceServiceEnabled);
    if (seq !== clusterProbeSeq) {
      return undefined;
    }
    // nsSession swallows write errors (Safari private mode); the access
    // predicate already handles a missing value as "unknown".
    nsSession.set(HAS_K8S_CLUSTER_KEY, JSON.stringify(value));
    setAtomStorage(hasGpuServiceClusterAtom, hasGpuService);
    return value;
  } catch (error) {
    console.error('probeHasKubernetesCluster error', error);
    if (seq === clusterProbeSeq) {
      nsSession.remove(HAS_K8S_CLUSTER_KEY);
      // Intentionally preserve `hasGpuServiceClusterAtom`: on initial boot it
      // already defaults to `false`, while on a later refresh a transient
      // network error during an unrelated cluster edit should not hide a
      // working GPU Service menu.
    }
    return undefined;
  }
};

export const refreshGpuServiceClusterAccess = async (): Promise<void> => {
  await probeHasKubernetesCluster();
};

// Probes whether the caller has ANY resource-usage events (GPU/CPU instance or
// storage lifecycle). Used alongside the cluster probe so a user who has run
// GPU instances still sees GPU Service / the full Usage page even if they
// currently have no Kubernetes cluster. Mirrored into sessionStorage for the
// access extensions; any failure → undefined ("unknown — don't restrict").
const HAS_RESOURCE_EVENTS_KEY = 'hasResourceEvents';
export const probeHasResourceEvents = async (): Promise<
  boolean | undefined
> => {
  const seq = ++resourceEventsProbeSeq;
  try {
    // No date range = "ever"; scope is clamped to the caller server-side.
    const res = await queryResourceEvents(
      { perPage: 1 },
      {
        skipErrorHandler: true
      }
    );
    if (seq !== resourceEventsProbeSeq) {
      return undefined;
    }
    const value = (res?.pagination?.total ?? 0) > 0;
    // nsSession swallows write errors; predicate treats missing as unknown.
    nsSession.set(HAS_RESOURCE_EVENTS_KEY, JSON.stringify(value));
    return value;
  } catch (error) {
    console.error('probeHasResourceEvents error', error);
    if (seq === resourceEventsProbeSeq) {
      nsSession.remove(HAS_RESOURCE_EVENTS_KEY);
    }
    return undefined;
  }
};

// Runs both access probes in parallel. Used after login (when
// `getInitialState` skipped them because the app booted on the login
// page) so the access predicate has definitive cluster / resource-event
// answers before the user navigates — otherwise GPU Service / the full
// Usage page flash on (undefined => "don't restrict") and only collapse
// to the correct set on the next refresh.
export const probeAccessFlags = async (): Promise<{
  hasKubernetesCluster?: boolean;
  hasResourceEvents?: boolean;
}> => {
  const [hasKubernetesCluster, hasResourceEvents] = await Promise.all([
    probeHasKubernetesCluster(),
    probeHasResourceEvents()
  ]);
  const flags: {
    hasKubernetesCluster?: boolean;
    hasResourceEvents?: boolean;
  } = {};
  if (hasKubernetesCluster !== undefined) {
    flags.hasKubernetesCluster = hasKubernetesCluster;
  }
  if (hasResourceEvents !== undefined) {
    flags.hasResourceEvents = hasResourceEvents;
  }
  return flags;
};

// Module-scoped marker for "did `getInitialState` actually run the access
// probes during THIS page load". It resets to `false` on every full
// reload (the module is re-evaluated) and stays sticky across SPA
// navigations within the same load.
//
// The layout uses it to decide whether it must probe: on a refresh of an
// authenticated page `getInitialState` already probed (marks `true`), so
// the layout skips and avoids a duplicate request; on a first login the
// app booted on `/login` where `getInitialState` skipped probing (stays
// `false`), so the layout is the one that resolves the flags. Keeping
// this in module scope — rather than reading the flag values off
// `initialState` — decouples the decision from React's state-update
// timing, which is what made the earlier flag-gated effect fragile.
let initialStateDidProbe = false;
export const markInitialStateProbed = () => {
  initialStateDidProbe = true;
};
export const didInitialStateProbe = () => initialStateDidProbe;

export const resetAccessProbes = () => {
  clusterProbeSeq++;
  resourceEventsProbeSeq++;
  initialStateDidProbe = false;
  nsSession.remove(HAS_K8S_CLUSTER_KEY);
  nsSession.remove(HAS_RESOURCE_EVENTS_KEY);
  setAtomStorage(hasGpuServiceClusterAtom, false);
};
