import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mock, test } from 'node:test';
import { act, createElement, forwardRef, Fragment } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';

// Keep the real debounced hook under the ESM test runner.
const require = createRequire(import.meta.url);
const requireAhooks = createRequire(require.resolve('ahooks/package.json'));
const tslib = requireAhooks('tslib/tslib.js');
mock.module(requireAhooks.resolve('tslib'), {
  namedExports: tslib,
  defaultExport: tslib
});

let availableWidth = 1200;
let canManage = false;
mock.module('ahooks', {
  namedExports: {
    useDebounceFn: require('ahooks').useDebounceFn,
    useSize: () => ({ width: availableWidth })
  }
});

const empty = () => null;
const container = ({ children }: any) =>
  createElement(Fragment, null, children);
const error = mock.fn();
const clearSelections = mock.fn();
let table: any;
let sourceFilter: any;
let backendFilter: any;
let vendorFilter: any;
let hardwareFilter: any;
let search: (event: { target: { value: string } }) => void;
const requests: any[] = [];
const hardwareList = [
  { label: 'H200', vendor: 'nvidia', count: 12 },
  { label: 'BW1100', vendor: 'hygon', count: 8 },
  { label: 'SharedGPU', vendor: 'nvidia', count: 4 },
  { label: 'SharedGPU', vendor: 'amd', count: 2 }
];
const backendList = [
  { backend_name: 'vLLM', enabled: true },
  { backend_name: 'Custom', enabled: true },
  { backend_name: 'MyEngine', enabled: true }
];
const page = {
  items: [{ recipe_id: 'model', variant: { name: 'a' } }],
  pagination: { total: 1 }
};
let response = async () => page;

mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: container,
    BaseSelect: (props: any) => {
      if (props.placeholder === 'models.recipe.manage.filter.all')
        sourceFilter = props;
      if (props.placeholder === 'models.form.backend') backendFilter = props;
      if (props.placeholder === 'models.recipe.manage.vendor')
        vendorFilter = props;
      if (props.placeholder === 'models.recipe.manage.gpuModel')
        hardwareFilter = props;
      return null;
    },
    DropdownButtons: empty,
    PageTools: ({ left, right }: any) =>
      createElement(Fragment, null, left, right),
    icons: {},
    useTableRowSelection: () => ({ selectedRowKeys: [], clearSelections }),
    Table: (props: any) => {
      table = props;
      return null;
    }
  }
});
mock.module('antd', {
  namedExports: {
    Button: ({ children, onClick }: any) =>
      createElement('button', { onClick }, children),
    Checkbox: empty,
    Flex: forwardRef<HTMLDivElement, { children?: React.ReactNode }>(
      ({ children }, ref) => createElement('div', { ref }, children)
    ),
    Modal: ({ open, children, okButtonProps, okText, onCancel }: any) =>
      open
        ? createElement(
            'dialog',
            { open },
            children,
            createElement(
              'a',
              {
                href: okButtonProps.href,
                target: okButtonProps.target,
                rel: okButtonProps.rel
              },
              okText
            ),
            createElement('button', { onClick: onCancel }, 'Cancel')
          )
        : null,
    Typography: { Text: container },
    Select: (props: any) => {
      if (props.placeholder === 'models.recipe.manage.filter.all')
        sourceFilter = props;
      return null;
    },
    Space: container,
    Tag: empty,
    Tooltip: container,
    message: { error },
    Input: ({ onChange }: any) => {
      search = onChange;
      return null;
    }
  }
});
mock.module('@ant-design/icons', {
  namedExports: {
    PlusOutlined: empty,
    SearchOutlined: empty,
    GithubOutlined: empty,
    ExportOutlined: empty
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useAccess: () => ({ canSeeOrgAdmin: canManage }),
    useIntl: () => ({ formatMessage: ({ id }: any) => id }),
    request: async (url: string, { params }: any) => {
      if (url.endsWith('/hardware')) {
        return { items: hardwareList };
      }
      if (url === '/inference-backends/list') {
        return { items: backendList };
      }
      requests.push(params);
      return response();
    }
  }
});
const local = (path: string) => new URL(path, import.meta.url).href;
const paginationStore: Record<string, { perPage?: number }> = {};
mock.module(local('../../../../../atoms/user.ts'), {
  namedExports: { getCurrentOrg: empty }
});
mock.module(local('../../../../../config/settings.ts'), {
  namedExports: {
    PaginationKey: { Recipes: 'Recipes' },
    TABLE_SORT_DIRECTIONS: []
  }
});
mock.module(local('../../../../../hooks/use-pagination-status.ts'), {
  namedExports: {
    usePaginationStatus: (key: string) => ({
      pagination: paginationStore[key] || {},
      setPagination: (val: { perPage: number }) => {
        if (!key) return;
        paginationStore[key] = { ...paginationStore[key], ...val };
      }
    })
  }
});
mock.module(local('../../../../../utils/download-stream.ts'), {
  namedExports: {
    downloadFile: empty,
    filenameFromDisposition: empty,
    readResponseError: empty
  }
});
mock.module(local('../import-recipes-modal.tsx'), { defaultExport: empty });
mock.module(local('../recipe-variant-drawer.tsx'), {
  namedExports: { __esModule: true, default: empty, emptyVariantForm: empty }
});

