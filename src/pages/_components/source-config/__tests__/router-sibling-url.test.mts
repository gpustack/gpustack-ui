import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import React, {
  act,
  cloneElement,
  createContext,
  createElement,
  isValidElement,
  useContext,
  useEffect,
  useRef,
  useState
} from 'react';
import type {
  SourceConfig,
  SourceProbeKind,
  SourceProbeStatus,
  SourceScopeConfig
} from '../types';

const empty = () => null;
const childrenOnly = ({ children }: any) => children ?? null;

type MockFormInstance = {
  getFieldValue: (name: string) => any;
  setFieldsValue: (next: Record<string, any>) => void;
  validateFields: () => Promise<Record<string, any>>;
  _subscribe: (fn: () => void) => () => void;
};

const createMockForm = (): MockFormInstance => {
  const values: Record<string, any> = {};
  const listeners = new Set<() => void>();
  return {
    getFieldValue: (name: string) => values[name],
    setFieldsValue: (next: Record<string, any>) => {
      Object.assign(values, next);
      listeners.forEach((fn) => fn());
    },
    validateFields: async () => ({ ...values }),
    _subscribe: (fn: () => void) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
};

const FormInstanceContext = createContext<MockFormInstance | null>(null);

const useMockWatch = (name: string, form: MockFormInstance) => {
  const [, setTick] = useState(0);
  useEffect(() => form._subscribe(() => setTick((n) => n + 1)), [form, name]);
  return form.getFieldValue(name);
};

const MockForm: any = ({ form, children, style }: any) =>
  createElement(
    FormInstanceContext.Provider,
    { value: form },
    createElement('form', { style }, children)
  );

MockForm.useForm = () => {
  const ref = useRef<MockFormInstance>();
  if (!ref.current) {
    ref.current = createMockForm();
  }
  return [ref.current];
};

MockForm.useWatch = useMockWatch;

MockForm.Item = ({ name, children }: any) => {
  const form = useContext(FormInstanceContext);
  const value = form && name ? (useMockWatch(name, form) ?? '') : '';
  if (!isValidElement(children)) {
    return children ?? null;
  }
  return cloneElement(children as React.ReactElement<any>, {
    value,
    onChange: (event: any) => {
      const next =
        typeof event === 'string' ? event : (event?.target?.value ?? '');
      form?.setFieldsValue({ [name]: next });
    }
  });
};

mock.module('@ant-design/icons', {
  namedExports: {
    QuestionCircleOutlined: empty,
    SyncOutlined: empty,
    UndoOutlined: empty
  }
});

mock.module('@gpustack/core-ui', {
  namedExports: {
    AlertBlockInfo: ({ message }: any) =>
      createElement('div', { 'data-alert-block': 'true' }, message),
    CardRadioGroup: ({ value, onChange, options }: any) =>
      createElement(
        'div',
        { 'data-card-radio': value },
        options.map((opt: any) =>
          createElement(
            'button',
            {
              key: opt.value,
              type: 'button',
              'data-mode-option': opt.value,
              onClick: () => onChange(opt.value)
            },
            opt.label
          )
        )
      ),
    CheckboxField: empty,
    FormDrawer: ({ open, children, footer }: any) =>
      open
        ? createElement('div', { 'data-drawer': 'open' }, children, footer)
        : null,
    IconFont: ({ type }: any) => createElement('i', { 'data-icon': type }),
    Input: {
      Input: ({ value, onChange, label, labelExtra }: any) =>
        createElement(
          'div',
          { 'data-input-wrap': label },
          labelExtra,
          createElement('input', {
            'data-source-url-input': 'true',
            value: value ?? '',
            onChange
          })
        )
    },
    InputNumber: empty,
    ModalFooter: empty,
    SegmentLine: ({ value, onChange, options }: any) =>
      createElement(
        'div',
        { 'data-segment-value': value },
        options.map((opt: any) =>
          createElement(
            'button',
            {
              key: opt.value,
              type: 'button',
              'data-tab': opt.value,
              onClick: () => onChange(opt.value)
            },
            opt.label
          )
        )
      ),
    TextAttribute: ({ children }: any) =>
      createElement('span', { 'data-tag': 'true' }, children),
    useSubmitLock: () => ({
      loading: false,
      guard: (fn: any) => fn(),
      run: (fn: any) => fn()
    })
  }
});

mock.module('@gpustack/core-ui/yaml-editor', {
  namedExports: {
    YamlEditor: empty
  }
});

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: (
        { id }: { id: string },
        values?: Record<string, string>
      ) =>
        values
          ? Object.entries(values).reduce(
              (acc, [k, v]) => `${acc}|${k}=${v}`,
              id
            )
          : id
    })
  }
});

