import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

let plugin: Record<string, any> | undefined;

mock.module(
  new URL('../../../model-routes/config/index.ts', import.meta.url).href,
  {
    namedExports: {
      TargetStatusValueMap: { Active: 'active', Unavailable: 'unavailable' }
    }
  }
);
mock.module(new URL('../../../../plugins/index.ts', import.meta.url).href, {
  namedExports: {
    getGPUStackPlugin: () => plugin
  }
});

const {
  formatAccessPolicy,
  isLoraRoute,
  isPrimaryAutoRoute,
  normalizeAccessPolicy,
  selectPrimaryActiveRouteTarget
} = await import('../model-routes');

const intl = {
  formatMessage: ({ id }: { id: string }) => {
    const map: Record<string, string> = {
      'models.accessSettings.public': 'Public',
      'models.accessSettings.authed': 'Authenticated',
      'models.accessSettings.allowedUsers': 'Allowed users',
      'plugin.access.principals': 'Specific principals',
      'plugin.access.orgOnly': 'Organization only'
    };
    return map[id] ?? id;
  }
};

test('formatAccessPolicy maps built-in policies, legacy allowed_users, and plugin overrides', () => {
  plugin = undefined;
  assert.equal(formatAccessPolicy('public', intl), 'Public');
  assert.equal(formatAccessPolicy('authed', intl), 'Authenticated');
  assert.equal(formatAccessPolicy('allowed_principals', intl), 'Allowed users');
  assert.equal(formatAccessPolicy('allowed_users', intl), 'Allowed users');
  assert.equal(formatAccessPolicy('custom_policy', intl), 'custom_policy');
  assert.equal(formatAccessPolicy(null, intl), '');
  assert.equal(normalizeAccessPolicy('allowed_users'), 'allowed_principals');

  plugin = {
    accessControl: {
      allowedUsersOverride: {
        policyValue: 'allowed_principals',
        labelId: 'plugin.access.principals'
      },
      prependedPolicies: [
        { policyValue: 'org_only', labelId: 'plugin.access.orgOnly' }
      ]
    }
  };
  assert.equal(
    formatAccessPolicy('allowed_principals', intl),
    'Specific principals'
  );
  assert.equal(
    formatAccessPolicy('allowed_users', intl),
    'Specific principals'
  );
  assert.equal(formatAccessPolicy('org_only', intl), 'Organization only');
});

test('selectPrimaryActiveRouteTarget prefers the base model route over LoRA child routes regardless of list order', () => {
  const targets = [
    {
      model_id: 7,
      route_id: 10,
      route_name: 'qwen3:adapter-a',
      overridden_model_name: 'qwen3:adapter-a',
      state: 'active'
    },
    {
      model_id: 7,
      route_id: 20,
      route_name: 'custom-alias',
      overridden_model_name: null,
      state: 'active'
    },
    {
      model_id: 7,
      route_id: 30,
      route_name: 'qwen3',
      overridden_model_name: null,
      state: 'active'
    }
  ];

  assert.equal(
    selectPrimaryActiveRouteTarget(targets, { id: 7, name: 'qwen3' })?.route_id,
    30
  );

  // Without exact name match, non-LoRA routes beat LoRA routes deterministically by route_id.
  assert.equal(
    selectPrimaryActiveRouteTarget(targets.slice(0, 2), {
      id: 7,
      name: 'qwen3'
    })?.route_id,
    20
  );

  // Only LoRA targets active: deterministic lowest route_id.
  const loraOnly = [
    {
      model_id: 7,
      route_id: 15,
      route_name: 'qwen3:adapter-b',
      overridden_model_name: 'qwen3:adapter-b',
      state: 'active'
    },
    {
      model_id: 7,
      route_id: 12,
      route_name: 'qwen3:adapter-a',
      overridden_model_name: 'qwen3:adapter-a',
      state: 'active'
    }
  ];
  assert.equal(
    selectPrimaryActiveRouteTarget(loraOnly, { id: 7, name: 'qwen3' })
      ?.route_id,
    12
  );
});

test('isPrimaryAutoRoute distinguishes primary auto-route from LoRA child routes that share created_model_id', () => {
  const primaryLora = isLoraRoute({
    modelId: 7,
    routeName: 'qwen3',
    route: { id: 1, name: 'qwen3', created_model_id: 7, meta: {} },
    targets: [{ overridden_model_name: null }]
  });
  assert.equal(primaryLora, false);
  assert.equal(
    isPrimaryAutoRoute({
      modelId: 7,
      routeName: 'qwen3',
      route: { id: 1, name: 'qwen3', created_model_id: 7, meta: {} },
      isLora: primaryLora
    }),
    true
  );

  const childLora = isLoraRoute({
    modelId: 7,
    routeName: 'qwen3:adapter-a',
    route: {
      id: 2,
      name: 'qwen3:adapter-a',
      created_model_id: 7,
      meta: { lora_name: 'adapter-a' }
    },
    targets: [{ overridden_model_name: 'qwen3:adapter-a' }]
  });
  assert.equal(childLora, true);
  assert.equal(
    isPrimaryAutoRoute({
      modelId: 7,
      routeName: 'qwen3:adapter-a',
      route: { id: 2, name: 'qwen3:adapter-a', created_model_id: 7 },
      isLora: childLora
    }),
    false
  );

  // A renamed primary auto-route containing `:` without LoRA metadata or
  // overridden_model_name remains the primary route, not a LoRA child route.
  const renamedPrimaryLora = isLoraRoute({
    modelId: 7,
    routeName: 'qwen3:prod',
    route: { id: 3, name: 'qwen3:prod', created_model_id: 7, meta: {} },
    targets: [{ overridden_model_name: null }]
  });
  assert.equal(renamedPrimaryLora, false);
  assert.equal(
    isPrimaryAutoRoute({
      modelId: 7,
      routeName: 'qwen3:prod',
      route: { id: 3, name: 'qwen3:prod', created_model_id: 7, meta: {} },
      isLora: renamedPrimaryLora
    }),
    true
  );
});
