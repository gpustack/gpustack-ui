import assert from 'node:assert/strict';
import test from 'node:test';
import { hasRecreateRelevantChanges } from '../../components/deployment/recreate-check';
import { rolesFormToPayload, rolesSpecToForm } from '../roles/transform';
import {
  formatVolumeMountSummary,
  hasPathTraversal,
  isForbiddenContainerMountPath,
  isInvalidSubPath,
  isRouterIsolatedForVolumeMounts,
  isValidDns1123Subdomain,
  normalizePosixPathForCheck,
  normalizeVolumeMountsForPayload
} from '../volume-mounts-utils';

test('isValidDns1123Subdomain rejects malformed dot/hyphen boundaries', () => {
  assert.equal(isValidDns1123Subdomain('shared-models-pvc'), true);
  assert.equal(isValidDns1123Subdomain('store.data-1'), true);
  assert.equal(isValidDns1123Subdomain('store..data'), false);
  assert.equal(isValidDns1123Subdomain('store.-data'), false);
  assert.equal(isValidDns1123Subdomain('data-.store'), false);
  assert.equal(isValidDns1123Subdomain('Invalid_PVC'), false);
});

test('path normalization, traversal, reserved targets, and subPath match backend rules', () => {
  assert.equal(normalizePosixPathForCheck('/data'), '/data');
  assert.equal(normalizePosixPathForCheck('/data/.'), '/data');
  assert.equal(normalizePosixPathForCheck('/data//sub/./'), '/data/sub');
  assert.equal(normalizePosixPathForCheck('/'), '/');

  assert.equal(hasPathTraversal('/mnt/../data'), true);
  assert.equal(hasPathTraversal('/mnt/..'), true);
  assert.equal(hasPathTraversal('/mnt/..hidden'), false);
  assert.equal(hasPathTraversal('/mnt/data'), false);

  assert.equal(isForbiddenContainerMountPath('/'), true);
  assert.equal(isForbiddenContainerMountPath('/proc'), true);
  assert.equal(isForbiddenContainerMountPath('/proc/self'), true);
  assert.equal(isForbiddenContainerMountPath('/sys/fs'), true);
  assert.equal(isForbiddenContainerMountPath('/dev/shm'), true);
  assert.equal(isForbiddenContainerMountPath('/gpustack'), true);
  assert.equal(isForbiddenContainerMountPath('/gpustack/supervisor.py'), true);
  assert.equal(isForbiddenContainerMountPath('/var/lib'), true);
  assert.equal(isForbiddenContainerMountPath('/var/lib/gpustack'), true);
  assert.equal(isForbiddenContainerMountPath('/var/lib/gpustack/cache'), true);
  assert.equal(isForbiddenContainerMountPath('/var/lib/other'), false);
  assert.equal(isForbiddenContainerMountPath('/data/output'), false);

  assert.equal(isInvalidSubPath('models/qwen'), false);
  assert.equal(isInvalidSubPath('..hidden/data'), false);
  assert.equal(isInvalidSubPath('./..data'), false);
  assert.equal(isInvalidSubPath('a/..dir'), false);
  assert.equal(isInvalidSubPath(''), false);
  assert.equal(isInvalidSubPath('/abs/path'), true);
  assert.equal(isInvalidSubPath('../escape'), true);
  assert.equal(isInvalidSubPath('.'), true);
});

test('isRouterIsolatedForVolumeMounts distinguishes confirmed isolated vs unresolved/mount-capable routers', () => {
  assert.equal(
    isRouterIsolatedForVolumeMounts({ effectiveRouter: 'MindIE-Motor' }),
    true
  );
  assert.equal(
    isRouterIsolatedForVolumeMounts({
      effectiveRouter: 'Custom',
      adapter: 'motor_v1'
    }),
    true
  );
  assert.equal(
    isRouterIsolatedForVolumeMounts({
      effectiveRouter: 'sgl-router',
      imageSource: 'role_catalog'
    }),
    true
  );
  assert.equal(
    isRouterIsolatedForVolumeMounts({
      effectiveRouter: 'sgl-router',
      imageSource: undefined
    }),
    false
  );
  assert.equal(
    isRouterIsolatedForVolumeMounts({
      effectiveRouter: 'sgl-router',
      imageSource: 'engine'
    }),
    false
  );
  assert.equal(
    isRouterIsolatedForVolumeMounts({
      isCustomTransport: true,
      effectiveRouter: 'Custom'
    }),
    false
  );
  assert.equal(
    isRouterIsolatedForVolumeMounts({
      isCustomImage: true,
      effectiveRouter: 'vLLM Router'
    }),
    false
  );
});

test('rolesFormToPayload clears volume_mounts on MindIE-Motor router', () => {
  const saved = [
    {
      name: 'router',
      replicas: 1,
      backend: 'Custom',
      volume_mounts_override: true,
      volume_mounts: [
        { type: 'host_path' as const, host_path: '/mnt/a', mount_path: '/a' }
      ]
    }
  ];
  const switchedToMotor = [
    {
      ...saved[0],
      backend: 'MindIE-Motor',
      overrides: { backend: true }
    }
  ];
  const payload = rolesFormToPayload(switchedToMotor, {}, saved);
  assert.ok(payload);
  assert.equal(payload[0].volume_mounts, null);
});

