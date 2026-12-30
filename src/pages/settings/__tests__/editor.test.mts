import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, Fragment, createElement as h } from 'react';
import type {
  Capability,
  GroupKey,
  Setting,
  SettingUpdate
} from '../config/types.ts';
const { groupFields } = await import('../config/index.ts');

const dom = new JSDOM('<div id="root"></div>', {
  url: 'https://console.example'
});
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  requestAnimationFrame: {
    configurable: true,
    value: (fn: () => void) => fn()
  },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
dom.window.HTMLElement.prototype.scrollTo = () => {};
dom.window.HTMLElement.prototype.scrollIntoView = () => {};
after(() => dom.window.close());

const calls: { path: string; method: string; data?: SettingUpdate }[] = [];
let conflict: boolean | GroupKey = false;
let admin = true;
const archivePath = '/artifact-storage/capacity';
const archiveWrites: number[] = [];
let archiveFailure: number | undefined;
let archiveReads = 0;
let readResult: Setting | undefined;
let search = '';
const overrides = new Map<GroupKey, Setting | Promise<Setting>>();
let readFailure: unknown;
let externalUrl: string | undefined;
let systemConfig: Record<string, unknown> = {};
mock.module(new URL('../../../atoms/system.ts', import.meta.url).href, {
  namedExports: { systemConfigAtom: {} }
});
mock.module('jotai', {
  namedExports: {
    useAtomValue: () => ({ server_external_url: externalUrl }),
    useSetAtom:
      () => (update: (current: typeof systemConfig) => typeof systemConfig) => {
        systemConfig = update(systemConfig);
      }
  }
});
let savedHint: Setting['hint'];
let testOK = true;
let failure: unknown;
let catalog: Capability[] | undefined;
let blocked:
  | ((tx: { retry: () => void; location: { pathname: string } }) => void)
  | undefined;
let confirm: (() => void) | undefined;
let confirmContent: unknown;
const saved: Setting = {
  key: 'trace_export',
  revision: 2,
  source: 'settings',
  editable: true,
  value: { enabled: true, tls: true, endpoint: 'collector:4317' },
  secrets_set: ['authorization']
};
mock.module('@umijs/max', {
  namedExports: {
    useAccess: () => ({ canSeeAdmin: admin }),
    useIntl: () => ({ formatMessage: ({ id }: any) => id }),
    history: {
      block: (fn: typeof blocked) => {
        blocked = fn;
        return () => {
          blocked = undefined;
        };
      }
    },
    request: async (path: string, { method, data, skipErrorHandler }: any) => {
      assert.equal(skipErrorHandler, true);
      if (path === archivePath) {
        if (method === 'GET') archiveReads++;
        else {
          assert.equal(method, 'PUT');
          archiveWrites.push(data.max_bytes);
        }
        if (archiveFailure) throw { response: { status: archiveFailure } };
        const limit = data?.max_bytes ?? 0;
        return {
          max_bytes: limit,
          unlimited: !limit,
          used_bytes: 1024,
          remaining_bytes: limit ? limit - 1024 : null,
          state: limit ? 'normal' : 'unlimited',
          warning_threshold_percent: 80
        };
      }
      calls.push({ path, method, data });
      if (path === '/system/settings') {
        if (catalog) return { items: catalog };
        throw { response: { status: 404 } };
      }
      if (method === 'GET' && readFailure) throw readFailure;
      const override = overrides.get(path.split('/').at(-1) as GroupKey);
      if (method === 'GET' && override) return override;
      if (method === 'GET' && readResult) return readResult;
      if (method !== 'GET' && failure) throw failure;
      if (method === 'POST')
        return { ok: testOK, message: 'Server result. Trace ID abc123' };
      if (method === 'PATCH') {
        if (conflict === true || (conflict && path.endsWith('/' + conflict)))
          throw { response: { status: 409, data: { message: 'unsafe' } } };
        return {
          ...saved,
          key: path.split('/').at(-1),
          value: path.endsWith('/authentication')
            ? data.changes
            : path.endsWith('/log_export')
              ? { enabled: true, endpoint: 'https://logs.example/v1/logs' }
              : { ...saved.value, ...data.changes },
          revision: data.expected_revision + 1,
          hint: savedHint,
          secrets_set: []
        };
      }
      if (path.endsWith('/log_export'))
        return {
          ...saved,
          key: 'log_export',
          revision: 5,
          value: { enabled: true, endpoint: 'https://logs.example/v1/logs' }
        };
      if (path.endsWith('/log_query'))
        return {
          ...saved,
          key: 'log_query',
          source: 'deployment',
          value: { enabled: true, url: 'https://loki.example' },
          secrets_set: []
        };
      if (path.endsWith('/authentication'))
        return {
          ...saved,
          key: 'authentication',
          value: {
            enabled: true,
            provider: 'oidc',
            oidc_issuer: 'https://issuer.example',
            oidc_client_id: 'console',
            oidc_redirect_uri: 'https://console.example/auth/oidc/callback'
          },
          secrets_set: ['oidc_client_secret']
        };
      return saved;
    }
  }
});
const wrap = ({ children }: any) => h(Fragment, null, children);
const button = ({ onClick, children, disabled, 'aria-label': label }: any) =>
  h('button', { disabled, onClick, 'aria-label': label }, children);
const input = ({ id, value, onChange, disabled, 'aria-label': label }: any) =>
  h('input', { id, value, onChange, disabled, 'aria-label': label });
