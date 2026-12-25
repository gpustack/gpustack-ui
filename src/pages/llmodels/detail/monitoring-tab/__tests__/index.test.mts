import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mock, test } from 'node:test';
import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
const { default: monitoringEnglish } = createRequire(import.meta.url)(
  '@/locales/en-US/model-monitoring'
) as typeof import('@/locales/en-US/model-monitoring');
const antd = await import('antd');
const { useMonitoringExpansion } =
  await import('../../hooks/use-monitoring-expansion');
let context: any;
let pdProps: any;
let openSections: string[] = [];
const popovers: any[] = [];
const tables: any[] = [],
  charts: any[] = [];
const passthrough = ({ children }: any) =>
  createElement(Fragment, null, children);
mock.module(
  new URL(
    '../../../../_components/monitoring/monitoring-navigation.module.less',
    import.meta.url
  ).href,
  {
    defaultExport: { navigation: 'monitoring-navigation' }
  }
);
mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: passthrough,
    SectionTitle: passthrough,
    StatusDot: passthrough,
    CardWrapper: passthrough,
    CollapseContainer: ({ title, right, children }: any) =>
      createElement(Fragment, null, title, right, children),
    TextAttribute: passthrough,
    GSDrawer: () => null,
    useBodyScroll: () => ({
      saveScrollHeight() {},
      restoreScrollHeight() {}
    }),
    Table: (props: any) => {
      tables.push(props);
      return createElement(
        antd.Spin,
        { spinning: props.loading },
        createElement('div', null, 'rows')
      );
    }
  }
});
mock.module('antd', {
  namedExports: {
    Alert: antd.Alert,
    Button: antd.Button,
    Col: antd.Col,
    Flex: antd.Flex,
    Row: antd.Row,
    Modal: () => null,
    Tooltip: antd.Tooltip,
    Popover: (props: any) => {
      popovers.push(props);
      return props.children;
    },
    Segmented: antd.Segmented,
    Select: antd.Select,
    Space: antd.Space,
    Typography: antd.Typography,
    Empty: antd.Empty,
    Spin: antd.Spin
  }
});
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module(
  new URL('../components/section-navigation.module.less', import.meta.url).href,
  { defaultExport: {} }
);
mock.module(
  new URL('../components/pd-monitoring.module.less', import.meta.url).href,
  { defaultExport: {} }
);
mock.module(new URL('../../../config/index.ts', import.meta.url).href, {
  namedExports: { isPDModel: (model: any) => !!model.roles?.length }
});
mock.module(new URL('../../config/context.ts', import.meta.url).href, {
  namedExports: { useDetail: () => context }
});
mock.module(
  new URL('../../hooks/use-monitoring-expansion.ts', import.meta.url).href,
  {
    namedExports: {
      useMonitoringExpansion: (
        options: Parameters<typeof useMonitoringExpansion>[0]
      ) => {
        const expansion = useMonitoringExpansion(options);
        return {
          ...expansion,
          expanded: [...expansion.expanded, ...openSections]
        };
      }
    }
  }
);
mock.module(
  new URL('../../components/metric-chart.tsx', import.meta.url).href,
  {
    defaultExport: (props: any) => {
      charts.push(props);
      return null;
    }
  }
);
mock.module(
  new URL('../../components/performance-stats.tsx', import.meta.url).href,
  { defaultExport: () => null }
);
mock.module(
  new URL('../../components/scope-toolbar.tsx', import.meta.url).href,
  {
    defaultExport: ({ extra, showViewControl }: any) =>
      createElement(
        'div',
        null,
        showViewControl
          ? createElement('div', { 'aria-label': 'modelMonitoring.viewMode' })
          : null,
        extra
      )
  }
);
mock.module(
  new URL('../../components/pd-role-overview.tsx', import.meta.url).href,
  { defaultExport: () => null }
);
mock.module(
  new URL('../../components/pd-monitoring-content.tsx', import.meta.url).href,
  {
    defaultExport: (props: any) => {
      pdProps = props;
      return createElement(
        'div',
        { 'data-pd-content': true },
        props.afterPools
      );
    }
  }
);
mock.module('antd-style', {
  namedExports: { createStyles: () => () => ({ styles: {} }) }
});
const { default: MonitoringTab } = await import('../index');
const { default: GPUResourcesTab } = await import('../../gpu-resources-tab');
const metric = (unit: string, role = '') => ({
  kind: 'gauge',
  unit,
  status: 'available',
  reason: null,
  measurement_scope: 'engine',
  summaries: [],
  supported_statistics: ['current'],
  series: [
    {
      name: 'Deployment',
      statistic: 'current',
      dimensions: role ? { role } : {},
      points: [[100, 1]]
    }
  ]
});
const prepare = (pd = false) => {
  popovers.length = 0;
  tables.length = 0;
  charts.length = 0;
  pdProps = undefined;
  openSections = [];
  context = {
    model: {
      data: {
        roles: pd
          ? [
              { name: 'prefill', replicas: 1 },
              { name: 'decode', replicas: 1 }
            ]
          : [],
        role_status: {},
        backend: 'vllm',
        disaggregation: pd ? { mode: 'vllm-nixl' } : null
      }
    },
    runtime: {
      loading: false,
      data: {
        available: true,
        rate_window_seconds: 75,
        metrics: {
          input_tokens: metric('tokens_per_second', pd ? 'prefill' : ''),
          output_tokens: metric('tokens_per_second', pd ? 'decode' : ''),
          running_requests: metric('requests', pd ? 'decode' : ''),
          waiting_requests: metric('requests', pd ? 'decode' : '')
        }
      }
    },
    resources: {
      loading: false,
      data: {
        available: true,
        allocated_gpu_count: 0,
        allocated_worker_count: 0,
        devices: [],
        metrics: {},
        selected_device_id: null
      }
    },
    instances: { data: [] },
    kvConductor: { loading: false, data: null },
    scope: {
      window: '1h',
      instanceIds: [],
      role: 'all',
      view: 'aggregate',
      latencyMetric: 'tpot'
    },
    changeScope() {},
    setTab() {},
    openMonitoringSection() {},
    tab: 'monitoring'
  };
};

