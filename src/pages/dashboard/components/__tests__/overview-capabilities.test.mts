import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, Fragment } from 'react';
import type { DashboardOverview } from '../../config/types';

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const container = ({ children }: any) =>
  createElement(Fragment, null, children);
const counts = {
  input_tokens: 100,
  input_cached_tokens: 20,
  output_tokens: 30,
  total_tokens: 130,
  api_requests: 5,
  active_users: 1
};
const user = {
  ...counts,
  id: 1,
  name: 'Visible user'
};
const apiKey = {
  ...counts,
  id: 21,
  name: 'Prod key',
  user_name: 'Visible user',
  deleted: false
};
const fixture = {
  period: '7d',
  current: counts,
  users_by_tokens: [user],
  users_by_requests: [user],
  api_keys_by_tokens: [apiKey],
  api_keys_by_requests: [apiKey],
  active_models: [],
  clusters: [{ id: 3, name: 'Visible cluster' }],
  unassigned_cluster_requests: 0
} as DashboardOverview;
let data = fixture;
let rankingWidth = 0;

mock.module('ahooks', {
  namedExports: { useSize: () => ({ width: rankingWidth, height: 0 }) }
});

let plugin: any;
mock.module(new URL('../../../../plugins/index.ts', import.meta.url).href, {
  namedExports: { getGPUStackPlugin: () => plugin }
});
mock.module(
  new URL('../../../usage/utils/deleted-label.ts', import.meta.url).href,
  {
    namedExports: {
      withDeletedMark: (name: string, deleted: boolean, label: string) =>
        deleted ? `${name} (${label})` : name
    }
  }
);

mock.module('@umijs/max', {
  namedExports: {
    useAccess: () => ({ canSeeOrgAdmin: false }),
    useIntl: () => ({
      formatMessage: ({ id }: any) => id.replace('dashboard.overview.', '')
    })
  }
});
mock.module('@ant-design/icons', {
  namedExports: {
    ReloadOutlined: () => null,
    RightOutlined: () => null,
    DownOutlined: () => null,
    UpOutlined: () => null
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    BaseSelect: (props: any) =>
      createElement('select', { 'aria-label': props['aria-label'] }),
    SectionTitle: ({ children }: any) => createElement('h2', null, children)
  }
});
mock.module('@gpustack/core-ui/charts', {
  namedExports: {
    HBarChart: ({ xAxisData, onBarClick, rankOffset, valueAxisMax }: any) =>
      createElement(
        'div',
        { 'data-rank-offset': rankOffset, 'data-axis-max': valueAxisMax },
        ...xAxisData.map((name: string, index: number) =>
          onBarClick
            ? createElement(
                'button',
                { key: name, onClick: () => onBarClick(index) },
                name
              )
            : createElement('span', { key: name }, name)
        )
      )
  }
});
mock.module('antd', {
  namedExports: {
    Flex: container,
    Row: container,
    Col: ({ children, xl, xs }: any) =>
      createElement('div', { 'data-xl': xl ?? xs }, children),
    Spin: container,
    Alert: () => null,
    Button: ({ children, onClick, ...props }: any) =>
      createElement(
        'button',
        { onClick, 'aria-label': props['aria-label'] },
        children
      ),
    Segmented: () => null,
    Grid: { useBreakpoint: () => ({ sm: true }) },
    theme: { useToken: () => ({ token: {} }) },
    Empty: () => null,
    Tooltip: container,
    Descriptions: ({ items }: any) =>
      createElement(
        'dl',
        null,
        ...items.flatMap((item: any) => [
          createElement('dt', { key: `${item.key}-label` }, item.label),
          createElement('dd', { key: item.key }, item.children)
        ])
      )
  }
});
mock.module('jotai', { namedExports: { useAtomValue: () => null } });
mock.module(
  new URL('../../../../hooks/use-cool-colors.ts', import.meta.url).href,
  {
    defaultExport: () => (count: number) =>
      Array.from(
        { length: count },
        (_, i) => ['#0083e0', '#8dafff', '#4f49a2', '#bd9cfd', '#753a8d'][i % 5]
      )
  }
);
mock.module(
  new URL('../../../../hooks/use-user-settings.ts', import.meta.url).href,
  {
    defaultExport: () => ({ isDarkTheme: false })
  }
);
mock.module(new URL('../overview.module.less', import.meta.url).href, {
  defaultExport: {}
});
mock.module(
  new URL('../../../_components/page-box.tsx', import.meta.url).href,
  {
    defaultExport: container
  }
);
for (const component of ['overview-card', 'overview-label']) {
  mock.module(new URL(`../${component}.tsx`, import.meta.url).href, {
    defaultExport: container
  });
}
for (const component of [
  'overview-resources',
  'overview-stats',
  'overview-trends',
  'overview-models',
  'overview-deployments'
]) {
  mock.module(new URL(`../${component}.tsx`, import.meta.url).href, {
    defaultExport: ({ panels }: any = {}) =>
      createElement('div', {
        'data-metric': panels ? `${component}:${panels.join(',')}` : component
      })
  });
}
mock.module(
  new URL('../../services/use-dashboard-overview.ts', import.meta.url).href,
  {
    defaultExport: () => ({
      data,
      filters: { period: '7d' },
      loading: false,
      error: false,
      load: () => {},
      options: data
    })
  }
);