mock.module('ahooks', { namedExports: { useMemoizedFn: (fn: any) => fn } });
mock.module('@gpustack/core-ui', {
  namedExports: {
    IconFont: ({ type }: any) => h('i', { 'data-icon': type }),
    SectionHeader: ({ icon, title, description, 'data-field': field }: any) =>
      h('div', { 'data-field': field }, icon, title, description),
    ThemeTag: wrap,
    useIntl: () => ({ formatMessage: ({ id }: any) => id }),
    useAppUtils: () => ({ getRuleMessage: () => 'required' }),
    useSubmitLock: () => ({
      guard: (fn: () => void) => fn(),
      run: (fn: () => void) => fn(),
      loading: false
    }),
    StatusDot: ({ statusValue }: any) => statusValue.text,
    InputNumber: input,
    ScrollSpyTabs: ({
      children,
      segmentOptions,
      activeKey,
      setActiveKey
    }: any) =>
      h(
        'div',
        { 'data-scroll-spy': true },
        segmentOptions.map(({ label, value, field }: any) =>
          h(
            'button',
            {
              key: value,
              'data-target': field,
              onClick: () => {
                if (!activeKey.includes(value))
                  setActiveKey([...activeKey, value]);
              }
            },
            label
          )
        ),
        children
      ),
    BaseSelect: ({
      id,
      options,
      onChange,
      value,
      disabled,
      'aria-label': label
    }: any) =>
      h(
        'select',
        {
          id,
          disabled,
          'aria-label': label,
          value,
          onChange: (e: any) => onChange(e.target.value)
        },
        options.map(({ value: v }: any) => h('option', { key: v, value: v }, v))
      ),
    SegmentLine: ({ options, onChange }: any) =>
      options.map(({ value, label }: any) =>
        h('button', { key: value, onClick: () => onChange(value) }, label)
      )
  }
});
mock.module('@ant-design/icons', {
  namedExports: { EyeOutlined: () => null }
});
mock.module('antd', {
  namedExports: {
    App: {
      useApp: () => ({
        modal: {
          confirm: ({ onOk, content }: any) => {
            confirmContent = content;
            confirm = onOk;
          }
        }
      })
    },
    Tabs: ({ items, activeKey, renderTabBar }: any) =>
      h(
        Fragment,
        null,
        renderTabBar({}),
        items.find((item: any) => item.key === activeKey)?.children
      ),
    Tooltip: wrap,
    Flex: wrap,
    Divider: () => null,
    Row: wrap,
    Col: wrap,
    Typography: {
      Title: wrap,
      Text: ({ copyable, children, 'data-field': field }: any) =>
        h(
          'span',
          { 'data-copy': copyable?.text, 'data-field': field },
          children
        ),
      Link: wrap
    },
    Spin: () => null,
    Skeleton: () => null,
    Descriptions: ({ items }: any) => items.map((item: any) => item.children),
    InputNumber: ({ id, value, disabled, onInput, 'aria-label': label }: any) =>
      h('input', {
        id,
        value: value ?? '',
        disabled,
        'aria-label': label,
        onInput: (e: any) => onInput(e.target.value)
      }),
    Modal: () => null,
    Button: button,
    Input: Object.assign(input, { Password: input, TextArea: input }),
    Switch: ({ id, checked, disabled, onChange, 'aria-label': label }: any) =>
      h('button', {
        disabled,
        'aria-checked': checked,
        'aria-label': label ?? id,
        onClick: () => onChange(!checked)
      }),
    Alert: ({ title, description, action }: any) =>
      h(Fragment, null, title, description, action),
    Collapse: ({ items, activeKey, onChange }: any) =>
      items.map((item: any) =>
        h(
          Fragment,
          { key: item.key },
          h(
            'button',
            {
              'aria-label': 'toggle-' + item.key,
              onClick: () =>
                onChange(
                  activeKey.includes(item.key)
                    ? activeKey.filter((k: string) => k !== item.key)
                    : [...activeKey, item.key]
                )
            },
            item.label
          ),
          activeKey.includes(item.key) && item.children
        )
      )
  }
});
mock.module('antd-style', {
  namedExports: { createStyles: () => () => ({ styles: {}, cx: () => '' }) }
});
const { createRoot } = await import('react-dom/client');
const { default: Editor } = await import('../components/editor.tsx');
mock.module('react-router-dom', {
  namedExports: {
    useLocation: () => ({ search }),
    useNavigate: () => () => {}
  }
});
mock.module(new URL('../priority-classes/index.tsx', import.meta.url).href, {
  defaultExport: () => 'priority table'
});
mock.module(new URL('../../../plugins/index.ts', import.meta.url).href, {
  namedExports: {
    canInitializeConsole: async () => true,
    getGPUStackPlugin: () => ({
      settings: {
        sections: [
          { key: 'extension', labelId: 'plugin.section', component: () => null }
        ]
      }
    })
  }
});
mock.module(new URL('../general/updates.tsx', import.meta.url).href, {
  defaultExport: () => 'versions and sources'
});
const { default: Settings } = await import('../index.tsx');
const container = document.getElementById('root')!;
function findButton(text: string, within: ParentNode = container) {
  return [...within.querySelectorAll('button')].find(
    (b) => b.textContent === text || b.ariaLabel === text
  );
}
async function click(text: string, within: ParentNode = container) {
  const node = findButton(text, within);
  assert.ok(node, text);
  await act(async () => node.click());
}
async function mount(...keys: GroupKey[]) {
  calls.length = 0;
  confirm = undefined;
  const root = createRoot(container);
  const groups: Capability[] = keys.map((key) => ({
    key,
    fields: groupFields[key],
    supports_test: true
  }));
  await act(async () => root.render(h(Editor, { groups })));
  return () => act(async () => root.unmount());
}

test('legacy catalog 404 retains priority classes and plugin navigation', async () => {
  const root = createRoot(container);
  await act(async () => root.render(h(Settings)));
  assert.match(container.textContent!, /priority table/);
  assert.match(container.textContent!, /plugin.section/);
  assert.doesNotMatch(
    container.textContent!,
    /settings.authentication|settings.observability/
  );
  await act(async () => root.unmount());
});
test('only supported sections appear alongside plugins and priority classes', async () => {
  catalog = [
    { key: 'log_query', fields: ['enabled', 'url'], supports_test: false }
  ];
  const root = createRoot(container);
  await act(async () => root.render(h(Settings)));
  assert.match(container.textContent!, /settings.observability/);
  assert.match(container.textContent!, /menu.settings.priorityClasses/);
  assert.match(container.textContent!, /plugin.section/);
  assert.doesNotMatch(
    container.textContent!,
    /settings.authentication|settings.trace_export|settings.log_export/
  );
  await act(async () => root.unmount());
  catalog = undefined;
});
test('tests are explicit, use draft-only changes and do not advance the saved revision; 409 retains draft until confirmed refresh', async () => {
  const close = await mount('trace_export', 'log_query');
  assert.deepEqual(
    calls.map((c) => c.method),
    ['GET', 'GET']
  );
  assert.equal(findButton('common.button.refresh'), undefined);
  assert.equal(
    container.querySelector('input[aria-label="settings.authorization"]'),
    null
  );
  await click('common.button.clear');
  assert.ok(blocked);
  await click('settings.trace_export.test');
  const data = { expected_revision: 2, changes: { authorization: null } };
  assert.deepEqual(calls.at(-1), {
    path: '/system/settings/trace_export/test',
    method: 'POST',
    data
  });
  assert.match(container.textContent!, /settings.test.trace_export.success/);
  assert.doesNotMatch(container.textContent!, /Server result|Trace ID|abc123/);
  conflict = true;
  await click('common.button.save');
  assert.deepEqual(calls.at(-1), {
    path: '/system/settings/trace_export',
    method: 'PATCH',
    data
  });
  assert.match(container.textContent!, /settings.conflict/);
  assert.doesNotMatch(container.textContent!, /unsafe/);
  assert.equal(findButton('common.button.save')?.disabled, true);
  await click('common.button.refresh');
  assert.equal(calls.length, 4);
  await act(async () => confirm?.());
  assert.equal(calls.at(-1)?.method, 'GET');
  assert.equal(blocked, undefined);
  conflict = false;
  await click('common.button.clear');
  await click('common.button.save');
  assert.match(container.textContent!, /settings.exportSaved/);
  assert.equal(findButton('common.button.save')?.disabled, true);
  await close();
});
test('leaving the section guards edits but navigating to a read-only Loki panel does not', async (t) => {
  const close = await mount('trace_export', 'log_query');
  t.after(close);
  await click('settings.replace');
  let navigated = false;
  blocked?.({
    location: { pathname: '/settings' },
    retry: () => {
      navigated = true;
    }
  });
  assert.ok(confirm);
  assert.equal(navigated, false);
  assert.equal(confirmContent, 'common.tips.cancel');
  confirm = undefined;
  await click('settings.log_query');
  assert.ok(findButton('settings.trace_export.test'));
  assert.equal(confirm, undefined);
  assert.ok(blocked);
  assert.equal(findButton('settings.enableQuery')?.disabled, true);
  assert.ok(findButton('common.button.save'));
  assert.equal(findButton('settings.log_query.test'), undefined);
  assert.match(container.textContent!, /settings.managed/);
  assert.deepEqual(
    calls.map((c) => c.method),
    ['GET', 'GET']
  );
});
test('an SSO identity conflict keeps the draft editable without forcing a reload', async (t) => {
  const close = await mount('authentication');
  await click('settings.external_auth_default_inactive');
  t.after(async () => {
    failure = undefined;
    await close();
  });
  failure = {
    response: {
      status: 409,
      data: { details: { code: 'settings_validation_conflict' } }
    }
  };
  for (const action of ['settings.authentication.test', 'common.button.save']) {
    await click(action);
    assert.match(container.textContent!, /settings.identityConflict/);
    assert.equal(findButton('common.button.refresh'), undefined);
    assert.equal(findButton('common.button.save')?.disabled, false);
    assert.ok(blocked);
  }
});