mock.module('antd', {
  namedExports: {
    Alert: ({ type, title, message, action }: any) =>
      createElement(
        'div',
        { 'data-alert': type },
        createElement('span', { 'data-alert-text': 'true' }, title ?? message),
        action
      ),
    Button: ({ children, onClick }: any) =>
      createElement('button', { type: 'button', onClick }, children),
    Flex: ({ children }: any) => createElement('div', null, children),
    Form: MockForm,
    Tabs: ({ activeKey, items }: any) =>
      createElement(
        'div',
        { 'data-tabs': activeKey },
        items.map((item: any) =>
          createElement(
            'section',
            {
              key: item.key,
              'data-tab-pane': item.key,
              'data-active': String(item.key === activeKey)
            },
            item.children
          )
        )
      ),
    Tooltip: childrenOnly,
    message: {
      success: () => {},
      info: () => {}
    }
  }
});

mock.module('antd-style', {
  namedExports: {
    createStyles: () => () => ({
      styles: {},
      cx: (...args: any[]) => args.filter(Boolean).join(' ')
    })
  }
});

mock.module(
  new URL('../../../../hooks/use-user-settings.ts', import.meta.url).href,
  {
    defaultExport: () => ({ isDarkTheme: false })
  }
);

const sourceConfigsByKind: Partial<Record<SourceProbeKind, SourceConfig>> = {};

mock.module(new URL('../apis.ts', import.meta.url).href, {
  namedExports: {
    builtinDocumentUrl: (kind: SourceProbeKind) =>
      `/v2/ota-sources/${kind}/builtin`,
    queryOtaSource: async (kind: SourceProbeKind) => {
      const cfg = sourceConfigsByKind[kind];
      if (!cfg) {
        return {
          remote_enabled: true,
          custom: null,
          official: {
            auto_update_hours: 12,
            enabled: true,
            updated_at: null,
            content_hash: null
          }
        };
      }
      return cfg;
    },
    updateOtaSource: async (_kind: SourceProbeKind, data: any) => ({
      ...data,
      official: {
        auto_update_hours: data.official.auto_update_hours,
        enabled: data.remote_enabled && !data.custom,
        updated_at: null,
        content_hash: null
      },
      changed: true
    }),
    reloadOtaSource: async (kind: SourceProbeKind) => ({
      ...(sourceConfigsByKind[kind] || {
        remote_enabled: true,
        custom: null,
        official: {
          auto_update_hours: 12,
          enabled: true,
          updated_at: null,
          content_hash: null
        }
      }),
      changed: false
    })
  }
});

const dom = new JSDOM('<!doctype html><div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});

const { createRoot } = await import('react-dom/client');
const {
  default: SourceConfigDrawer,
  deriveSiblingRouterUrl,
  resolveSlotCustomUrl
} = await import('../drawer.tsx');

const makeOfficialConfig = (): SourceConfig => ({
  remote_enabled: true,
  custom: null,
  official: {
    auto_update_hours: 12,
    enabled: true,
    updated_at: null,
    content_hash: null
  }
});

const makeCustomUrlConfig = (
  url: string,
  remoteEnabled = true
): SourceConfig => ({
  remote_enabled: remoteEnabled,
  custom: {
    source_type: 'url',
    url,
    auto_update_hours: 0,
    updated_at: null,
    content_hash: null
  },
  official: {
    auto_update_hours: 12,
    enabled: false,
    updated_at: null,
    content_hash: null
  }
});

const makeBackendScope = (
  probeStatus: SourceProbeStatus
): SourceScopeConfig => ({
  titleKey: 'backend.source.title',
  probe: async () => probeStatus,
  slots: [
    {
      kind: 'built-in-backend',
      titleKey: 'backend.source.builtin.title',
      iconType: 'icon-version',
      allowFile: false,
      officialDescriptionKey: 'backend.source.builtin.official'
    },
    {
      kind: 'community-backend',
      titleKey: 'backend.source.community.title',
      iconType: 'icon-public',
      allowFile: false,
      officialDescriptionKey: 'backend.source.community.official'
    },
    {
      kind: 'router',
      titleKey: 'backend.source.router.title',
      iconType: 'icon-alt-route',
      allowFile: false,
      emptyHintKey: 'backend.source.router.empty.hint',
      officialDescriptionKey: 'backend.source.router.official'
    }
  ]
});

const flush = async () => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
};