const mount = async (
  width = 1200,
  onBrowse = mock.fn(),
  onDeploy = mock.fn()
) => {
  availableWidth = width;
  response = async () => page;
  const dom = new JSDOM('<div id="root"></div>');
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true
  });
  const { default: RecipesView } = await import('../recipes-view');
  const root = createRoot(document.getElementById('root')!);
  await act(async () =>
    root.render(createElement(RecipesView, { onBrowse, onDeploy }))
  );
  return async () => {
    await act(async () => root.unmount());
    dom.window.close();
  };
};

test('the source filter requests the six groups shown in the list', async (t) => {
  t.after(await mount());
  assert.deepEqual(
    Object.fromEntries(
      sourceFilter.options.map(({ value, label }: any) => [value, label])
    ),
    {
      gpustack: 'GPUStack',
      vllm: 'vLLM Recipes',
      sglang: 'SGLang Cookbook',
      hygon: 'Hygon Cookbook',
      community: 'models.recipe.manage.community',
      custom: 'models.recipe.manage.source.custom'
    }
  );
  await act(async () => sourceFilter.onChange('vllm'));
  assert.equal(requests.at(-1).source, 'vllm');
  assert.equal(requests.at(-1).origin, undefined);
  assert.equal(requests.at(-1).page, 1);
  await act(async () => sourceFilter.onChange(undefined));
  assert.equal(requests.at(-1).source, undefined);
});

test('the GPU model filter scopes options by vendor, disambiguates duplicate labels and clears mismatched selections', async (t) => {
  t.after(await mount());
  assert.deepEqual(hardwareFilter.options, [
    { value: 'nvidia::H200', label: 'NVIDIA · H200' },
    { value: 'hygon::BW1100', label: 'Hygon · BW1100' },
    { value: 'nvidia::SharedGPU', label: 'NVIDIA · SharedGPU' },
    { value: 'amd::SharedGPU', label: 'AMD · SharedGPU' }
  ]);
  await act(async () => hardwareFilter.onChange('amd::SharedGPU'));
  assert.equal(requests.at(-1).vendor, 'amd');
  assert.equal(requests.at(-1).hardware, 'SharedGPU');
  assert.equal(requests.at(-1).verified, undefined);

  await act(async () => vendorFilter.onChange('hygon'));
  assert.equal(requests.at(-1).vendor, 'hygon');
  assert.equal(requests.at(-1).hardware, undefined);
  assert.deepEqual(hardwareFilter.options, [
    { value: 'hygon::BW1100', label: 'BW1100' }
  ]);

  await act(async () => hardwareFilter.onChange('hygon::BW1100'));
  assert.equal(requests.at(-1).vendor, 'hygon');
  assert.equal(requests.at(-1).hardware, 'BW1100');
});