test('ordinary monitoring comparisons retain input, output, total and both request measures', () => {
  prepare();
  renderToStaticMarkup(createElement(MonitoringTab));
  assert.equal(pdProps, undefined);
  for (const [key, measures] of [
    [
      'tokens',
      [
        'modelMonitoring.metric.input_tokens',
        'modelMonitoring.metric.output_tokens',
        'modelMonitoring.metric.total_tokens'
      ]
    ],
    [
      'requests',
      [
        'modelMonitoring.metric.running_requests',
        'modelMonitoring.metric.waiting_requests'
      ]
    ]
  ]) {
    const chart = charts.find((entry) => entry.metricKey === key);
    assert.deepEqual(chart.measures, measures);
    assert.ok(chart.metric.series[0].name.startsWith(measures[0] + ' · '));
    assert.ok(chart.metric.series[1].name.startsWith(measures[1] + ' · '));
    if (key === 'tokens')
      assert.deepEqual(chart.metric.series[2].points, [[100, 2]]);
  }
});

test('a collapsed GPU group defers its content while the standalone inventory shows the request failure once', async () => {
  const { JSDOM } = await import('jsdom');
  prepare();
  context.resources.error = { response: { status: 500 } };
  const monitor = new JSDOM(renderToStaticMarkup(createElement(MonitoringTab)));
  const gpu = monitor.window.document.querySelector(
    '[data-monitoring-section="gpu"]'
  );
  assert.ok(gpu);
  assert.equal(
    gpu
      .querySelector('button[data-monitoring-section-toggle]')
      ?.getAttribute('aria-expanded'),
    'false'
  );
  assert.ok(gpu.querySelector('[inert]'));
  assert.ok(!gpu.textContent?.includes('modelMonitoring.requestError'));
  const inventory = renderToStaticMarkup(createElement(GPUResourcesTab));
  assert.equal(
    (inventory.match(/modelMonitoring.requestError/g) || []).length,
    1
  );
  monitor.window.close();
});