test('deriveSiblingRouterUrl derives {dir}/router.py.json only for valid HTTP(S) .../runner.py.json URLs', () => {
  assert.equal(
    deriveSiblingRouterUrl('https://mirror.example.com/ota/runner.py.json'),
    'https://mirror.example.com/ota/router.py.json'
  );
  assert.equal(
    deriveSiblingRouterUrl('http://10.0.0.2:8080/runner.py.json'),
    'http://10.0.0.2:8080/router.py.json'
  );
  assert.equal(
    deriveSiblingRouterUrl(
      '  https://mirror.example.com/ota/v2/runner.py.json?token=abc#frag  '
    ),
    'https://mirror.example.com/ota/v2/router.py.json'
  );
  assert.equal(
    deriveSiblingRouterUrl('https://mirror.example.com/ota/myrunner.py.json'),
    null
  );
  assert.equal(
    deriveSiblingRouterUrl('https://mirror.example.com/ota/custom.json'),
    null
  );
  assert.equal(
    deriveSiblingRouterUrl(
      'https://user:pass@mirror.example.com/runner.py.json'
    ),
    null
  );
  assert.equal(
    deriveSiblingRouterUrl('ftp://mirror.example.com/runner.py.json'),
    null
  );
  assert.equal(deriveSiblingRouterUrl('not-a-url'), null);
  assert.equal(deriveSiblingRouterUrl(''), null);
  assert.equal(deriveSiblingRouterUrl(null), null);
});

test('resolveSlotCustomUrl prefers live SourceConfig and respects remote_enabled', () => {
  assert.equal(
    resolveSlotCustomUrl(
      makeCustomUrlConfig(
        'https://mirror.example.com/ota/runner.py.json',
        true
      ),
      undefined
    ),
    'https://mirror.example.com/ota/runner.py.json'
  );
  // Parked custom URL while in Embedded mode should not trigger suggestion
  assert.equal(
    resolveSlotCustomUrl(
      makeCustomUrlConfig(
        'https://mirror.example.com/ota/runner.py.json',
        false
      ),
      {
        remote_enabled: true,
        official_masked: true,
        source_type: 'url',
        url: 'https://mirror.example.com/ota/runner.py.json',
        auto_update_hours: 0,
        filename: 'runner.py.json'
      }
    ),
    null
  );
  // Falls back to probe entry before SourceConfig is reported
  assert.equal(
    resolveSlotCustomUrl(undefined, {
      remote_enabled: true,
      official_masked: true,
      source_type: 'url',
      url: 'https://mirror.example.com/ota/runner.py.json',
      auto_update_hours: 0,
      filename: 'runner.py.json'
    }),
    'https://mirror.example.com/ota/runner.py.json'
  );
});

