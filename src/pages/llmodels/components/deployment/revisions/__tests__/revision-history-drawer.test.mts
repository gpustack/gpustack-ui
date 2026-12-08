import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const empty = () => null;
const passChildren = ({ children }: any) =>
  createElement(Fragment, null, children);

mock.module('@ant-design/icons', {
  namedExports: {
    EditOutlined: empty,
    HistoryOutlined: empty,
    UndoOutlined: empty
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    AlertBlockInfo: empty,
    GSDrawer: ({ open, children }: any) =>
      open ? createElement('div', { 'data-drawer': true }, children) : null,
    ModalFooter: empty,
    OverlayScroller: passChildren,
    TextAttribute: passChildren,
    ThemeTag: ({ children }: any) => createElement('span', null, children)
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
mock.module('antd', {
  namedExports: {
    Alert: ({ type, title, description }: any) =>
      createElement(
        'div',
        { role: 'alert', 'data-alert-type': type },
        title,
        description
      ),
    Button: ({ children, disabled, onClick }: any) =>
      createElement('button', { disabled: !!disabled, onClick }, children),
    Checkbox: ({ children, disabled }: any) =>
      createElement(
        'label',
        null,
        createElement('input', { type: 'checkbox', disabled: !!disabled }),
        children
      ),
    Empty: Object.assign(empty, { PRESENTED_IMAGE_SIMPLE: null }),
    Flex: passChildren,
    Spin: empty,
    Tooltip: passChildren
  }
});
for (const path of [
  '../../../../style/import-yaml-drawer.module.less',
  '../revision-history-drawer.module.less'
]) {
  mock.module(new URL(path, import.meta.url).href, { defaultExport: {} });
}
mock.module(new URL('../revision-comparison.tsx', import.meta.url).href, {
  defaultExport: empty
});
mock.module(new URL('../rollback-preview-panel.tsx', import.meta.url).href, {
  defaultExport: empty
});

const { default: RevisionHistoryDrawer } =
  await import('../revision-history-drawer.tsx');

const baseHistory = (overrides: Record<string, any> = {}) => {
  const { state: stateOverrides, ...rest } = overrides;
  return {
    ...rest,
    state: {
      restartError: null,
      model: { id: 1, name: 'pd-model' },
      items: [
        { revision: 2, created_at: '2026-01-02T00:00:00Z' },
        { revision: 1, created_at: '2026-01-01T00:00:00Z' }
      ],
      latest: 2,
      selected: 2,
      comparison: null,
      rollback: null,
      loading: false,
      comparisonLoading: false,
      error: null,
      ...stateOverrides
    },
    saving: rest.saving ?? false,
    rollbackRequiresPlan: rest.rollbackRequiresPlan ?? false,
    open() {},
    close() {},
    mutate() {},
    reviewRollback: async () => {},
    cancelRollback() {},
    confirmRollback() {},
    setRestartOnRollback() {},
    retryRestart() {},
    select() {}
  } as any;
};

test('renders revision history without catalog update actions and exposes rollback for non-latest revisions', () => {
  const html = renderToStaticMarkup(
    createElement(RevisionHistoryDrawer, {
      history: baseHistory({
        state: {
          selected: 1,
          comparison: {
            target: { revision: 1, spec: { replicas: 1 } },
            previous: null
          }
        }
      }),
      onClose() {}
    })
  );
  assert.doesNotMatch(html, /models\.revisions\.catalog\./);
  assert.match(html, /models\.revisions\.rollbackToVersion/);
});

test('shows rollback plan warning when rollbackRequiresPlan is true', () => {
  const html = renderToStaticMarkup(
    createElement(RevisionHistoryDrawer, {
      history: baseHistory({
        rollbackRequiresPlan: true,
        state: {
          rollback: {
            revision: 1,
            restartOnRollback: true,
            preview: { changed: true, changes: [] },
            loading: false,
            error: null
          }
        }
      }),
      onClose() {}
    })
  );
  assert.match(html, /models\.revisions\.pd\.planRequiredForRollback/);
});
