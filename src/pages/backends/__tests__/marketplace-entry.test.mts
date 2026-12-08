import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, mock, test } from 'node:test';
import { act, createElement, forwardRef } from 'react';

const require = createRequire(import.meta.url);
const { default: en } = require('../../../locales/en-US/backends.ts');
const { default: zh } = require('../../../locales/zh-CN/backends.ts');
const { default: enNoResult } = require('../../../locales/en-US/no-result.ts');
const { default: zhNoResult } = require('../../../locales/zh-CN/no-result.ts');

const empty = () => null;
const childrenOnly = ({ children }: any) => children;
let isAdmin = true;
let language: 'en' | 'zh' = 'en';
let filterProps: any;
let emptyProps: any;
let capturedTableFetchOptions: any;
let capturedOnSelect: ((item: any) => Promise<void>) | undefined;
const queryParams = {
  page: 2,
  name: 'llama',
  backend_source: 'community'
};
const refresh = mock.fn();
const changeQuery = mock.fn();
const fetchData = mock.fn();
const handleDeleteMock = mock.fn();
const modalShowMock = mock.fn();
const queryBackendsListMock = mock.fn(async () => ({ items: [] }));
const saveScroll = mock.fn();
const restoreScroll = mock.fn();
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: { id: string }) =>
        (language === 'en'
          ? { ...en, ...enNoResult }
          : { ...zh, ...zhNoResult })[id] || id
    })
  }
});
mock.module('@ant-design/icons', {
  namedExports: {
    PlusOutlined: () => createElement('svg', { 'data-icon': 'plus' })
  }
});
mock.module('antd', {
  namedExports: {
    Button: ({ children, icon, type, onClick }: any) =>
      createElement('button', { onClick, 'data-type': type }, icon, children),
    Space: childrenOnly
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    IconFont: ({ type }: any) => createElement('svg', { 'data-icon': type }),
    useBodyScroll: () => ({
      saveScrollHeight: saveScroll,
      restoreScrollHeight: restoreScroll
    }),
    DeleteModal: forwardRef(empty),
    InfiniteScrollerProvider: childrenOnly,
    FilterBar: (props: any) => {
      filterProps = props;
      return createElement('div', { 'data-toolbar': true }, props.right);
    },
    // Filtering and visibility belong to the shared NoResult. Capture the
    // page's CTA binding without substituting its filtering behavior.
    NoResult: (props: any) => {
      emptyProps = props;
      return null;
    }
  }
});
const moduleMock = (path: string, exports: any) =>
  mock.module(new URL(path, import.meta.url).href, exports);
moduleMock('../../_components/source-config/index.tsx', {
  namedExports: { useSourceConfigVisible: () => isAdmin }
});
moduleMock('../components/backend-source-entry.tsx', {
  defaultExport: ({ onSaved }: any) =>
    createElement('button', { onClick: onSaved }, 'sources')
});
moduleMock('../../../hooks/use-table-fetch.ts', {
  defaultExport: (options: any) => {
    capturedTableFetchOptions = options;
    return {
      dataSource: { dataList: [], loading: false, loadend: true },
      queryParams,
      modalRef: { current: { show: modalShowMock } },
      handleQueryChange: changeQuery,
      fetchData,
      handleDelete: handleDeleteMock,
      handleSearch: refresh,
      handleNameChange: empty
    };
  }
});
moduleMock('../apis/index.ts', {
  namedExports: {
    INFERENCE_BACKEND_API: '/inference-backends',
    queryBackendsList: queryBackendsListMock,
    createBackend: empty,
    createBackendFromYAML: empty,
    deleteBackend: empty,
    updateBackend: empty,
    updateBackendFromYAML: empty
  }
});
moduleMock('../config/index.ts', {
  namedExports: {
    backendSourceOptions: [],
    BackendSourceValueMap: { BUILTIN: 'built_in', COMMUNITY: 'community' },
    json2Yaml: empty,
    yaml2Json: empty
  }
});
moduleMock('../hooks/use-export-yaml.ts', {
  defaultExport: () => ({ exportYAML: empty })
});
moduleMock('../services/use-enable-backend.ts', {
  defaultExport: () => ({ handleEnableBackend: empty })
});
moduleMock('../../_components/page-box.tsx', { defaultExport: childrenOnly });
moduleMock('../components/backend-list.tsx', {
  defaultExport: ({ onSelect }: any) => {
    capturedOnSelect = onSelect;
    return null;
  }
});
moduleMock('../components/version-info-modal.tsx', { defaultExport: empty });
moduleMock('../components/add-modal.tsx', {
  defaultExport: ({ open, title, onClose, action }: any) =>
    open
      ? createElement(
          'section',
          { 'data-custom': action },
          title,
          createElement('button', { onClick: onClose }, 'close custom')
        )
      : null
});
moduleMock('../community/add-community-modal.tsx', {
  defaultExport: ({ open, onClose, onRefresh }: any) =>
    open
      ? createElement(
          'section',
          { 'data-community': true },
          createElement('button', { onClick: onClose }, 'close market'),
          createElement('button', { onClick: onRefresh }, 'refresh market')
        )
      : null
});

const dom = new JSDOM('<!doctype html><div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());
const { createRoot } = await import('react-dom/client');
const { default: BackendList } = await import('../index.tsx');

function button(label: string): HTMLButtonElement {
  const result = [...document.querySelectorAll('button')].find(
    (item) => item.textContent === label
  );
  assert.ok(result, `Missing button: ${label}`);
  return result;
}
const click = async (label: string) => {
  await act(async () => button(label).click());
};
async function mount(t: any) {
  saveScroll.mock.resetCalls();
  restoreScroll.mock.resetCalls();
  refresh.mock.resetCalls();
  changeQuery.mock.resetCalls();
  fetchData.mock.resetCalls();
  handleDeleteMock.mock.resetCalls();
  modalShowMock.mock.resetCalls();
  queryBackendsListMock.mock.resetCalls();
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });
  await act(async () => root.render(createElement(BackendList)));
  return root;
}