test('the backend filter includes Custom and user-defined backends and version shows custom images', async (t) => {
  t.after(await mount());
  assert.deepEqual(
    backendFilter.options.map((o: any) => o.value),
    ['vLLM', 'SGLang', 'MindIE', 'VoxBox', 'Custom', 'MyEngine']
  );
  const versionCol = table.columns.find(
    (column: any) => column.key === 'backend_version'
  );
  const html = renderToStaticMarkup(
    versionCol.render(null, {
      variant: {
        backend: 'Custom',
        backend_version: null,
        deployment: { image_name: 'registry.example.com/custom:v1' }
      }
    })
  );
  assert.equal(html, 'registry.example.com/custom:v1');
});

test('the name opens the exact list entry, including configurations for any model', async (t) => {
  const onBrowse = mock.fn();
  t.after(await mount(1200, onBrowse));
  const title = table.columns.find((column: any) => column.key === 'title');
  const cell = document.createElement('div');
  const root = createRoot(cell);
  for (const generic of [false, true]) {
    const row = {
      generic,
      recipe_id: generic ? 'any-model' : 'model',
      variant: {
        name: 'requested',
        backend: 'vLLM',
        repo_id: generic ? '' : 'org/model',
        origin: { source: 'custom' }
      }
    };
    await act(async () => root.render(title.render(null, row)));
    const button = cell.querySelector('button')!;
    assert.equal(button.getAttribute('aria-haspopup'), 'dialog');
    button.click();
    assert.equal(onBrowse.mock.calls.at(-1)?.arguments[0], row);
  }
  await act(async () => root.unmount());
});

test('any-model recipes keep Deploy disabled and Edit in the menu', async (t) => {
  canManage = true;
  t.after(() => {
    canManage = false;
  });
  const onDeploy = mock.fn();
  t.after(await mount(1200, undefined, onDeploy));
  const operation = table.columns.find(
    (column: any) => column.key === 'operation'
  );
  for (const generic of [true, false]) {
    const row = {
      generic,
      recipe_id: generic ? 'any-model' : 'model',
      recipe_title: 'Model',
      variant: {
        name: 'custom',
        origin: { source: 'custom', custom_recipe_id: 1, revision: 'rev' }
      }
    };
    const { items, onSelect } = operation.render(null, row).props;
    assert.equal(items[0].key, 'deploy');
    assert.equal(items[0].disabled, generic);
    assert.equal(
      items[0].label,
      generic
        ? 'models.recipe.manage.anyModelDeployTips'
        : 'common.button.deploy'
    );
    assert.equal(items[1].key, 'edit');
    await onSelect('deploy');
    assert.equal(onDeploy.mock.callCount(), generic ? 0 : 1);
  }
});

test('the model column keeps the full checkpoint name and the generic label', async (t) => {
  t.after(await mount());
  const model = table.columns.find((column: any) => column.key === 'model');
  const title = 'DeepSeek-V4.1-Flash-1214';
  assert.equal(
    renderToStaticMarkup(model.render(null, { recipe_title: title })),
    title
  );
  assert.equal(
    renderToStaticMarkup(model.render(null, { generic: true })),
    'models.recipe.manage.any'
  );
});

for (const width of [1200, 1400, 1800]) {
  test(`version column visibility follows the table width at ${width}px`, async (t) => {
    t.after(await mount(width));
    const column = table.columns.find(
      (item: any) => item.key === 'backend_version'
    );
    assert.equal(column.defaultHidden, width < 1400);
    assert.equal(column.sorter, true);
    assert.equal(
      renderToStaticMarkup(
        column.render(null, { variant: { backend_version: '==0.18.1' } })
      ),
      '==0.18.1'
    );
    assert.equal(
      renderToStaticMarkup(column.render(null, { variant: {} })),
      '-'
    );
  });
}