test('ordinary instance comparison retains Running and Waiting without rewriting summaries', () => {
  prepare();
  context.scope.view = 'instances';
  const metrics = context.runtime.data.metrics;
  const before = JSON.stringify(metrics);
  renderToStaticMarkup(createElement(MonitoringTab));
  assert.equal(
    charts.find((chart) => chart.metricKey === 'tokens').metric,
    metrics.output_tokens
  );
  assert.deepEqual(
    charts.find((chart) => chart.metricKey === 'tokens').measures,
    []
  );
  assert.equal(
    charts.find((chart) => chart.metricKey === 'requests').metric.series.length,
    2
  );
  assert.equal(JSON.stringify(metrics), before);
});

test('ordinary TTFT, TPOT and ITL are independent core charts without a generation selector', () => {
  prepare();
  const patches: any[] = [];
  context.changeScope = (patch: any) => patches.push(patch);
  const metrics = context.runtime.data.metrics;
  for (const [index, key] of ['ttft', 'tpot', 'itl'].entries()) {
    metrics[key] = {
      ...metric('seconds'),
      kind: 'histogram',
      series: [
        {
          name: key,
          statistic: 'p99',
          dimensions: {},
          points: [[100, index + 1]]
        }
      ]
    };
  }
  const html = renderToStaticMarkup(createElement(MonitoringTab));
  for (const key of ['ttft', 'tpot', 'itl']) {
    const matching = charts.filter((entry) => entry.metricKey === key);
    assert.equal(matching.length, 1);
    assert.equal(matching[0].metric, metrics[key]);
    assert.equal(matching[0].extra, undefined);
  }
  assert.deepEqual(
    charts.slice(0, 3).map((chart) => chart.metricKey),
    ['ttft', 'tpot', 'itl']
  );
  assert.ok(!html.includes('modelMonitoring.generationView'));
  assert.deepEqual(patches, []);
});

test('PD monitoring delegates the complete role population, connector, and selected view to the shared panel', () => {
  prepare(true);
  context.scope = {
    ...context.scope,
    view: 'instances',
    role: 'prefill',
    instanceIds: [1]
  };
  context.instances.data = [
    { id: 1, name: 'prefill-a', role: 'prefill' },
    { id: 2, name: 'decode-a', role: 'decode' }
  ];
  const metrics = context.runtime.data.metrics;
  const before = JSON.stringify(metrics);
  const html = renderToStaticMarkup(createElement(MonitoringTab));
  assert.ok(html.includes('data-pd-model-monitoring'));
  assert.equal(pdProps.metrics, metrics);
  assert.deepEqual(
    pdProps.instances.map((instance: any) => instance.id),
    [1, 2]
  );
  assert.equal(pdProps.focusedInstanceId, undefined);
  assert.equal(pdProps.onFocusChange, undefined);
  assert.equal(pdProps.view, 'instances');
  assert.equal(pdProps.backend, 'vllm');
  assert.equal(pdProps.mode, 'vllm-nixl');
  assert.equal(pdProps.showViewControl, false);
  assert.deepEqual(pdProps.sectionIds, {
    service: 'model-monitor-service',
    pools: 'model-monitor-pools',
    handoff: 'model-monitor-pd'
  });
  assert.equal(JSON.stringify(metrics), before);
  assert.equal(
    charts.some((chart) => chart.metricKey === 'ttft'),
    false,
    'the legacy Decode-local TTFT card cannot appear above the role pools'
  );
});

test('shared PD charts inherit source help, fixed card controls and rolling-window context', () => {
  prepare(true);
  renderToStaticMarkup(createElement(MonitoringTab));
  const spec = {
    key: 'prefill-phase',
    metricKey: 'prefill',
    title: 'Prefill',
    metric: metric('seconds', 'prefill'),
    help: 'first schedule to local token',
    measures: ['Avg'],
    extra: createElement('button')
  };
  const chart = pdProps.renderChart(spec);
  assert.equal(chart.props.metric, spec.metric);
  assert.equal(chart.props.note, spec.help);
  assert.equal(chart.props.extra, spec.extra);
  assert.equal(chart.props.focus, undefined);
  assert.equal(chart.props.showSummary, false);
  assert.equal(chart.props.rateWindowSeconds, 75);
});

