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
    useAccess: () => ({ canSeeOrgAdmin: true }),
    useIntl: () => ({ formatMessage: ({ id }: any) => id }),
    useSearchParams: () => [new URLSearchParams()]
  }
});
mock.module('ahooks', {
  namedExports: { useMemoizedFn: (fn: unknown) => fn }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    Table: (props: any) => {
      tableProps = props;
      return null;
    }
  }
});
mock.module(local('../../../../config/settings.ts'), {
  namedExports: {
    PaginationKey: { UsageDetails: 'UsageDetails' }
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
mock.module(local('../../../_components/page-box.tsx'), {
  defaultExport: passChildren
});
mock.module(local('../../../usage/apis/usage-details.ts'), {
  namedExports: {
    USAGE_DETAILS_EXPORT: '/export',
    USAGE_DETAILS_EXPORT_ESTIMATE: '/estimate'
  }
});
mock.module(local('../../../usage/services/use-export-usage.ts'), {
  defaultExport: () => ({
    exporting: false,
    estimating: false,
    exportWithPreflight: empty
  })
});
mock.module(local('../components/filter-bar.tsx'), { defaultExport: empty });
mock.module(local('../hooks/use-columns.tsx'), { defaultExport: () => [] });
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

const { default: Audit } = await import('../index.tsx');

const mount = async () => {
  const dom = new JSDOM('<div id="root"></div>');
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true
  });
  const root = createRoot(document.getElementById('root')!);
  await act(async () => root.render(createElement(Audit)));
  return async () => {
    await act(async () => root.unmount());
    dom.window.close();
  };
};

test('Audit list persists pageSize across unmount and remount', async () => {
  delete paginationStore.UsageDetails;
  queries.length = 0;

  const unmountFirst = await mount();
  try {
    assert.equal(tableProps.tableName, 'UsageDetails');
    assert.equal(tableProps.pagination.pageSize, 20);
    assert.equal(queries.at(-1).perPage, 20);

    await act(async () => tableProps.pagination.onChange(2, 50));
    assert.equal(paginationStore.UsageDetails?.perPage, 50);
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
    delete paginationStore.UsageDetails;
  }
});