test('the toolbar opens a guide and a blank issue template without requesting a preview', async (t) => {
  t.after(await mount());
  const count = requests.length;
  const button = Array.from(document.querySelectorAll('button')).find(
    (item) => item.textContent === 'models.recipe.contribute.action'
  );
  assert.ok(button);
  await act(async () => button.click());
  const guide = document.querySelector('dialog')!;
  assert.equal(guide.querySelectorAll('li').length, 3);
  assert.match(guide.textContent!, /models.recipe.contribute.review/);
  const link = guide.querySelector('a')!;
  assert.equal(
    link.href,
    'https://github.com/gpustack/gpustack/issues/new?template=6_recipe.yml'
  );
  assert.equal(link.target, '_blank');
  assert.match(link.rel, /noreferrer/);
  await act(async () => guide.querySelector('button')!.click());
  assert.equal(document.querySelector('dialog'), null);
  assert.equal(requests.length, count);
});

test('recipe search keeps the active sort and reports only current list failures', async () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const unmount = await mount();
  try {
    assert.equal(table.dataSource.length, 1);
    await act(async () =>
      table.onTableSort({ columnKey: 'title', order: 'descend' })
    );
    await act(async () => search({ target: { value: '  qwen ' } }));
    await act(async () => mock.timers.tick(300));
    assert.equal(requests.at(-1).sort_by, '-title');
    assert.equal(requests.at(-1).search, 'qwen');

    assert.equal(table.pagination.showSizeChanger, true);
    assert.equal(table.pagination.pageSize, 20);
    await act(async () => table.pagination.onChange(2, 50));
    assert.equal(requests.at(-1).page, 1);
    assert.equal(requests.at(-1).perPage, 50);
    assert.equal(table.pagination.current, 1);
    assert.equal(table.pagination.pageSize, 50);
    assert.equal(table.pagination.hideOnSinglePage, false);

    response = async () =>
      requests.at(-1).page === 2
        ? { items: [], pagination: { total: 1 } }
        : page;
    await act(async () => table.pagination.onChange(2));
    assert.equal(requests.at(-1).page, 1);
    assert.equal(table.pagination.current, 1);
    assert.equal(table.dataSource.length, 1);

    let reject: (err: Error) => void;
    response = () =>
      new Promise((_, fail) => {
        reject = fail;
      });
    await act(async () => table.pagination.onChange(2));
    response = async () => page;
    await act(async () => table.pagination.onChange(1));
    await act(async () => reject(new Error('stale')));
    assert.equal(error.mock.callCount(), 0);
    assert.equal(table.dataSource.length, 1);

    response = async () => {
      throw new Error('offline');
    };
    await act(async () => table.pagination.onChange(2));
    assert.deepEqual(error.mock.calls[0].arguments, [
      'models.recipe.manage.loadFailed'
    ]);
    assert.equal(table.loading, false);
    assert.equal(table.pagination.total, 0);
    assert.deepEqual(table.dataSource, []);
    assert.equal(clearSelections.mock.callCount(), 1);
  } finally {
    await unmount();
    mock.timers.reset();
    delete paginationStore.Recipes;
  }
});

test('recipe list persists pageSize across unmount and remount', async () => {
  delete paginationStore.Recipes;
  const unmountFirst = await mount();
  try {
    assert.equal(table.pagination.pageSize, 20);
    await act(async () => table.pagination.onChange(1, 50));
    assert.equal(paginationStore.Recipes?.perPage, 50);
  } finally {
    await unmountFirst();
  }

  const unmountSecond = await mount();
  try {
    assert.equal(table.pagination.pageSize, 50);
    assert.equal(table.pagination.hideOnSinglePage, false);
    assert.equal(requests.at(-1).perPage, 50);
  } finally {
    await unmountSecond();
    delete paginationStore.Recipes;
  }
});
