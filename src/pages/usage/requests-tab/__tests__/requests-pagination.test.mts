import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { act, createElement, Fragment } from 'react';
import { createRoot } from 'react-dom/client';

const empty = () => null;
const passChildren = ({ children }: any) =>
  createElement(Fragment, null, children);
const local = (path: string) => new URL(path, import.meta.url).href;

const paginationStore: Record<string, { perPage?: number }> = {};
const queries: any[] = [];
let tableProps: any;

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
mock.module('ahooks', {
  namedExports: { useMemoizedFn: (fn: unknown) => fn }
});
mock.module('antd', {
  namedExports: {
    Flex: passChildren,
    Tag: passChildren,
    Tooltip: passChildren
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: passChildren,
    CopyButton: empty,
    Table: (props: any) => {
      tableProps = props;
      return null;
    }
  }
});
mock.module(local('../../../../config/settings.ts'), {
  namedExports: {
    PaginationKey: { MyRequests: 'MyRequests' }
  }
});
mock.module(local('../../../../hooks/use-pagination-status.ts'), {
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
mock.module(local('../../../gateway/audit/hooks/use-columns.tsx'), {
  namedExports: {
    Cell: empty,
    EntityText: empty,
    formatMs: () => '',
    InfoTitle: empty,
    SECONDARY_COLOR: '',
    Text: empty,
    TokenCell: empty
  }
});
mock.module(local('../../apis/usage-requests.ts'), {
  namedExports: {
    USAGE_REQUESTS_EXPORT: '/export',
    USAGE_REQUESTS_EXPORT_ESTIMATE: '/estimate'
  }
});
mock.module(local('../../config/index.ts'), {
  namedExports: { USAGE_DETAILS_STATUS_OK: 200 }
});
mock.module(local('../../services/use-export-usage.ts'), {
  defaultExport: () => ({
    exporting: false,
    estimating: false,
    exportWithPreflight: empty
  })
});
mock.module(local('../filter-bar.tsx'), { defaultExport: empty });
mock.module(local('../services/use-query.ts'), {
  defaultExport: () => ({
    detailData: { items: [], pagination: { total: 40 } },
    loading: false,
    fetchData: (params: any) => {
      queries.push(params);
    }
  })
});
mock.module(local('../services/use-query-meta.ts'), {
  defaultExport: () => ({
    detailData: {},
    fetchData: empty
  })
});
mock.module(local('../styles/requests.module.less'), {
  defaultExport: {}
});

const { default: RequestsTab } = await import('../index.tsx');

const mount = async () => {
  const dom = new JSDOM('<div id="root"></div>');
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true
  });
  const root = createRoot(document.getElementById('root')!);
  await act(async () => root.render(createElement(RequestsTab)));
  return async () => {
    await act(async () => root.unmount());
    dom.window.close();
  };
};

test('MyRequests list persists pageSize across unmount and remount', async () => {
  delete paginationStore.MyRequests;
  queries.length = 0;

  const unmountFirst = await mount();
  try {
    assert.equal(tableProps.tableName, 'MyRequests');
    assert.equal(tableProps.pagination.pageSize, 20);
    assert.equal(queries.at(-1).perPage, 20);

    await act(async () => tableProps.pagination.onChange(2, 50));
    assert.equal(paginationStore.MyRequests?.perPage, 50);
    assert.equal(queries.at(-1).page, 1);
    assert.equal(queries.at(-1).perPage, 50);
  } finally {
    await unmountFirst();
  }

  const unmountSecond = await mount();
  try {
    assert.equal(tableProps.pagination.pageSize, 50);
    assert.equal(tableProps.pagination.hideOnSinglePage, false);
    assert.equal(queries.at(-1).perPage, 50);
  } finally {
    await unmountSecond();
    delete paginationStore.MyRequests;
  }
});
