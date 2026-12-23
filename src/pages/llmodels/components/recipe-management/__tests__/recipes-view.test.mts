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
let search: (event: { target: { value: string } }) => void;
const requests: any[] = [];
const page = {
  items: [{ recipe_id: 'model', variant: { name: 'a' } }],
  pagination: { total: 1 }
};
let response = async () => page;

mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: container,
    DropdownButtons: empty,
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
    SearchOutlined: empty,
    GithubOutlined: empty,
    ExportOutlined: empty
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useAccess: () => ({}),
    useIntl: () => ({ formatMessage: ({ id }: any) => id }),
    request: async (_url: string, { params }: any) => {
      requests.push(params);
      return response();
    }
  }
});
const local = (path: string) => new URL(path, import.meta.url).href;
mock.module(local('../../../../../atoms/user.ts'), {
  namedExports: { getCurrentOrg: empty }
});
mock.module(local('../../../../../config/settings.ts'), {
  namedExports: { PaginationKey: {}, TABLE_SORT_DIRECTIONS: [] }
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

const mount = async (width = 1200) => {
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
  await act(async () => root.render(createElement(RecipesView)));
  return async () => {
    await act(async () => root.unmount());
    dom.window.close();
  };
};

test('the source filter requests the five groups shown in the list', async (t) => {
  t.after(await mount());
  assert.deepEqual(
    Object.fromEntries(
      sourceFilter.options.map(({ value, label }: any) => [value, label])
    ),
    {
      gpustack: 'GPUStack',
      vllm: 'vLLM Recipes',
      sglang: 'SGLang Cookbook',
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
  }
});