test('router tab shows sibling hint and fills {dir}/router.py.json on click when built-in-backend uses custom runner.py.json', async (t) => {
  sourceConfigsByKind['built-in-backend'] = makeCustomUrlConfig(
    'https://ota.corp.internal/pre/runner.py.json?v=1'
  );
  sourceConfigsByKind['community-backend'] = makeOfficialConfig();
  sourceConfigsByKind['router'] = makeOfficialConfig();

  const scope = makeBackendScope({
    ota_server_url: 'https://ota.gpustack.ai/latest',
    refreshing_on_this_server: true,
    kinds: {
      'built-in-backend': {
        remote_enabled: true,
        official_masked: true,
        source_type: 'url',
        url: 'https://ota.corp.internal/pre/runner.py.json?v=1',
        auto_update_hours: 0,
        filename: 'runner.py.json'
      },
      router: {
        remote_enabled: true,
        official_masked: false,
        source_type: 'official',
        url: null,
        auto_update_hours: 12,
        filename: 'router.py.json'
      }
    }
  });

  const container = document.getElementById('root')!;
  const root = createRoot(container);
  t.after(async () => {
    await act(async () => root.unmount());
  });

  await act(async () => {
    root.render(
      createElement(SourceConfigDrawer, {
        open: true,
        onCancel: () => {},
        config: scope
      })
    );
  });
  await flush();

  // Switch to the router tab
  await act(async () => {
    container.querySelector<HTMLButtonElement>('[data-tab="router"]')!.click();
  });

  const routerPane = container.querySelector('[data-tab-pane="router"]')!;
  const alertText = routerPane.querySelector(
    '[data-alert="info"] [data-alert-text]'
  );
  assert.ok(alertText, 'expected sibling hint alert on router tab');
  assert.equal(
    alertText.textContent,
    'backend.source.router.siblingHint|url=https://ota.corp.internal/pre/router.py.json'
  );

  // Router URL initially holds official address
  const routerInput = routerPane.querySelector<HTMLInputElement>(
    '[data-source-url-input]'
  )!;
  assert.equal(
    routerInput.value,
    'https://ota.gpustack.ai/latest/router.py.json'
  );

  // Click Fill
  const fillBtn = routerPane.querySelector<HTMLButtonElement>(
    '[data-alert="info"] button'
  )!;
  assert.equal(fillBtn.textContent, 'backend.source.router.siblingHint.fill');
  await act(async () => {
    fillBtn.click();
  });

  // URL input is now populated with the derived sibling router.py.json and hint disappears
  assert.equal(
    routerInput.value,
    'https://ota.corp.internal/pre/router.py.json'
  );
  assert.equal(
    routerPane.querySelector('[data-alert="info"]'),
    null,
    'expected sibling hint to hide once router has a custom URL'
  );
});

test('router tab does NOT show sibling hint when built-in-backend uses official source', async (t) => {
  sourceConfigsByKind['built-in-backend'] = makeOfficialConfig();
  sourceConfigsByKind['community-backend'] = makeOfficialConfig();
  sourceConfigsByKind['router'] = makeOfficialConfig();

  const scope = makeBackendScope({
    ota_server_url: 'https://ota.gpustack.ai/latest',
    refreshing_on_this_server: true,
    kinds: {
      'built-in-backend': {
        remote_enabled: true,
        official_masked: false,
        source_type: 'official',
        url: null,
        auto_update_hours: 12,
        filename: 'runner.py.json'
      },
      router: {
        remote_enabled: true,
        official_masked: false,
        source_type: 'official',
        url: null,
        auto_update_hours: 12,
        filename: 'router.py.json'
      }
    }
  });

  const container = document.getElementById('root')!;
  const root = createRoot(container);
  t.after(async () => {
    await act(async () => root.unmount());
  });

  await act(async () => {
    root.render(
      createElement(SourceConfigDrawer, {
        open: true,
        onCancel: () => {},
        config: scope
      })
    );
  });
  await flush();

  const routerPane = container.querySelector('[data-tab-pane="router"]')!;
  assert.equal(routerPane.querySelector('[data-alert="info"]'), null);
});