test('CAS on HTTP needs an HTTPS callback for both test and save', async (t) => {
  dom.reconfigure({ url: 'http://console.example' });
  const close = await mount('authentication');
  t.after(async () => {
    dom.reconfigure({ url: 'https://console.example' });
    await close();
  });
  await selectProvider('cas');
  await typeField('cas_server_url', 'https://cas.example');
  for (const action of ['settings.authentication.test', 'common.button.save']) {
    await click(action);
    assert.match(container.textContent!, /settings.checkFields/);
    assert.match(container.textContent!, /settings.callbackRequired/);
    assert.equal(confirm, undefined);
    assert.deepEqual(
      calls.map(({ method }) => method),
      ['GET']
    );
  }
  await typeField(
    'cas_callback_url',
    'https://console.example/auth/cas/callback'
  );
  await click('settings.authentication.test');
  assert.match(container.textContent!, /settings.test.cas.success/);
});

test('SSO test and save share the selected branch, without OIDC fields or secrets', async () => {
  const close = await mount('authentication');
  await selectProvider('cas');
  assert.match(container.textContent!, /settings.casCallback/);
  const callback = 'https://console.example/auth/cas/callback';
  assert.equal(field('cas_callback_url').value, callback);
  await typeField('cas_server_url', 'https://cas.example');
  await typeField('cas_callback_url', '');
  await click('settings.authentication.test');
  assert.match(container.textContent!, /settings.callbackRequired/);
  assert.equal(calls.length, 1);
  await typeField('cas_callback_url', callback);
  await click('settings.authentication.test');
  assert.match(container.textContent!, /settings.test.cas.success/);
  assert.doesNotMatch(container.textContent!, /settings.test.oidc|Trace ID/);
  const probe = calls.at(-1)!;
  assert.equal(probe.path, '/system/settings/authentication/test');
  assert.equal(probe.data?.changes.provider, 'cas');
  assert.equal(probe.data?.changes.enabled, true);
  assert.equal(probe.data?.changes.cas_server_url, 'https://cas.example');
  assert.equal(probe.data?.changes.cas_callback_url, callback);
  assert.doesNotMatch(JSON.stringify(probe.data), /oidc|secret/i);
  await click('common.button.save');
  assert.equal(calls.length, 2);
  await act(async () => confirm?.());
  assert.deepEqual(calls.at(-1), {
    path: '/system/settings/authentication',
    method: 'PATCH',
    data: probe.data
  });
  await close();
});

test('log export edits and tests use only the log revision and never write to Trace or Loki', async (t) => {
  const close = await mount('trace_export', 'log_export', 'log_query');
  t.after(close);
  await click('settings.log_export');
  await click(
    'common.button.clear',
    container.querySelector('[data-group="log_export"]')!
  );
  await click('settings.log_export.test');
  assert.match(container.textContent!, /settings.test.log_export.success/);
  await click('common.button.save');
  const data = { expected_revision: 5, changes: { authorization: null } };
  assert.deepEqual(
    calls.filter((c) => c.method !== 'GET'),
    [
      { path: '/system/settings/log_export/test', method: 'POST', data },
      { path: '/system/settings/log_export', method: 'PATCH', data }
    ]
  );
});

test('save is independent of testing and idle settings never poll', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const close = await mount('trace_export');
  await click('common.button.clear');
  await click('common.button.save');
  assert.match(container.textContent!, /settings.exportSaved/);
  assert.doesNotMatch(
    container.textContent!,
    /settings.current|settings.revisions|settings.applied|settings.applying/
  );
  await act(async () => {
    t.mock.timers.tick(65000);
  });
  assert.deepEqual(
    calls.map((c) => c.method),
    ['GET', 'PATCH']
  );
  await close();
});
test('observability uses independent scroll targets, no redundant header links and summaries only when folded', async (t) => {
  const close = await mount('trace_export', 'log_export', 'log_query');
  t.after(close);
  const body = container.querySelector('[data-scroll-spy]')!;
  assert.deepEqual(
    Array.from(body.querySelectorAll('[data-target]'), (tab) =>
      tab.getAttribute('data-target')
    ),
    ['trace_export', 'log_export', 'log_query']
  );
  for (const key of ['trace_export', 'log_export', 'log_query']) {
    const header = findButton('toggle-' + key)!;
    assert.ok(header.querySelector('[data-field="' + key + '"] [data-icon]'));
    assert.doesNotMatch(header.textContent!, /common.button.(edit|view)/);
    assert.ok(body.querySelector('[data-group="' + key + '"]'));
    assert.equal(
      header.textContent!.includes('settings.experimental'),
      key !== 'log_query'
    );
  }
  assert.doesNotMatch(
    container.textContent!,
    /collector:4317|https:\/\/logs.example/
  );
  await click('toggle-trace_export');
  assert.match(container.textContent!, /common.status.enabled.*collector:4317/);
  assert.ok(field('log_export.endpoint'));
  await click('toggle-log_export');
  assert.match(
    findButton('toggle-log_export')!.textContent!,
    /common.status.enabled.*https:\/\/logs.example/
  );
  assert.ok(field('url'));
  await click('toggle-trace_export');
  assert.ok(field('trace_export.endpoint'));
  assert.ok(field('url'));
  await click('settings.log_export');
  assert.ok(field('trace_export.endpoint'));
  assert.ok(field('log_export.endpoint'));
  assert.ok(field('url'));
  assert.equal(calls.length, 3);
});

