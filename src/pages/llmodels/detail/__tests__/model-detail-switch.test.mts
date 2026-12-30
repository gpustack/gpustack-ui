import { atom } from 'jotai';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, beforeEach, mock, test } from 'node:test';
import { act, createElement, forwardRef, useState } from 'react';

const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' });
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const wrap = ({ children }: any) => createElement('div', {}, children);
const resultRenders: string[] = [];
const runtimeRoles: string[] = [];
const kvConductorRequests: string[] = [];
const reportError = mock.fn();
const message = { error: reportError };
let selectedId = 7;
let detailTab: string | undefined;
let tenant = 'org-a';
let canSeeAdmin = false;
let finishMetrics: (() => void) | undefined;
const options = [
  { id: 7, value: 7, label: 'Model A' },
  { id: 8, value: 8, label: 'Model B' },
  { id: 9, value: 9, label: 'Model C' }
];
const requests = new Map<
  number,
  {
    resolve: (model: { id: number; name: string }) => void;
    reject: (error: unknown) => void;
    options: { signal: AbortSignal; skipErrorHandler: boolean };
  }
>();
beforeEach(() => {
  resultRenders.length = 0;
  runtimeRoles.length = 0;
  kvConductorRequests.length = 0;
  reportError.mock.resetCalls();
  requests.clear();
  selectedId = 7;
  detailTab = undefined;
  tenant = 'org-a';
  canSeeAdmin = false;
  finishMetrics = undefined;
});

mock.module('../../../../atoms/user.ts', {
  namedExports: { currentOrganizationIdAtom: atom(null) }
});
mock.module('@umijs/max', {
  namedExports: {
    useModel: () => ({ initialState: { currentUser: { id: 1 } } }),
    useAccess: () => ({ canSeeAdmin }),
    useIntl: () => ({
      formatMessage: ({ id }: any) => {
        // As the real one does.
        if (!id) throw new Error('An `id` must be provided');
        return id;
      }
    }),
    useLocation: () => ({
      pathname: '/models/deployments/detail',
      search: `?id=${selectedId}`
    }),
    useSearchParams: () => {
      const [, setRevision] = useState(0);
      return [
        new URLSearchParams({
          id: String(selectedId),
          ...(detailTab ? { tab: detailTab } : {})
        }),
        (params: URLSearchParams, options: { replace: boolean }) => {
          assert.equal(options.replace, true);
          selectedId = Number(params.get('id'));
          detailTab = params.get('tab') ?? undefined;
          setRevision((revision) => revision + 1);
        }
      ];
    },
    request: async (path: string, options: { params?: { role: string } }) => {
      if (path === '/models/9/metrics') {
        await new Promise<void>((resolve) => {
          finishMetrics = resolve;
        });
      }
      if (path.endsWith('/metrics') && options.params?.role) {
        runtimeRoles.push(options.params.role);
      }
      if (path.endsWith('/kv-conductor-status')) {
        kvConductorRequests.push(path);
        return { model_id: selectedId, instances: [] };
      }
      return { metrics: {} };
    }
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    HeaderLeft: wrap,
    PageBreadcrumb: ({ items }: any) =>
      createElement(
        'nav',
        {},
        items.map((item: any, i: number) =>
          createElement('span', { key: i }, item.title)
        )
      ),
    AutoTooltip: wrap,
    BaseSelect: ({ options, value, onSelect }: any) =>
      createElement(
        'select',
        {
          value,
          onChange: (event: { target: HTMLSelectElement }) =>
            onSelect(Number(event.target.value))
        },
        options.map((option: any) =>
          createElement(
            'option',
            { key: option.value, value: option.value },
            option.label
          )
        )
      )
  }
});
mock.module('antd', {
  namedExports: {
    App: { useApp: () => ({ message }) },
    Button: ({ children, onClick }: any) =>
      createElement('button', { onClick }, children),
    Flex: wrap,
    Spin: () => null,
    Result: ({ status, extra }: any) => {
      resultRenders.push(status);
      return createElement('div', { 'data-status': status }, extra);
    },
    Tabs: ({ activeKey, items, onChange, type, size }: any) =>
      createElement(
        'section',
        {},
        createElement(
          'div',
          { role: 'tablist', 'data-type': type, 'data-size': size },
          items.map(({ key, label }: any) =>
            createElement(
              'button',
              {
                key,
                role: 'tab',
                'aria-selected': key === activeKey,
                onClick: () => onChange(key)
              },
              label
            )
          )
        ),
        createElement(
          'div',
          { role: 'tabpanel', 'aria-hidden': false },
          items.find(({ key }: any) => key === activeKey)?.children
        )
      )
  }
});
mock.module(
  new URL(
    '../../../_components/page-breadcrumb/index.module.less',
    import.meta.url
  ).href,
  { defaultExport: { breadcrumb: 'breadcrumb' } }
);
mock.module(
  new URL('../../../../request.extensions.ts', import.meta.url).href,
  {
    namedExports: { getTenantHeaders: () => ({ 'X-Tenant': tenant }) }
  }
);
mock.module(new URL('../../apis/index.ts', import.meta.url).href, {
  namedExports: {
    queryModelDetail: (
      id: number,
      options: { signal: AbortSignal; skipErrorHandler: boolean }
    ) =>
      new Promise((resolve, reject) =>
        requests.set(id, { resolve, reject, options })
      ),
    queryModelInstancesList: async () => ({ items: [] })
  }
});
mock.module(
  new URL('../../services/use-query-model-list.ts', import.meta.url).href,
  {
    defaultExport: () => ({
      dataList: tenant === 'org-a' ? options : [],
      loading: false
    })
  }
);
mock.module(new URL('../components/detail-header.tsx', import.meta.url).href, {
  defaultExport: ({ model }: any) => createElement('h1', {}, model.name)
});
mock.module(
  new URL('../components/hardware-content.tsx', import.meta.url).href,
  {
    namedExports: { DeviceDrawer: () => null }
  }
);
mock.module(new URL('../components/metric-state.tsx', import.meta.url).href, {
  namedExports: { RequestNotice: () => null }
});
mock.module(
  new URL('../hooks/use-deployment-metadata.ts', import.meta.url).href,
  {
    defaultExport: () => ({ loading: false, data: null })
  }
);
for (const tab of ['configuration', 'gpu-resources', 'instances']) {
  mock.module(new URL(`../${tab}-tab/index.tsx`, import.meta.url).href, {
    defaultExport: () => createElement('div', {}, `${tab} contents`)
  });
}

