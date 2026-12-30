import { atom } from 'jotai';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, forwardRef, Fragment, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';

const empty = () => null;
const ScrollSpyTabs = forwardRef(({ children }: any, _ref) => children);

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: ({ children }: any) => h(Fragment, null, children),
    CollapsePanel: ({ items }: any) =>
      items.map(({ key, children }: any) => h(Fragment, { key }, children)),
    IconFont: empty,
    Input: {
      Input: ({ value }: any) => h('span', null, String(value ?? '')),
      Number: ({ value }: any) => h('span', null, String(value ?? '')),
      TextArea: ({ value }: any) => h('span', null, String(value ?? ''))
    },
    ScrollSpyTabs,
    Select: ({ value, label }: any) =>
      h('input', {
        'aria-label': label,
        value: String(value ?? ''),
        readOnly: true
      }),
    useAppUtils: () => ({ getRuleMessage: (_: string, id: string) => id }),
    useWrapperContext: () => ({
      getScrollElementScrollableHeight: () => 0
    })
  }
});
mock.module('@/atoms/system', {
  namedExports: {
    schedulerValidationAtom: atom<any>(null),
    effectiveSchedulerValidation: (value: any) => value ?? 'warn'
  }
});
mock.module('@/config', {
  namedExports: {
    PageAction: { CREATE: 'create', EDIT: 'edit', COPY: 'copy' },
    modelNameReg: /.+/,
    StatusMaps: {
      success: 'success',
      error: 'error',
      warning: 'warning',
      transitioning: 'transitioning',
      inactive: 'inactive'
    }
  }
});
mock.module('@/config/settings', {
  namedExports: { OPENAI_COMPATIBLE: 'v1' }
});
mock.module('@/pages/cluster-management/config', {
  namedExports: {
    ClusterStatusLabelMap: {},
    ClusterStatusValueMap: { Ready: 'ready' },
    ProviderValueMap: { Docker: 'Docker' }
  }
});
let unmountedSchedule:
  | { setEnabled: (enabled: boolean) => boolean }
  | undefined;
mock.module('@/components/plugin-extra-fields', {
  defaultExport: ({ name, context }: any) => {
    if (name === 'DeploymentReplicaSection') {
      unmountedSchedule = context.schedule;
    }
    return null;
  }
});

const mockRel = (path: string, exportsObj: object) =>
  mock.module(new URL(path, import.meta.url).href, exportsObj);

mockRel('../../hooks/use-form-initial-values.ts', {
  namedExports: {
    useGenerateGPUOptions: () => ({
      getGPUOptionList: mock.fn(async () => []),
      gpuOptions: [],
      vendorsByCluster: {},
      workerLabelOptions: [],
      gpuLabelOptions: []
    })
  }
});
mockRel('../../hooks/use-query-backends.ts', {
  defaultExport: () => ({
    backendOptions: [],
    flatBackendOptions: [],
    getBackendOptions: mock.fn(async () => [])
  })
});
mockRel('../../services/use-query-cache-services.ts', {
  namedExports: { knownCacheService: () => true }
});
mockRel('../../services/use-query-context-length.ts', {
  namedExports: {
    useQueryContextLength: () => ({
      modelContextData: {},
      fetchContextLength: empty
    })
  }
});

for (const file of [
  '../advance-config.tsx',
  '../backend.tsx',
  '../custom-backend.tsx',
  '../local-path-source.tsx',
  '../online-source.tsx',
  '../pd-deployment-preview.tsx',
  '../pd-disaggregation.tsx',
  '../performance.tsx',
  '../recipe-config-field.tsx',
  '../roles/index.tsx',
  '../schedule-type.tsx',
  '../scheduled-scaling.tsx',
  '../../components/recipe/recipe-entry.tsx'
]) {
  mockRel(file, { defaultExport: empty });
}
mockRel('../../style/cluster-option.module.less', { defaultExport: {} });

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  Element: { configurable: true, value: dom.window.Element },
  SVGElement: { configurable: true, value: dom.window.SVGElement },
  Node: { configurable: true, value: dom.window.Node },
  MutationObserver: { configurable: true, value: dom.window.MutationObserver },
  ShadowRoot: { configurable: true, value: dom.window.ShadowRoot },
  getComputedStyle: { configurable: true, value: dom.window.getComputedStyle },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
