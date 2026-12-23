import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement as h, type ComponentProps } from 'react';

const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' });
const win = dom.window;
win.matchMedia = (media) => ({
  matches: false,
  media,
  onchange: null,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
  dispatchEvent: () => false
});
Object.assign(globalThis, {
  window: win,
  document: win.document,
  matchMedia: win.matchMedia,
  HTMLElement: win.HTMLElement,
  SVGElement: win.SVGElement,
  ShadowRoot: win.ShadowRoot,
  Element: win.Element,
  Node: win.Node,
  MutationObserver: win.MutationObserver,
  getComputedStyle: win.getComputedStyle,
  IS_REACT_ACT_ENVIRONMENT: true
});
after(() => win.close());

// Keep the real antd inputs and checkboxes. Inline the portal and map the
// design system's select and metadata rows to their controlled HTML peers.
mock.module('@gpustack/core-ui', {
  namedExports: {
    ScrollerModal: ({ title, children, footer }: any) =>
      h('div', null, title, children, footer),
    AutoTooltip: ({ children }: any) => h('span', null, children),
    MetadataList: ({ dataList, children }: any) =>
      h('div', null, ...dataList.map(children)),
    BaseSelect: ({ options, value, onChange }: any) =>
      h(
        'select',
        {
          value,
          onChange: (e) =>
            onChange((e.currentTarget as HTMLSelectElement).value)
        },
        ...options.map((o: any) => h('option', { value: o.value }, o.label))
      )
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      locale: 'en-US',
      formatMessage: ({ id }: any, args: any = {}) =>
        [id, ...Object.values(args)].join(' ')
    })
  }
});
mock.module(new URL('../../../config/index.ts', import.meta.url).href, {
  namedExports: {
    LB_GROUP_NAME_PATTERN: /^[a-z][a-z0-9-]{0,62}$/,
    LB_HEADER_MATCH_TYPE: { exact: 'exact', prefix: 'prefix' },
    LB_GROUP_CONTEXT_TYPE: { bytes: 'bytes', tokens: 'tokens' },
    LB_GROUP_AUTO_NAME: 'group-',
    LB_DEFAULT_GROUP_NAME: 'default',
    LB_HEADER_MATCH_OPTIONS: [
      { label: 'exact', value: 'exact' },
      { label: 'prefix', value: 'prefix' }
    ]
  }
});

const { createRoot } = await import('react-dom/client');
const { default: RuleEditor } = await import('../rule-editor.tsx');
const container = document.getElementById('root')!;
const props = {
  isNew: true,
  group: { name: 'group-1', headers: [], hasImage: null, context: null },
  isDefault: false,
  weighted: true,
  policyLabel: 'session affinity',
  targets: [
    { index: 1, label: 'Alpha', weight: 3 },
    { index: 4, label: 'Bravo', weight: 1 }
  ],
  selected: [],
  others: [1, 4],
  onCancel: () => {}
};
async function render(
  overrides: Partial<ComponentProps<typeof RuleEditor>> = {}
) {
  const onDone = mock.fn();
  const root = createRoot(container);
  await act(async () =>
    root.render(h(RuleEditor, { ...props, ...overrides, onDone }))
  );
  return { onDone, unmount: () => act(async () => root.unmount()) };
}
async function click(text: string) {
  const el = [...container.querySelectorAll<HTMLElement>('button,label')].find(
    (e) => e.textContent === text
  );
  assert.ok(el, 'expected control: ' + text);
  await act(async () => el.click());
}
const save = () => click('common.button.confirm');
const alert = () => container.querySelector('[role="alert"]')?.textContent;

test('adding a rule previews weighted shares and prevents removing every remaining target', async () => {
  const { onDone, unmount } = await render();
  try {
    assert.equal(container.querySelector('details,#route-group-name'), null);
    assert.doesNotMatch(container.textContent!, /group-1/);
    await save();
    assert.equal(alert(), 'routes.lb.ruleEditor.needTarget');
    await click('Alpha');
    assert.match(container.textContent!, /Alpha 100%/);
    await click('Bravo');
    assert.match(container.textContent!, /Alpha 75%Bravo 25%/);
    await click('routes.lb.ruleEditor.share Alpha');
    await click('routes.lb.ruleEditor.share Bravo');
    await save();
    assert.equal(alert(), 'routes.lb.ruleEditor.emptyDefault');
    assert.equal(onDone.mock.callCount(), 0);
    await click('routes.lb.ruleEditor.share Bravo');
    await save();
    assert.deepEqual(onDone.mock.calls[0].arguments, [
      { ...props.group, hasImage: true },
      [1, 4],
      [4]
    ]);
  } finally {
    await unmount();
  }
});

test('a second condition is required to be valid and can be removed without changing the first', async () => {
  const { onDone, unmount } = await render({ selected: [4] });
  try {
    await click('routes.lb.ruleEditor.addCondition');
    await save();
    assert.equal(alert(), 'routes.lb.ruleEditor.invalidBound');
    assert.equal(onDone.mock.callCount(), 0);
    const remove = container.querySelector<HTMLElement>(
      '[aria-label="routes.lb.ruleEditor.remove 2"]'
    )!;
    await act(async () => remove.click());
    await save();
    assert.deepEqual(onDone.mock.calls[0].arguments, [
      { ...props.group, hasImage: true },
      [4],
      [1, 4]
    ]);
  } finally {
    await unmount();
  }
});

test('editing other requests keeps their legacy name and shows policy instead of weights', async () => {
  const group = { ...props.group, name: 'regular' };
  const { onDone, unmount } = await render({
    group,
    isDefault: true,
    isNew: false,
    weighted: false,
    selected: [1, 4]
  });
  try {
    assert.equal(container.querySelector('select,details'), null);
    assert.match(container.textContent!, /session affinity/);
    assert.doesNotMatch(container.textContent!, /%|ruleEditor.share/);
    await click('Bravo');
    await save();
    assert.deepEqual(onDone.mock.calls[0].arguments, [group, [1], [1]]);
  } finally {
    await unmount();
  }
});

test('changing the selection keeps the stored rule ID and all predicates without exposing the ID', async () => {
  const group = {
    name: 'legacy',
    hasImage: false,
    headers: [{ type: 'prefix' as const, name: 'X-Region', value: 'west-' }],
    context: { type: 'tokens' as const, min: 0, max: 8192 }
  };
  const { onDone, unmount } = await render({
    group,
    isNew: false,
    selected: [4]
  });
  try {
    assert.equal(container.querySelector('details,#route-group-name'), null);
    assert.doesNotMatch(container.textContent!, /legacy/);
    await click('Alpha');
    await save();
    assert.deepEqual(onDone.mock.calls[0].arguments, [group, [1, 4], [1, 4]]);
  } finally {
    await unmount();
  }
});
