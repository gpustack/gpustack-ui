import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, beforeEach, mock, test } from 'node:test';
import { act, createElement as h } from 'react';

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

let admin = true;
let version = '2.0.0';
let update: unknown;
let probe: unknown;
const request = mock.fn(async (path: string, options: any) => {
  assert.equal(options.method, 'GET');
  if (path === '/version') return { version: '2.1.0' };
  if (path === '/source-probe' && probe) return probe;
  if (path === '/update/' && update) return update;
  throw Error('sensitive URL');
});
beforeEach(() => {
  admin = true;
  version = '2.0.0';
  probe = { kinds: {} };
  update = undefined;
  request.mock.resetCalls();
});
const useIntl = () => ({
  formatMessage: ({ id }: any, values: any) =>
    [id, values?.version].join(' ').trim()
});
const wrap = ({ children }: any) => children;
const empty = () => null;
mock.module('@umijs/max', {
  namedExports: { request, useIntl, useAccess: () => ({ canSeeAdmin: admin }) }
});
mock.module('jotai', { namedExports: { useAtomValue: () => ({ version }) } });
mock.module('@/atoms/user', { namedExports: { GPUStackVersionAtom: {} } });
mock.module('@ant-design/icons', { namedExports: { SettingOutlined: empty } });
mock.module('@gpustack/core-ui', {
  namedExports: {
    useIntl,
    TextAttribute: wrap,
    IconFont: empty,
    SegmentLine: empty,
    useBodyScroll: () => ({ saveScrollHeight() {}, restoreScrollHeight() {} }),
    FormDrawer: ({ open, children, onCancel }: any) =>
      open
        ? h(
            'div',
            { role: 'dialog' },
            children,
            h('button', { onClick: onCancel, 'aria-label': 'Close' })
          )
        : null
  }
});
mock.module('antd', {
  namedExports: {
    Flex: wrap,
    Typography: { Title: wrap, Text: wrap },
    Tooltip: wrap,
    Button: ({ onClick, children, loading, 'aria-label': label }: any) =>
      h(
        'button',
        { onClick, disabled: loading, 'aria-label': label },
        children
      ),
    Tabs: ({ items, activeKey }: any) =>
      items.find((item: any) => item.key === activeKey)?.children
  }
});
mock.module('antd-style', {
  namedExports: { createStyles: () => () => ({ styles: {} }) }
});
mock.module('@/pages/llmodels/config', {
  namedExports: { catalogSourceTemplate: '' }
});
mock.module('@/pages/kv-cache/config', {
  namedExports: { providerSourceTemplate: '' }
});
const refreshProviders = mock.fn();
mock.module('@/pages/kv-cache/services/provider-catalog', {
  namedExports: { scheduleCacheProvidersRefresh: refreshProviders }
});
mock.module('@/pages/_components/source-config/apis', {
  namedExports: {
    queryOtaSource: empty,
    reloadOtaSource: empty,
    updateOtaSource: empty
  }
});
mock.module('@/pages/_components/source-config/slot-form', {
  defaultExport: ({ slot, onSourceSaved, onSaved }: any) =>
    h('button', {
      'data-slot': slot.kind,
      onClick: () => {
        onSourceSaved?.();
        onSaved();
      }
    })
});

const { createRoot } = await import('react-dom/client');
const { default: Updates } = await import('../general/updates.tsx');
const container = document.getElementById('root')!;
const click = async (selector: string) => {
  await act(async () =>
    container.querySelector<HTMLButtonElement>(selector)!.click()
  );
};
const render = async () => {
  const root = createRoot(container);
  await act(async () => root.render(h(Updates)));
  return async () => act(async () => root.unmount());
};

test('a manual check requests a fresh result and distinguishes legacy and unavailable responses', async (t) => {
  t.after(await render());
  assert.match(container.textContent!, /2\.0\.0/);
  assert.deepEqual(
    request.mock.calls.map((c) => c.arguments[0]),
    ['/source-probe']
  );
  for (const [status, label] of [
    ['available', 'users.version.update 2.1.0'],
    ['current', 'settings.updates.current'],
    ['disabled', 'settings.updates.disabled'],
    ['development', 'settings.updates.development'],
    ['unavailable', 'settings.updates.unavailable'],
    [undefined, 'settings.updates.unconfirmed'],
    ['error', 'settings.updates.unavailable']
  ] as const) {
    update =
      status === 'error'
        ? null
        : {
            status,
            latest_version: status === 'available' ? '2.1.0' : '2.0.0'
          };
    await click('button');
    assert.deepEqual(request.mock.calls.at(-1)?.arguments, [
      '/update/',
      { method: 'GET', params: { refresh: true }, skipErrorHandler: true }
    ]);
    assert.ok(
      container.querySelector('[role="status"]')!.textContent!.startsWith(label)
    );
    assert.doesNotMatch(container.textContent!, /sensitive/);
  }
});

