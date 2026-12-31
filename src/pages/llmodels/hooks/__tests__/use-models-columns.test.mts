import { atom } from 'jotai';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

let replicaCss = '';
let lastActionItems: any[] = [];
const passChildren = ({ children }: any) =>
  createElement(Fragment, null, children);
mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: passChildren,
    DropdownButtons: ({ items, children }: any) => {
      lastActionItems = items || [];
      return createElement(Fragment, null, children);
    },
    GrafanaIcon: passChildren,
    IconFont: passChildren,
    icons: {},
    StatusDot: ({ statusValue }: any) =>
      createElement('span', null, statusValue.text)
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id }),
    Link: ({ to, children, ...props }: any) =>
      createElement('a', { href: to, ...props }, children)
  }
});
mock.module('ahooks', {
  namedExports: { useMemoizedFn: (fn: unknown) => fn }
});
mock.module('antd', {
  namedExports: {
    Flex: ({ children, className, component = 'div' }: any) =>
      createElement(component, { className }, children),
    Tooltip: passChildren
  }
});
mock.module('antd-style', {
  namedExports: {
    createStyles: (factory: any) => {
      const styles = factory({
        css: (parts: TemplateStringsArray) => parts.join('')
      });
      replicaCss = styles.hideInlineEditor.replaceAll(
        '&',
        '.hide-inline-editor'
      );
      return () => ({ styles: { hideInlineEditor: 'hide-inline-editor' } });
    }
  }
});
mock.module(new URL('../../../../atoms/system.ts', import.meta.url).href, {
  namedExports: { systemConfigAtom: atom({}) }
});
mock.module(new URL('../../../../config/index.ts', import.meta.url).href, {
  namedExports: {
    StatusMaps: { inactive: 'inactive', transitioning: 'transitioning' }
  }
});
mock.module(new URL('../../../../config/settings.ts', import.meta.url).href, {
  namedExports: { OPENAI_COMPATIBLE: 'v1', tableSorter: () => ({}) }
});
mock.module(
  new URL('../../../../plugins/list-extra-columns.ts', import.meta.url).href,
  {
    namedExports: { usePluginListColumns: () => [] }
  }
);
mock.module(
  new URL('../../../model-routes/config/index.ts', import.meta.url).href,
  {
    namedExports: { TargetStatusValueMap: { Active: 'active' } }
  }
);
mock.module(
  new URL('../../../_components/model-tag.tsx', import.meta.url).href,
  {
    defaultExport: passChildren
  }
);
mock.module(new URL('../../config/index.ts', import.meta.url).href, {
  namedExports: {
    InstanceStatusMap: {
      Initializing: 'initializing',
      Starting: 'starting',
      Pending: 'pending',
      Running: 'running',
      Scheduled: 'scheduled',
      Error: 'error',
      Downloading: 'downloading',
      Unknown: 'unknown',
      Analyzing: 'analyzing',
      Unreachable: 'unreachable'
    },
    InstanceStatusMapValue: {},
    isModelServable: () => true,
    isPDModel: (record: any) => !!record.roles?.length,
    isRestartInFlight: () => false,
    modelCategoriesMap: {},
    modelSourceMap: { ollama_library_value: 'ollama_library' },
    modelReplicaCounts: (record: any) => ({ ready: 1, total: record.replicas }),
    ModelStateLabelMap: {},
    ModelStateMap: {},
    ModelStateValueMap: {
      Running: 'running',
      Pending: 'pending',
      Error: 'error'
    },
    MyModelsStatusLabelMap: {},
    MyModelsStatusValueMap: { Stopped: 'stopped' }
  }
});
mock.module(new URL('../../config/button-actions.ts', import.meta.url).href, {
  namedExports: { generateSource: () => '' }
});
mock.module(
  new URL('../../components/pd/pd-markers.tsx', import.meta.url).href,
  {
    namedExports: {
      MarkerReasons: passChildren,
      markerTexts: () => []
    }
  }
);
mock.module(
  new URL('../../components/pd/pd-replicas-cell.tsx', import.meta.url).href,
  {
    defaultExport: ({ record }: any) =>
      createElement(
        'div',
        null,
        record.roles.map((role: any) =>
          createElement(
            'button',
            { key: role.name, 'data-role-editor': role.name },
            role.name
          )
        )
      )
  }
);

const dom = new JSDOM('<html><head></head><body></body></html>');
Object.defineProperty(globalThis, 'window', {
  configurable: true,
  value: dom.window
});
const { default: useModelsColumns } = await import('../use-models-columns.tsx');

const ReplicaCell = ({ record }: any) => {
  const columns = useModelsColumns({
    handleSelect() {},
    clusterList: [],
    sortOrder: [],
    targetList: [],
    onUpdateRoles: async () => {}
  });
  const column = columns.find((item) => item.key === 'replicas')!;
  return createElement(
    'div',
    null,
    (column.render as any)(record.replicas, record),
    createElement(
      'span',
      { 'data-ordinary-editor': true },
      createElement('button', null, 'edit replicas')
    )
  );
};

