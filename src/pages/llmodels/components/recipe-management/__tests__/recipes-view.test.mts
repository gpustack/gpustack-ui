import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mock, test } from 'node:test';
import { act, createElement, Fragment } from 'react';
import { createRoot } from 'react-dom/client';

// Keep the real debounced hook under the ESM test runner.
const require = createRequire(import.meta.url);
const requireAhooks = createRequire(require.resolve('ahooks/package.json'));
const tslib = requireAhooks('tslib/tslib.js');
mock.module(requireAhooks.resolve('tslib'), {
  namedExports: tslib,
  defaultExport: tslib
});

const empty = () => null;
const container = ({ children }: any) =>
  createElement(Fragment, null, children);
const error = mock.fn();
const clearSelections = mock.fn();
let table: any;
let search: (event: { target: { value: string } }) => void;
const requests: any[] = [];
const page = {
  items: [{ recipe_id: 'model', variant: { name: 'a' } }],
  pagination: { total: 1 }
};
let response = async () => page;

mock.module('@gpustack/core-ui', {
  namedExports: {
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
    Button: empty,
    Checkbox: empty,
    Flex: container,
    Modal: {},
    Select: empty,
    Space: container,
    Tag: empty,
    Tooltip: empty,
    message: { error },
    Input: ({ onChange }: any) => {
      search = onChange;
      return null;
    }
  }
});
mock.module('@ant-design/icons', { namedExports: { SearchOutlined: empty } });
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

test('recipe search keeps the active sort and reports only current list failures', async () => {
  const dom = new JSDOM('<div id="root"></div>');
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true
  });
  const { default: RecipesView } = await import('../recipes-view');
  const root = createRoot(document.getElementById('root')!);
  try {
    mock.timers.enable({ apis: ['setTimeout', 'Date'] });
    await act(async () => root.render(createElement(RecipesView)));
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
    await act(async () => root.unmount());
    mock.timers.reset();
    dom.window.close();
  }
});