test('each source row explains its purpose and opens its own editor without exposing URLs or errors', async (t) => {
  probe = {
    kinds: {
      catalog: { remote_enabled: true, source_type: 'file' },
      'built-in-backend': {
        remote_enabled: true,
        source_type: 'url',
        url: 'sensitive URL',
        error: 'sensitive error'
      },
      'community-backend': { remote_enabled: false, source_type: 'url' },
      router: { remote_enabled: true, source_type: 'official' }
    }
  };
  t.after(await render());
  assert.equal(request.mock.callCount(), 1);
  const text = container.textContent!;
  for (const key of [
    'common.source.type.file',
    'settings.updates.packaged',
    'settings.updates.customUrl',
    'settings.updates.official',
    'settings.updates.syncFailed'
  ]) {
    assert.ok(text.includes(key));
  }
  assert.doesNotMatch(container.innerHTML, /sensitive/);
  assert.equal(container.querySelectorAll('[data-slot]').length, 0);
  const rows = container.querySelectorAll('li');
  assert.equal(rows.length, 5);
  for (const [kind, title] of [
    ['catalog', 'menu.models.catalog'],
    ['built-in-backend', 'backend.source.builtin.title'],
    ['community-backend', 'backend.source.community.title'],
    ['router', 'backend.source.router.title'],
    ['cache-provider', 'settings.updates.providers']
  ]) {
    const button = `button[aria-label$="${title}"]`;
    const row = container.querySelector(button)!.closest('li')!;
    assert.equal(row.querySelectorAll('button').length, 1);
    assert.ok(row.textContent!.includes(title));
    assert.ok(
      row.textContent!.includes(`settings.updates.${kind}.description`)
    );
    await click(button);
    assert.equal(
      container.querySelector('[data-slot]')?.getAttribute('data-slot'),
      kind
    );
    await click('button[aria-label="Close"]');
  }
  await click('button[aria-label$="menu.models.catalog"]');
  probe = { kinds: { catalog: { remote_enabled: false } } };
  await click('[data-slot="catalog"]');
  assert.doesNotMatch(container.textContent!, /common.source.type.file/);
  assert.equal(refreshProviders.mock.callCount(), 0);
  await click('button[aria-label="Close"]');
  await click('button[aria-label$="settings.updates.providers"]');
  await click('[data-slot="cache-provider"]');
  assert.equal(refreshProviders.mock.callCount(), 1);
});

test('status failures leave manual checks and source management available', async (t) => {
  version = '';
  probe = null;
  t.after(await render());
  assert.match(container.textContent!, /2\.1\.0/);
  assert.match(container.textContent!, /settings.updates.probeFailed/);
  assert.equal(container.querySelectorAll('button[aria-label]').length, 5);
  update = { status: 'current', latest_version: '2.1.0' };
  await click('button');
  assert.match(container.textContent!, /settings.updates.current/);
});

test('no source requests or management actions without platform admin access', async (t) => {
  admin = false;
  t.after(await render());
  assert.equal(request.mock.callCount(), 0);
  assert.equal(container.querySelectorAll('button').length, 0);
  assert.doesNotMatch(container.textContent!, /settings.updates.sources/);
});

test('a slow overview cannot replace the probe read after opening a drawer', async (t) => {
  let resolve!: (value: unknown) => void;
  probe = new Promise((done) => {
    resolve = done;
  });
  t.after(await render());
  probe = { kinds: { catalog: { remote_enabled: true, source_type: 'file' } } };
  await click('button[aria-label$="menu.models.catalog"]');
  await act(async () =>
    resolve({ kinds: { catalog: { remote_enabled: false } } })
  );
  assert.match(container.textContent!, /common.source.type.file/);
  assert.doesNotMatch(container.textContent!, /settings.updates.packaged/);
});