test('normalizeVolumeMountsForPayload strips cross-type fields and trims values', () => {
  const result = normalizeVolumeMountsForPayload([
    {
      type: 'host_path',
      host_path: ' /mnt/videos ',
      mount_path: ' /output ',
      claim_name: 'ignored-pvc',
      sub_path: 'ignored',
      read_only: false
    },
    {
      type: 'pvc',
      claim_name: ' shared-pvc ',
      sub_path: ' wan/out ',
      host_path: '/ignored',
      mount_path: ' /videos ',
      read_only: true
    },
    {
      type: 'pvc',
      claim_name: 'no-subpath-pvc',
      sub_path: '   ',
      mount_path: '/cache'
    }
  ]);

  assert.deepEqual(result, [
    {
      type: 'host_path',
      host_path: '/mnt/videos',
      mount_path: '/output',
      read_only: false
    },
    {
      type: 'pvc',
      claim_name: 'shared-pvc',
      sub_path: 'wan/out',
      mount_path: '/videos',
      read_only: true
    },
    {
      type: 'pvc',
      claim_name: 'no-subpath-pvc',
      mount_path: '/cache',
      read_only: false
    }
  ]);

  assert.equal(normalizeVolumeMountsForPayload([]), null);
  assert.equal(normalizeVolumeMountsForPayload(null), null);
});

test('formatVolumeMountSummary renders host_path and pvc entries', () => {
  assert.equal(
    formatVolumeMountSummary({
      type: 'host_path',
      host_path: '/mnt/videos',
      mount_path: '/output',
      read_only: false
    }),
    '/mnt/videos → /output (RW)'
  );
  assert.equal(
    formatVolumeMountSummary({
      type: 'pvc',
      claim_name: 'shared',
      sub_path: 'weights',
      mount_path: '/models',
      read_only: true
    }),
    'pvc:shared/weights → /models (RO)'
  );
  assert.equal(
    formatVolumeMountSummary({
      type: 'pvc',
      mount_path: '/models',
      read_only: false
    }),
    'pvc: → /models (RW)'
  );
});

test('rolesSpecToForm and rolesFormToPayload round-trip role volume_mounts overrides', () => {
  const specs = [
    { name: 'prefill', replicas: 1 },
    {
      name: 'decode',
      replicas: 2,
      volume_mounts: [
        {
          type: 'pvc' as const,
          claim_name: 'videos-pvc',
          sub_path: 'decode',
          mount_path: '/output',
          read_only: false
        }
      ]
    },
    { name: 'router', replicas: 1, volume_mounts: [] }
  ];

  const formItems = rolesSpecToForm(specs);
  assert.equal(formItems[0].volume_mounts_override, undefined);
  assert.equal(formItems[1].volume_mounts_override, true);
  assert.equal(formItems[2].volume_mounts_override, true);
  assert.deepEqual(formItems[2].volume_mounts, []);

  const payload = rolesFormToPayload(formItems, {}, formItems);
  assert.ok(payload);
  assert.equal('volume_mounts' in payload[0], false);
  assert.deepEqual(payload[1].volume_mounts, specs[1].volume_mounts);
  assert.deepEqual(payload[2].volume_mounts, []);

  // Switching decode back to inherit emits explicit null to clear saved override.
  const reverted = formItems.map((item) =>
    item.name === 'decode' ? { ...item, volume_mounts_override: false } : item
  );
  const revertedPayload = rolesFormToPayload(reverted, {}, formItems);
  assert.ok(revertedPayload);
  assert.equal(revertedPayload[1].volume_mounts, null);
});

test('hasRecreateRelevantChanges detects deployment volume_mounts edits', () => {
  const base = {
    name: 'video-model',
    backend: 'SGLang',
    cluster_id: 1,
    replicas: 1,
    env: null,
    worker_selector: null,
    volume_mounts: [
      {
        type: 'host_path',
        host_path: '/mnt/videos',
        mount_path: '/output',
        read_only: false
      }
    ]
  };

  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: { ...base },
      allStoreValues: { ...base },
      originalValues: { ...base }
    }),
    false
  );

  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: {
        ...base,
        volume_mounts: [
          {
            type: 'host_path',
            host_path: '/mnt/videos',
            mount_path: '/output',
            read_only: true
          }
        ]
      },
      allStoreValues: {
        ...base,
        volume_mounts: [
          {
            type: 'host_path',
            host_path: '/mnt/videos',
            mount_path: '/output',
            read_only: true
          }
        ]
      },
      originalValues: { ...base }
    }),
    true
  );
});

test('hasRecreateRelevantChanges distinguishes role inherit (null) vs empty override ([])', () => {
  const sharedMount = {
    type: 'host_path',
    host_path: '/mnt/videos',
    mount_path: '/output',
    read_only: false
  };
  const original = {
    name: 'pd-model',
    backend: 'vLLM',
    cluster_id: 1,
    disaggregation: { mode: 'vllm_nixl' },
    volume_mounts: [sharedMount],
    roles: [
      { name: 'prefill', replicas: 1, volume_mounts: null },
      { name: 'decode', replicas: 1, volume_mounts: null }
    ]
  };
  const clearedPrefill = {
    ...original,
    roles: [
      {
        name: 'prefill',
        replicas: 1,
        volume_mounts_override: true,
        volume_mounts: []
      },
      { name: 'decode', replicas: 1, volume_mounts: null }
    ]
  };

  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: clearedPrefill,
      allStoreValues: clearedPrefill,
      originalValues: original
    }),
    true
  );
});
