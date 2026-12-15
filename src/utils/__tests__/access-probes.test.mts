import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';

const sessionStore = new Map<string, string>();
let clusterResponse: () => Promise<{ items: any[] }> = async () => ({
  items: []
});
let resourceEventsResponse: () => Promise<{
  pagination: { total: number };
}> = async () => ({ pagination: { total: 0 } });

const mockSource = (specifier: string, exports: Record<string, unknown>) => {
  mock.module(new URL(specifier, import.meta.url).href, {
    namedExports: exports
  });
};

mock.module('@gpustack/core-ui/utils', {
  namedExports: {
    nsSession: {
      get: (key: string) => sessionStore.get(key) ?? null,
      set: (key: string, value: string) => {
        sessionStore.set(key, value);
      },
      remove: (key: string) => {
        sessionStore.delete(key);
      }
    }
  }
});

mockSource('../../atoms/settings.ts', {
  defaultSettings: {}
});

mockSource('../../pages/cluster-management/config/index.ts', {
  ProviderValueMap: {
    Kubernetes: 'Kubernetes',
    Docker: 'Docker',
    DigitalOcean: 'DigitalOcean',
    Shuihua: 'Shuihua'
  }
});

mockSource('../../pages/cluster-management/apis/index.ts', {
  queryClusterList: async () => clusterResponse()
});

mockSource('../../pages/usage/apis/resource.ts', {
  queryResourceEvents: async () => resourceEventsResponse()
});

const { hasGpuServiceClusterAtom } = await import('../../atoms/clusters.ts');
const { getAtomStorage } = await import('../../atoms/utils/index.ts');
const {
  didInitialStateProbe,
  hasGpuInstanceServiceEnabled,
  markInitialStateProbed,
  probeAccessFlags,
  probeHasKubernetesCluster,
  probeHasResourceEvents,
  refreshGpuServiceClusterAccess,
  resetAccessProbes
} = await import('../access-probes.ts');

beforeEach(() => {
  sessionStore.clear();
  clusterResponse = async () => ({ items: [] });
  resourceEventsResponse = async () => ({ pagination: { total: 0 } });
  resetAccessProbes();
});

test('hasGpuInstanceServiceEnabled matches only Kubernetes clusters with gpuInstanceOptions set', () => {
  assert.equal(
    hasGpuInstanceServiceEnabled({
      provider: 'Kubernetes',
      k8s_options: { gpuInstanceOptions: {} }
    }),
    true
  );
  assert.equal(
    hasGpuInstanceServiceEnabled({
      provider: 'Kubernetes',
      k8s_options: {
        gpuInstanceOptions: { gpuInstanceTypeDerivedFromNode: true }
      }
    }),
    true
  );
  assert.equal(
    hasGpuInstanceServiceEnabled({
      provider: 'Kubernetes',
      k8s_options: { gpu_instance_options: {} }
    }),
    true
  );
  assert.equal(
    hasGpuInstanceServiceEnabled({
      provider: 'Kubernetes',
      k8s_options: { gpuInstanceOptions: null }
    }),
    false
  );
  assert.equal(
    hasGpuInstanceServiceEnabled({
      provider: 'Kubernetes',
      k8s_options: {}
    }),
    false
  );
  assert.equal(
    hasGpuInstanceServiceEnabled({
      provider: 'Kubernetes',
      k8s_options: null
    }),
    false
  );
  assert.equal(
    hasGpuInstanceServiceEnabled({
      provider: 'Docker',
      k8s_options: { gpuInstanceOptions: {} }
    }),
    false
  );
  assert.equal(hasGpuInstanceServiceEnabled(null), false);
});

test('probeHasKubernetesCluster keeps hasGpuServiceClusterAtom false when no Kubernetes cluster has GPU Instance Service enabled', async () => {
  clusterResponse = async () => ({
    items: [
      { id: 1, provider: 'Docker' },
      { id: 2, provider: 'Kubernetes', k8s_options: {} }
    ]
  });

  const hasK8s = await probeHasKubernetesCluster();

  assert.equal(hasK8s, true);
  assert.equal(sessionStore.get('hasKubernetesCluster'), 'true');
  assert.equal(getAtomStorage(hasGpuServiceClusterAtom), false);
});

