import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, Fragment } from 'react';
import { createRoot } from 'react-dom/client';

const dom = new JSDOM('<div id="root"></div>');
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  IS_REACT_ACT_ENVIRONMENT: true
});
after(() => dom.window.close());

const nothing = () => null;
const children = (props: any) => createElement(Fragment, null, props.children);
const at = (path: string) => new URL(path, import.meta.url).href;

mock.module('@gpustack/core-ui', {
  namedExports: { AutoTooltip: children, IconFont: nothing }
});
mock.module('@ant-design/icons', {
  namedExports: { PartitionOutlined: nothing, ThunderboltFilled: nothing }
});
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module(at('../../../../config/settings.ts'), {
  namedExports: { tableSorter: nothing }
});
mock.module(at('../../../../plugins/list-extra-columns.ts'), {
  namedExports: { usePluginListColumns: () => [] }
});
mock.module(at('../../../../utils/index.ts'), {
  namedExports: { convertFileSize: (bytes: number) => `${bytes} B` }
});
for (const cell of [
  'actions-cell',
  'distribute-info-cell',
  'downloading-status-cell',
  'engine-validation-warning',
  'instance-status-cell',
  'name-cell'
]) {
  mock.module(at(`../../components/instance-cells/${cell}.tsx`), {
    defaultExport: nothing
  });
}

const { default: useInstancesColumns } =
  await import('../use-instance-columns.tsx');

test('the memory of an instance is its claim, and unknown while it sleeps', async () => {
  let columns: any[] = [];
  const Probe = () => {
    columns = useInstancesColumns({
      modelList: [],
      clusterList: [],
      handleSelect: nothing
    });
    return null;
  };
  const root = createRoot(document.getElementById('root')!);
  await act(async () => root.render(createElement(Probe)));
  const cell = async (record: object) => {
    const { render } = columns.find((c) => c.dataIndex === 'allocated_vram');
    await act(async () => root.render(render(undefined, record)));
    return document.getElementById('root')!.textContent;
  };
  const claim = { computed_resource_claim: { vram: { 0: 20 } } };
  try {
    assert.equal(await cell({ ...claim, state: 'running' }), '20 B');
    assert.equal(await cell({ state: 'pending' }), '0 B');
    assert.equal(await cell({ ...claim, state: 'sleeping' }), '-');
  } finally {
    await act(async () => root.unmount());
  }
});
