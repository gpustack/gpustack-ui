import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const empty = () => null;
const passChildren = ({ children }: any) =>
  createElement(Fragment, null, children);

// Mirrors @gpustack/core-ui's InfoColumn dereferencing data[field.key] directly
// so any unguarded null/undefined memory object throws the real production error.
const StrictInfoColumn = ({ fieldList, data }: any) =>
  createElement(
    'span',
    { 'data-testid': 'info-column' },
    fieldList.map((field: any) =>
      createElement(
        'span',
        { key: field.key, 'data-field': field.key },
        field.render ? field.render(data[field.key], data) : data[field.key]
      )
    )
  );

const TestProgressBar = ({ percent, label, defaultOpen }: any) => {
  assert.equal(
    typeof percent === 'number' && Number.isFinite(percent),
    true,
    `ProgressBar percent must be finite, received ${String(percent)}`
  );
  return createElement(
    'span',
    {
      'data-testid': 'progress-bar',
      'data-percent': String(percent),
      'data-default-open': String(Boolean(defaultOpen))
    },
    `${percent}%`,
    label
      ? createElement('span', { 'data-testid': 'tooltip-content' }, label)
      : null
  );
};

mock.module('@ant-design/icons', {
  namedExports: {
    DeleteOutlined: empty,
    EditOutlined: empty,
    InfoCircleOutlined: empty,
    SafetyOutlined: empty,
    ToolOutlined: empty
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: passChildren,
    DropdownButtons: empty,
    GrafanaIcon: empty,
    IconFont: empty,
    InfoColumn: StrictInfoColumn,
    ProgressBar: TestProgressBar,
    StatusTag: empty
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
mock.module('antd', {
  namedExports: {
    Flex: passChildren,
    Tooltip: ({ title, children, open }: any) =>
      createElement(
        'span',
        { 'data-testid': 'tooltip', 'data-open': String(Boolean(open)) },
        children,
        // Eagerly evaluate tooltip content to cover both autoOpen and hover paths.
        createElement('span', { 'data-testid': 'tooltip-title' }, title)
      )
  }
});
mock.module('jotai', {
  namedExports: {
    useAtom: () => [{ version: 'v2.3.1' }],
    useAtomValue: () => ({ showMonitoring: false })
  }
});
mock.module(new URL('../../../../atoms/system.ts', import.meta.url).href, {
  namedExports: { systemConfigAtom: {} }
});
mock.module(new URL('../../../../atoms/user.ts', import.meta.url).href, {
  namedExports: { GPUStackVersionAtom: {} }
});
mock.module(new URL('../../../../config/settings.ts', import.meta.url).href, {
  namedExports: { tableSorter: () => false }
});
mock.module(
  new URL('../../../../plugins/list-extra-columns.ts', import.meta.url).href,
  {
    namedExports: { usePluginListColumns: () => [] }
  }
);
mock.module(
  new URL('../../components/worker-label-cell.tsx', import.meta.url).href,
  { defaultExport: empty }
);
mock.module(new URL('../../config/index.ts', import.meta.url).href, {
  namedExports: {
    status: { ready: 'success' },
    WorkerStatusMap: {
      initializing: 'initializing',
      provisioning: 'provisioning',
      ready: 'ready'
    },
    WorkerStatusMapValue: { ready: 'Ready' }
  }
});
mock.module(new URL('../../styles/worker.less', import.meta.url).href, {
  defaultExport: {}
});
mock.module(
  new URL('../../components/gpu-allocation-cell.tsx', import.meta.url).href,
  {
    defaultExport: ({ gpuId, index }: any) =>
      createElement('span', {
        'data-testid': 'allocation-cell',
        'data-gpu-id': String(gpuId),
        'data-index': index
      })
  }
);

const { default: useWorkerColumns } = await import('../use-worker-columns.tsx');

const renderColumn = (
  dataIndex: string,
  record: any,
  opts: { loadend?: boolean; firstLoad?: boolean } = {}
) => {
  const Harness = () => {
    const columns = useWorkerColumns({
      clusterData: { list: [], data: {} },
      loadend: opts.loadend ?? true,
      firstLoad: opts.firstLoad ?? true,
      sortOrder: [],
      handleSelect: () => {},
      onLabelFilter: () => {}
    });
    const col = columns.find((c) => c.dataIndex === dataIndex);
    assert.ok(col?.render, `Expected column ${dataIndex}`);
    return createElement(Fragment, null, col.render(undefined, record));
  };
  return renderToStaticMarkup(createElement(Harness));
};

test('Workers VRAM column renders placeholder without crashing when GPU memory is null or missing', () => {
  const worker: any = {
    id: 1,
    rowIndex: 0,
    state: 'ready',
    status: {
      gpu_devices: [
        { index: 0, name: 'GPU-0', memory: null, core: null },
        { index: 1, name: 'GPU-1', core: { total: 100, utilization_rate: 45 } },
        {
          index: 2,
          name: 'GPU-2',
          memory: {
            total: 24 * 1024 ** 3,
            used: 12 * 1024 ** 3,
            allocated: 6 * 1024 ** 3,
            utilization_rate: 50
          }
        }
      ]
    }
  };

  const html = renderColumn('vram', worker, { loadend: true, firstLoad: true });
  assert.match(html, /\[0\].*-/);
  assert.match(html, /\[1\].*-/);
  assert.match(html, /\[2\].*50%/);
  assert.doesNotMatch(html, /NaN|Infinity/);
  // Only the device with valid memory renders a tooltip and InfoColumn.
  assert.equal((html.match(/data-testid="info-column"/g) || []).length, 1);
});

test('Workers VRAM column handles zero total and empty memory object without NaN or Infinity', () => {
  const worker: any = {
    id: 2,
    rowIndex: 0,
    state: 'ready',
    status: {
      gpu_devices: [
        {
          index: 0,
          memory: { total: 0, used: 0, allocated: 0, utilization_rate: 0 }
        },
        {
          index: 1,
          memory: { total: 0, used: 0, allocated: 1024, utilization_rate: 0 }
        },
        { index: 2, memory: {} }
      ]
    }
  };

  const html = renderColumn('vram', worker);
  assert.doesNotMatch(html, /NaN|Infinity/);
  assert.equal((html.match(/data-percent="0"/g) || []).length, 2);
  assert.match(html, /\[2\].*-/);
});

test('Workers GPU column handles null core, empty core, and null gpu_devices safely', () => {
  const worker: any = {
    id: 3,
    state: 'ready',
    status: {
      gpu_devices: [
        { index: 0, core: null },
        { index: 1, core: {} },
        { index: 2, core: { total: 100, utilization_rate: 0 } }
      ]
    }
  };

  const html = renderColumn('gpu', worker);
  assert.match(html, /\[0\].*-/);
  assert.match(html, /\[1\].*-/);
  assert.match(html, /\[2\].*0%/);
  assert.doesNotMatch(html, /NaN|Infinity/);

  const noDevicesHtml = renderColumn('gpu', {
    id: 4,
    state: 'ready',
    status: { gpu_devices: null }
  });
  assert.doesNotMatch(noDevicesHtml, /NaN|Infinity/);
});

test('Workers host CPU and Memory columns render placeholders when status.cpu or status.memory is null', () => {
  const worker: any = {
    id: 5,
    state: 'ready',
    status: {
      cpu: null,
      memory: null
    }
  };

  const cpuHtml = renderColumn('status.cpu.utilization_rate', worker);
  assert.equal(cpuHtml, '<span class="flex-center flex-full">-</span>');

  const memHtml = renderColumn('status.memory.utilization_rate', worker);
  assert.equal(memHtml, '<span class="flex-center flex-full">-</span>');
  assert.doesNotMatch(memHtml, /info-column/);
});

test('Cluster detail workers table hides cluster and operation columns', () => {
  let keys: string[] = [];
  const Harness = () => {
    const columns = useWorkerColumns({
      clusterData: { list: [], data: {} },
      loadend: true,
      firstLoad: true,
      sortOrder: [],
      source: 'clusterDetail',
      handleSelect: () => {},
      onLabelFilter: () => {}
    });
    keys = columns.map((c) => String(c.dataIndex));
    return null;
  };
  renderToStaticMarkup(createElement(Harness));
  assert.equal(keys.includes('cluster_id'), false);
  assert.equal(keys.includes('operation'), false);
});

test('Workers allocation column lists the devices in index order with their ids', () => {
  const html = renderColumn('vram_allocated', {
    id: 6,
    name: 'worker-a',
    state: 'ready',
    status: {
      gpu_devices: [
        { index: 1, type: 'cuda', memory: null },
        null,
        { index: 0, type: 'cuda', memory: null },
        { index: 2, memory: null }
      ]
    }
  });
  assert.deepEqual(
    [...html.matchAll(/data-gpu-id="([^"]*)"/g)].map((match) => match[1]),
    ['worker-a:cuda:0', 'worker-a:cuda:1', 'null']
  );
});