mock.module(new URL('../monitoring-tab/index.tsx', import.meta.url).href, {
  defaultExport: forwardRef(() =>
    createElement('div', {}, 'monitoring contents')
  )
});
const { useDetail } = await import('../config/context');
mock.module(new URL('../overview-tab/index.tsx', import.meta.url).href, {
  defaultExport: function OverviewTab() {
    const { changeScope } = useDetail();
    return createElement(
      'button',
      { onClick: () => changeScope({ role: 'prefill' }) },
      'Scope to Prefill'
    );
  }
});
mock.module(new URL('../request-traces-tab/index.tsx', import.meta.url).href, {
  defaultExport: ({ modelId, tenant }: { modelId: number; tenant: string }) =>
    createElement('div', {}, `traces for ${tenant}/${modelId}`)
});

const { default: ModelDetail } = await import('../index');
const { tenantKey } = await import('../hooks/use-monitoring-data');
const { createRoot } = await import('react-dom/client');
const { GPUStackPluginManager } = await import('../../../../plugins/manager');
const switcher = () => document.querySelector('select')!;
const selectedName = () => switcher().selectedOptions[0].textContent;
const heading = () => document.querySelector('h1')?.textContent;
const activeTab = () =>
  document.querySelector('[role="tab"][aria-selected="true"]')?.textContent;