test('PD instance view keeps every associated GPU and Worker without a hidden instance focus', () => {
  prepare(true);
  openSections = ['gpu', 'host'];
  context.scope.instanceIds = [1];
  context.scope.view = 'instances';
  context.instances.data = [
    { id: 1, name: 'prefill-a', role: 'prefill', worker_id: 10 }
  ];
  context.resources.data.devices = [
    {
      id: '10:0',
      index: 0,
      worker_id: 10,
      worker_name: 'worker-a',
      model_instance_ids: [1]
    }
  ];
  renderToStaticMarkup(createElement(MonitoringTab));
  assert.equal(
    charts.find((chart) => chart.metricKey === 'gpu_utilization').focus,
    undefined
  );
  assert.equal(
    charts.find((chart) => chart.metricKey === 'host_cpu').focus,
    undefined
  );
  assert.equal(pdProps.metrics, context.runtime.data.metrics);
});

test('GPU resource inventory marks loading without a Spin', () => {
  prepare();
  context.resources.loading = true;
  const html = renderToStaticMarkup(createElement(GPUResourcesTab));
  assert.equal(tables[0].loading, false);
  assert.ok(html.includes('aria-busy="true"'));
  assert.ok(!html.includes('ant-spin-spinning'));
});

test('PD aggregate view cannot retain an invisible instance focus from another tab', () => {
  prepare(true);
  openSections = ['gpu'];
  context.scope.instanceIds = [1];
  context.instances.data = [
    { id: 1, name: 'prefill-a', role: 'prefill', worker_id: 10 }
  ];
  renderToStaticMarkup(createElement(MonitoringTab));
  assert.equal(pdProps.focusedInstanceId, undefined);
  assert.equal(
    charts.find((chart) => chart.metricKey === 'gpu_utilization').focus,
    undefined
  );
});

test('initial PD runtime loading never fabricates unsupported metric cards', () => {
  prepare(true);
  context.runtime = { loading: true, data: null, stale: false, error: null };
  const html = renderToStaticMarkup(createElement(MonitoringTab));
  assert.equal(pdProps, undefined);
  assert.ok(html.includes('aria-busy="true"'));
  assert.ok(!html.includes('ant-spin-spinning'));
  assert.ok(!html.includes('data-pd-content'));
});

test('a failed PD runtime request shows the query error without fabricating backend capabilities', () => {
  prepare(true);
  context.runtime = {
    loading: false,
    data: null,
    stale: false,
    error: { response: { status: 500 } }
  };
  const html = renderToStaticMarkup(createElement(MonitoringTab));
  assert.equal(pdProps, undefined);
  assert.ok(html.includes('modelMonitoring.requestError'));
  assert.ok(!html.includes('data-pd-content'));
});

test('same-scope retained PD data remains visible with its stale warning', () => {
  prepare(true);
  context.runtime.stale = true;
  context.runtime.error = { response: { status: 500 } };
  const html = renderToStaticMarkup(createElement(MonitoringTab));
  assert.equal(pdProps.metrics, context.runtime.data.metrics);
  assert.ok(html.includes('modelMonitoring.stale'));
});

const absent = (
  status = 'unsupported',
  reason: string | null = 'metric_not_provided'
) => ({
  ...metric('requests'),
  status,
  reason,
  series: [],
  summaries: []
});

