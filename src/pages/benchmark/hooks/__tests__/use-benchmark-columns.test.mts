import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { act, createElement, Fragment } from 'react';
import { createRoot } from 'react-dom/client';
import { Link, MemoryRouter, useLocation } from 'react-router-dom';

const element = ({ children }: any) => createElement('span', null, children);
mock.module('@umijs/max', {
  namedExports: {
    Link,
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
mock.module('@gpustack/core-ui', { namedExports: { AutoTooltip: element } });
mock.module('antd', {
  namedExports: {
    Typography: {
      Text: element,
      Link: ({ children, href, onClick }: any) =>
        createElement('a', { href, onClick }, children)
    }
  }
});
mock.module(new URL('../../../../config/settings.ts', import.meta.url).href, {
  namedExports: { tableSorter: () => undefined }
});
mock.module(
  new URL('../../../../plugins/list-extra-columns.ts', import.meta.url).href,
  { namedExports: { usePluginListColumns: () => [] } }
);
mock.module(new URL('../../components/row-actions.tsx', import.meta.url).href, {
  defaultExport: () => null
});

const { default: useBenchmarkColumns } =
  await import('../use-benchmark-columns.tsx');

test('the report name is a focusable link to the encoded detail URL', async () => {
  const record = { id: 12, name: 'Image & text #1' };
  const dom = new JSDOM('<div id="root"></div>');
  Object.defineProperties(globalThis, {
    window: { configurable: true, value: dom.window },
    document: { configurable: true, value: dom.window.document },
    IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
  });
  const root = createRoot(dom.window.document.getElementById('root')!);
  const Row = () => {
    const location = useLocation();
    const [nameColumn] = useBenchmarkColumns({
      columns: [],
      sortOrder: [],
      handleSelect: () => {}
    });
    return createElement(
      Fragment,
      null,
      (nameColumn.render as any)(record.name, record),
      createElement('output', null, location.pathname + location.search)
    );
  };
  const target = '/models/benchmark/detail?id=12&name=Image+%26+text+%231';
  try {
    await act(async () =>
      root.render(
        createElement(
          MemoryRouter,
          {
            initialEntries: ['/models/benchmark'],
            future: { v7_startTransition: true, v7_relativeSplatPath: true }
          },
          createElement(Row)
        )
      )
    );
    const link = dom.window.document.querySelector('a');
    assert.ok(link);
    assert.equal(link.getAttribute('href'), target);
    link.focus();
    assert.equal(dom.window.document.activeElement, link);
    await act(async () => link.click());
    assert.equal(
      dom.window.document.querySelector('output')?.textContent,
      target
    );
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
  }
});
