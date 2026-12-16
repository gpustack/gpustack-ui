import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

let cluster: unknown;
let targets: unknown;
let routesById: Record<number, unknown>;
let clusterError: unknown;
let targetError: unknown;
let routeErrors: Record<number, unknown>;

const request = mock.fn(async (url: string) => {
  if (url.startsWith('/clusters/')) {
    if (clusterError) throw clusterError;
    return cluster;
  }
  if (url === '/model-route-targets') {
    if (targetError) throw targetError;
    return { items: targets };
  }
  if (url === '/model-routes') {
    return { items: Object.values(routesById) };
  }
  if (url.startsWith('/model-routes/')) {
    const id = Number(url.slice('/model-routes/'.length));
    if (routeErrors[id]) throw routeErrors[id];
    return routesById[id];
  }
  throw new Error(`Unexpected url: ${url}`);
});

mock.module('@umijs/max', { namedExports: { request } });
mock.module(
  new URL('../../../../model-routes/config/index.ts', import.meta.url).href,
  {
    namedExports: {
      TargetStatusValueMap: { Active: 'active', Unavailable: 'unavailable' }
    }
  }
);
mock.module(new URL('../../../../../plugins/index.ts', import.meta.url).href, {
  namedExports: { getGPUStackPlugin: () => undefined }
});

const { queryHeaderMetadata } = await import('../header-metadata');

const reset = () => {
  request.mock.resetCalls();
  cluster = { id: 9, name: 'Readable cluster' };
  clusterError = undefined;
  targetError = undefined;
  routeErrors = {};
  targets = [
    { model_id: 99, state: 'active', route_name: 'foreign-route', route_id: 1 },
    { model_id: 7, state: 'unavailable', route_name: 'stopped', route_id: 2 },
    { model_id: 7, state: 'active', route_name: '', route_id: 3 },
    { model_id: 7, state: 'active', route_name: 'actual-route', route_id: 4 }
  ];
  routesById = {
    2: {
      id: 2,
      name: 'stopped',
      access_policy: 'public',
      created_model_id: null
    },
    4: {
      id: 4,
      name: 'actual-route',
      access_policy: 'authed',
      created_model_id: 7,
      generic_proxy: false,
      owner_principal_id: 42
    }
  };
};

test('header lookup filters targets by model_id, fetches live route policies, and selects the primary active route', async () => {
  reset();
  const signal = new AbortController().signal;
  const result = await queryHeaderMetadata(
    { id: 7, cluster_id: 9, name: 'actual-route' },
    signal
  );
  assert.equal(result.clusterName, 'Readable cluster');
  assert.equal(result.target?.route_name, 'actual-route');
  assert.equal(result.target?.route_id, 4);
  assert.equal(result.target?.access_policy, 'authed');
  assert.equal(result.target?.is_primary, true);
  assert.deepEqual(
    result.routes.map((route) => ({
      route_id: route.route_id,
      route_name: route.route_name,
      state: route.state,
      access_policy: route.access_policy,
      is_primary: route.is_primary
    })),
    [
      {
        route_id: 4,
        route_name: 'actual-route',
        state: 'active',
        access_policy: 'authed',
        is_primary: true
      },
      {
        route_id: 2,
        route_name: 'stopped',
        state: 'unavailable',
        access_policy: 'public',
        is_primary: false
      }
    ]
  );
  assert.deepEqual(
    request.mock.calls.slice(0, 2).map((call) => call.arguments),
    [
      ['/clusters/9', { method: 'GET', signal, skipErrorHandler: true }],
      [
        '/model-route-targets',
        {
          method: 'GET',
          params: { model_id: 7, page: -1 },
          signal,
          skipErrorHandler: true
        }
      ]
    ]
  );
});