test('router tab does NOT show sibling hint when router already has a custom URL', async (t) => {
  sourceConfigsByKind['built-in-backend'] = makeCustomUrlConfig(
    'https://ota.corp.internal/pre/runner.py.json'
  );
  sourceConfigsByKind['community-backend'] = makeOfficialConfig();
  sourceConfigsByKind['router'] = makeCustomUrlConfig(
    'https://custom.router.example.com/my-router.json'
  );

  const scope = makeBackendScope({
    ota_server_url: 'https://ota.gpustack.ai/latest',
    refreshing_on_this_server: true,
    kinds: {
      'built-in-backend': {
        remote_enabled: true,
        official_masked: true,
        source_type: 'url',
        url: 'https://ota.corp.internal/pre/runner.py.json',
        auto_update_hours: 0,
        filename: 'runner.py.json'
      },
      router: {
        remote_enabled: true,
        official_masked: true,
        source_type: 'url',
        url: 'https://custom.router.example.com/my-router.json',
        auto_update_hours: 0,
        filename: 'router.py.json'
      }
    }
  });

  const container = document.getElementById('root')!;
  const root = createRoot(container);
  t.after(async () => {
    await act(async () => root.unmount());
  });

  await act(async () => {
    root.render(
      createElement(SourceConfigDrawer, {
        open: true,
        onCancel: () => {},
        config: scope
      })
    );
  });
  await flush();

  const routerPane = container.querySelector('[data-tab-pane="router"]')!;
  assert.equal(routerPane.querySelector('[data-alert="info"]'), null);
});

test('router tab renders cleanly when older self-hosted OTA omits router from /source-probe', async (t) => {
  sourceConfigsByKind['built-in-backend'] = makeCustomUrlConfig(
    'https://legacy-ota.internal/runner.py.json'
  );
  sourceConfigsByKind['community-backend'] = makeOfficialConfig();
  sourceConfigsByKind['router'] = makeOfficialConfig();

  // Older OTA server has no `router` entry in `kinds` at all
  const scope = makeBackendScope({
    ota_server_url: 'https://legacy-ota.internal',
    refreshing_on_this_server: true,
    kinds: {
      'built-in-backend': {
        remote_enabled: true,
        official_masked: true,
        source_type: 'url',
        url: 'https://legacy-ota.internal/runner.py.json',
        auto_update_hours: 0,
        filename: 'runner.py.json'
      }
    }
  });

  const container = document.getElementById('root')!;
  const root = createRoot(container);
  t.after(async () => {
    await act(async () => root.unmount());
  });

  await act(async () => {
    root.render(
      createElement(SourceConfigDrawer, {
        open: true,
        onCancel: () => {},
        config: scope
      })
    );
  });
  await flush();

  const routerPane = container.querySelector('[data-tab-pane="router"]')!;
  const routerInput = routerPane.querySelector<HTMLInputElement>(
    '[data-source-url-input]'
  )!;
  assert.equal(routerInput.value, '');
  // Sibling hint is still available to fill https://legacy-ota.internal/router.py.json
  const alertText = routerPane.querySelector(
    '[data-alert="info"] [data-alert-text]'
  );
  assert.equal(
    alertText?.textContent,
    'backend.source.router.siblingHint|url=https://legacy-ota.internal/router.py.json'
  );
});

test('single-slot drawers (catalog, cache-provider) never render the router sibling hint', async (t) => {
  sourceConfigsByKind['catalog'] = makeOfficialConfig();

  const catalogScope: SourceScopeConfig = {
    titleKey: 'models.catalog.source.title',
    probe: async () => ({
      ota_server_url: 'https://ota.gpustack.ai/latest',
      refreshing_on_this_server: true,
      kinds: {
        'built-in-backend': {
          remote_enabled: true,
          official_masked: true,
          source_type: 'url',
          url: 'https://ota.corp.internal/pre/runner.py.json',
          auto_update_hours: 0,
          filename: 'runner.py.json'
        },
        catalog: {
          remote_enabled: true,
          official_masked: false,
          source_type: 'official',
          url: null,
          auto_update_hours: 12,
          filename: 'model-catalog.yaml'
        }
      }
    }),
    slots: [
      {
        kind: 'catalog',
        allowFile: true,
        officialDescriptionKey: 'models.catalog.source.official'
      }
    ]
  };

  const container = document.getElementById('root')!;
  const root = createRoot(container);
  t.after(async () => {
    await act(async () => root.unmount());
  });

  await act(async () => {
    root.render(
      createElement(SourceConfigDrawer, {
        open: true,
        onCancel: () => {},
        config: catalogScope
      })
    );
  });
  await flush();

  assert.equal(container.querySelector('[data-alert="info"]'), null);
});