test('expanding, navigating and testing preserve separate observability drafts and credentials', async (t) => {
  const close = await mount('trace_export', 'log_export', 'log_query');
  t.after(close);
  const section = (key: string) =>
    container.querySelector('[data-group="' + key + '"]')!;
  await click('settings.replace', section('trace_export'));
  await typeField('authorization', 'trace-only', section('trace_export'));
  await click('toggle-trace_export');
  await click('common.button.clear', section('log_export'));
  await click('settings.trace_export');
  assert.equal(confirm, undefined);
  assert.equal(
    field('authorization', section('trace_export')).value,
    'trace-only'
  );
  assert.doesNotMatch(container.textContent!, /trace-only/);
  await click('settings.log_export.test');
  assert.deepEqual(calls.at(-1), {
    path: '/system/settings/log_export/test',
    method: 'POST',
    data: { expected_revision: 5, changes: { authorization: null } }
  });
  assert.equal(calls.filter(({ method }) => method === 'PATCH').length, 0);
  await click('common.button.save');
  assert.deepEqual(
    calls.filter(({ method }) => method === 'PATCH'),
    [
      {
        path: '/system/settings/trace_export',
        method: 'PATCH',
        data: { expected_revision: 2, changes: { authorization: 'trace-only' } }
      },
      {
        path: '/system/settings/log_export',
        method: 'PATCH',
        data: { expected_revision: 5, changes: { authorization: null } }
      }
    ]
  );
  assert.equal(blocked, undefined);
});
test('a collapsed invalid export blocks all writes, then one confirmation covers both targets and a conflict stays local', async (t) => {
  const close = await mount('trace_export', 'log_export');
  t.after(async () => {
    conflict = false;
    await close();
  });
  const section = (key: string) =>
    container.querySelector('[data-group="' + key + '"]')!;
  await typeField('trace_export.endpoint', 'traces.example:4317');
  await typeField('authorization', 'replacement key', section('trace_export'));
  await typeField('log_export.endpoint', 'https://new.example/v1/logs');
  await click('toggle-log_export');
  await click('common.button.save');
  assert.ok(field('log_export.endpoint'));
  assert.match(container.textContent!, /settings.newCredential/);
  assert.equal(confirm, undefined);
  assert.equal(calls.length, 2);
  await click('common.button.clear', section('log_export'));
  await click('common.button.save');
  assert.ok(confirm);
  const message = JSON.stringify(confirmContent);
  assert.equal(message.match(/settings\.externalWarning/g)?.length, 1);
  assert.match(message, /traces\.example:4317/);
  assert.match(message, /new\.example/);
  assert.doesNotMatch(message, /replacement key/);
  assert.equal(calls.length, 2);
  conflict = 'log_export';
  await act(async () => confirm?.());
  assert.match(container.textContent!, /settings.partialSave/);
  assert.match(section('log_export').textContent!, /settings.conflict/);
  assert.equal(
    field('log_export.endpoint').value,
    'https://new.example/v1/logs'
  );
  assert.equal(field('log_export.endpoint').disabled, true);
  assert.equal(field('trace_export.endpoint').disabled, false);
  await typeField('trace_export.endpoint', 'next.example:4317');
  await click('common.button.refresh');
  await act(async () => confirm?.());
  assert.equal(calls.at(-1)?.path, '/system/settings/log_export');
  assert.equal(field('trace_export.endpoint').value, 'next.example:4317');
  assert.ok(blocked);
});

test('a suspended configuration needs review, even for SSO', async () => {
  readResult = {
    ...saved,
    key: 'authentication',
    value: {
      enabled: false,
      provider: 'cas',
      cas_server_url: 'https://cas.example'
    },
    hint: 'review_required'
  };
  const close = await mount('authentication');
  assert.match(container.textContent!, /settings.review_required/);
  await click('toggle-basic');
  await click('toggle-identity');
  assert.match(container.textContent!, /common.status.disabled/);
  assert.match(container.textContent!, /https:\/\/cas.example/);
  await close();
  readResult = undefined;
});
test('export deployment hints appear once on read and save instead of promising activation', async () => {
  for (const group of ['trace_export', 'log_export'] as const) {
    for (const hint of ['setup_required', 'forwarder_unavailable'] as const) {
      savedHint = hint;
      readResult = {
        ...saved,
        key: group,
        hint,
        value: {
          enabled: true,
          tls: true,
          endpoint:
            group === 'trace_export'
              ? 'collector:4317'
              : 'https://logs.example/v1/logs'
        }
      };
      const close = await mount(group);
      const id = 'settings.' + group + '.' + hint;
      assert.ok(container.textContent!.includes(id));
      await click('common.button.clear');
      await click('common.button.save');
      assert.match(container.textContent!, /settings.saved/);
      assert.equal(container.textContent!.split(id).length, 2);
      assert.doesNotMatch(container.textContent!, /settings.exportSaved/);
      await close();
    }
  }
  readResult = undefined;
  savedHint = undefined;
});
test('a disabled export shows only persistence confirmation', async () => {
  const close = await mount('trace_export');
  await click('settings.enableExport');
  await click('common.button.save');
  await act(async () => confirm?.());
  assert.match(container.textContent!, /settings.saved/);
  assert.doesNotMatch(container.textContent!, /settings.exportSaved/);
  await close();
});
test('one-shot localized tests use the selected protocol or signal and clear on edit', async () => {
  const cases: [GroupKey, string, Setting['value']][] = [
    [
      'authentication',
      'oidc',
      {
        enabled: true,
        provider: 'oidc',
        oidc_issuer: 'https://idp.example',
        oidc_client_id: 'client',
        oidc_redirect_uri: 'https://console.example/auth/oidc/callback'
      }
    ],
    [
      'authentication',
      'saml',
      {
        enabled: true,
        provider: 'saml',
        saml_idp_server_url: 'https://idp.example',
        saml_idp_entity_id: 'urn:idp',
        saml_sp_entity_id: 'urn:sp',
        saml_idp_x509_cert: '-----BEGIN CERTIFICATE-----',
        saml_sp_acs_url: 'https://console.example/auth/saml/callback'
      }
    ],
    [
      'authentication',
      'cas',
      {
        enabled: true,
        provider: 'cas',
        cas_server_url: 'https://cas.example',
        cas_callback_url: 'https://console.example/auth/cas/callback',
        cas_validate_endpoint: '/serviceValidate'
      }
    ],
    ['trace_export', 'trace_export', saved.value],
    [
      'log_export',
      'log_export',
      { enabled: true, endpoint: 'https://logs.example/v1/logs' }
    ],
    ['log_query', 'log_query', { enabled: true, url: 'https://loki.example' }]
  ];
  for (const [group, kind, value] of cases) {
    readResult = {
      ...saved,
      key: group,
      value,
      secrets_set: kind === 'oidc' ? ['oidc_client_secret'] : []
    };
    const close = await mount(group);
    const button =
      kind === 'saml' ? 'settings.validate' : 'settings.' + group + '.test';
    const id = 'settings.test.' + kind;
    testOK = true;
    await click(button);
    assert.ok(container.textContent!.includes(id + '.success'));
    testOK = false;
    await click(button);
    assert.ok(container.textContent!.includes(id + '.failure'));
    assert.ok(!container.textContent!.includes(id + '.success'));
    assert.doesNotMatch(
      container.textContent!,
      /Server result|Trace ID|abc123/
    );
    await click(
      group === 'authentication'
        ? 'settings.external_auth_default_inactive'
        : group === 'log_query'
          ? 'settings.enableQuery'
          : 'settings.enableExport'
    );
    assert.ok(!container.textContent!.includes(id + '.failure'));
    assert.deepEqual(
      calls.map((c) => c.method),
      ['GET', 'POST', 'POST']
    );
    await close();
  }
  testOK = true;
  readResult = undefined;
});
test('test errors are localized and only structured save errors show the server message', async () => {
  const close = await mount('trace_export');
  await click('common.button.clear');
  failure = {
    response: {
      status: 422,
      data: {
        code: 422,
        reason: 'Invalid',
        message: 'Settings validation failed',
        details: { value: 'private input' }
      }
    },
    config: { data: 'private input' }
  };
  await click('settings.trace_export.test');
  assert.match(container.textContent!, /settings.test.trace_export.failure/);
  assert.doesNotMatch(container.textContent!, /Settings validation failed/);
  assert.doesNotMatch(container.textContent!, /private input/);
  failure = {
    response: {
      status: 503,
      data: {
        code: 503,
        reason: 'ServiceUnavailable',
        message: 'A valid system settings encryption key is required'
      }
    }
  };
  await click('common.button.save');
  assert.match(container.textContent!, /encryption key is required/);
  failure = { response: { status: 502, data: { message: 'private input' } } };
  await click('common.button.save');
  assert.doesNotMatch(container.textContent!, /private input/);
  assert.match(container.textContent!, /settings.saveFailed/);
  failure = undefined;
  await close();
});