for (const [locale, marketplace, addBackend, browse] of [
  ['en', 'Marketplace', 'Add Backend', 'Browse Marketplace'],
  ['zh', '社区市场', '添加后端', '浏览社区市场']
] as const) {
  test(`${locale}: marketplace and add open their drawers in one click without router tabs`, async (t) => {
    language = locale;
    isAdmin = true;
    await mount(t);
    assert.equal(document.querySelector('[role="tablist"]'), null);
    assert.equal(button(marketplace).dataset.type, undefined);
    assert.equal(button(addBackend).dataset.type, 'primary');
    assert.ok(button(marketplace).querySelector('[data-icon="icon-public"]'));
    assert.equal(document.querySelector('[data-community]'), null);
    assert.equal(document.querySelector('[data-custom]'), null);

    await click(marketplace);
    assert.ok(document.querySelector('[data-community]'));
    assert.equal(document.querySelector('[data-custom]'), null);
    assert.equal(saveScroll.mock.callCount(), 1);
    await click('close market');
    assert.equal(restoreScroll.mock.callCount(), 1);

    await click(addBackend);
    assert.ok(document.querySelector('[data-custom="create"]'));
    assert.ok(
      document.querySelector('[data-custom]')!.textContent!.includes(addBackend)
    );
    assert.equal(document.querySelector('[data-community]'), null);
    assert.equal(saveScroll.mock.callCount(), 2);
    await click('close custom');
    assert.equal(restoreScroll.mock.callCount(), 2);

    assert.equal(emptyProps.buttonText, browse);
    assert.equal(emptyProps.buttonIcon.props.type, 'icon-public');
    await act(async () => emptyProps.onClick());
    assert.ok(document.querySelector('[data-community]'));
    await click('close market');
  });
}

test('fetches backends with default pagination options', async (t) => {
  language = 'en';
  isAdmin = true;
  await mount(t);
  assert.deepEqual(capturedTableFetchOptions.defaultQueryParams, {
    perPage: 24
  });
  assert.equal(capturedTableFetchOptions.fetchAPI, queryBackendsListMock);
});

test('delete handles platform built-in, org override, and community rows cleanly', async (t) => {
  language = 'en';
  isAdmin = true;
  await mount(t);
  assert.ok(capturedOnSelect);

  // Global built-in is ignored
  await capturedOnSelect({
    action: 'delete',
    data: {
      id: 1,
      backend_name: 'vLLM',
      is_built_in: true,
      backend_source: 'built_in',
      owner_principal_id: null
    }
  });
  assert.equal(handleDeleteMock.mock.callCount(), 0);
  assert.equal(modalShowMock.mock.callCount(), 0);

  // Org override of built-in deletes directly
  const orgBuiltIn = {
    id: 51,
    backend_name: 'vLLM',
    is_built_in: true,
    backend_source: 'built_in',
    owner_principal_id: 5
  };
  await capturedOnSelect({ action: 'delete', data: orgBuiltIn });
  assert.equal(handleDeleteMock.mock.callCount(), 1);
  assert.equal(handleDeleteMock.mock.calls[0].arguments[0].id, 51);

  // Platform community backend uses soft-disable confirm modal
  await capturedOnSelect({
    action: 'delete',
    data: {
      id: 20,
      backend_name: 'Kokoro',
      is_built_in: false,
      backend_source: 'community',
      owner_principal_id: null
    }
  });
  assert.equal(modalShowMock.mock.callCount(), 1);
  assert.equal(handleDeleteMock.mock.callCount(), 1);

  // Org-scoped community override deletes directly
  await capturedOnSelect({
    action: 'delete',
    data: {
      id: 21,
      backend_name: 'Kokoro',
      is_built_in: false,
      backend_source: 'community',
      owner_principal_id: 5
    }
  });
  assert.equal(handleDeleteMock.mock.callCount(), 2);
  assert.equal(handleDeleteMock.mock.calls[1].arguments[0].id, 21);
});

test('source settings remain admin-only and both direct actions stay visible', async (t) => {
  language = 'en';
  isAdmin = false;
  const root = await mount(t);
  assert.deepEqual(
    [...document.querySelectorAll('[data-toolbar] button')].map(
      (item) => item.textContent
    ),
    ['Marketplace', 'Add Backend']
  );
  isAdmin = true;
  await act(async () => root.render(createElement(BackendList)));
  await click('sources');
  assert.equal(refresh.mock.callCount(), 1);
});

test('market refresh and close preserve the page query and scroll lifecycle', async (t) => {
  language = 'en';
  isAdmin = true;
  await mount(t);
  const filters = structuredClone(emptyProps.filters);
  await click('Marketplace');
  await click('refresh market');
  assert.equal(refresh.mock.callCount(), 1);
  await click('close market');
  assert.deepEqual(emptyProps.filters, filters);
  assert.equal(changeQuery.mock.callCount(), 0);
  assert.equal(fetchData.mock.callCount(), 0);
  assert.equal(saveScroll.mock.callCount(), 1);
  assert.equal(restoreScroll.mock.callCount(), 1);
});

test('toolbar allows wrapping while keeping the action group right-aligned', async (t) => {
  await mount(t);
  assert.equal(filterProps.styles.root.flexWrap, 'wrap');
  assert.equal(filterProps.styles.right.marginInlineStart, 'auto');
  assert.equal(filterProps.styles.right.flexShrink, 0);
});