test('ordinary deployment omits unavailable groups and cards, including hardware, but retains observed zeros and errors', () => {
  prepare();
  openSections = ['stages'];
  Object.assign(context.runtime.data.metrics, {
    ttft: absent('no_data', 'no_samples'),
    tpot: absent(),
    itl: metric('seconds'),
    e2e: absent('query_error', 'query_failed'),
    queue: absent('restricted', 'resource_not_visible'),
    prefill: {
      ...metric('seconds'),
      series: [{ ...metric('seconds').series[0], points: [[100, 0]] }]
    },
    kv_usage: absent(),
    prefix_cache_hit_rate: absent(),
    external_cache_hit_rate: absent('not_applicable')
  });
  Object.assign(
    context.resources.data.metrics,
    Object.fromEntries(
      [
        'gpu_utilization',
        'gpu_memory_used',
        'gpu_memory_total',
        'gpu_power',
        'gpu_temperature'
      ].map((key) => [key, absent()])
    )
  );
  const html = renderToStaticMarkup(createElement(MonitoringTab));
  assert.ok(html.includes('aria-label="modelMonitoring.viewMode"'));
  assert.doesNotMatch(
    html,
    /aria-controls="model-monitor-cache"|aria-controls="model-monitor-gpu"/
  );
  assert.ok(
    !charts.some(
      (chart) =>
        chart.metricKey === 'tpot' || chart.metricKey === 'gpu_utilization'
    )
  );
  assert.ok(charts.some((chart) => chart.metricKey === 'itl'));
  assert.ok(charts.find((chart) => chart.metricKey === 'ttft').compactEmpty);
  assert.equal(
    charts.find((chart) => chart.metricKey === 'e2e').compactEmpty,
    false
  );
  assert.ok(charts.find((chart) => chart.metricKey === 'queue'));
  assert.ok(
    charts.find((chart) => chart.metricKey === 'prefill').metric.series[0]
      .points[0][1] === 0
  );
  assert.ok(popovers.some((props) => props['data-observation-notes']));
});

test('PD deployment adopts the same omission policy and navigation as Benchmark without claiming a direct Benchmark request path', () => {
  prepare(true);
  Object.assign(context.runtime.data.metrics, {
    ingress_ttft: absent(),
    ingress_e2e: absent(),
    router_health: absent()
  });
  const html = renderToStaticMarkup(createElement(MonitoringTab));
  assert.ok(html.includes('aria-label="modelMonitoring.viewMode"'));
  assert.equal(pdProps.omitUnavailable, true);
  assert.doesNotMatch(html, /aria-controls="model-monitor-service"/);
  const notes = popovers.find((props) => props['data-observation-notes']);
  assert.ok(notes);
  const content = renderToStaticMarkup(notes.content);
  assert.doesNotMatch(
    content,
    /benchmark.monitoring.direct|bypasses the GPUStack gateway/
  );
  assert.match(content, /modelMonitoring.pd.ingressUnavailable/);
  const chart = pdProps.renderChart({
    key: 'empty',
    metricKey: 'tpot',
    title: 'TPOT',
    metric: absent('no_observations', 'zero_observations')
  });
  assert.equal(chart.props.compactEmpty, true);
});

test('Encoder monitoring is conditional and plots only Encoder observations', () => {
  prepare(true);
  const encoder = metric('seconds', 'encoder');
  const decode = metric('seconds', 'decode');
  context.runtime.data.metrics.encoder_queue_wait = {
    ...encoder,
    series: [...encoder.series, ...decode.series]
  };
  assert.doesNotMatch(
    renderToStaticMarkup(createElement(MonitoringTab)),
    /id="model-monitor-encoder"/
  );

  context.model.data.roles.push({ name: 'encoder', replicas: 1 });
  context.runtime.data.metrics.encoder_transfer = {
    ...encoder,
    status: 'unsupported',
    series: []
  };
  openSections = ['encoder'];
  const html = renderToStaticMarkup(createElement(MonitoringTab));
  assert.match(html, /id="model-monitor-encoder"/);
  const queue = charts.find(
    (chart) => chart.metricKey === 'encoder_queue_wait'
  );
  assert.deepEqual(queue.metric.series, encoder.series);
  assert.ok(!charts.some((chart) => chart.metricKey === 'encoder_transfer'));
});

