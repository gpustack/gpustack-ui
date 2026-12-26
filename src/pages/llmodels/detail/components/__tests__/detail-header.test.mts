import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import type { ModelResourceMetrics } from '../../config/types';

const dom = new JSDOM('<!doctype html><div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());
const navigate = mock.fn();
const runBenchmark = mock.fn();
mock.module(
  new URL('../../../hooks/use-run-benchmark.ts', import.meta.url).href,
  {
    namedExports: {
      useBenchmarkTargetInstance: () => ({ runBenchmarkOnModel: runBenchmark })
    }
  }
);
mock.module('@umijs/max', {
  namedExports: {
    Link: ({ to, children }: any) => createElement('a', { href: to }, children),
    useNavigate: () => navigate,
    useIntl: () => ({
      formatMessage: ({ id }: any, values?: any) => {
        if (id === 'modelMonitoring.clusterFallback')
          return `Cluster #${values.id}`;
        if (id === 'modelMonitoring.viewAllRoutes')
          return `View all ${values.count} routes`;
        if (id === 'models.openinplayground') return 'Open in Playground';
        if (id === 'models.table.button.apiAccessInfo') return 'API info';
        if (id === 'models.accessSettings.authed') return 'Authenticated';
        if (id === 'models.accessSettings.public') return 'Public';
        if (id === 'models.accessSettings.allowedUsers') return 'Allowed users';
        return id;
      }
    })
  }
});
mock.module('antd', {
  namedExports: {
    ConfigProvider: ({ children }: any) => children,
    Button: ({ children, onClick, loading, disabled, ...rest }: any) =>
      createElement(
        'button',
        {
          onClick,
          disabled,
          'data-loading': !!loading,
          'aria-label': rest['aria-label']
        },
        children
      ),
    Flex: ({ children }: any) => createElement('div', null, children),
    Popover: ({ children, content }: any) =>
      createElement(
        'span',
        { 'data-popover-host': true },
        children,
        createElement('div', { 'data-popover-content': true }, content)
      ),
    Row: ({ children }: any) => createElement('div', null, children),
    Col: ({ children }: any) => createElement('div', null, children),
    Descriptions: ({ items, bordered, column }: any) =>
      createElement(
        'dl',
        { 'data-bordered': bordered, 'data-columns': column },
        items.map(({ key, label, children }: any) =>
          createElement(
            'div',
            { key },
            createElement('dt', null, label),
            createElement('dd', null, children)
          )
        )
      ),
    Space: ({ children }: any) => createElement('div', null, children),
    Typography: {
      Title: ({ children }: any) => createElement('h1', null, children),
      Text: ({ children }: any) => createElement('span', null, children)
    }
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    CardWrapper: ({ children, style }: any) =>
      createElement('div', { 'data-summary-frame': true, style }, children),
    IconFont: () => null,
    icons: {
      Permission: createElement('span', { 'data-permission-icon': true })
    },
    ThemeTag: ({ children, icon }: any) =>
      createElement('span', { 'data-theme-tag': true }, icon, children),
    TextAttribute: ({ children }: any) =>
      createElement('span', { 'data-text-attribute': true }, children),
    StatusDot: ({ statusValue }: any) =>
      createElement(
        'span',
        { 'data-status-dot': statusValue.status },
        statusValue.text
      ),
    StatusTag: ({ statusValue }: any) =>
      createElement(
        'span',
        { 'data-status-tag': statusValue.status, title: statusValue.message },
        statusValue.text
      )
  }
});
mock.module(
  new URL('../../../../_components/model-tag.tsx', import.meta.url).href,
  {
    defaultExport: ({ categories }: any) =>
      createElement(
        'span',
        null,
        ...(Array.isArray(categories) ? categories : []).map((cat: string) =>
          createElement('span', { key: cat, 'data-category': cat }, cat)
        )
      )
  }
);
mock.module(
  new URL('../../../components/api-access-info.tsx', import.meta.url).href,
  {
    defaultExport: ({ open, data, onClose }: any) =>
      open
        ? createElement(
            'section',
            { role: 'dialog', 'data-model-id': data.id },
            data.name,
            createElement('button', { onClick: onClose }, 'Close API info')
          )
        : null
  }
);
mock.module(
  new URL('../../../config/button-actions.ts', import.meta.url).href,
  {
    namedExports: { categoryToPathMap: { llm: '/playground/chat' } }
  }
);
let plugin: any = {};
mock.module(new URL('../../../../../plugins/index.ts', import.meta.url).href, {
  namedExports: { getGPUStackPlugin: () => plugin }
});
mock.module(new URL('../../../../../atoms/user.ts', import.meta.url).href, {
  namedExports: {
    getCurrentOrg: () => ({ id: 99, name: 'wrong-current-org' }),
    getOrgById: (id: number) =>
      id === 42 ? { id: 42, name: 'owner-org' } : null
  }
});
let currentTenant = 'tenant-a';
mock.module(
  new URL('../../hooks/use-monitoring-data.ts', import.meta.url).href,
  {
    namedExports: { tenantKey: () => currentTenant }
  }
);
const metadata = (model: any) => {
  const primary = {
    model_id: model.id,
    state: 'active',
    route_id: model.id + 100,
    route_name: `actual-route-${model.id}`,
    access_policy: 'authed',
    created_model_id: model.id,
    is_primary: true,
    is_lora: false
  };
  return {
    clusterName: `Readable cluster ${model.cluster_id}`,
    target: primary,
    routes: [primary]
  };
};
let respond: (model: any) => Promise<any> = async (model) => metadata(model);
const lookup = mock.fn((model: any) => respond(model));
mock.module(
  new URL('../../services/header-metadata.ts', import.meta.url).href,
  {
    namedExports: { queryHeaderMetadata: lookup }
  }
);
mock.module(new URL('../view-deployment-yaml.tsx', import.meta.url).href, {
  defaultExport: ({ model }: any) =>
    createElement('button', { 'data-yaml-model': model.id }, 'View YAML')
});
const { createRoot } = await import('react-dom/client');
const { default: DetailHeader } = await import('../detail-header');
const baseModel = {
  id: 7,
  name: 'deployment-name',
  state: 'running',
  backend: 'vLLM',
  backend_version: 'latest',
  cluster_id: 9,
  owner_principal_id: 42,
  categories: ['llm'],
  replicas: 2,
  ready_replicas: 2
};
const deferred = () => {
  let resolve!: (value: any) => void;
  const promise = new Promise((yes) => {
    resolve = yes;
  });
  return { resolve, promise };
};
const mount = async (
  patch: any = {},
  cacheServices = {},
  resourceData: ModelResourceMetrics | null = null,
  initialInstances: any[] | null = null
) => {
  currentTenant = 'tenant-a';
  navigate.mock.resetCalls();
  runBenchmark.mock.resetCalls();
  lookup.mock.resetCalls();
  respond = async (model) => metadata(model);
  const root = createRoot(document.getElementById('root')!);
  const resources = mock.fn();
  const render = (
    model: any = { ...baseModel, ...patch },
    instances: any[] | null = initialInstances
  ) =>
    act(async () =>
      root.render(
        createElement(DetailHeader, {
          key: `${currentTenant}:${model.id}:${model.cluster_id}:${model.owner_principal_id}`,
          model,
          instances,
          tenant: currentTenant,
          deploymentMetadata: { ...metadata(model), cacheServices },
          resources: resourceData,
          onResources: resources
        })
      )
    );
  await render();
  const button = (name: string) =>
    [...document.querySelectorAll<HTMLButtonElement>('button')].find(
      (item) => item.textContent === name
    );
  return {
    render,
    button,
    resources,
    unmount: () => act(async () => root.unmount())
  };
};

test('header shows deployment metadata and retains GPU navigation', async (t) => {
  const header = await mount(
    {
      huggingface_repo_id: 'Qwen/Qwen3-0.6B',
      state: 'partial',
      ready_replicas: 1,
      created_at: '2024-11-01T15:20:00',
      access_policy: 'authed',
      extended_kv_cache: { enabled: true, mode: 'shared', cache_service_id: 4 }
    },
    { 4: { name: 'Shared cache', provider: 'Provider' } },
    {
      allocated_gpu_count: 2,
      allocated_worker_count: 1
    } as ModelResourceMetrics
  );
  t.after(header.unmount);
  assert.ok(document.querySelector('[data-category="llm"]'));
  const cards = [
    ...document.querySelectorAll<HTMLElement>('[data-summary-frame]')
  ];
  assert.equal(cards.length, 3);
  const labelsByCard = cards.map((card) => {
    assert.equal(card.style.paddingBlock, '16px');
    const summary = card.querySelector('dl');
    assert.ok(summary);
    assert.equal(summary.getAttribute('data-bordered'), null);
    assert.equal(summary.getAttribute('data-columns'), '1');
    return [...summary.querySelectorAll('dt')];
  });
  assert.deepEqual(
    labelsByCard.map((labels) =>
      labels.map((label) => label.textContent?.replace('modelMonitoring.', ''))
    ),
    [
      ['backend', 'modelRoute', 'access'],
      ['deploymentCluster', 'readyInstances', 'gpuResources'],
      ['modelSource', 'cacheConfiguration', 'created']
    ]
  );
  const labels = labelsByCard.flat();
  const field = (label: string) =>
    labels.find((entry) => entry.textContent === `modelMonitoring.${label}`)
      ?.nextElementSibling;
  assert.equal(field('backend')?.textContent, 'vLLM latest');
  assert.equal(field('deploymentCluster')?.textContent, 'Readable cluster 9');
  assert.equal(field('readyInstances')?.textContent, '1 / 2');
  assert.ok(
    field('readyInstances')?.querySelector('[data-status-dot="warning"]')
  );
  assert.equal(
    field('readyInstances')?.querySelector('[data-status-tag]'),
    null
  );
  assert.equal(field('modelSource')?.textContent, 'Qwen/Qwen3-0.6B');
  assert.equal(
    field('modelRoute')?.querySelector('[data-status-dot="success"]')
      ?.textContent,
    'actual-route-7'
  );
  assert.match(
    field('cacheConfiguration')?.querySelector('[data-theme-tag]')
      ?.textContent || '',
    /Shared cache · Provider/
  );
  assert.equal(field('created')?.textContent, '2024-11-01 15:20:00');
  const accessTag = field('access')?.querySelector('[data-theme-tag]');
  assert.equal(accessTag?.textContent, 'Authenticated');
  assert.ok(
    accessTag?.querySelector('[aria-hidden="true"] [data-permission-icon]')
  );
  await act(async () => header.button('2 GPU · 1 Worker')!.click());
  assert.equal(header.resources.mock.callCount(), 1);
});

for (const pd of [false, true]) {
  test(`${pd ? 'PD' : 'ordinary'} header benchmarks the deployment through the existing handoff`, async (t) => {
    const header = await mount(
      pd
        ? {
            roles: [
              { name: 'prefill', replicas: 1 },
              { name: 'decode', replicas: 1 },
              { name: 'router', replicas: 1 }
            ]
          }
        : {}
    );
    t.after(header.unmount);
    await act(async () =>
      header.button('models.table.instance.benchmark')!.click()
    );
    assert.equal(runBenchmark.mock.callCount(), 1);
    assert.equal(runBenchmark.mock.calls[0].arguments[0].id, baseModel.id);
    assert.equal(runBenchmark.mock.calls[0].arguments[0].name, baseModel.name);
    assert.equal(
      runBenchmark.mock.calls[0].arguments[0].model_instance_name,
      undefined
    );
  });
}

test('Benchmark does not require a gateway route and rejects a stale tenant', async (t) => {
  const header = await mount();
  t.after(header.unmount);
  respond = async () => ({ clusterName: null, target: null, routes: [] });
  await act(async () => header.button('API info')!.click());
  assert.ok(header.button('models.table.instance.benchmark'));
  await act(async () =>
    header.button('models.table.instance.benchmark')!.click()
  );
  assert.equal(runBenchmark.mock.callCount(), 1);
  currentTenant = 'tenant-b';
  await act(async () =>
    header.button('models.table.instance.benchmark')!.click()
  );
  assert.equal(runBenchmark.mock.callCount(), 1);
});

test('header distinguishes manual stops, scheduled zero targets, deleting, and unready reasons without duplicating status tags', async (t) => {
  const stopped = {
    ...baseModel,
    replicas: 0,
    ready_replicas: 0,
    state: 'pending'
  };
  const header = await mount(stopped);
  t.after(header.unmount);

  const badge = () =>
    document
      .querySelector('h1')
      ?.parentElement?.querySelector('[data-status-tag]');
  const readyField = () =>
    [...document.querySelectorAll('dt')].find(
      (label) => label.textContent === 'modelMonitoring.readyInstances'
    )?.nextElementSibling;

  assert.equal(badge()?.textContent, 'models.mymodels.status.inactive');
  assert.equal(badge()?.getAttribute('data-status-tag'), 'inactive');
  assert.equal(badge()?.getAttribute('title'), '');
  assert.equal(readyField()?.textContent, '0 / 0');
  assert.ok(readyField()?.querySelector('[data-status-dot="inactive"]'));
  assert.equal(document.querySelectorAll('[data-status-tag]').length, 1);

  for (const [paused, label] of [
    [true, 'models.scaling.paused'],
    [false, 'models.scaling.waiting']
  ] as const) {
    await header.render({
      ...stopped,
      scaling_schedule: { enabled: true, paused }
    });
    assert.equal(badge()?.textContent, label);
    assert.equal(badge()?.getAttribute('data-status-tag'), 'inactive');
    assert.equal(badge()?.getAttribute('title'), '');
  }

  await header.render({
    ...baseModel,
    deleted_at: '2026-04-01T00:00:00Z'
  });
  assert.equal(badge()?.textContent, 'models.table.delete.pending');
  assert.equal(badge()?.getAttribute('data-status-tag'), 'transitioning');
  assert.equal(badge()?.getAttribute('title'), '');
  assert.ok(readyField()?.querySelector('[data-status-dot="transitioning"]'));

  await header.render({ ...stopped, replicas: 1 }, []);
  assert.equal(badge()?.textContent, 'models.state.pending');
  assert.equal(badge()?.getAttribute('data-status-tag'), 'warning');
  assert.equal(
    badge()?.getAttribute('title'),
    'models.state.pending.noReadyInstances'
  );

  await header.render({ ...stopped, replicas: 1 }, [
    { state: 'starting', state_message: '' }
  ]);
  assert.equal(badge()?.textContent, 'models.state.pending');
  assert.equal(badge()?.getAttribute('title'), '1 Starting');

  await header.render({ ...stopped, replicas: 1 }, [
    { state: 'unreachable', state_message: 'Worker node-1 is unreachable' }
  ]);
  assert.equal(badge()?.textContent, 'models.state.pending');
  assert.equal(
    badge()?.getAttribute('title'),
    '1 Unreachable\nWorker node-1 is unreachable'
  );

  await header.render(
    {
      ...stopped,
      replicas: 1,
      state_message: 'Waiting for resources'
    },
    [{ state: 'unreachable', state_message: 'Worker node-1 is unreachable' }]
  );
  assert.equal(badge()?.getAttribute('title'), 'Waiting for resources');

  await header.render({
    ...stopped,
    replicas: 1,
    state: 'error',
    state_message: '1/1 instances failed'
  });
  assert.equal(badge()?.textContent, 'models.state.error');
  assert.equal(badge()?.getAttribute('data-status-tag'), 'error');
  assert.equal(badge()?.getAttribute('title'), '1/1 instances failed');
});

test('a plugin may show the state in the header, and gets the one of the host', async (t) => {
  t.after(() => {
    plugin = {};
  });
  plugin = {
    components: {
      DeploymentDetailStatus: ({ context, fallback }: any) =>
        createElement(
          'span',
          { 'data-plugin-status': context.record.id },
          context.record.replicas ? fallback : 'asleep'
        )
    }
  };
  const header = await mount({ replicas: 0, ready_replicas: 0 });
  t.after(header.unmount);
  const status = () =>
    document
      .querySelector('h1')
      ?.parentElement?.querySelector('[data-plugin-status="7"]');
  assert.equal(status()?.textContent, 'asleep');
  assert.equal(document.querySelector('[data-status-tag]'), null);

  await header.render(baseModel);
  assert.ok(status()?.querySelector('[data-status-tag="success"]'));
});

test('deleting PD deployment turns header and every role dot transitioning', async (t) => {
  const header = await mount({
    deleted_at: '2026-04-01T00:00:00Z',
    roles: [
      { name: 'prefill', replicas: 1 },
      { name: 'decode', replicas: 1 },
      { name: 'router', replicas: 1 }
    ],
    role_status: {
      prefill: { desired: 1, ready: 1 },
      decode: { desired: 1, ready: 1 },
      router: { desired: 1, ready: 1 }
    }
  });
  t.after(header.unmount);

  const badge = document
    .querySelector('h1')
    ?.parentElement?.querySelector('[data-status-tag]');
  assert.equal(badge?.textContent, 'models.table.delete.pending');
  assert.equal(badge?.getAttribute('data-status-tag'), 'transitioning');
  assert.deepEqual(
    [...document.querySelectorAll('[data-status-dot]')]
      .filter((dot) => /^(Prefill|Decode|Router) /.test(dot.textContent || ''))
      .map((dot) => dot.getAttribute('data-status-dot')),
    ['transitioning', 'transitioning', 'transitioning']
  );
});

test('Benchmark entry follows the same ready LLM gate as deployment list actions', async (t) => {
  const header = await mount({ state: 'pending', ready_replicas: 4 });
  t.after(header.unmount);
  assert.equal(header.button('models.table.instance.benchmark'), undefined);
  await header.render({ ...baseModel, categories: ['embedding'] });
  assert.equal(header.button('models.table.instance.benchmark'), undefined);
});

test('PD shape shows ready and desired replicas and pending groups cannot expose serving actions', async (t) => {
  const header = await mount({
    state: 'pending',
    ready_replicas: 4,
    roles: [
      { name: 'prefill', replicas: 1 },
      { name: 'decode', replicas: 1 },
      { name: 'router', replicas: 1 }
    ],
    role_status: { prefill: { desired: 2, ready: 2 } }
  });
  t.after(header.unmount);
  assert.deepEqual(
    [...document.querySelectorAll('[data-status-dot]')]
      .filter((dot) => /^(Prefill|Decode|Router) /.test(dot.textContent || ''))
      .map((dot) => [dot.textContent, dot.getAttribute('data-status-dot')]),
    [
      ['Prefill 2 / 2', 'success'],
      ['Decode — / 1', 'inactive'],
      ['Router — / 1', 'inactive']
    ]
  );
  assert.ok(header.button('View YAML'));
  assert.equal(header.button('API info'), undefined);
  assert.equal(header.button('Open in Playground'), undefined);
});

test('serving actions use the actual route and owner namespace through the existing hooks', async (t) => {
  const header = await mount();
  t.after(header.unmount);
  await act(async () => header.button('API info')!.click());
  assert.equal(
    document.querySelector('[role="dialog"]')?.textContent,
    'owner-org/actual-route-7Close API info'
  );
  assert.equal(lookup.mock.callCount(), 2, 'click revalidates the route');
  await act(async () => header.button('Close API info')!.click());
  await act(async () => header.button('Open in Playground')!.click());
  assert.deepEqual(navigate.mock.calls.at(-1)?.arguments, [
    '/playground/chat?model=owner-org%2Factual-route-7'
  ]);
});

test('a denied or removed route cannot leave a serving action or stale API dialog', async (t) => {
  const header = await mount();
  t.after(header.unmount);
  respond = async () => ({ clusterName: null, target: null, routes: [] });
  await act(async () => header.button('API info')!.click());
  assert.equal(document.querySelector('[role="dialog"]'), null);
  assert.equal(header.button('Open in Playground'), undefined);
  assert.ok(document.body.textContent?.includes('Cluster #9'));
  assert.equal(
    document.querySelector('[data-status-dot="warning"]')?.textContent,
    'modelMonitoring.metadataUnavailable'
  );
});

test('a late serving lookup cannot open a dialog after switching models', async (t) => {
  const header = await mount();
  t.after(header.unmount);
  const pending = deferred();
  respond = async (model) =>
    model.id === 7 ? pending.promise : metadata(model);
  await act(async () => header.button('API info')!.click());
  await header.render({
    ...baseModel,
    id: 8,
    name: 'new-model',
    cluster_id: 10
  });
  await act(async () => pending.resolve(metadata(baseModel)));
  assert.equal(document.querySelector('[role="dialog"]'), null);
  assert.equal(navigate.mock.callCount(), 0);
  assert.ok(document.body.textContent?.includes('new-model'));
  assert.ok(!document.body.textContent?.includes('Readable cluster 9'));
});

test('the current tenant and current servability are rechecked before an action opens', async (t) => {
  const header = await mount();
  t.after(header.unmount);
  const pending = deferred();
  respond = async () => pending.promise;
  await act(async () => header.button('API info')!.click());
  currentTenant = 'tenant-b';
  await act(async () => pending.resolve(metadata(baseModel)));
  assert.equal(document.querySelector('[role="dialog"]'), null);
  assert.equal(navigate.mock.callCount(), 0);
});

test('a model becoming unservable while an action revalidates cannot open its API dialog', async (t) => {
  const header = await mount();
  t.after(header.unmount);
  const pending = deferred();
  respond = async () => pending.promise;
  await act(async () => header.button('API info')!.click());
  await header.render({ ...baseModel, state: 'pending' });
  await act(async () => pending.resolve(metadata(baseModel)));
  assert.equal(document.querySelector('[role="dialog"]'), null);
});

test('shared header owns exactly one YAML action before serving actions', async (t) => {
  const header = await mount();
  t.after(header.unmount);
  const actionLabels = [...document.querySelectorAll('button')]
    .map((button) => button.textContent)
    .filter((text) =>
      [
        'View YAML',
        'models.table.instance.benchmark',
        'API info',
        'Open in Playground'
      ].includes(text || '')
    );
  assert.deepEqual(actionLabels, [
    'View YAML',
    'models.table.instance.benchmark',
    'API info',
    'Open in Playground'
  ]);
  assert.equal(document.querySelectorAll('[data-yaml-model]').length, 1);
  assert.equal(
    document
      .querySelector('[data-yaml-model]')
      ?.getAttribute('data-yaml-model'),
    '7'
  );
  await header.render();
  assert.equal(document.querySelectorAll('[data-yaml-model]').length, 1);
});

test('PD header formats Encoder and KV Conductor role labels via shared helper', async (t) => {
  const header = await mount({
    roles: [
      { name: 'encoder', replicas: 1 },
      { name: 'prefill', replicas: 1 },
      { name: 'decode', replicas: 1 },
      { name: 'kv-conductor', replicas: 1 }
    ],
    role_status: {
      encoder: { desired: 1, ready: 1 },
      'kv-conductor': { desired: 1, ready: 1 }
    }
  });
  t.after(header.unmount);
  const texts = [...document.querySelectorAll('[data-status-dot]')].map(
    (dot) => dot.textContent
  );
  assert.ok(texts.includes('Encoder 1 / 1'));
  assert.ok(texts.includes('KV Conductor 1 / 1'));
});

test('header displays live localized access policy instead of stale model.access_policy and summarizes multiple routes', async (t) => {
  const routes = [
    {
      model_id: 7,
      route_id: 107,
      route_name: 'deployment-name',
      state: 'active',
      access_policy: 'public',
      created_model_id: 7,
      is_primary: true,
      is_lora: false
    },
    {
      model_id: 7,
      route_id: 108,
      route_name: 'deployment-name:lora-a',
      state: 'active',
      access_policy: 'allowed_principals',
      created_model_id: 7,
      is_primary: false,
      is_lora: true
    }
  ];
  const header = await mount({ access_policy: 'authed' });
  t.after(header.unmount);
  respond = async () => ({
    clusterName: 'Readable cluster 9',
    target: routes[0],
    routes
  });
  await act(async () => header.button('API info')!.click());

  const labels = [...document.querySelectorAll('dt')];
  const field = (label: string) =>
    labels.find((entry) => entry.textContent === `modelMonitoring.${label}`)
      ?.nextElementSibling;

  assert.equal(
    field('modelRoute')?.querySelector('[data-status-dot="success"]')
      ?.textContent,
    'deployment-name'
  );
  assert.equal(field('modelRoute')?.querySelector('button')?.textContent, '+1');
  const popoverText =
    field('modelRoute')?.querySelector('[data-popover-content]')?.textContent ||
    '';
  assert.match(popoverText, /deployment-name/);
  assert.match(popoverText, /deployment-name:lora-a/);
  assert.match(popoverText, /Public/);
  assert.match(popoverText, /Allowed users/);
  assert.ok(field('modelRoute')?.querySelector('a[href="/gateway/routes"]'));

  assert.equal(
    field('access')?.querySelector('[data-theme-tag]')?.textContent,
    'Public'
  );
  assert.equal(field('access')?.querySelector('button')?.textContent, '+1');
  assert.ok(!field('access')?.textContent?.includes('Authenticated'));
});

test('stopped model with unavailable route still shows route name and live access policy without serving actions', async (t) => {
  const header = await mount({
    state: 'stopped',
    ready_replicas: 0,
    replicas: 0
  });
  t.after(header.unmount);
  const unavailableRoute = {
    model_id: 7,
    route_id: 107,
    route_name: 'stopped-route',
    state: 'unavailable',
    access_policy: 'public',
    created_model_id: 7,
    is_primary: true,
    is_lora: false
  };
  respond = async () => ({
    clusterName: 'Readable cluster 9',
    target: null,
    routes: [unavailableRoute]
  });
  await header.render({
    ...baseModel,
    id: 8,
    state: 'stopped',
    ready_replicas: 0,
    replicas: 0,
    access_policy: 'authed'
  });

  const labels = [...document.querySelectorAll('dt')];
  const field = (label: string) =>
    labels.find((entry) => entry.textContent === `modelMonitoring.${label}`)
      ?.nextElementSibling;

  assert.equal(
    field('modelRoute')?.querySelector('[data-status-dot="warning"]')
      ?.textContent,
    'stopped-route'
  );
  assert.equal(
    field('access')?.querySelector('[data-theme-tag]')?.textContent,
    'Public'
  );
  assert.equal(header.button('API info'), undefined);
  assert.equal(header.button('Open in Playground'), undefined);
});

test('mixed known and unknown route policies count both additional policies and unknown entries', async (t) => {
  const routes = [
    {
      model_id: 7,
      route_id: 107,
      route_name: 'deployment-name',
      state: 'active',
      access_policy: 'public',
      created_model_id: 7,
      is_primary: true,
      is_lora: false
    },
    {
      model_id: 7,
      route_id: 108,
      route_name: 'deployment-name:lora-a',
      state: 'active',
      access_policy: 'authed',
      created_model_id: 7,
      is_primary: false,
      is_lora: true
    },
    {
      model_id: 7,
      route_id: 109,
      route_name: 'deployment-name:lora-b',
      state: 'active',
      access_policy: null,
      created_model_id: 7,
      is_primary: false,
      is_lora: true
    }
  ];
  const header = await mount();
  t.after(header.unmount);
  respond = async () => ({
    clusterName: 'Readable cluster 9',
    target: routes[0],
    routes
  });
  await act(async () => header.button('API info')!.click());

  const labels = [...document.querySelectorAll('dt')];
  const accessField = labels.find(
    (entry) => entry.textContent === 'modelMonitoring.access'
  )?.nextElementSibling;
  assert.equal(
    accessField?.querySelector('[data-theme-tag]')?.textContent,
    'Public'
  );
  assert.equal(accessField?.querySelector('button')?.textContent, '+2');
});

test('missing primary route policy is not replaced by a later route policy in the summary', async (t) => {
  const routes = [
    {
      model_id: 7,
      route_id: 107,
      route_name: 'deployment-name',
      state: 'active',
      access_policy: null,
      created_model_id: 7,
      is_primary: true,
      is_lora: false
    },
    {
      model_id: 7,
      route_id: 108,
      route_name: 'deployment-name:lora-a',
      state: 'active',
      access_policy: 'public',
      created_model_id: 7,
      is_primary: false,
      is_lora: true
    }
  ];
  const header = await mount();
  t.after(header.unmount);
  respond = async () => ({
    clusterName: 'Readable cluster 9',
    target: routes[0],
    routes
  });
  await act(async () => header.button('API info')!.click());

  const labels = [...document.querySelectorAll('dt')];
  const accessField = labels.find(
    (entry) => entry.textContent === 'modelMonitoring.access'
  )?.nextElementSibling;
  const directTags = [
    ...(accessField?.querySelectorAll('[data-theme-tag]') ?? [])
  ].filter((el) => !el.closest('[data-popover-content]'));
  assert.equal(directTags.length, 0);
  assert.ok(accessField?.textContent?.startsWith('—'));
  assert.equal(accessField?.querySelector('button')?.textContent, '+1');
  assert.match(
    accessField?.querySelector('[data-popover-content]')?.textContent || '',
    /Public/
  );
});