function field(name: string, within: ParentNode = container) {
  return within.querySelector<HTMLInputElement>(
    'input[aria-label="settings.' + name + '"]'
  )!;
}
async function typeField(
  name: string,
  value: string,
  within: ParentNode = container
) {
  const node = field(name, within);
  assert.ok(node, name);
  await act(async () => {
    Object.getOwnPropertyDescriptor(
      dom.window.HTMLInputElement.prototype,
      'value'
    )!.set!.call(node, value);
    node.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  });
}
async function selectProvider(value: string) {
  const selector = container.querySelector('select')!;
  await act(async () => {
    selector.value = value;
    selector.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  });
}
test('all SSO sections are navigable before enabling the first provider, without dirtying the draft', async (t) => {
  readResult = {
    ...saved,
    key: 'authentication',
    value: { enabled: false },
    secrets_set: []
  };
  const close = await mount('authentication');
  t.after(async () => {
    readResult = undefined;
    await close();
  });
  const sections = () =>
    Array.from(container.querySelectorAll('[data-target]'), (tab) =>
      tab.getAttribute('data-target')
    );
  assert.deepEqual(sections(), ['basic', 'identity', 'mapping']);
  assert.match(container.textContent!, /settings.authentication.description/);
  for (const control of [
    container.querySelector('select')!,
    field('oidc_client_id'),
    field('oidc_client_secret')
  ]) {
    assert.ok(control.id);
    assert.ok(
      control.labels?.[0]?.textContent?.includes(
        control.getAttribute('aria-label')!
      )
    );
  }
  assert.equal(field('oidc_issuer').disabled, true);
  assert.equal(field('username').disabled, true);
  assert.equal(findButton('common.button.save')!.disabled, true);
  assert.equal(blocked, undefined);
  await click('toggle-identity');
  await click('settings.identity');
  assert.equal(field('oidc_client_id').disabled, true);
  await click('settings.enableSSO');
  assert.deepEqual(sections(), ['basic', 'identity', 'mapping']);
  assert.equal(field('oidc_issuer').disabled, false);
  assert.equal(field('username').disabled, false);
  await click('common.button.discardChange');
  await act(async () => confirm?.());
  assert.deepEqual(sections(), ['basic', 'identity', 'mapping']);
  assert.equal(field('oidc_issuer').disabled, true);
  assert.equal(blocked, undefined);
  assert.equal(calls.length, 1);
});

test('the callback field and copy action agree behind a proxy and on an SSH tunnel', async (t) => {
  dom.reconfigure({ url: 'https://127.0.0.1:17329' });
  readResult = {
    ...saved,
    key: 'authentication',
    secrets_set: [],
    value: { enabled: false }
  };
  let close = await mount('authentication');
  t.after(async () => {
    readResult = undefined;
    externalUrl = undefined;
    dom.reconfigure({ url: 'https://console.example' });
    await close();
  });
  await click('settings.enableSSO');
  assert.equal(field('oidc_redirect_uri').value, '');
  assert.match(container.textContent!, /settings.callbackRequired/);
  assert.equal(container.querySelector('[data-copy]'), null);
  assert.match(container.textContent!, /settings.localLogin/);
  await close();
  externalUrl = 'https://server.example/prefix/';
  close = await mount('authentication');
  await click('settings.enableSSO');
  assert.equal(
    field('oidc_redirect_uri').value,
    externalUrl + 'auth/oidc/callback'
  );
  await selectProvider('saml');
  assert.equal(confirm, undefined);
  const copy = () =>
    container.querySelector('[data-copy]')?.getAttribute('data-copy');
  assert.equal(
    field('saml_sp_acs_url').value,
    externalUrl + 'auth/saml/callback'
  );
  assert.equal(copy(), field('saml_sp_acs_url').value);
  const manual = 'https://manual.example/path';
  await typeField('saml_sp_acs_url', manual);
  assert.equal(copy(), manual);
  await click('settings.external_auth_default_inactive');
  assert.equal(field('saml_sp_acs_url').value, manual);
});

test('a whitespace-only replacement stays dirty and fails validation without a write', async (t) => {
  const close = await mount('authentication');
  t.after(close);
  await click('settings.replace');
  await typeField('oidc_client_secret', '   ');
  assert.ok(blocked);
  assert.equal(findButton('common.button.discardChange')?.disabled, false);
  assert.equal(findButton('common.button.save')?.disabled, false);
  await click('common.button.save');
  assert.match(container.textContent!, /required/);
  assert.deepEqual(
    calls.map((call) => call.method),
    ['GET']
  );
  await click('settings.keep');
  assert.equal(blocked, undefined);
});

test('editing the OIDC issuer trailing slash keeps stored and draft credentials', async (t) => {
  const close = await mount('authentication');
  t.after(close);
  const issuer = field('oidc_issuer').value;
  await typeField('oidc_issuer', issuer + '/');
  await click('settings.authentication.test');
  assert.equal(calls.at(-1)?.method, 'POST');
  assert.deepEqual(calls.at(-1)?.data?.changes, { oidc_issuer: issuer + '/' });
  assert.equal(field('oidc_client_secret'), null);

  await click('settings.replace');
  await typeField('oidc_client_secret', 'replacement');
  await typeField('oidc_issuer', issuer);
  assert.equal(field('oidc_client_secret').value, 'replacement');
  await click('common.button.save');
  assert.equal(calls.at(-1)?.method, 'PATCH');
  assert.deepEqual(calls.at(-1)?.data?.changes, {
    oidc_client_secret: 'replacement'
  });
});

test('switching protocols protects secrets and mappings, preserves common edits and ignores untouched defaults', async (t) => {
  const close = await mount('authentication');
  t.after(close);
  await typeField('external_auth_provider_name', 'Company');
  await click('settings.replace');
  await typeField('oidc_client_secret', 'draft secret');
  await click('settings.authentication.test');
  await selectProvider('saml');
  assert.equal(confirmContent, 'common.tips.cancel');
  assert.ok(confirm);
  assert.equal(container.querySelector('select')!.value, 'oidc');
  assert.equal(field('oidc_client_secret').value, 'draft secret');
  assert.match(container.textContent!, /settings.test.oidc.success/);
  await act(async () => confirm?.());
  assert.equal(field('external_auth_provider_name').value, 'Company');
  assert.doesNotMatch(container.textContent!, /settings.test.oidc.success/);
  confirm = undefined;
  await selectProvider('cas');
  assert.equal(confirm, undefined);
  await selectProvider('oidc');
  assert.equal(confirm, undefined);
  assert.equal(field('oidc_client_secret'), null);
  await typeField('username', 'uid');
  await selectProvider('saml');
  assert.ok(confirm);
  await act(async () => confirm?.());
  assert.equal(field('username').value, '');
  confirm = undefined;
  await typeField('saml_idp_entity_id', 'draft');
  await selectProvider('cas');
  assert.ok(confirm);
  assert.equal(field('saml_idp_entity_id').value, 'draft');
  assert.deepEqual(
    calls.map((item) => item.method),
    ['GET', 'POST']
  );
});

