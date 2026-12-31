import { atom } from 'jotai';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';
import { act, createElement, Fragment, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';

let replicaCss = '';
let lastActionKeys: string[] = [];
let lastActionLabels: Record<string, string> = {};
const passChildren = ({ children }: any) =>
  createElement(Fragment, null, children);
mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: passChildren,
    DropdownButtons: ({ items }: any) => {
      lastActionKeys = (items ?? []).map((item: any) => item.key);
      lastActionLabels = Object.fromEntries(
        (items ?? []).map((item: any) => [item.key, item.label])
      );
      return createElement('div', { 'data-actions': lastActionKeys.join(',') });
    },
    GrafanaIcon: passChildren,
    IconFont: passChildren,
    icons: {},
    StatusDot: ({ statusValue }: any) =>
      createElement('span', null, statusValue.text)
  }
});
const intl = { formatMessage: ({ id }: any) => id };
const pluginColumns: never[] = [];
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => intl,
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
    namedExports: { usePluginListColumns: () => pluginColumns }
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
    isModelServable: (record: any) =>
      record?.state
        ? record.state === 'running'
        : (record?.ready_replicas ?? 0) > 0,
    isPDModel: (record: any) => !!record.roles?.length,
    isRestartInFlight: () => false,
    modelCategoriesMap: { llm: 'llm' },
    modelReplicaCounts: (record: any) => ({
      ready: record.ready_replicas ?? 1,
      total: record.replicas
    }),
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
const { GPUStackPluginManager } =
  await import('../../../../plugins/manager.ts');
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
  return columns.find((column) => column.dataIndex === 'name')!.render!(
    record.name,
    record
  );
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

afterEach(() => {
  GPUStackPluginManager.register('enterprise', {});
});

const renderActionKeys = (record: any, targetList: any[]) => {
  lastActionKeys = [];
  const OperationCell = () => {
    const columns = useModelsColumns({
      handleSelect() {},
      clusterList: [],
      sortOrder: [],
      targetList,
      async onUpdateRoles() {}
    });
    return (
      columns.find((column) => column.key === 'operation')!.render as any
    )(null, record);
  };
  renderToStaticMarkup(createElement(OperationCell));
  return lastActionKeys;
};

test('wakeable 0-replica deployments show Open in Playground while keeping Benchmark hidden', () => {
  const idleModel = {
    id: 5,
    name: 'demo-idle-to-zero',
    state: 'pending',
    replicas: 0,
    ready_replicas: 0,
    categories: ['llm'],
    wakeable: true
  };
  const stoppedModel = {
    id: 6,
    name: 'demo-stopped',
    state: 'pending',
    replicas: 0,
    ready_replicas: 0,
    categories: ['llm'],
    wakeable: false
  };
  const activeTargets = [
    {
      model_id: 5,
      route_id: 5,
      route_name: 'demo-idle-to-zero',
      state: 'active'
    },
    { model_id: 6, route_id: 6, route_name: 'demo-stopped', state: 'active' }
  ];

  // Without a plugin (open-source behavior), non-servable deployments hide both.
  const ossKeys = renderActionKeys(idleModel, activeTargets);
  assert.equal(ossKeys.includes('chat'), false);
  assert.equal(ossKeys.includes('benchmark'), false);

  // With plugin wake check, wakeable deployment shows chat only (never benchmark).
  GPUStackPluginManager.register('enterprise', {
    llmodels: {
      canOpenInPlayground: (record: any) => record.wakeable === true
    }
  });
  const wakeableKeys = renderActionKeys(idleModel, activeTargets);
  assert.equal(wakeableKeys.includes('chat'), true);
  assert.equal(wakeableKeys.includes('benchmark'), false);

  // Without an active route target, chat stays hidden.
  const noTargetKeys = renderActionKeys(idleModel, []);
  assert.equal(noTargetKeys.includes('chat'), false);

  // Non-wakeable 0-replica deployment hides both chat and benchmark.
  const stoppedKeys = renderActionKeys(stoppedModel, activeTargets);
  assert.equal(stoppedKeys.includes('chat'), false);
  assert.equal(stoppedKeys.includes('benchmark'), false);
});

test('the menu of a row pauses a schedule that runs nothing, and stops the rest', () => {
  const scheduled = {
    id: 7,
    name: 'scheduled',
    replicas: 0,
    ready_replicas: 0,
    scaling_schedule: { enabled: true, rules: [] }
  };
  assert.ok(renderActionKeys(scheduled, []).includes('stop'));
  assert.equal(lastActionLabels.stop, 'models.scaling.pause');

  renderActionKeys({ ...scheduled, replicas: 1, ready_replicas: 1 }, []);
  assert.equal(lastActionLabels.stop, 'common.button.stop');
  renderActionKeys({ ...scheduled, ready_replicas: 1 }, []);
  assert.equal(lastActionLabels.stop, 'common.button.stop');

  renderActionKeys(
    { ...scheduled, scaling_schedule: { enabled: true, paused: true } },
    []
  );
  assert.equal(lastActionLabels.start, 'models.scaling.resume');
  assert.equal(lastActionLabels.stop, undefined);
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
  assert.equal(compact.minWidth, 186);
  assert.equal(compact.span, 3);

  const pd = captureReplicas(true);
  assert.equal(pd.minWidth, 280);
  assert.equal(pd.span, 4);
});

test('a plugin subscription updates the menu without any row or host change', () => {
  const action = { key: 'move', labelId: 'move', onClick() {} };
  const row = { id: 10, replicas: 1 };
  GPUStackPluginManager.register('enterprise', {
    llmodels: { rowActions: [action] }
  });
  assert.ok(renderActionKeys(row, []).includes('move'));

  let toggle!: (allowed: boolean) => void;
  GPUStackPluginManager.register('enterprise', {
    llmodels: {
      rowActions: [action],
      useRowActions() {
        const [allowed, setAllowed] = useState(false);
        toggle = setAllowed;
        return allowed ? [action] : [];
      }
    }
  });
  const props = {
    handleSelect() {},
    clusterList: [],
    sortOrder: [],
    targetList: [],
    async onUpdateRoles() {}
  };
  const Menu = () => {
    const columns = useModelsColumns(props);
    const operation = columns.find(({ key }) => key === 'operation')!;
    return (operation.render as any)(null, row);
  };
  const root = createRoot(dom.window.document.createElement('div'));
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  try {
    act(() => root.render(createElement(Menu)));
    assert.ok(!lastActionKeys.includes('move'));
    act(() => toggle(true));
    assert.ok(lastActionKeys.includes('move'));
    act(() => toggle(false));
    assert.ok(!lastActionKeys.includes('move'));
  } finally {
    act(() => root.unmount());
    delete (globalThis as any).IS_REACT_ACT_ENVIRONMENT;
  }
});