test('a running plan exposes KV Conductor even when it is absent from the editable roles', () => {
  prepare(true);
  context.model.data.pd_running_plan = {
    roles: { router: { backend: 'MindIE-Motor' }, 'kv-conductor': {} }
  };
  context.runtime.data.step = 10;
  context.runtime.data.metrics.kv_conductor_index_blocks = {
    ...metric('blocks', 'kv-conductor'),
    measurement_scope: 'kv_conductor_index',
    series: [
      {
        ...metric('blocks', 'kv-conductor').series[0],
        points: [
          [110, 4],
          [130, 8]
        ]
      }
    ]
  };
  context.kvConductor.data = {
    model_id: 1,
    instances: [
      {
        instance_id: 8,
        instance_name: 'conductor-a',
        health: 'healthy',
        status: 'stale',
        sampled_at: 130,
        registered_prefills: 1,
        registered_dp: 2,
        index_blocks: 8,
        publishers: [
          {
            instance_name: 'prefill-a',
            upstream_instance_id: 3,
            dp_rank: 0,
            event_endpoint: null,
            registration: 'registered'
          }
        ]
      }
    ]
  };
  context.kvConductor.error = new Error('status request failed');
  openSections = ['kv-conductor'];
  const html = renderToStaticMarkup(createElement(MonitoringTab));
  assert.equal(pdProps.showRouterTiming, false);
  assert.match(html, /id="model-monitor-kv-conductor"/);
  assert.match(html, /conductor-a/);
  const history = charts.find(
    (chart) => chart.metricKey === 'kv_conductor_index_blocks'
  );
  assert.deepEqual(history.metric.series[0].points, [
    [110, 4],
    [120, null],
    [130, 8]
  ]);
  const publishers = tables.find((table) => table.rowKey === 'key');
  assert.equal(publishers.dataSource[0].instance_name, 'prefill-a');
  const dpRankLabel = publishers.columns.find(
    (column: any) => column.dataIndex === 'dp_rank'
  )?.title as keyof typeof monitoringEnglish;
  assert.equal(monitoringEnglish[dpRankLabel], 'DP rank');
});

test('non-MindIE-Motor routers enable router timing while KV Conductor sampled_at 0 renders unknown and observation notes localize new metrics', () => {
  prepare(true);
  context.model.data.pd_running_plan = {
    roles: { router: { backend: 'vLLM Router' }, 'kv-conductor': {} }
  };
  Object.assign(context.runtime.data.metrics, {
    router_endpoint_inflight: absent(),
    router_endpoint_load: absent(),
    kv_conductor_index_blocks: absent()
  });
  context.kvConductor.data = {
    model_id: 1,
    instances: [
      {
        instance_id: 8,
        instance_name: 'conductor-zero',
        health: 'unknown',
        status: 'unavailable',
        sampled_at: 0,
        registered_prefills: null,
        registered_dp: null,
        index_blocks: null,
        publishers: []
      }
    ]
  };
  openSections = ['kv-conductor'];
  const html = renderToStaticMarkup(createElement(MonitoringTab));
  assert.equal(pdProps.showRouterTiming, true);
  assert.match(html, /modelMonitoring\.unknown/);
  assert.doesNotMatch(html, /1970/);
  const notes = popovers.find((props) => props['data-observation-notes']);
  assert.ok(notes);
  const content = renderToStaticMarkup(notes.content);
  assert.match(content, /modelMonitoring\.pd\.routerInflight/);
  assert.match(content, /modelMonitoring\.pd\.routerLoad/);
  assert.match(content, /modelMonitoring\.kvConductor\.indexBlocks/);
  assert.doesNotMatch(
    content,
    /modelMonitoring\.metric\.(router_endpoint_inflight|router_endpoint_load|kv_conductor_index_blocks)/
  );
});