test('deployment fields and upgrade freeze have distinct read-only explanations', async () => {
  for (const source of ['deployment', 'settings'] as const) {
    readResult = {
      ...saved,
      source,
      editable: false,
      locked_by: source === 'deployment' ? ['trace_endpoint', 'trace_tls'] : [],
      key_ready: false
    };
    const close = await mount('trace_export');
    assert.equal(findButton('common.button.save'), undefined);
    assert.doesNotMatch(container.textContent!, /settings.keyRequired/);
    if (source === 'deployment') {
      assert.match(
        container.textContent!,
        /settings.managed.*trace_endpoint.*trace_tls/
      );
      assert.doesNotMatch(container.textContent!, /settings.upgradeReadOnly/);
    } else {
      assert.match(container.textContent!, /settings.upgradeReadOnly/);
      assert.doesNotMatch(container.textContent!, /settings.managed/);
    }
    await close();
  }
  readResult = undefined;
});

test('a missing key only blocks saves that would store credentials, never a Loki draft test', async (t) => {
  readResult = {
    ...saved,
    key: 'log_query',
    value: { enabled: true, url: 'https://loki.example' },
    secrets_set: [],
    key_ready: false
  };
  const close = await mount('log_query');
  t.after(async () => {
    readResult = undefined;
    await close();
  });
  assert.match(container.textContent!, /settings.keyRequired/);
  await typeField('url', 'https://new.example');
  assert.equal(findButton('common.button.save')?.disabled, false);
  await click('settings.useAuth');
  await typeField('authorization', '   ');
  assert.equal(findButton('common.button.save')?.disabled, false);
  await click('common.button.save');
  assert.match(container.textContent!, /required/);
  assert.equal(calls.length, 1);
  await typeField('authorization', 'Bearer temporary');
  assert.equal(findButton('common.button.save')?.disabled, true);
  await click('settings.log_query.test');
  assert.deepEqual(calls.at(-1)?.data?.changes, {
    url: 'https://new.example',
    authorization: 'Bearer temporary'
  });
  await click('settings.useAuth');
  await click('common.button.save');
  assert.equal(calls.at(-1)?.method, 'PATCH');
  assert.deepEqual(calls.at(-1)?.data?.changes, { url: 'https://new.example' });
});

test('key errors prevent empty forms on read and retain drafts on save and test', async (t) => {
  const error = {
    response: {
      status: 503,
      data: {
        details: { code: 'settings_key_unavailable' },
        message: 'sensitive'
      }
    }
  };
  readFailure = error;
  const close = await mount('trace_export');
  t.after(async () => {
    readFailure = failure = undefined;
    await close();
  });
  assert.match(container.textContent!, /settings.keyUnavailable/);
  assert.equal(findButton('settings.enableExport'), undefined);
  readFailure = undefined;
  await click('common.button.retry');
  await click('settings.replace');
  await typeField('authorization', 'Bearer private');
  failure = error;
  for (const action of ['common.button.save', 'settings.trace_export.test']) {
    await click(action);
    assert.match(container.textContent!, /settings.keyUnavailable/);
    assert.doesNotMatch(container.textContent!, /sensitive|Bearer private/);
    assert.equal(field('authorization').value, 'Bearer private');
  }
});

test('Loki tests and saves require clearing or replacing credentials after a URL change', async (t) => {
  readResult = {
    ...saved,
    key: 'log_query',
    value: { enabled: true, url: 'https://loki.example' }
  };
  const close = await mount('log_query');
  t.after(async () => {
    readResult = undefined;
    await close();
  });
  const url = 'https://other.example';
  await typeField('url', url);
  await click('settings.log_query.test');
  await click('common.button.save');
  assert.match(container.textContent!, /settings.newCredential/);
  assert.deepEqual(
    calls.map((item) => item.method),
    ['GET']
  );
  await typeField('authorization', 'Bearer new');
  await click('settings.log_query.test');
  assert.deepEqual(calls.at(-1), {
    path: '/system/settings/log_query/test',
    method: 'POST',
    data: {
      expected_revision: 2,
      changes: { url, authorization: 'Bearer new' }
    }
  });
  await typeField('url', 'http://another.example');
  assert.equal(field('authorization').value, '');
  await typeField('authorization', 'Bearer next');
  await click('common.button.save');
  assert.match(container.textContent!, /settings.requiresTls/);
  assert.equal(calls.length, 2);
  await click('common.button.clear');
  await click('common.button.save');
  assert.deepEqual(calls.at(-1), {
    path: '/system/settings/log_query',
    method: 'PATCH',
    data: {
      expected_revision: 2,
      changes: { url: 'http://another.example', authorization: null }
    }
  });
});

test('switching to CAS drops the OIDC key requirement without a prompt for common edits', async (t) => {
  readResult = {
    ...saved,
    key: 'authentication',
    value: {
      enabled: true,
      provider: 'oidc',
      oidc_issuer: 'https://issuer.example',
      oidc_client_id: 'console',
      oidc_redirect_uri: 'https://console.example/auth/oidc/callback'
    },
    key_ready: false,
    secrets_set: ['oidc_client_secret']
  };
  const close = await mount('authentication');
  t.after(async () => {
    readResult = undefined;
    await close();
  });
  await typeField('external_auth_provider_name', 'Login');
  assert.equal(findButton('common.button.save')?.disabled, true);
  await selectProvider('cas');
  assert.equal(confirm, undefined);
  assert.equal(field('external_auth_provider_name').value, 'Login');
  assert.doesNotMatch(container.textContent!, /settings.keyRequired/);
  assert.equal(findButton('common.button.save')?.disabled, false);
  await typeField('cas_server_url', 'https://cas.example');
  await click('common.button.save');
  await act(async () => confirm?.());
  assert.equal(calls.at(-1)?.method, 'PATCH');
  assert.equal(
    calls.at(-1)?.data?.changes.cas_callback_url,
    'https://console.example/auth/cas/callback'
  );
  assert.doesNotMatch(JSON.stringify(calls.at(-1)?.data), /oidc|secret/);
});

const addressKey = 'server_external_url';
const registryKey = 'system_default_container_registry';
const logKey = 'server_logging';
async function mountSettings(
  t: import('node:test').TestContext,
  settings: Setting[],
  query = ''
) {
  calls.length = 0;
  confirm = undefined;
  search = query;
  catalog = settings.map(({ key }) => ({
    key,
    fields: groupFields[key],
    supports_test: false
  }));
  for (const setting of settings) overrides.set(setting.key, setting);
  const root = createRoot(container);
  t.after(async () => {
    catalog = undefined;
    overrides.clear();
    readFailure = failure = undefined;
    search = '';
    savedHint = undefined;
    conflict = false;
    admin = true;
    archiveFailure = undefined;
    archiveReads = 0;
    archiveWrites.length = 0;
    await act(async () => root.unmount());
  });
  await act(async () => root.render(h(Settings)));
}
const address: Setting = {
  ...saved,
  key: addressKey,
  value: { server_external_url: null },
  secrets_set: []
};
const registry: Setting = {
  ...address,
  key: registryKey,
  revision: 7,
  value: { system_default_container_registry: 'registry.example.com' }
};
const logging: Setting = {
  ...address,
  key: logKey,
  revision: 8,
  value: { log_level: 'INFO' }
};