const tabButton = (label: string) =>
  [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find(
    (button) => button.textContent === label
  );
const pending = () => document.querySelector('[aria-busy="true"]');
const status = () =>
  document.querySelector('[data-status]')?.getAttribute('data-status');
const select = (id: number) =>
  act(async () => {
    switcher().value = String(id);
    switcher().dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  });

test('a deployment link can open the configuration tab directly', async () => {
  detailTab = 'configuration';
  const root = createRoot(document.getElementById('root')!);
  try {
    await act(async () => root.render(createElement(ModelDetail)));
    await act(async () =>
      requests.get(7)!.resolve({ id: 7, name: 'API model A' })
    );
    assert.equal(activeTab(), 'modelMonitoring.configuration');
  } finally {
    await act(async () => root.unmount());
  }
});

test('a same-deployment link switches the active tab and restores its metric scope', async () => {
  const root = createRoot(document.getElementById('root')!);
  const render = () => root.render(createElement(ModelDetail));
  try {
    await act(async () => render());
    const initialRequest = requests.get(7)!;
    await act(async () =>
      initialRequest.resolve({ id: 7, name: 'API model A' })
    );
    const scope = [...document.querySelectorAll('button')].find(
      (button) => button.textContent === 'Scope to Prefill'
    )!;
    await act(async () => scope.click());
    assert.equal(runtimeRoles.at(-1), 'prefill');

    await act(async () => tabButton('modelMonitoring.monitoring')!.click());
    assert.equal(activeTab(), 'modelMonitoring.monitoring');
    assert.equal(runtimeRoles.at(-1), 'all');

    detailTab = 'configuration';
    await act(async () => render());
    assert.equal(activeTab(), 'modelMonitoring.configuration');
    assert.equal(runtimeRoles.at(-1), 'prefill');
    assert.equal(requests.get(7), initialRequest);
    assert.equal(heading(), 'API model A');

    detailTab = undefined;
    await act(async () => render());
    assert.equal(activeTab(), 'modelMonitoring.performance');
  } finally {
    await act(async () => root.unmount());
  }
});

test('model switching keeps the current detail visible until the latest target is ready', async () => {
  const root = createRoot(document.getElementById('root')!);
  const render = () => root.render(createElement(ModelDetail));
  try {
    await act(async () => render());
    const element = switcher();
    assert.ok(pending());
    assert.equal(resultRenders.length, 0);
    await act(async () =>
      requests.get(7)!.resolve({ id: 7, name: 'API model A' })
    );
    assert.equal(selectedName(), 'API model A');
    assert.equal(heading(), 'API model A');
    assert.equal(activeTab(), 'modelMonitoring.performance');
    assert.equal(tabButton('requestTracing.title'), undefined);
    const tabs = document.querySelector('[role="tablist"]');
    assert.equal(tabs?.getAttribute('data-type'), 'card');
    assert.equal(tabs?.getAttribute('data-size'), 'middle');
    await act(async () => tabButton('modelMonitoring.monitoring')!.click());
    assert.equal(activeTab(), 'modelMonitoring.monitoring');
    await select(8);
    assert.equal(switcher(), element);
    assert.equal(selectedName(), 'API model A');
    assert.equal(heading(), 'API model A');
    assert.equal(selectedId, 7);
    assert.ok(document.querySelector('[role="tablist"]'));
    assert.ok(pending()?.hasAttribute('inert'));
    assert.equal(activeTab(), 'modelMonitoring.monitoring');

    await select(9);
    await act(async () =>
      requests.get(8)!.resolve({ id: 8, name: 'API model B' })
    );
    assert.equal(selectedName(), 'API model A');
    assert.equal(heading(), 'API model A');
    assert.equal(selectedId, 7);
    await act(async () =>
      requests.get(9)!.resolve({ id: 9, name: 'API model C' })
    );
    assert.equal(heading(), 'API model A');
    assert.equal(selectedId, 7);
    assert.ok(pending()?.hasAttribute('inert'));
    await act(async () => finishMetrics!());
    assert.equal(selectedName(), 'API model C');
    assert.equal(heading(), 'API model C');
    assert.equal(selectedId, 9);
    assert.equal(activeTab(), 'modelMonitoring.monitoring');
    assert.equal(
      document.querySelector('[role="tabpanel"]')?.textContent,
      'monitoring contents'
    );
    assert.equal(pending(), null);
    assert.equal(resultRenders.length, 0);

    await select(8);
    await select(9);
    assert.equal(requests.get(8)!.options.signal.aborted, true);
    await act(async () =>
      requests.get(8)!.reject({ response: { status: 404 } })
    );
    assert.equal(heading(), 'API model C');
    assert.equal(pending(), null);
    assert.equal(reportError.mock.callCount(), 0);

    await select(8);
    tenant = 'org-b';
    await act(async () => render());
    await act(async () =>
      requests.get(8)!.resolve({ id: 8, name: 'Other tenant model' })
    );
    assert.notEqual(switcher(), element);
    assert.equal(heading(), undefined);
    assert.equal(selectedName(), '#9');
    assert.equal(activeTab(), 'modelMonitoring.performance');
  } finally {
    await act(async () => root.unmount());
  }
});

test('the request tracing tab follows the selected deployment for administrators', async () => {
  canSeeAdmin = true;
  const root = createRoot(document.getElementById('root')!);
  const panel = () => document.querySelector('[role="tabpanel"]')?.textContent;
  try {
    await act(async () => root.render(createElement(ModelDetail)));
    await act(async () =>
      requests.get(7)!.resolve({ id: 7, name: 'API model A' })
    );
    const traces = tabButton('requestTracing.title');
    assert.ok(traces);
    await act(async () => traces.click());
    assert.equal(panel(), `traces for ${tenantKey()}/7`);

    await select(8);
    assert.equal(panel(), `traces for ${tenantKey()}/7`);
    await act(async () =>
      requests.get(8)!.resolve({ id: 8, name: 'API model B' })
    );
    assert.equal(activeTab(), 'requestTracing.title');
    assert.equal(panel(), `traces for ${tenantKey()}/8`);
  } finally {
    await act(async () => root.unmount());
  }
});

test('a failed model switch keeps the current detail, URL and tab and lets the user retry', async () => {
  const root = createRoot(document.getElementById('root')!);
  try {
    await act(async () => root.render(createElement(ModelDetail)));
    await act(async () =>
      requests.get(7)!.resolve({ id: 7, name: 'API model A' })
    );
    await act(async () => tabButton('modelMonitoring.monitoring')!.click());

    const failures = [
      { response: { status: 403 } },
      { response: { status: 404 } },
      new Error('Network error')
    ];
    for (const [index, failure] of failures.entries()) {
      await select(8);
      const request = requests.get(8)!;
      assert.equal(request.options.skipErrorHandler, true);
      assert.ok(pending()?.hasAttribute('inert'));
      await act(async () => request.reject(failure));
      assert.equal(selectedId, 7);
      assert.equal(selectedName(), 'API model A');
      assert.equal(heading(), 'API model A');
      assert.equal(activeTab(), 'modelMonitoring.monitoring');
      assert.equal(pending(), null);
      assert.equal(status(), undefined);
      assert.equal(reportError.mock.callCount(), index + 1);
      assert.deepEqual(reportError.mock.calls[index].arguments, [
        'modelMonitoring.switchDeploymentFailed'
      ]);
    }

    await select(8);
    await act(async () =>
      requests.get(8)!.resolve({ id: 8, name: 'API model B' })
    );
    assert.equal(selectedId, 8);
    assert.equal(heading(), 'API model B');
    assert.equal(activeTab(), 'modelMonitoring.monitoring');
    assert.equal(reportError.mock.callCount(), failures.length);
  } finally {
    await act(async () => root.unmount());
  }
});

test('a failed detail request shows its unavailable state and can be retried', async () => {
  const root = createRoot(document.getElementById('root')!);
  const retry = () =>
    act(async () =>
      document.querySelector<HTMLButtonElement>('[data-status] button')!.click()
    );
  try {
    await act(async () => root.render(createElement(ModelDetail)));
    assert.equal(requests.get(selectedId)!.options.skipErrorHandler, false);
    await act(async () =>
      requests.get(selectedId)!.reject({ response: { status: 403 } })
    );
    assert.equal(status(), '403');
    await retry();
    assert.ok(pending());
    await act(async () =>
      requests.get(selectedId)!.reject({ response: { status: 404 } })
    );
    assert.equal(status(), '404');
    await retry();
    assert.ok(pending());
    await act(async () =>
      requests
        .get(selectedId)!
        .resolve({ id: selectedId, name: 'Recovered model' })
    );
    assert.equal(heading(), 'Recovered model');
    assert.equal(status(), undefined);
  } finally {
    await act(async () => root.unmount());
  }
});

test('switching to a KV Conductor deployment on the monitoring tab fetches its status once active', async () => {
  const root = createRoot(document.getElementById('root')!);
  try {
    await act(async () => root.render(createElement(ModelDetail)));
    await act(async () =>
      requests.get(7)!.resolve({ id: 7, name: 'API model A' })
    );
    await act(async () => tabButton('modelMonitoring.monitoring')!.click());
    assert.equal(activeTab(), 'modelMonitoring.monitoring');
    assert.deepEqual(kvConductorRequests, []);

    await select(8);
    assert.deepEqual(kvConductorRequests, []);
    await act(async () =>
      requests.get(8)!.resolve({
        id: 8,
        name: 'API model B',
        roles: [{ name: 'kv-conductor' }]
      } as any)
    );
    assert.equal(heading(), 'API model B');
    assert.deepEqual(kvConductorRequests, ['/models/8/kv-conductor-status']);
  } finally {
    await act(async () => root.unmount());
  }
});

test('leaving configuration clears the tab query param so re-clicking the link works and switching models drops stale tab params', async () => {
  detailTab = 'configuration';
  const root = createRoot(document.getElementById('root')!);
  const render = () => root.render(createElement(ModelDetail));
  try {
    await act(async () => render());
    await act(async () =>
      requests.get(7)!.resolve({ id: 7, name: 'API model A' })
    );
    assert.equal(activeTab(), 'modelMonitoring.configuration');

    await act(async () => tabButton('modelMonitoring.performance')!.click());
    assert.equal(activeTab(), 'modelMonitoring.performance');
    assert.equal(detailTab, undefined);

    detailTab = 'configuration';
    await act(async () => render());
    assert.equal(activeTab(), 'modelMonitoring.configuration');

    await act(async () => tabButton('modelMonitoring.monitoring')!.click());
    assert.equal(activeTab(), 'modelMonitoring.monitoring');
    assert.equal(detailTab, undefined);

    await select(8);
    await act(async () =>
      requests.get(8)!.resolve({ id: 8, name: 'API model B' })
    );
    assert.equal(selectedId, 8);
    assert.equal(detailTab, undefined);
    assert.equal(activeTab(), 'modelMonitoring.monitoring');
    assert.equal(
      document.querySelector('nav a[href="#/models/deployments"]')?.textContent,
      'menu.models.deployment'
    );
  } finally {
    await act(async () => root.unmount());
  }
});

const tabKeys = () =>
  [...document.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent);

test('a link to the tab of a plugin opens the overview without a plugin', async () => {
  for (const tab of ['scaling', 'benchmark', 'request-traces']) {
    detailTab = tab;
    canSeeAdmin = true;
    const root = createRoot(document.getElementById('root')!);
    try {
      await act(async () => root.render(createElement(ModelDetail)));
      await act(async () =>
        requests.get(7)!.resolve({ id: 7, name: 'API model A' })
      );
      assert.equal(activeTab(), 'modelMonitoring.performance');
      // The administrator's traces are the only one that is not for all.
      assert.deepEqual(tabKeys(), [
        'modelMonitoring.performance',
        'modelMonitoring.monitoring',
        'requestTracing.title',
        'modelMonitoring.instances',
        'modelMonitoring.gpuResources',
        'modelMonitoring.configuration'
      ]);
    } finally {
      await act(async () => root.unmount());
    }
  }
});

test('the tab of a plugin follows the monitoring, and a link opens it', async () => {
  let mounted = 0;
  GPUStackPluginManager.register('enterprise', {
    llmodels: { detailTabLabels: { scaling: 'plugin.scaling' } },
    components: {
      DeploymentScalingTab: ({ context }: any) => {
        mounted += 1;
        return createElement(
          'button',
          { onClick: () => context.openTraces?.() },
          `scaling of ${context.record.id}`
        );
      }
    }
  } as any);
  const root = createRoot(document.getElementById('root')!);
  try {
    await act(async () => root.render(createElement(ModelDetail)));
    await act(async () =>
      requests.get(7)!.resolve({ id: 7, name: 'API model A' })
    );
    assert.deepEqual(tabKeys(), [
      'modelMonitoring.performance',
      'modelMonitoring.monitoring',
      'plugin.scaling',
      'modelMonitoring.instances',
      'modelMonitoring.gpuResources',
      'modelMonitoring.configuration'
    ]);
    assert.equal(mounted, 0);

    await act(async () => tabButton('plugin.scaling')!.click());
    assert.equal(detailTab, 'scaling');
    assert.ok(mounted > 0);
    const open = () =>
      [...document.querySelectorAll('button')].find(
        (button) => button.textContent === 'scaling of 7'
      )!;

    // The plugin gets no way to the traces for a user who may not see them.
    await act(async () => open().click());
    assert.equal(activeTab(), 'plugin.scaling');

    canSeeAdmin = true;
    detailTab = 'scaling';
    await act(async () => root.render(createElement(ModelDetail)));
    await act(async () => open().click());
    assert.equal(activeTab(), 'requestTracing.title');
  } finally {
    GPUStackPluginManager.register('enterprise', {} as any);
    await act(async () => root.unmount());
  }
});

test('a plugin cannot reuse an administrator trace callback after access is lost', async () => {
  let traceLink: ((query?: string) => void) | undefined;
  let staleTraceLink: ((query?: string) => void) | undefined;
  GPUStackPluginManager.register('enterprise', {
    llmodels: { detailTabLabels: { scaling: 'plugin.scaling' } },
    components: {
      DeploymentScalingTab: ({ context }: any) => {
        traceLink = context.openTraces;
        return null;
      }
    }
  } as any);
  canSeeAdmin = true;
  detailTab = 'scaling';
  const root = createRoot(document.getElementById('root')!);
  try {
    await act(async () => root.render(createElement(ModelDetail)));
    await act(async () =>
      requests.get(7)!.resolve({ id: 7, name: 'API model A' })
    );
    assert.equal(activeTab(), 'plugin.scaling');
    staleTraceLink = traceLink;
    assert.equal(typeof staleTraceLink, 'function');

    canSeeAdmin = false;
    await act(async () => root.render(createElement(ModelDetail)));
    assert.equal(traceLink, undefined);
    await act(async () => staleTraceLink?.('request-a'));

    assert.equal(detailTab, 'scaling');
    assert.equal(activeTab(), 'plugin.scaling');
    assert.equal(tabButton('requestTracing.title'), undefined);
  } finally {
    GPUStackPluginManager.register('enterprise', {} as any);
    await act(async () => root.unmount());
  }
});

test('the benchmark tab of a plugin follows the scaling, and a link opens it', async () => {
  GPUStackPluginManager.register('enterprise', {
    llmodels: {
      detailTabLabels: {
        scaling: 'plugin.scaling',
        benchmark: 'plugin.benchmark'
      }
    },
    components: {
      DeploymentScalingTab: () => null,
      DeploymentBenchmarkTab: ({ context }: any) =>
        createElement('i', {}, `benchmarks of ${context.record.id}`)
    }
  } as any);
  canSeeAdmin = false;
  detailTab = 'benchmark';
  const root = createRoot(document.getElementById('root')!);
  try {
    await act(async () => root.render(createElement(ModelDetail)));
    await act(async () =>
      requests.get(7)!.resolve({ id: 7, name: 'API model A' })
    );
    assert.deepEqual(tabKeys().slice(1, 5), [
      'modelMonitoring.monitoring',
      'plugin.scaling',
      'plugin.benchmark',
      'modelMonitoring.instances'
    ]);
    assert.equal(activeTab(), 'plugin.benchmark');
    assert.equal(document.querySelector('i')?.textContent, 'benchmarks of 7');
  } finally {
    GPUStackPluginManager.register('enterprise', {} as any);
    await act(async () => root.unmount());
  }
});

test('a plugin that names no titles for its tabs gets none, and the page works', async () => {
  GPUStackPluginManager.register('enterprise', {
    llmodels: {},
    components: {
      DeploymentScalingTab: () => null,
      DeploymentBenchmarkTab: () => null
    }
  } as any);
  canSeeAdmin = false;
  detailTab = 'scaling';
  const root = createRoot(document.getElementById('root')!);
  try {
    await act(async () => root.render(createElement(ModelDetail)));
    await act(async () =>
      requests.get(7)!.resolve({ id: 7, name: 'API model A' })
    );
    assert.deepEqual(tabKeys(), [
      'modelMonitoring.performance',
      'modelMonitoring.monitoring',
      'modelMonitoring.instances',
      'modelMonitoring.gpuResources',
      'modelMonitoring.configuration'
    ]);
    assert.equal(activeTab(), 'modelMonitoring.performance');
  } finally {
    GPUStackPluginManager.register('enterprise', {} as any);
    await act(async () => root.unmount());
  }
});
