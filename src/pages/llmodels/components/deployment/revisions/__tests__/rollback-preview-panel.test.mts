import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

mock.module('@/hooks/use-user-settings', {
  defaultExport: () => ({ isDarkTheme: false })
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    ThemeTag: ({ children }: any) => createElement('span', null, children)
  }
});
mock.module('@gpustack/core-ui/yaml-editor', {
  namedExports: { YamlDiffEditor: () => null }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: { id: string }, values?: { revision: number }) =>
        values ? `${id} ${values.revision}` : id
    })
  }
});
for (const path of [
  '../../../../style/import-yaml-drawer.module.less',
  '../revision-history-drawer.module.less'
]) {
  mock.module(new URL(path, import.meta.url).href, { defaultExport: {} });
}

const { default: RollbackPreviewPanel } =
  await import('../rollback-preview-panel.tsx');

test('rollback explains the historical plan selection only when a saved plan exists', () => {
  const targetPlan = {
    mode: 'vllm-nixl',
    topology: 'pd',
    router: 'vLLM Router',
    roles: {}
  };
  const preview = {
    changed: true,
    target_revision: 12,
    current: {},
    desired: {},
    target_plan: targetPlan
  } as any;
  const render = (target: typeof targetPlan | null) =>
    renderToStaticMarkup(
      createElement(RollbackPreviewPanel, {
        review: {
          restart: false,
          revision: 12,
          preview: { ...preview, target_plan: target }
        }
      } as any)
    );

  assert.match(
    render(targetPlan),
    /models\.revisions\.pd\.rollbackStoredPlan 12/
  );
  assert.doesNotMatch(
    render(null),
    /models\.revisions\.pd\.rollbackStoredPlan/
  );
});