test('a saved registry updates the cluster form default without changing the running Server address', async (t) => {
  systemConfig = { server_external_url: 'https://active.example.com' };
  await mountSettings(t, [registry, address]);
  await typeField(addressKey, 'https://pending.example.com');
  await click('common.button.save');
  await typeField(registryKey, 'registry.example.com/team');
  await click('common.button.save');
  assert.deepEqual(systemConfig, {
    server_external_url: 'https://active.example.com',
    system_default_container_registry: 'registry.example.com/team'
  });
  await typeField(registryKey, '');
  await click('common.button.save');
  assert.equal(systemConfig.system_default_container_registry, null);
});

test('general uses the SSO scroll targets and a single footer outside the scrolling form', async (t) => {
  await mountSettings(t, [saved, logging, registry, address]);
  assert.deepEqual(
    calls.map(({ path }) => path),
    [
      '/system/settings',
      '/system/settings/' + addressKey,
      '/system/settings/' + registryKey,
      '/system/settings/' + logKey
    ]
  );
  const body = container.querySelector('[data-scroll-spy]')!;
  assert.match(container.textContent!, /settings.general.description/);
  assert.equal(
    field(registryKey).labels?.[0]?.textContent,
    'settings.' + registryKey
  );
  assert.deepEqual(
    Array.from(body.querySelectorAll('[data-target]'), (tab) =>
      tab.getAttribute('data-target')
    ),
    ['basic', 'logging', 'archive', 'updates']
  );
  for (const key of ['basic', 'logging', 'archive', 'updates']) {
    assert.ok(body.querySelector('[data-field="' + key + '"]'));
  }
  assert.equal(archiveReads, 1);
  assert.ok(body.contains(findButton('benchmark-storage-unlimited')!));
  assert.match(body.textContent!, /1 KiB/);
  assert.ok(body.contains(field(addressKey)));
  assert.ok(body.contains(findButton('settings.debug')!));
  assert.match(body.textContent!, /versions and sources/);
  assert.equal(findButton('settings.trace_export.test'), undefined);
  assert.equal(findButton('common.button.save')?.disabled, true);
  assert.equal(findButton('common.button.discardChange')?.disabled, true);
  await typeField(addressKey, 'https://draft.example.com');
  await click('settings.debug');
  await click('toggle-logging');
  assert.equal(findButton('settings.debug'), undefined);
  assert.match(findButton('toggle-logging')!.textContent!, /DEBUG/);
  await click('settings.updates.title');
  await click('settings.troubleshooting');
  assert.equal(container.querySelector('select')?.value, 'DEBUG');
  assert.equal(field(addressKey).value, 'https://draft.example.com');
  assert.equal(confirm, undefined);
  assert.ok(blocked);
  assert.equal(calls.length, 4);
  assert.equal(body.textContent!.includes('common.button.save'), false);
  assert.equal(
    body.textContent!.includes('common.button.discardChange'),
    false
  );
  await click('common.button.discardChange');
  await act(async () => confirm?.());
  assert.equal(field(addressKey).value, '');
  assert.equal(container.querySelector('select')?.value, 'INFO');
  assert.equal(blocked, undefined);
  assert.equal(calls.length, 4);
});

test('the shared save validates all edits first and submits only the changed settings with their own revisions', async (t) => {
  await mountSettings(t, [address, registry, logging]);
  await typeField(registryKey, '');
  await typeField(addressKey, 'http://invalid.example');
  await click('toggle-basic');
  await click('common.button.save');
  assert.match(container.textContent!, /settings.invalidExternalUrl/);
  assert.equal(calls.length, 4);
  await typeField(addressKey, 'https://console.example.com');
  savedHint = 'restart_required';
  await click('common.button.save');
  assert.deepEqual(calls.slice(4), [
    {
      path: '/system/settings/' + addressKey,
      method: 'PATCH',
      data: {
        expected_revision: 2,
        changes: { server_external_url: 'https://console.example.com' }
      }
    },
    {
      path: '/system/settings/' + registryKey,
      method: 'PATCH',
      data: {
        expected_revision: 7,
        changes: { system_default_container_registry: null }
      }
    }
  ]);
  assert.match(container.textContent!, /settings.restart_required/);
  assert.equal(findButton('common.button.save')?.disabled, true);
  assert.equal(blocked, undefined);
});

test('a retry conflict replaces the previous save error and preserves the draft', async (t) => {
  await mountSettings(t, [registry]);
  await typeField(registryKey, 'new.example');
  failure = { response: { status: 503 } };
  await click('common.button.save');
  assert.match(container.textContent!, /settings.saveFailed/);
  failure = { response: { status: 409 } };
  await click('common.button.save');
  assert.match(container.textContent!, /settings.conflict/);
  assert.doesNotMatch(container.textContent!, /settings.saveFailed/);
  assert.equal(field(registryKey).value, 'new.example');
});

test('a slow general settings retry cannot overwrite a newer response', async (t) => {
  readFailure = { response: { status: 503 } };
  await mountSettings(t, [registry]);
  readFailure = undefined;
  const retry = findButton('common.button.retry')!;
  const first = Promise.withResolvers<Setting>();
  await act(async () => {
    overrides.set(registryKey, first.promise);
    retry.click();
    overrides.set(registryKey, registry);
    retry.click();
  });
  assert.equal(field(registryKey).value, registry.value[registryKey]);
  await act(async () => {
    first.resolve({ ...registry, value: { [registryKey]: 'stale.example' } });
  });
  assert.equal(field(registryKey).value, registry.value[registryKey]);
});

test('partial conflicts keep the failing draft, and refreshing it preserves other edits', async (t) => {
  await mountSettings(t, [address, registry, logging]);
  await typeField(addressKey, 'https://console.example.com');
  await typeField(registryKey, '');
  conflict = registryKey;
  await click('common.button.save');
  assert.equal(field(registryKey).disabled, true);
  assert.equal(field(registryKey).value, '');
  assert.match(container.textContent!, /settings.partialSave/);
  assert.ok(blocked);
  await click('settings.debug');
  await click('common.button.refresh');
  assert.equal(calls.at(-1)?.method, 'PATCH');
  await act(async () => confirm?.());
  assert.equal(calls.at(-1)?.path, '/system/settings/' + registryKey);
  assert.equal(field(registryKey).value, 'registry.example.com');
  assert.equal(field(addressKey).value, 'https://console.example.com');
  assert.equal(container.querySelector('select')?.value, 'DEBUG');
  conflict = false;
  await click('common.button.save');
  assert.deepEqual(
    calls.filter((call) => call.method === 'PATCH').map((call) => call.path),
    [
      '/system/settings/' + addressKey,
      '/system/settings/' + registryKey,
      '/system/settings/' + logKey
    ]
  );
  assert.equal(blocked, undefined);
});

test('saving unrelated edits cannot reactivate a paused group', async (t) => {
  await mountSettings(t, [{ ...registry, hint: 'review_required' }, logging]);
  await click('settings.debug');
  await click('common.button.save');
  assert.deepEqual(
    calls.filter((call) => call.method === 'PATCH').map((call) => call.path),
    ['/system/settings/' + logKey]
  );
  assert.ok(findButton('settings.reviewSave'));
});