test('PD rows hide the ordinary editor and retain the role editors', () => {
  const style = dom.window.document.createElement('style');
  style.textContent = replicaCss;
  dom.window.document.head.appendChild(style);
  for (const roles of [null, [{ name: 'prefill' }, { name: 'decode' }]]) {
    dom.window.document.body.innerHTML = renderToStaticMarkup(
      createElement(ReplicaCell, { record: { replicas: 1, roles } })
    );
    const ordinaryEditor = dom.window.document.querySelector(
      '[data-ordinary-editor]'
    )!;
    assert.equal(
      dom.window.getComputedStyle(ordinaryEditor).display === 'none',
      !!roles
    );
    assert.equal(
      dom.window.document.querySelectorAll('[data-role-editor]').length,
      roles?.length ?? 0
    );
  }
});

test('deleting rows hide the inline replica editor pencil and render pending delete status', () => {
  const style = dom.window.document.createElement('style');
  style.textContent = replicaCss;
  dom.window.document.head.appendChild(style);
  for (const roles of [null, [{ name: 'prefill' }, { name: 'decode' }]]) {
    dom.window.document.body.innerHTML = renderToStaticMarkup(
      createElement(ReplicaCell, {
        record: {
          replicas: 1,
          roles,
          deleted_at: '2026-01-01T00:00:00Z'
        }
      })
    );
    const ordinaryEditor = dom.window.document.querySelector(
      '[data-ordinary-editor]'
    )!;
    assert.equal(dom.window.getComputedStyle(ordinaryEditor).display, 'none');
    assert.equal(
      dom.window.document.querySelectorAll('[data-role-editor]').length,
      0
    );
    assert.match(
      dom.window.document.body.textContent || '',
      /models\.table\.delete\.pending/
    );
  }
});

const NameCell = ({ record }: any) => {
  const columns = useModelsColumns({
    handleSelect() {},
    clusterList: [],
    sortOrder: [],
    targetList: [],
    async onUpdateRoles() {}
  });
  return columns
    .find((column) => column.dataIndex === 'name')!
    .render(record.name, record);
};
test('deployment name opens the native detail without replacing the expand control', () => {
  const markup = renderToStaticMarkup(
    createElement(NameCell, {
      record: { id: 42, name: 'qwen & role', categories: [] }
    })
  );
  const link = new JSDOM(markup).window.document.querySelector('a');
  assert.ok(link, 'model name should be a real keyboard-accessible link');
  assert.equal(link.getAttribute('href'), '/models/deployments/detail?id=42');
});

test('replicas column stays compact without PD models and widens when PD models are present', () => {
  const captureReplicas = (hasPDModels?: boolean) => {
    let replicasCol: any;
    const Probe = () => {
      const columns = useModelsColumns({
        handleSelect() {},
        clusterList: [],
        sortOrder: [],
        targetList: [],
        hasPDModels,
        async onUpdateRoles() {}
      });
      replicasCol = columns.find((column) => column.key === 'replicas');
      return null;
    };
    renderToStaticMarkup(createElement(Probe));
    return replicasCol;
  };

  const compact = captureReplicas(false);
  assert.equal(compact.minWidth, 140);
  assert.equal(compact.span, 2);

  const pd = captureReplicas(true);
  assert.equal(pd.minWidth, 280);
  assert.equal(pd.span, 4);
});

test('saveRecipe action is available for Custom backend deployments but hidden for custom PD or ollama', () => {
  const actionKeysFor = (record: any) => {
    lastActionItems = [];
    const Probe = () => {
      const columns = useModelsColumns({
        handleSelect() {},
        clusterList: [],
        sortOrder: [],
        targetList: [],
        canSaveRecipe: true,
        async onUpdateRoles() {}
      });
      const opCol = columns.find((column) => column.key === 'operation')!;
      return (opCol.render as any)(null, record);
    };
    renderToStaticMarkup(createElement(Probe));
    return lastActionItems.map((item) => item.key);
  };

  assert.ok(
    actionKeysFor({
      id: 1,
      name: 'custom-model',
      source: 'huggingface',
      backend: 'Custom',
      replicas: 1
    }).includes('saveRecipe')
  );
  assert.ok(
    !actionKeysFor({
      id: 2,
      name: 'custom-pd',
      source: 'huggingface',
      backend: 'Custom',
      disaggregation: { mode: 'custom' },
      replicas: 1
    }).includes('saveRecipe')
  );
  assert.ok(
    !actionKeysFor({
      id: 3,
      name: 'ollama-model',
      source: 'ollama_library',
      backend: 'vLLM',
      replicas: 1
    }).includes('saveRecipe')
  );
});