test('Encoder section never claims metrics are unavailable while runtime metrics are loading or failed', () => {
  prepare(true);
  context.model.data.roles.push({ name: 'encoder', replicas: 1 });
  openSections = ['encoder'];

  context.runtime = { loading: true, data: null, stale: false, error: null };
  const loadingHtml = renderToStaticMarkup(createElement(MonitoringTab));
  assert.doesNotMatch(loadingHtml, /id="model-monitor-encoder"/);
  assert.doesNotMatch(loadingHtml, /aria-controls="model-monitor-encoder"/);
  assert.doesNotMatch(loadingHtml, /modelMonitoring\.encoder\.noMetrics/);

  context.runtime = {
    loading: false,
    data: null,
    stale: false,
    error: { response: { status: 500 } }
  };
  const errorHtml = renderToStaticMarkup(createElement(MonitoringTab));
  assert.doesNotMatch(errorHtml, /id="model-monitor-encoder"/);
  assert.doesNotMatch(errorHtml, /aria-controls="model-monitor-encoder"/);
  assert.doesNotMatch(errorHtml, /modelMonitoring\.encoder\.noMetrics/);
});

test('MindIE-Motor router detection is case-insensitive and inspects pd_running_plan.router', () => {
  prepare(true);
  context.model.data.pd_running_plan = {
    roles: { router: { backend: 'mindie-motor' } }
  };
  renderToStaticMarkup(createElement(MonitoringTab));
  assert.equal(pdProps.showRouterTiming, false);

  prepare(true);
  context.model.data.pd_running_plan = {
    router: 'MindIE-Motor',
    roles: {}
  };
  renderToStaticMarkup(createElement(MonitoringTab));
  assert.equal(pdProps.showRouterTiming, false);
});

test('KVConductorMonitoring tolerates missing publishers, null dp_rank, duplicate publisher keys, and unknown enum values', () => {
  prepare(true);
  context.model.data.pd_running_plan = {
    roles: { router: { backend: 'MindIE-Motor' }, 'kv-conductor': {} }
  };
  context.kvConductor.data = {
    model_id: 1,
    instances: [
      {
        instance_id: 8,
        instance_name: 'conductor-missing-publishers',
        health: 'toString' as any,
        status: 'degraded' as any,
        sampled_at: null,
        registered_prefills: null,
        registered_dp: null,
        index_blocks: null,
        publishers: null as any
      },
      {
        instance_id: 9,
        instance_name: 'conductor-edge-publishers',
        health: 'unrecognized' as any,
        status: 'available',
        sampled_at: 130,
        registered_prefills: 1,
        registered_dp: 1,
        index_blocks: 2,
        publishers: [
          {
            instance_name: 'prefill-a',
            upstream_instance_id: 3,
            dp_rank: null as any,
            event_endpoint: null,
            registration: 'pending' as any
          },
          {
            instance_name: 'prefill-a',
            upstream_instance_id: 3,
            dp_rank: null as any,
            event_endpoint: 'tcp://10.0.0.1:5555',
            registration: 'registered'
          }
        ]
      }
    ]
  };
  openSections = ['kv-conductor'];
  const html = renderToStaticMarkup(createElement(MonitoringTab));
  assert.doesNotMatch(html, /modelMonitoring\.toString/);
  assert.doesNotMatch(html, /modelMonitoring\.unrecognized/);
  assert.doesNotMatch(html, /modelMonitoring\.kvConductor\.status\.degraded/);
  assert.doesNotMatch(
    html,
    /modelMonitoring\.kvConductor\.registration\.pending/
  );
  const publishers = tables.find((table) => table.rowKey === 'key');
  assert.equal(publishers.dataSource.length, 2);
  assert.notEqual(publishers.dataSource[0].key, publishers.dataSource[1].key);
  const dpRankCol = publishers.columns.find(
    (column: any) => column.dataIndex === 'dp_rank'
  );
  assert.equal(dpRankCol.render(null), 'modelMonitoring.unknown');
  assert.equal(dpRankCol.render(undefined), 'modelMonitoring.unknown');
  const registrationCol = publishers.columns.find(
    (column: any) => column.dataIndex === 'registration'
  );
  assert.doesNotThrow(() =>
    renderToStaticMarkup(registrationCol.render('pending'))
  );
});
