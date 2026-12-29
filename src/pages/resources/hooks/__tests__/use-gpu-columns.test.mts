import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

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
    // Eagerly evaluate label to cover both defaultOpen on row 0 and hover paths.
    label
      ? createElement('span', { 'data-testid': 'tooltip-content' }, label)
      : null
  );
};

const TestDropdownButtons = ({ items }: any) =>
  createElement(
    'span',
    {
      'data-testid': 'dropdown-buttons',
      'data-keys': (items || []).map((i: any) => i.key).join(',')
    },
    null
  );

mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: passChildren,
    DropdownButtons: TestDropdownButtons,
    InfoColumn: StrictInfoColumn,
    ProgressBar: TestProgressBar
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
mock.module(new URL('../../../../config/settings.ts', import.meta.url).href, {
  namedExports: { tableSorter: () => false }
});
mock.module(
  new URL('../../components/worker-label-cell.tsx', import.meta.url).href,
  {
    defaultExport: ({ labels }: any) =>
      createElement(
        'span',
        { 'data-testid': 'gpu-label-cell' },
        Object.entries(labels || {})
          .map(([k, v]) => `${k}:${v}`)
          .join(',')
      )
  }
);
mock.module(
  new URL('../../../../plugins/list-extra-columns.ts', import.meta.url).href,
  {
    namedExports: { usePluginListColumns: () => [] }
  }
);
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

const { default: useGPUColumns } = await import('../use-gpu-columns.tsx');

const renderColumn = (
  dataIndex: string,
  record: any,
  opts: {
    loadend?: boolean;
    firstLoad?: boolean;
    handleSelect?: (val: string, record: any) => void;
    onLabelFilter?: (label: string) => void;
  } = {}
) => {
  const Harness = () => {
    const columns = useGPUColumns({
      clusterList: [],
      loadend: opts.loadend ?? true,
      firstLoad: opts.firstLoad ?? true,
      sortOrder: [],
      handleSelect: opts.handleSelect,
      onLabelFilter: opts.onLabelFilter
    });
    const col = columns.find((c) => c.dataIndex === dataIndex);
    assert.ok(col?.render, `Expected column ${dataIndex}`);
    return createElement(Fragment, null, col.render(record[dataIndex], record));
  };
  return renderToStaticMarkup(createElement(Harness));
};

test('GPUs VRAM column renders placeholder without crashing when memory is null or missing on row 0', () => {
  for (const memory of [null, undefined]) {
    const html = renderColumn(
      'memory.utilization_rate',
      { id: 'w1:0', rowIndex: 0, memory },
      { loadend: true, firstLoad: true }
    );
    assert.equal(html, '<span class="flex-center flex-full">-</span>');
    assert.doesNotMatch(html, /info-column|progress-bar|NaN|Infinity/);
  }
});

test('GPUs VRAM column renders ProgressBar and InfoColumn for valid memory and avoids NaN on zero total', () => {
  const validHtml = renderColumn('memory.utilization_rate', {
    id: 'w1:0',
    rowIndex: 0,
    memory: {
      total: 16 * 1024 ** 3,
      used: 8 * 1024 ** 3,
      allocated: 4 * 1024 ** 3,
      utilization_rate: 50
    }
  });
  assert.match(validHtml, /data-percent="50"/);
  assert.match(validHtml, /data-default-open="true"/);
  assert.match(validHtml, /data-testid="info-column"/);

  const zeroTotalHtml = renderColumn('memory.utilization_rate', {
    id: 'w1:1',
    rowIndex: 1,
    memory: { total: 0, used: 0, allocated: 512, utilization_rate: 0 }
  });
  assert.match(zeroTotalHtml, /data-percent="0"/);
  assert.doesNotMatch(zeroTotalHtml, /NaN|Infinity/);
});

test('GPUs Core column renders placeholder for null or incomplete core and preserves 0%', () => {
  assert.equal(
    renderColumn('core.utilization_rate', { id: 'w1:0', core: null }),
    '<span class="flex-center flex-full">-</span>'
  );
  assert.equal(
    renderColumn('core.utilization_rate', { id: 'w1:0', core: {} }),
    '<span class="flex-center flex-full">-</span>'
  );
  assert.match(
    renderColumn('core.utilization_rate', {
      id: 'w1:0',
      core: { total: 100, utilization_rate: 0 }
    }),
    /data-percent="0"/
  );
});

test('GPUs Name column shows maintenance info icon when maintenance is enabled', () => {
  const maintHtml = renderColumn('name', {
    id: 'w1:cuda:0',
    name: 'NVIDIA A100',
    maintenance: { enabled: true, message: 'Xid 79' }
  });
  assert.match(maintHtml, /aria-label="resources\.worker\.maintenance\.tag"/);
  assert.match(maintHtml, /anticon-info-circle/);

  const healthyHtml = renderColumn('name', {
    id: 'w1:cuda:1',
    name: 'NVIDIA A100',
    maintenance: null
  });
  assert.doesNotMatch(healthyHtml, /anticon-info-circle/);
});

test('GPUs Operations column toggles start/stop maintenance action by state', () => {
  const healthyOps = renderColumn(
    'operations',
    { id: 'w1:cuda:0', maintenance: null },
    { handleSelect: () => {} }
  );
  assert.match(healthyOps, /data-keys="edit,start_maintenance"/);

  const maintOps = renderColumn(
    'operations',
    { id: 'w1:cuda:0', maintenance: { enabled: true, message: 'ECC' } },
    { handleSelect: () => {} }
  );
  assert.match(maintOps, /data-keys="edit,stop_maintenance"/);
});

test('Cluster detail GPUs table hides cluster and operations columns', () => {
  let keys: string[] = [];
  const Harness = () => {
    const columns = useGPUColumns({
      clusterList: [],
      loadend: true,
      firstLoad: true,
      sortOrder: [],
      source: 'clusterDetail',
      handleSelect: () => {}
    });
    keys = columns.map((c) => String(c.dataIndex));
    return null;
  };
  renderToStaticMarkup(createElement(Harness));
  assert.equal(keys.includes('cluster_id'), false);
  assert.equal(keys.includes('operations'), false);
});

test('GPUs allocation column addresses the device by its id', () => {
  const html = renderColumn('memory.allocated', {
    id: 'w1:cuda:3',
    index: 3,
    memory: { total: 100, allocated: 50 }
  });
  assert.match(html, /data-gpu-id="w1:cuda:3"/);
});

test('the VRAM summary leaves out an allocatable amount the server did not report', () => {
  const memory = { total: 100, used: 50, allocated: 50, utilization_rate: 50 };
  const render = (allocatable?: number | null) =>
    renderColumn('memory.utilization_rate', {
      id: 'w1:cuda:0',
      memory: { ...memory, allocatable }
    });
  assert.match(render(0), /data-field="allocatable"/);
  assert.doesNotMatch(render(null), /data-field="allocatable"/);
  assert.doesNotMatch(render(undefined), /data-field="allocatable"/);
});