test('probeHasKubernetesCluster sets hasGpuServiceClusterAtom true when at least one Kubernetes cluster enables GPU Instance Service', async () => {
  clusterResponse = async () => ({
    items: [
      { id: 1, provider: 'Kubernetes', k8s_options: {} },
      {
        id: 2,
        provider: 'Kubernetes',
        k8s_options: { gpuInstanceOptions: {} }
      }
    ]
  });

  const hasK8s = await probeHasKubernetesCluster();

  assert.equal(hasK8s, true);
  assert.equal(getAtomStorage(hasGpuServiceClusterAtom), true);
});

test('refreshGpuServiceClusterAccess updates atom when GPU Instance Service is disabled on the last qualifying cluster', async () => {
  clusterResponse = async () => ({
    items: [
      {
        id: 1,
        provider: 'Kubernetes',
        k8s_options: { gpuInstanceOptions: {} }
      }
    ]
  });
  await probeHasKubernetesCluster();
  assert.equal(getAtomStorage(hasGpuServiceClusterAtom), true);

  clusterResponse = async () => ({
    items: [{ id: 1, provider: 'Kubernetes', k8s_options: {} }]
  });
  await refreshGpuServiceClusterAccess();
  assert.equal(getAtomStorage(hasGpuServiceClusterAtom), false);
});

test('stale out-of-order cluster probe does not overwrite a newer probe result', async () => {
  let resolveFirst!: (value: { items: any[] }) => void;
  let callCount = 0;
  clusterResponse = () => {
    callCount++;
    if (callCount === 1) {
      return new Promise((resolve) => {
        resolveFirst = resolve;
      });
    }
    return Promise.resolve({
      items: [{ id: 1, provider: 'Kubernetes', k8s_options: {} }]
    });
  };

  const firstProbe = probeHasKubernetesCluster();
  const secondProbe = refreshGpuServiceClusterAccess();

  await secondProbe;
  assert.equal(getAtomStorage(hasGpuServiceClusterAtom), false);

  resolveFirst({
    items: [
      {
        id: 1,
        provider: 'Kubernetes',
        k8s_options: { gpuInstanceOptions: {} }
      }
    ]
  });
  const staleResult = await firstProbe;
  assert.equal(staleResult, undefined);
  assert.equal(getAtomStorage(hasGpuServiceClusterAtom), false);
});

test('probeAccessFlags omits stale probe results instead of returning obsolete flags', async () => {
  let resolveCluster!: (value: { items: any[] }) => void;
  let clusterCalls = 0;
  clusterResponse = () => {
    clusterCalls++;
    if (clusterCalls === 1) {
      return new Promise((resolve) => {
        resolveCluster = resolve;
      });
    }
    return Promise.resolve({
      items: [{ id: 1, provider: 'Kubernetes', k8s_options: {} }]
    });
  };
  resourceEventsResponse = async () => ({ pagination: { total: 1 } });

  const initialProbe = probeAccessFlags();
  await refreshGpuServiceClusterAccess();
  resolveCluster({ items: [] });

  const flags = await initialProbe;
  assert.deepEqual(flags, { hasResourceEvents: true });
  assert.equal('hasKubernetesCluster' in flags, false);
});

test('resetAccessProbes clears probe flags, session cache, and invalidates in-flight probes', async () => {
  let resolveClusterInFlight!: (value: { items: any[] }) => void;
  let resolveEventsInFlight!: (value: {
    pagination: { total: number };
  }) => void;
  clusterResponse = () =>
    new Promise((resolve) => {
      resolveClusterInFlight = resolve;
    });
  resourceEventsResponse = () =>
    new Promise((resolve) => {
      resolveEventsInFlight = resolve;
    });

  markInitialStateProbed();
  assert.equal(didInitialStateProbe(), true);

  const inFlightCluster = probeHasKubernetesCluster();
  const inFlightEvents = probeHasResourceEvents();
  resetAccessProbes();

  assert.equal(didInitialStateProbe(), false);
  assert.equal(sessionStore.get('hasKubernetesCluster'), undefined);
  assert.equal(sessionStore.get('hasResourceEvents'), undefined);
  assert.equal(getAtomStorage(hasGpuServiceClusterAtom), false);

  resolveClusterInFlight({
    items: [
      {
        id: 1,
        provider: 'Kubernetes',
        k8s_options: { gpuInstanceOptions: {} }
      }
    ]
  });
  resolveEventsInFlight({ pagination: { total: 3 } });

  assert.equal(await inFlightCluster, undefined);
  assert.equal(await inFlightEvents, undefined);
  assert.equal(sessionStore.get('hasKubernetesCluster'), undefined);
  assert.equal(sessionStore.get('hasResourceEvents'), undefined);
  assert.equal(getAtomStorage(hasGpuServiceClusterAtom), false);
});