test('primary auto-route wins deterministically over LoRA child routes and user-created routes regardless of API order', async () => {
  reset();
  targets = [
    {
      model_id: 7,
      state: 'active',
      route_name: 'qwen3:lora-a',
      overridden_model_name: 'qwen3:lora-a',
      route_id: 10
    },
    {
      model_id: 7,
      state: 'active',
      route_name: 'custom-route',
      overridden_model_name: null,
      route_id: 11
    },
    {
      model_id: 7,
      state: 'active',
      route_name: 'qwen3-renamed',
      overridden_model_name: null,
      route_id: 12
    }
  ];
  routesById = {
    10: {
      id: 10,
      name: 'qwen3:lora-a',
      access_policy: 'public',
      created_model_id: 7,
      meta: { lora_name: 'lora-a' }
    },
    11: {
      id: 11,
      name: 'custom-route',
      access_policy: 'allowed_principals',
      created_model_id: null,
      meta: {}
    },
    12: {
      id: 12,
      name: 'qwen3-renamed',
      access_policy: 'authed',
      created_model_id: 7,
      meta: {}
    }
  };
  const result = await queryHeaderMetadata(
    { id: 7, cluster_id: 9, name: 'qwen3' },
    new AbortController().signal
  );
  assert.equal(result.target?.route_id, 12);
  assert.equal(result.target?.route_name, 'qwen3-renamed');
  assert.equal(result.target?.is_primary, true);
  assert.deepEqual(
    result.routes.map((route) => ({
      route_id: route.route_id,
      is_primary: route.is_primary,
      is_lora: route.is_lora,
      access_policy: route.access_policy
    })),
    [
      {
        route_id: 12,
        is_primary: true,
        is_lora: false,
        access_policy: 'authed'
      },
      {
        route_id: 11,
        is_primary: false,
        is_lora: false,
        access_policy: 'allowed_principals'
      },
      {
        route_id: 10,
        is_primary: false,
        is_lora: true,
        access_policy: 'public'
      }
    ]
  );
});

test('unavailable targets remain visible in routes with live policies while target stays null', async () => {
  reset();
  targets = [
    {
      model_id: 7,
      state: 'unavailable',
      route_name: 'stopped-primary',
      route_id: 20
    }
  ];
  routesById = {
    20: {
      id: 20,
      name: 'stopped-primary',
      access_policy: 'public',
      created_model_id: 7
    }
  };
  const result = await queryHeaderMetadata(
    { id: 7, cluster_id: 9, name: 'stopped-primary' },
    new AbortController().signal
  );
  assert.equal(result.target, null);
  assert.equal(result.routes.length, 1);
  assert.equal(result.routes[0].route_name, 'stopped-primary');
  assert.equal(result.routes[0].state, 'unavailable');
  assert.equal(result.routes[0].access_policy, 'public');
});

test('multiple targets pointing to the same route are deduplicated and marked active if any target is active', async () => {
  reset();
  targets = [
    {
      model_id: 7,
      state: 'unavailable',
      route_name: 'shared-route',
      route_id: 30
    },
    {
      model_id: 7,
      state: 'active',
      route_name: 'shared-route',
      route_id: 30
    }
  ];
  routesById = {
    30: {
      id: 30,
      name: 'shared-route',
      access_policy: 'authed',
      created_model_id: 7
    }
  };
  const result = await queryHeaderMetadata(
    { id: 7, cluster_id: 9, name: 'shared-route' },
    new AbortController().signal
  );
  assert.equal(result.routes.length, 1);
  assert.equal(result.routes[0].state, 'active');
  assert.equal(result.target?.route_id, 30);
});

test('a denied cluster lookup preserves an independently authorized active route', async () => {
  reset();
  clusterError = { response: { status: 403 } };
  const result = await queryHeaderMetadata(
    { id: 7, cluster_id: 9 },
    new AbortController().signal
  );
  assert.equal(result.clusterName, null);
  assert.equal(result.target?.route_name, 'actual-route');
});

test('a denied route lookup removes serving actions without hiding cluster identity', async () => {
  reset();
  targetError = { response: { status: 403 }, message: 'private error body' };
  const result = await queryHeaderMetadata(
    { id: 7, cluster_id: 9 },
    new AbortController().signal
  );
  assert.equal(result.clusterName, 'Readable cluster');
  assert.equal(result.target, null);
  assert.deepEqual(result.routes, []);
  assert.ok(!JSON.stringify(result).includes('private error body'));
});

test('a denied single route detail lookup preserves target identity without leaking error details or fake policy', async () => {
  reset();
  targets = [
    { model_id: 7, state: 'active', route_name: 'actual-route', route_id: 4 }
  ];
  routeErrors = { 4: { response: { status: 403 }, message: 'secret detail' } };
  const result = await queryHeaderMetadata(
    { id: 7, cluster_id: 9, name: 'actual-route' },
    new AbortController().signal
  );
  assert.equal(result.target?.route_name, 'actual-route');
  assert.equal(result.target?.access_policy, null);
  assert.ok(!JSON.stringify(result).includes('secret detail'));
});