const { default: Dashboard } = await import('../../index.tsx');
const { createRoot } = await import('react-dom/client');

test('the standalone host displays only common dashboard data', async () => {
  plugin = undefined;
  data = fixture;
  const host = document.getElementById('root')!;
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(Dashboard)));
    assert.equal(
      !!host.querySelector('select[aria-label="organization"]'),
      false
    );
    assert.ok(host.querySelector('select[aria-label="cluster"]'));
    assert.equal(host.textContent?.includes('organizationTop10'), false);
    const userRow = host.querySelector('[data-rank-item="Visible user"]')!;
    assert.ok(userRow);
    assert.equal(userRow.closest('[data-xl]')?.getAttribute('data-xl'), '12');
    assert.equal(userRow.querySelector('button'), null);
    assert.ok(userRow.textContent?.includes('130'));
    const apiKeyRow = host.querySelector('[data-rank-item="Prod key"]')!;
    assert.ok(apiKeyRow);
    assert.equal(apiKeyRow.closest('[data-xl]')?.getAttribute('data-xl'), '12');
    assert.deepEqual(
      Array.from(host.querySelectorAll('[data-metric]')).map((el) =>
        el.getAttribute('data-metric')
      ),
      [
        'overview-stats',
        'overview-trends:tokens',
        'overview-models',
        'overview-trends:requests,activity',
        'overview-deployments'
      ]
    );
  } finally {
    await act(async () => root.unmount());
  }
});

test('the host supplies filters and the shared ranking component to plugin slots', async () => {
  data = fixture;
  let filterContext: any;
  let rankingContext: any;
  plugin = {
    components: {
      DashboardFilters: ({ context }: any) => {
        filterContext = context;
        return createElement('span', null, 'Plugin filter');
      },
      DashboardRankingLayout: ({ context, RankingCard, children }: any) => {
        rankingContext = context;
        return createElement(
          'div',
          { 'data-ranking-component': typeof RankingCard },
          children
        );
      }
    }
  };
  const host = document.getElementById('root')!;
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(Dashboard)));
    assert.equal(filterContext.options, fixture);
    assert.equal(filterContext.filters.period, '7d');
    assert.equal(typeof filterContext.onChange, 'function');
    assert.equal(rankingContext.data, fixture);
    assert.ok(host.querySelector('[data-ranking-component="function"]'));
  } finally {
    await act(async () => root.unmount());
    plugin = undefined;
  }
});

test('a plugin can wrap the common page without adding entity-specific props', async () => {
  let pageComponent: any;
  plugin = {
    components: {
      DashboardPage: (props: any) => {
        pageComponent = props.DashboardPage;
        return createElement('div', null, 'Page extension');
      }
    }
  };
  const host = document.getElementById('root')!;
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(Dashboard)));
    assert.equal(typeof pageComponent, 'function');
    assert.equal(host.textContent, 'Page extension');
  } finally {
    await act(async () => root.unmount());
    plugin = undefined;
  }
});

test('a wide user ranking shares its scale across both static columns', async () => {
  plugin = undefined;
  rankingWidth = 1000;
  const users = Array.from({ length: 10 }, (_, index) => ({
    ...user,
    id: index + 1,
    name: `Ranked user ${index + 1}`,
    total_tokens: 1000 - index * 10
  }));
  data = { ...fixture, users_by_tokens: users, api_keys_by_tokens: [] };
  const host = document.getElementById('root')!;
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(Dashboard)));
    const columns = Array.from(host.querySelectorAll('[data-rank-offset]'));
    assert.deepEqual(
      columns.map((column) => column.getAttribute('data-rank-offset')),
      ['0', '5']
    );
    assert.deepEqual(
      columns.map(
        (column) => column.querySelectorAll('[data-rank-item]').length
      ),
      [5, 5]
    );
    assert.ok(Number(columns[0].getAttribute('data-axis-max')) > 1000);
    assert.equal(
      columns[0].getAttribute('data-axis-max'),
      columns[1].getAttribute('data-axis-max')
    );
    assert.ok(columns[1].querySelector('[data-rank-item="Ranked user 6"]'));
    assert.equal(columns[1].querySelector('button'), null);
  } finally {
    await act(async () => root.unmount());
    rankingWidth = 0;
    data = fixture;
  }
});

test('a single-column ranking defaults to top 5 and toggles to show all 10', async () => {
  plugin = undefined;
  rankingWidth = 500;
  const users = Array.from({ length: 10 }, (_, index) => ({
    ...user,
    id: index + 1,
    name: `Compact user ${index + 1}`,
    total_tokens: 1000 - index * 10
  }));
  data = { ...fixture, users_by_tokens: users, api_keys_by_tokens: [] };
  const host = document.getElementById('root')!;
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(Dashboard)));
    assert.equal(host.querySelectorAll('[data-rank-item]').length, 5);
    const toggle = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('rankingShowAll')
    )!;
    assert.ok(toggle);
    await act(async () => toggle.click());
    assert.equal(host.querySelectorAll('[data-rank-item]').length, 10);
  } finally {
    await act(async () => root.unmount());
    rankingWidth = 0;
    data = fixture;
  }
});
