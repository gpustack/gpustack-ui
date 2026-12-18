import assert from 'node:assert/strict';
import test from 'node:test';
import { instanceDeleteMessages } from '../instance-recreation';
import {
  membershipUpdateNotice,
  membershipUpdatePolicy,
  resolvePDModeRouter
} from '../pd-membership';

for (const policy of ['dynamic', 'restart', 'manual'] as const) {
  test(`catalog policy ${policy} selects its notice`, () => {
    const mode = {
      name: 'arbitrary-mode',
      display_name: 'Arbitrary',
      backends: [],
      router: { membership_update: policy }
    };
    assert.equal(membershipUpdatePolicy(mode), policy);
    assert.equal(
      membershipUpdateNotice(mode),
      `models.pd.membership.${policy}`
    );
    assert.equal(
      instanceDeleteMessages({ roles: [{}] }, mode).tip,
      policy === 'dynamic' ? undefined : `models.pd.instance.delete.${policy}`
    );
  });
}

test('a user router command requires manual peer updates even for dynamic recipes', () => {
  const mode = {
    name: 'arbitrary',
    display_name: 'Arbitrary',
    backends: [],
    router: { membership_update: 'dynamic' as const }
  };
  const roles = [{ name: 'router', run_command: 'my-router' }];
  assert.equal(membershipUpdatePolicy(mode, roles), 'manual');
  assert.equal(
    membershipUpdateNotice(mode, roles),
    'models.pd.membership.manual'
  );
  assert.equal(
    instanceDeleteMessages({ roles }, mode).tip,
    'models.pd.instance.delete.manual'
  );
});

test('stale configuration takes priority over automatic router recreation', () => {
  assert.equal(
    instanceDeleteMessages(
      { roles: [{}], stale: true },
      {
        name: 'arbitrary',
        display_name: 'Arbitrary',
        backends: [],
        router: { membership_update: 'restart' }
      }
    ).tip,
    'models.pd.instance.delete.stale'
  );
});

test('missing catalog policy does not promise dynamic membership', () => {
  assert.equal(
    membershipUpdatePolicy({
      name: 'older-server',
      display_name: 'Older',
      backends: []
    }),
    undefined
  );
  assert.equal(membershipUpdateNotice(undefined), undefined);
});

test('membership refresh states show a localized router progress notice', async () => {
  const { routerMembershipUpdating } = await import('../pd-membership');
  assert.equal(
    routerMembershipUpdating(
      'waiting for upstream registration; router membership changed; rebuilding router'
    ),
    true
  );
  assert.equal(
    routerMembershipUpdating(
      'roles not ready: router; waiting for router startup after membership update'
    ),
    true
  );
  assert.equal(
    routerMembershipUpdating(
      'router membership changed; restart the deployment to apply configuration'
    ),
    false
  );
  assert.equal(routerMembershipUpdating(undefined), false);
});

