import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import {
  act,
  createElement,
  forwardRef,
  Fragment,
  useImperativeHandle
} from 'react';
import type { DashboardOverview } from '../../config/types';

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

let lastChartOptions: any;
const dispatchedActions: Record<string, unknown>[] = [];

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: any, values?: Record<string, any>) => {
        const base = id.replace('dashboard.overview.', '');
        return values ? `${base}:${JSON.stringify(values)}` : base;
      }
    })
  }
});
mock.module('@ant-design/icons', {
  namedExports: {
    PieChartOutlined: () => createElement('span', null, 'pie'),
    BarChartOutlined: () => createElement('span', null, 'bar')
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    SectionTitle: ({ children }: any) => createElement('h2', null, children)
  }
});
mock.module('@gpustack/core-ui/charts', {
  namedExports: {
    Chart: forwardRef(({ options }: any, ref: any) => {
      lastChartOptions = options;
      useImperativeHandle(ref, () => ({
        chart: {
          dispatchAction: (payload: Record<string, unknown>) => {
            dispatchedActions.push(payload);
          }
        }
      }));
      return createElement('div', { 'data-chart': 'true' });
    }),
    useChartConfig: () => ({
      grid: {},
      tooltip: {
        formatter: (items: any[], fmt?: (v: any) => string) =>
          items
            .map(
              (item) =>
                `${item.seriesName}:${fmt ? fmt(item.data.value) : item.data.value}`
            )
            .join('|')
      },
      xAxis: { axisTick: {}, axisLine: {}, axisLabel: {} },
      yAxis: {
        axisTick: {},
        axisLabel: { formatter: (v: any) => String(v) },
        splitLine: { lineStyle: {} }
      }
    })
  }
});
mock.module('antd', {
  namedExports: {
    Flex: ({ children }: any) => createElement(Fragment, null, children),
    Empty: () => createElement('div', null, 'empty'),
    theme: {
      useToken: () => ({
        token: {
          colorPrimary: '#1677ff',
          colorSuccess: '#54cc98',
          colorBgContainer: '#fdfdfd',
          colorTextQuaternary: '#bfbfbf',
          colorText: '#000',
          colorTextSecondary: '#666',
          fontSizeHeading3: 20,
          fontSizeSM: 12,
          borderRadiusSM: 4
        }
      })
    },
    Tooltip: ({ children, title }: any) =>
      createElement(
        'div',
        { 'data-tooltip-wrap': 'true' },
        children,
        typeof title === 'string'
          ? createElement('span', { 'data-tooltip-text': title })
          : createElement('div', { 'data-tooltip-body': 'true' }, title)
      ),
    Typography: {
      Text: ({ children }: any) => createElement('span', null, children)
    },
    Segmented: ({ options, onChange, 'aria-label': ariaLabel }: any) =>
      createElement(
        'div',
        { 'data-segmented': ariaLabel ?? 'metric' },
        ...options.map((opt: any) =>
          createElement(
            'button',
            {
              key: opt.value,
              type: 'button',
              'data-option': opt.value,
              onClick: () => onChange(opt.value)
            },
            opt.label ?? opt.value
          )
        )
      )
  }
});
mock.module(
  new URL('../../../../hooks/use-user-settings.ts', import.meta.url).href,
  {
    defaultExport: () => ({ isDarkTheme: false })
  }
);
mock.module(
  new URL('../../../usage/utils/deleted-label.ts', import.meta.url).href,
  {
    namedExports: {
      withDeletedMark: (name: string, deleted: boolean, label: string) =>
        deleted ? `${name} (${label})` : name
    }
  }
);
mock.module(new URL('../overview.module.less', import.meta.url).href, {
  defaultExport: {}
});
for (const component of ['overview-card', 'overview-label']) {
  mock.module(new URL(`../${component}.tsx`, import.meta.url).href, {
    defaultExport: ({ children }: any) =>
      createElement(Fragment, null, children)
  });
}

const { default: OverviewModels } = await import('../overview-models.tsx');
const { createRoot } = await import('react-dom/client');

