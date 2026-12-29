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
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
mock.module('ahooks', {
  namedExports: { useMemoizedFn: (fn: unknown) => fn }
});
mock.module('antd', {
  namedExports: {
    Input: empty
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: passChildren,
    BaseSelect: empty,
    SimpleSelect: empty,
    StatusDot: empty,
    Table: (props: any) => {
      tableProps = props;
      return null;
    }
  }
});
mock.module(local('../../../../config/settings.ts'), {
  namedExports: {
    PaginationKey: { UsageEvents: 'UsageEvents' }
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
mock.module(local('../../components/resource-filter-bar.tsx'), {
  defaultExport: empty
});
mock.module(local('../../utils/time-buckets.ts'), {
  namedExports: { parseRollup: () => null }
});
mock.module(local('../services/use-query-resource-events.ts'), {
  defaultExport: () => ({
    detailData: { items: [], pagination: { total: 60 } },
    loading: false,
    fetchData: (params: any) => {
      queries.push(params);
    }
  })
});

const { default: ResourceEvents } = await import('../index.tsx');

const mount = async () => {
  const dom = new JSDOM('<div id="root"></div>');
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true
  });
  const root = createRoot(document.getElementById('root')!);
  await act(async () => root.render(createElement(ResourceEvents)));
  return async () => {
    await act(async () => root.unmount());
    dom.window.close();
  };
};

test('UsageEvents list persists pageSize across unmount and remount', async () => {
  delete paginationStore.UsageEvents;
  queries.length = 0;

  const unmountFirst = await mount();
  try {
    assert.equal(tableProps.tableName, 'UsageEvents');
    assert.equal(tableProps.pagination.pageSize, 50);
    assert.equal(queries.at(-1).perPage, 50);

    await act(async () => tableProps.pagination.onChange(2, 100));
    assert.equal(paginationStore.UsageEvents?.perPage, 100);
    assert.equal(queries.at(-1).page, 1);
    assert.equal(queries.at(-1).perPage, 100);
  } finally {
    await unmountFirst();
  }

  const unmountSecond = await mount();
  try {
    assert.equal(tableProps.pagination.pageSize, 100);
    assert.equal(tableProps.pagination.hideOnSinglePage, false);
    assert.equal(queries.at(-1).perPage, 100);
  } finally {
    await unmountSecond();
    delete paginationStore.UsageEvents;
  }
});
