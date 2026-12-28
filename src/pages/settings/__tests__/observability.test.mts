import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, Fragment, createElement as h } from 'react';
import type { FormProps, Setting } from '../config/types.ts';

const { GPUStackPluginManager } = await import('../../../plugins/manager.ts');
const { supportedSettings } = await import('../config/draft.ts');
const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

let allowed = true;
let failure: unknown;
let requests = 0;
const request = async () => {
  requests++;
  if (failure) throw failure;
  return { items: [{ key: 'log_query', fields: ['enabled', 'url'] }] };
};
GPUStackPluginManager.register('enterprise', {
  canInitializeConsole: (context) => allowed && context.request === request,
  settings: {
    sections: [
      { key: 'license', labelId: 'license.tab', component: () => 'renewal' }
    ]
  }
});
mock.module('@umijs/max', { namedExports: { request } });
mock.module('react-router-dom', {
  namedExports: {
    useLocation: () => ({ search: '?active_tab=license' }),
    useNavigate: () => () => {}
  }
});
mock.module(new URL('../priority-classes/index.tsx', import.meta.url).href, {
  defaultExport: () => null
});
mock.module(new URL('../general/index.tsx', import.meta.url).href, {
  defaultExport: () => null
});
mock.module(new URL('../components/editor.tsx', import.meta.url).href, {
  defaultExport: () => null
});
const wrap = ({ children }: any) => h(Fragment, null, children);
const input = ({ 'aria-label': label }: any) =>
  h('input', { 'aria-label': label });
mock.module('@gpustack/core-ui', {
  namedExports: {
    IconFont: () => null,
    ThemeTag: wrap,
    useIntl: () => ({ formatMessage: ({ id }: any) => id }),
    useAppUtils: () => ({ getRuleMessage: () => 'required' }),
    Input: { Input: input },
    BaseSelect: () => null
  }
});
mock.module('antd-style', {
  namedExports: { createStyles: () => () => ({ styles: {}, cx: () => '' }) }
});
mock.module('antd', {
  namedExports: {
    Alert: ({ title }: any) => title,
    Button: wrap,
    Flex: wrap,
    Input: Object.assign(input, { Password: input, TextArea: input }),
    Spin: () => null,
    Switch: ({ checked, onChange, 'aria-label': label }: any) =>
      h('button', { 'aria-label': label, onClick: () => onChange(!checked) }),
    Tabs: ({ items, activeKey, renderTabBar }: any) =>
      h(
        Fragment,
        null,
        renderTabBar({}),
        items.find((i: any) => i.key === activeKey)?.children
      ),
    Typography: { Text: wrap }
  }
});

const { createRoot } = await import('react-dom/client');
const { default: Settings } = await import('../index.tsx');
const { default: Observability } = await import('../observability/index.tsx');
const service = await import('../services/system-settings.ts');
const container = document.getElementById('root')!;

test('restricted consoles skip the catalog and keep the License deep link and priority classes', async () => {
  for (const [canLoad, error, showError] of [
    [false, undefined, false],
    [true, undefined, false],
    [true, { response: { status: 404 } }, false],
    [
      true,
      { response: { status: 403, data: { error: { type: 'license_error' } } } },
      false
    ],
    [true, { response: { status: 403 } }, true],
    [
      true,
      { response: { status: 503, data: { error: { type: 'license_error' } } } },
      true
    ],
    [true, new Error('network'), true]
  ] as const) {
    allowed = canLoad;
    failure = error;
    requests = 0;
    const root = createRoot(container);
    await act(async () => root.render(h(Settings)));
    const text = container.textContent!;
    assert.equal(requests, canLoad ? 1 : 0);
    assert.match(text, /renewal/);
    assert.match(text, /menu.settings.priorityClasses/);
    assert.equal(text.includes('settings.observability'), canLoad && !error);
    assert.equal(text.includes('settings.catalogFailed'), showError);
    await act(async () => root.unmount());
  }
});

test('only the specific key error on 503 triggers key recovery guidance', () => {
  const data = { details: { code: 'settings_key_unavailable' } };
  assert.equal(
    service.isSettingKeyUnavailable({ response: { status: 503, data } }),
    true
  );
  assert.equal(
    service.isSettingKeyUnavailable({ response: { status: 409, data } }),
    false
  );
  assert.equal(
    service.isSettingKeyUnavailable({ response: { status: 503 } }),
    false
  );
});

const base: Setting = {
  key: 'log_query',
  value: { enabled: true, url: 'https://loki.example' },
  revision: 1,
  secrets_set: [],
  source: 'settings',
  editable: true
};

test('Loki Authorization is opt-in, supports clearing a saved credential and requires catalog support', async () => {
  const root = createRoot(container);
  const props: FormProps = {
    base,
    fields: [],
    disabled: false,
    draft: base.value,
    errors: {},
    change: (name, value) => {
      props.draft = { ...props.draft, [name]: value };
      root.render(h(Observability, props));
    }
  };
  const toggle = () =>
    container.querySelector<HTMLButtonElement>(
      '[aria-label="settings.useAuth"]'
    );
  const password = () =>
    container.querySelector('input[aria-label="settings.authorization"]');
  for (const fields of [
    ['enabled', 'url'],
    ['enabled', 'url', 'authorization']
  ]) {
    props.fields = supportedSettings([
      { key: base.key, fields, supports_test: true }
    ])[0].fields;
    await act(async () => root.render(h(Observability, props)));
    assert.equal(!!toggle(), fields.includes('authorization'));
    assert.doesNotMatch(
      container.textContent!,
      /experimental|externalWarning|setup_required/
    );
    assert.equal(password(), null);
  }
  await act(async () => toggle()!.click());
  assert.ok(password());
  await act(async () => toggle()!.click());
  assert.equal(props.draft.authorization, undefined);
  props.base = { ...base, secrets_set: ['authorization'] };
  await act(async () => root.render(h(Observability, props)));
  assert.match(container.textContent!, /settings.configured/);
  await act(async () => toggle()!.click());
  assert.equal(props.draft.authorization, null);
  assert.match(container.textContent!, /settings.willClear/);
  await act(async () => root.unmount());
});

test('only exports show the missing deployment switch before activation', async () => {
  const root = createRoot(container);
  for (const key of ['trace_export', 'log_export'] as const) {
    const render = async (overrides: Partial<Setting>) => {
      const setting = { ...base, key, value: { enabled: false }, ...overrides };
      await act(async () =>
        root.render(
          h(Observability, {
            base: setting,
            fields: ['enabled', 'endpoint'],
            draft: setting.value,
            errors: {},
            disabled: !setting.editable,
            change: () => {}
          })
        )
      );
      return container.textContent!;
    };
    const text = await render({ managed_export_enabled: false });
    assert.ok(text.includes('settings.' + key + '.description'));
    assert.ok(text.includes('settings.' + key + '.setup_required'));
    for (const options of [
      {},
      { managed_export_enabled: true },
      { managed_export_enabled: false, hint: 'setup_required' }
    ] as const) {
      assert.doesNotMatch(await render(options), /setup_required/);
    }
    const direct = await render({
      source: 'deployment',
      editable: false,
      managed_export_enabled: false,
      value: { enabled: true, endpoint: 'collector:4317' }
    });
    assert.doesNotMatch(direct, /setup_required|trace_export.description/);
    assert.equal(
      direct.includes('settings.trace_export.direct'),
      key === 'trace_export'
    );
  }
  await act(async () => root.unmount());
});