dom.window.matchMedia = (media) => ({
  matches: false,
  media,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false
});
Object.defineProperty(globalThis, 'matchMedia', {
  configurable: true,
  value: dom.window.matchMedia
});
after(() => dom.window.close());

const { default: DataForm } = await import('../index.tsx');

const clusterOptions = [
  {
    label: 'cluster-1',
    value: 1,
    provider: 'Docker',
    state: 'ready',
    is_default: true,
    workers: 1,
    ready_workers: 1,
    gpus: 1
  }
];

test('re-evaluates when a cluster is seeded automatically and a model is already set', async () => {
  const onValuesChange = mock.fn();
  const root = createRoot(document.getElementById('root')!);
  try {
    // Initially mounted with no clusters yet, while the model is already specified.
    await act(async () => {
      root.render(
        h(DataForm, {
          open: true,
          action: 'create',
          isGGUF: false,
          formKey: 'deployment',
          source: 'local_path',
          initialValues: {
            source: 'local_path',
            local_path: '/models/qwen-7b',
            replicas: 1
          } as any,
          clusterList: [],
          onValuesChange,
          onOk: empty
        })
      );
    });
    assert.equal(onValuesChange.mock.callCount(), 0);

    // Once clusters arrive, BasicForm auto-seeds cluster 1 and must trigger evaluation.
    await act(async () => {
      root.render(
        h(DataForm, {
          open: true,
          action: 'create',
          isGGUF: false,
          formKey: 'deployment',
          source: 'local_path',
          initialValues: {
            source: 'local_path',
            local_path: '/models/qwen-7b',
            replicas: 1
          } as any,
          clusterList: clusterOptions,
          onValuesChange,
          onOk: empty
        })
      );
    });
    assert.equal(onValuesChange.mock.callCount(), 1);
    assert.equal(onValuesChange.mock.calls[0].arguments[1].cluster_id, 1);
    assert.equal(
      onValuesChange.mock.calls[0].arguments[1].local_path,
      '/models/qwen-7b'
    );
  } finally {
    await act(async () => root.unmount());
  }
});

test('does not trigger evaluation on cluster seed when no model is selected yet', async () => {
  const onValuesChange = mock.fn();
  const root = createRoot(document.getElementById('root')!);
  try {
    await act(async () => {
      root.render(
        h(DataForm, {
          open: true,
          action: 'create',
          isGGUF: false,
          formKey: 'deployment',
          source: 'huggingface',
          initialValues: {
            source: 'huggingface',
            replicas: 1
          } as any,
          clusterList: clusterOptions,
          onValuesChange,
          onOk: empty
        })
      );
    });
    assert.equal(onValuesChange.mock.callCount(), 0);
  } finally {
    await act(async () => root.unmount());
  }
});

test('the unmounted schedule setter reports the actual form state', async () => {
  const root = createRoot(document.getElementById('root')!);
  try {
    for (const enabled of [false, true]) {
      unmountedSchedule = undefined;
      await act(async () => {
        root.render(
          h(DataForm, {
            key: String(enabled),
            open: true,
            action: 'edit',
            isGGUF: false,
            formKey: 'deployment',
            source: 'local_path',
            initialValues: {
              source: 'local_path',
              scaling_schedule: { enabled, baseline_replicas: 1, rules: [] }
            } as any,
            clusterList: clusterOptions,
            onValuesChange: empty,
            onOk: empty
          })
        );
      });
      assert.ok(unmountedSchedule);
      assert.equal(unmountedSchedule.setEnabled(!enabled), enabled);
    }
  } finally {
    await act(async () => root.unmount());
  }
});
