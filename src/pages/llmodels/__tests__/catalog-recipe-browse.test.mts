import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { act, createElement, Fragment, useEffect } from 'react';
import { createRoot } from 'react-dom/client';

const empty = () => null;
const passChildren = ({ children }: any) =>
  createElement(Fragment, null, children);

let segmentedOnChange: ((value: string) => void) | undefined;
let onBrowse: ((row: any) => void) | undefined;
let pickerProps: any;
let pickerMounts = 0;
let pickerUnmounts = 0;
const openTransitions: boolean[] = [];

const saveScrollHeight = mock.fn();
const restoreScrollHeight = mock.fn();

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id }),
    useNavigate: () => empty
  }
});
mock.module('jotai', {
  namedExports: { useAtom: () => [null, empty] }
});
mock.module('@ant-design/icons', {
  namedExports: { SearchOutlined: empty }
});
mock.module('antd', {
  namedExports: {
    Button: empty,
    Space: passChildren,
    Segmented: (props: any) => {
      segmentedOnChange = props.onChange;
      return null;
    },
    message: { success: empty, error: empty }
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    FilterBar: empty,
    IconFont: empty,
    InfiniteScrollerProvider: passChildren,
    NoResult: empty,
    useBodyScroll: () => ({ saveScrollHeight, restoreScrollHeight })
  }
});

const moduleMock = (path: string, exports: any) =>
  mock.module(new URL(path, import.meta.url).href, exports);

moduleMock('../../../atoms/models.ts', {
  namedExports: {
    modelsExpandKeysAtom: {},
    modelsSessionAtom: {}
  }
});
moduleMock('../../../config/index.ts', {
  namedExports: { PageAction: { CREATE: 'create' } }
});
moduleMock('../../../hooks/use-table-fetch.ts', {
  defaultExport: () => ({
    dataSource: { dataList: [], loading: false, loadend: false, totalPage: 0 },
    queryParams: { page: 1 },
    fetchData: empty,
    handleQueryChange: empty,
    loadMore: empty,
    handleNameChange: empty
  })
});
moduleMock('../../_components/category-select.tsx', {
  namedExports: { categorySelectRenderProps: {} }
});
moduleMock('../../../utils/localstore/index.ts', {
  namedExports: { IS_FIRST_LOGIN: 'is_first_login', writeState: empty }
});
moduleMock('../../_components/page-box.tsx', {
  namedExports: {
    __esModule: true,
    default: passChildren,
    HeaderLeft: passChildren
  }
});
moduleMock('../../_components/source-config/index.tsx', {
  namedExports: { useSourceConfigVisible: () => false }
});
moduleMock('../apis/index.ts', {
  namedExports: {
    createModel: mock.fn(),
    queryCatalogItemSpec: mock.fn(),
    queryCatalogList: mock.fn(async () => ({ items: [] }))
  }
});
moduleMock('../apis/recipes.ts', {
  namedExports: { queryRecipe: mock.fn() }
});
moduleMock('../components/catalog/catalog-list.tsx', {
  defaultExport: empty
});
moduleMock('../components/catalog/catalog-source-entry.tsx', {
  defaultExport: empty
});
moduleMock('../components/deployment/deploy-builtin-modal.tsx', {
  defaultExport: empty
});
moduleMock('../components/recipe-management/recipes-view.tsx', {
  defaultExport: (props: any) => {
    onBrowse = props.onBrowse;
    return null;
  }
});
moduleMock('../components/recipe/recipe-picker.tsx', {
  defaultExport: (props: any) => {
    pickerProps = props;
    useEffect(() => {
      pickerMounts += 1;
      return () => {
        pickerUnmounts += 1;
      };
    }, []);
    useEffect(() => {
      openTransitions.push(props.open);
    }, [props.open]);
    return null;
  }
});
moduleMock('../config/index.ts', {
  namedExports: {
    categoryOptions: [],
    modelSourceMap: { huggingface_value: 'huggingface' }
  }
});
moduleMock('../config/recipes.ts', {
  namedExports: { recipeCard: () => ({}) }
});

const { default: Catalog } = await import('../catalog.tsx');

test('RecipePicker stays mounted on close so ScrollerModal restores body scroll', async () => {
  const dom = new JSDOM('<div id="root"></div>');
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true
  });
  const root = createRoot(document.getElementById('root')!);

  try {
    await act(async () => {
      root.render(createElement(Catalog));
    });
    assert.equal(pickerMounts, 1);
    assert.equal(pickerUnmounts, 0);
    assert.equal(pickerProps.open, false);

    await act(async () => {
      segmentedOnChange?.('recipes');
    });
    assert.equal(typeof onBrowse, 'function');

    await act(async () => {
      onBrowse?.({
        recipe_id: 'org/model',
        recipe_title: 'Model',
        variant: { name: 'vllm-h100' }
      });
    });
    assert.equal(pickerMounts, 1);
    assert.equal(pickerUnmounts, 0);
    assert.equal(pickerProps.open, true);
    assert.equal(pickerProps.recipeId, 'org/model');
    assert.equal(pickerProps.browse.variant, 'vllm-h100');

    await act(async () => {
      pickerProps.onCancel();
    });
    assert.equal(pickerMounts, 1);
    assert.equal(pickerUnmounts, 0);
    assert.equal(pickerProps.open, false);
    assert.deepEqual(openTransitions, [false, true, false]);
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
  }
});