test('versioned router_variants select legacy sglang_router for <1.0.0 and default sgl-router for 1.0+', () => {
  const mode = {
    name: 'sglang-mooncake',
    display_name: 'SGLang + Mooncake',
    backends: ['SGLang'],
    router: {
      entrypoint: ['sgl-router'],
      membership_update: 'restart' as const,
      health_path: '/readyz'
    },
    router_variants: [
      {
        backend_versions: '<1.0.0',
        router: {
          entrypoint: ['python3', '-m', 'sglang_router.launch_router'],
          membership_update: 'dynamic' as const,
          health_path: '/health'
        }
      }
    ]
  };

  assert.deepEqual(resolvePDModeRouter(mode)?.entrypoint, ['sgl-router']);
  assert.deepEqual(
    resolvePDModeRouter(mode, { backend_version: '1.0.0' })?.entrypoint,
    ['sgl-router']
  );
  assert.deepEqual(
    resolvePDModeRouter(mode, { backend_version: '0.5.23' })?.entrypoint,
    ['python3', '-m', 'sglang_router.launch_router']
  );
  assert.deepEqual(
    resolvePDModeRouter(mode, {
      image_name:
        'registry.example.com:5000/mirror/gpustack/runner:cuda13.0-sglang0.5.23'
    })?.entrypoint,
    ['python3', '-m', 'sglang_router.launch_router']
  );
  assert.deepEqual(
    resolvePDModeRouter(mode, { backend_version: '0.5.23-custom' })?.entrypoint,
    ['python3', '-m', 'sglang_router.launch_router']
  );
  assert.deepEqual(
    resolvePDModeRouter(mode, { backend_version: '1.0.0-custom' })?.entrypoint,
    ['sgl-router']
  );
  assert.deepEqual(
    resolvePDModeRouter(mode, {
      backend_version: '1.0.0',
      image_name: 'gpustack/runner:cuda13.0-sglang0.5.23'
    })?.entrypoint,
    ['python3', '-m', 'sglang_router.launch_router']
  );
  assert.deepEqual(
    resolvePDModeRouter(mode, {
      backend_version: '0.5.23',
      roles: [{ name: 'router', backend_version: '1.0.0' }]
    })?.entrypoint,
    ['sgl-router']
  );
  assert.deepEqual(
    resolvePDModeRouter(mode, {
      roles: [
        { name: 'prefill', backend_version: '0.5.23' },
        { name: 'decode', backend_version: '0.5.23' },
        { name: 'router' }
      ]
    })?.entrypoint,
    ['python3', '-m', 'sglang_router.launch_router']
  );
  // Opaque custom router image does not fall through to an overridden model runner image.
  assert.deepEqual(
    resolvePDModeRouter(mode, {
      backend_version: '1.0.0',
      image_name: 'gpustack/runner:cuda13.0-sglang1.0.0',
      roles: [
        {
          name: 'router',
          backend_version: '0.5.23',
          image_name: 'my-registry.example.com/custom-sglang:legacy'
        }
      ]
    })?.entrypoint,
    ['python3', '-m', 'sglang_router.launch_router']
  );
  // Model/router declared versions take precedence over engine-role image overrides.
  assert.deepEqual(
    resolvePDModeRouter(mode, {
      backend_version: '1.0.0',
      roles: [
        {
          name: 'prefill',
          image_name: 'gpustack/runner:cuda13.0-sglang0.5.23'
        },
        { name: 'router' }
      ]
    })?.entrypoint,
    ['sgl-router']
  );
  // Digest-pinned runner images, prerelease versions, and blank overrides.
  assert.deepEqual(
    resolvePDModeRouter(mode, {
      image_name:
        'gpustack/runner:cuda13.0-sglang0.5.23@sha256:0123456789abcdef'
    })?.entrypoint,
    ['python3', '-m', 'sglang_router.launch_router']
  );
  assert.deepEqual(
    resolvePDModeRouter(mode, { backend_version: '0.5.23-rc1' })?.entrypoint,
    ['python3', '-m', 'sglang_router.launch_router']
  );
  assert.deepEqual(
    resolvePDModeRouter(mode, { backend_version: '0.5.23rc1' })?.entrypoint,
    ['python3', '-m', 'sglang_router.launch_router']
  );
  assert.deepEqual(
    resolvePDModeRouter(mode, {
      backend_version: '0.5.23',
      roles: [{ name: 'router', backend_version: '   ' }]
    })?.entrypoint,
    ['python3', '-m', 'sglang_router.launch_router']
  );

  assert.equal(
    membershipUpdatePolicy(mode, [{ name: 'router' }], {
      backend_version: '1.0.0'
    }),
    'restart'
  );
  assert.equal(
    membershipUpdatePolicy(mode, [{ name: 'router' }], {
      backend_version: '0.5.23'
    }),
    'dynamic'
  );
  assert.equal(
    instanceDeleteMessages(
      { roles: [{ name: 'router' }], backend_version: '1.0.0' },
      mode
    ).tip,
    'models.pd.instance.delete.restart'
  );
  assert.equal(
    instanceDeleteMessages(
      { roles: [{ name: 'router' }], backend_version: '0.5.23' },
      mode
    ).tip,
    undefined
  );
});