test('the debug switch and log level share a single field and revision', async (t) => {
  await mountSettings(t, [logging]);
  assert.equal(findButton('settings.general.basic'), undefined);
  const levels = container.querySelector('select')!;
  assert.deepEqual(
    [...levels.options].map((option) => option.value),
    ['TRACE', 'DEBUG', 'INFO', 'WARNING', 'ERROR', 'CRITICAL']
  );
  const debug = findButton('settings.debug')!;
  await click('settings.debug');
  assert.equal(levels.value, 'DEBUG');
  await act(async () => {
    levels.value = 'TRACE';
    levels.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  });
  assert.equal(debug.getAttribute('aria-checked'), 'true');
  await click('common.button.save');
  assert.deepEqual(calls.at(-1)?.data, {
    expected_revision: 8,
    changes: { log_level: 'TRACE' }
  });
  assert.equal(blocked, undefined);
  await click('settings.debug');
  assert.equal(levels.value, 'INFO');
  await click('common.button.save');
  assert.deepEqual(calls.at(-1)?.data, {
    expected_revision: 9,
    changes: { log_level: 'INFO' }
  });
});

test('a read-only general setting without lock metadata does not imply an upgrade', async (t) => {
  await mountSettings(t, [{ ...registry, editable: false }]);
  assert.match(container.textContent!, /settings.readOnly/);
  assert.doesNotMatch(container.textContent!, /settings.upgradeReadOnly/);
});

test('deployment and upgrade locks are independent, and a reviewed value is explicitly resubmitted', async (t) => {
  await mountSettings(t, [
    {
      ...address,
      source: 'deployment',
      locked_by: ['GPUSTACK_SERVER_EXTERNAL_URL']
    },
    { ...logging, editable: false, locked_by: [] },
    { ...registry, hint: 'review_required' }
  ]);
  assert.equal(field(addressKey).disabled, true);
  await click('settings.troubleshooting');
  assert.equal(findButton('settings.debug')?.disabled, true);
  assert.match(container.textContent!, /settings.upgradeReadOnly/);
  await click('settings.general.basic');
  assert.match(
    container.textContent!,
    /settings.managed.*GPUSTACK_SERVER_EXTERNAL_URL/
  );
  assert.match(container.textContent!, /settings.generalReview/);
  assert.equal(blocked, undefined);
  await click('settings.reviewSave');
  assert.deepEqual(calls.at(-1), {
    path: '/system/settings/' + registryKey,
    method: 'PATCH',
    data: { expected_revision: 7, changes: registry.value }
  });
  assert.doesNotMatch(container.textContent!, /settings.generalReview/);
});

test('an observability deep link only reads observability groups with a mixed catalog', async (t) => {
  await mountSettings(
    t,
    [logging, saved, registry],
    '?active_tab=observability'
  );
  assert.deepEqual(
    calls.map(({ path }) => path),
    ['/system/settings', '/system/settings/trace_export']
  );
  assert.match(container.textContent!, /settings.trace_export/);
  assert.doesNotMatch(
    container.textContent!,
    /versions and sources|settings.server_logging/
  );
});

const archiveLimit = () =>
  container.querySelector<HTMLInputElement>('#benchmark-storage-limit')!;
async function setArchiveLimit(value: string) {
  await act(async () => {
    archiveLimit().value = value;
    archiveLimit().dispatchEvent(
      new dom.window.Event('input', { bubbles: true })
    );
  });
}

test('archive validates with general before any writes, reopens on failure and retries only its own draft', async (t) => {
  await mountSettings(t, [logging]);
  await click('settings.debug');
  await click('benchmark-storage-unlimited');
  await click('toggle-archive');
  await click('common.button.save');
  assert.match(container.textContent!, /benchmark.storage.invalid/);
  assert.equal(
    calls.some(({ method }) => method === 'PATCH'),
    false
  );
  assert.deepEqual(archiveWrites, []);
  await setArchiveLimit('0.1');
  archiveFailure = 503;
  await click('toggle-archive');
  await click('common.button.save');
  assert.match(container.textContent!, /settings.partialSave/);
  assert.match(container.textContent!, /benchmark.storage.saveFailed/);
  assert.equal(archiveLimit().value, '0.1');
  assert.ok(blocked);
  archiveFailure = undefined;
  await click('common.button.save');
  assert.deepEqual(archiveWrites, [107374182, 107374182]);
  assert.equal(calls.filter(({ method }) => method === 'PATCH').length, 1);
  assert.match(container.textContent!, /102.4 MiB/);
  assert.equal(blocked, undefined);
  assert.equal(findButton('common.button.save')?.disabled, true);
  await click('benchmark-storage-unlimited');
  await click('common.button.save');
  assert.equal(archiveWrites.at(-1), 0);
  assert.equal(blocked, undefined);
});

test('retrying a failed system setting keeps the successful archive limit', async (t) => {
  await mountSettings(t, [logging]);
  await click('settings.debug');
  await click('benchmark-storage-unlimited');
  await setArchiveLimit('1');
  failure = { response: { status: 503 } };
  try {
    await click('common.button.save');
  } finally {
    failure = undefined;
  }
  assert.match(container.textContent!, /settings.partialSave/);
  assert.equal(archiveLimit().value, '1');
  assert.ok(blocked);
  await click('common.button.save');
  assert.deepEqual(archiveWrites, [1073741824]);
  assert.equal(calls.filter(({ method }) => method === 'PATCH').length, 2);
  assert.equal(blocked, undefined);
});

test('archive read failures can be retried independently of general edits', async (t) => {
  archiveFailure = 503;
  await mountSettings(t, [logging]);
  assert.match(container.textContent!, /benchmark.storage.loadFailed/);
  assert.equal(findButton('benchmark-storage-unlimited'), undefined);
  await click('settings.debug');
  archiveFailure = undefined;
  await click('benchmark.storage.reload');
  assert.ok(findButton('benchmark-storage-unlimited'));
  assert.equal(archiveReads, 2);
  assert.equal(container.querySelector('select')!.value, 'DEBUG');
  await click('common.button.save');
  assert.equal(calls.at(-1)?.method, 'PATCH');
  assert.deepEqual(archiveWrites, []);
});

test('archive uses the shared discard guard even if all system groups are read-only', async (t) => {
  await mountSettings(t, [{ ...logging, editable: false }]);
  await click('benchmark-storage-unlimited');
  await setArchiveLimit('1');
  assert.ok(blocked);
  await click('toggle-archive');
  await click('benchmark.storage.panel');
  assert.equal(archiveLimit().value, '1');
  await click('common.button.discardChange');
  assert.equal(archiveLimit().value, '1');
  await act(async () => confirm?.());
  assert.equal(archiveLimit(), null);
  assert.equal(archiveReads, 1);
  assert.equal(blocked, undefined);
  assert.deepEqual(archiveWrites, []);
});

test('archive save denial retains the draft and prevents repeated writes', async (t) => {
  await mountSettings(t, [logging]);
  await click('benchmark-storage-unlimited');
  await setArchiveLimit('1');
  archiveFailure = 403;
  await click('common.button.save');
  assert.equal(archiveLimit().value, '1');
  assert.equal(archiveLimit().disabled, true);
  assert.match(container.textContent!, /benchmark.storage.permission/);
  assert.equal(findButton('common.button.save')?.disabled, true);
  await click('common.button.discardChange');
  await act(async () => confirm?.());
  assert.equal(findButton('benchmark-storage-unlimited')?.disabled, true);
  await click('settings.debug');
  await click('common.button.save');
  assert.deepEqual(archiveWrites, [1073741824]);
  assert.equal(calls.at(-1)?.method, 'PATCH');
});

test('non-admin access leaves the archive panel hidden and does not query capacity', async (t) => {
  admin = false;
  await mountSettings(t, [logging]);
  assert.equal(findButton('toggle-archive'), undefined);
  assert.equal(archiveReads, 0);
});
