import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

let plugin: any;
mock.module('@/plugins', { namedExports: { getGPUStackPlugin: () => plugin } });
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }) => id }) }
});
mock.module('@ant-design/icons', {
  namedExports: { DeleteOutlined: () => null, PlusOutlined: () => null }
});
mock.module('@gpustack/core-ui', {
  namedExports: { IconFont: () => null }
});
mock.module('antd', {
  namedExports: {
    Space: ({ children, size }) =>
      createElement('div', { 'data-size': size }, children),
    Button: ({ children, disabled, type }) =>
      createElement('button', { disabled, 'data-type': type }, children)
  }
});
const { default: RightActions } = await import('../right-actions.tsx');
const clusters = [{ id: 7, name: 'First', is_default: true }];
const render = (extra?: { handleOpenCredentials?: () => void }) =>
  renderToStaticMarkup(
    createElement(RightActions, {
      clusters,
      handleDeleteByBatch: () => {},
      handleClickPrimary: () => {},
      MonitorButton: createElement('span', null, 'monitor'),
      rowSelection: { selectedRowKeys: [] },
      ...extra
    })
  );

test('without a plugin the original monitoring/add/delete layout and disabled state remain', () => {
  plugin = undefined;
  assert.equal(
    render(),
    '<div data-size="12"><span>monitor</span><button data-type="primary">clusters.button.add</button><button disabled=""><span>common.button.delete</span></button></div>'
  );
});

test('cloud credentials secondary button sits before Add Cluster when wired', () => {
  plugin = undefined;
  const html = render({ handleOpenCredentials: () => {} });
  assert.ok(html.includes('<button>menu.resources.credentials</button>'));
  assert.ok(
    html.indexOf('monitor') < html.indexOf('menu.resources.credentials')
  );
  assert.ok(
    html.indexOf('menu.resources.credentials') <
      html.indexOf('clusters.button.add')
  );
});

test('optional contribution sits after monitoring and before credentials/add, sharing the existing cluster list', () => {
  let received: any;
  plugin = {
    clusterDetail: {
      ListActions: () => createElement('span', null, 'view'),
      BeforeAddActions: (props) => {
        received = props.clusters;
        return createElement('span', null, 'extra');
      }
    }
  };
  const html = render({ handleOpenCredentials: () => {} });
  assert.equal(received, clusters);
  assert.ok(html.indexOf('view') < html.indexOf('monitor'));
  assert.ok(html.indexOf('monitor') < html.indexOf('extra'));
  assert.ok(html.indexOf('extra') < html.indexOf('menu.resources.credentials'));
  assert.ok(
    html.indexOf('menu.resources.credentials') <
      html.indexOf('clusters.button.add')
  );
  plugin = { clusterDetail: { ListActions: plugin.clusterDetail.ListActions } };
  assert.ok(!render({ handleOpenCredentials: () => {} }).includes('extra'));
});