test('unexpected cluster IDs, mismatched route IDs, and malformed targets never become header metadata', async () => {
  reset();
  cluster = { id: 10, name: 'Other cluster' };
  targets = [{ model_id: 99, state: 'active', route_name: 'other-model' }];
  assert.deepEqual(
    await queryHeaderMetadata(
      { id: 7, cluster_id: 9 },
      new AbortController().signal
    ),
    { clusterName: null, target: null, routes: [] }
  );

  targets = [
    { model_id: 7, state: 'active', route_name: 'actual-route', route_id: 4 }
  ];
  routesById = {
    4: { id: 999, name: 'wrong-route', access_policy: 'public' }
  };
  const mismatched = await queryHeaderMetadata(
    { id: 7, cluster_id: 9 },
    new AbortController().signal
  );
  assert.equal(mismatched.routes[0].route_name, 'actual-route');
  assert.equal(mismatched.routes[0].access_policy, null);
});

test('404 route detail drops deleted or tenant-invisible routes from header metadata', async () => {
  reset();
  targets = [
    { model_id: 7, state: 'active', route_name: 'deleted-route', route_id: 40 },
    { model_id: 7, state: 'active', route_name: 'live-route', route_id: 41 }
  ];
  routeErrors = { 40: { response: { status: 404 } } };
  routesById = {
    41: {
      id: 41,
      name: 'live-route',
      access_policy: 'public',
      created_model_id: 7
    }
  };
  const result = await queryHeaderMetadata(
    { id: 7, cluster_id: 9, name: 'live-route' },
    new AbortController().signal
  );
  assert.deepEqual(
    result.routes.map((route) => route.route_id),
    [41]
  );
  assert.equal(result.target?.route_id, 41);
});

test('models with more than 5 routes use a single bulk /model-routes lookup instead of N+1 requests', async () => {
  reset();
  targets = [
    {
      model_id: 7,
      state: 'active',
      route_name: 'base:lora-1',
      overridden_model_name: 'base:lora-1',
      route_id: 101
    },
    {
      model_id: 7,
      state: 'active',
      route_name: 'base:lora-2',
      overridden_model_name: 'base:lora-2',
      route_id: 102
    },
    {
      model_id: 7,
      state: 'active',
      route_name: 'base:lora-3',
      overridden_model_name: 'base:lora-3',
      route_id: 103
    },
    {
      model_id: 7,
      state: 'active',
      route_name: 'base:lora-4',
      overridden_model_name: 'base:lora-4',
      route_id: 104
    },
    {
      model_id: 7,
      state: 'active',
      route_name: 'base:lora-5',
      overridden_model_name: 'base:lora-5',
      route_id: 105
    },
    {
      model_id: 7,
      state: 'active',
      route_name: 'base',
      overridden_model_name: null,
      route_id: 106
    }
  ];
  routesById = {
    101: {
      id: 101,
      name: 'base:lora-1',
      access_policy: 'authed',
      created_model_id: 7,
      meta: { lora_name: 'lora-1' }
    },
    102: {
      id: 102,
      name: 'base:lora-2',
      access_policy: 'authed',
      created_model_id: 7,
      meta: { lora_name: 'lora-2' }
    },
    103: {
      id: 103,
      name: 'base:lora-3',
      access_policy: 'public',
      created_model_id: 7,
      meta: { lora_name: 'lora-3' }
    },
    104: {
      id: 104,
      name: 'base:lora-4',
      access_policy: 'authed',
      created_model_id: 7,
      meta: { lora_name: 'lora-4' }
    },
    106: {
      id: 106,
      name: 'base',
      access_policy: 'public',
      created_model_id: 7,
      meta: {}
    }
  };
  const result = await queryHeaderMetadata(
    { id: 7, cluster_id: 9, name: 'base' },
    new AbortController().signal
  );
  const urls = request.mock.calls.map((call) => call.arguments[0]);
  assert.deepEqual(urls, [
    '/clusters/9',
    '/model-route-targets',
    '/model-routes'
  ]);
  assert.equal(result.target?.route_id, 106);
  // Route 105 was absent from the bulk response and is dropped.
  assert.deepEqual(
    result.routes.map((route) => route.route_id),
    [106, 101, 102, 103, 104]
  );
});