const sampleData = {
  period: '7d',
  timezone: 'UTC',
  current: {
    input_tokens: 800,
    input_cached_tokens: 200,
    output_tokens: 200,
    total_tokens: 1000,
    api_requests: 50,
    active_users: 4
  },
  buckets: [
    {
      start: '2026-12-01T00:00:00Z',
      end: '2026-12-02T00:00:00Z',
      input_tokens: 400,
      input_cached_tokens: 100,
      output_tokens: 100,
      total_tokens: 500,
      api_requests: 25,
      active_users: 3
    },
    {
      start: '2026-12-02T00:00:00Z',
      end: '2026-12-03T00:00:00Z',
      input_tokens: 400,
      input_cached_tokens: 100,
      output_tokens: 100,
      total_tokens: 500,
      api_requests: 25,
      active_users: 3
    }
  ],
  routes_by_tokens: Array.from({ length: 6 }, (_, i) => ({
    key: `route:[${i + 1}, "model-${i + 1}"]`,
    id: i + 1,
    name: `model-${i + 1}`,
    deleted: false,
    input_tokens: 120,
    input_cached_tokens: 30,
    output_tokens: 30,
    total_tokens: 150,
    api_requests: 7,
    active_users: 2
  })),
  routes_by_requests: Array.from({ length: 6 }, (_, i) => ({
    key: `route:[${i + 1}, "model-${i + 1}"]`,
    id: i + 1,
    name: `model-${i + 1}`,
    deleted: false,
    input_tokens: 120,
    input_cached_tokens: 30,
    output_tokens: 30,
    total_tokens: 150,
    api_requests: 7,
    active_users: 2
  })),
  route_trends: Array.from({ length: 5 }, (_, i) => ({
    key: `route:[${i + 1}, "model-${i + 1}"]`,
    total_tokens: [70, 80],
    api_requests: [3, 4]
  })),
  route_count: 7
} as unknown as DashboardOverview;

test('renders rich multi-metric tooltip in distribution view and switches to top-5 stacked trend view', async () => {
  const host = document.getElementById('root')!;
  const root = createRoot(host);
  try {
    await act(async () =>
      root.render(createElement(OverviewModels, { data: sampleData }))
    );
    assert.equal(lastChartOptions.series[0].type, 'pie');
    dispatchedActions.length = 0;
    const secondLegendRow = host.querySelector(
      '[data-distribution-row=\'route:[2, "model-2"]\']'
    ) as HTMLElement;
    assert.ok(secondLegendRow);
    await act(async () => {
      secondLegendRow.dispatchEvent(
        new dom.window.MouseEvent('mouseover', { bubbles: true })
      );
      secondLegendRow.dispatchEvent(
        new dom.window.MouseEvent('mouseout', { bubbles: true })
      );
    });
    assert.deepEqual(dispatchedActions, [
      { type: 'highlight', seriesIndex: 0, dataIndex: 1 },
      { type: 'downplay', seriesIndex: 0, dataIndex: 1 }
    ]);
    const donutTooltip = lastChartOptions.tooltip.formatter({
      dataIndex: 0,
      color: '#111',
      data: { value: 150 }
    });
    assert.ok(donutTooltip.includes('tokens:150 (15.0%)'));
    assert.ok(donutTooltip.includes('requests:7'));
    assert.ok(donutTooltip.includes('input:120'));
    assert.ok(donutTooltip.includes('cachedInput:30 (25.0%)'));
    assert.ok(donutTooltip.includes('output:30'));
    assert.equal(donutTooltip.includes('activeUsers'), false);
    const tooltips = Array.from(
      host.querySelectorAll('[data-tooltip-body]')
    ).map((el) => el.textContent ?? '');
    assert.ok(tooltips.some((text) => text.includes('requests: 7')));
    assert.ok(tooltips.some((text) => text.includes('input: 120')));
    assert.ok(
      tooltips.some((text) => text.includes('cachedInput: 30 (25.0%)'))
    );
    assert.ok(tooltips.some((text) => text.includes('output: 30')));
    assert.equal(
      tooltips.some((text) => text.includes('activeUsers')),
      false
    );

    const trendBtn = host.querySelector(
      'button[data-option="trend"]'
    ) as HTMLButtonElement;
    assert.ok(trendBtn);
    await act(async () => trendBtn.click());

    assert.equal(lastChartOptions.series.length, 6);
    assert.equal(lastChartOptions.series[0].type, 'bar');
    assert.equal(lastChartOptions.series[0].color, '#1d74f5');
    const othersSeries = lastChartOptions.series[5];
    assert.equal(othersSeries.color, '#cbd5e1');
    assert.deepEqual(
      othersSeries.data.map((d: any) => d.value),
      [150, 100]
    );
  } finally {
    await act(async () => root.unmount());
  }
});
