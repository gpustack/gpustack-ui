import type { FormInstance } from 'antd';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement as h } from 'react';
import type {
  LbGroupFormItem,
  RouteTargetFormItem
} from '../../../config/types.ts';

const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' });
const win = dom.window;
const computedStyle = win.getComputedStyle.bind(win);
// The modal checks the scrollbar pseudo-element, unsupported by JSDOM.
win.getComputedStyle = (el) => {
  try {
    return computedStyle(el);
  } catch {
    // JSDOM's selector engine cannot parse some antd validation selectors.
    return (el as HTMLElement).style;
  }
};
win.matchMedia = (media) => ({
  matches: false,
  media,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false
});
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Object.assign(globalThis, {
  window: win,
  document: win.document,
  matchMedia: win.matchMedia,
  getComputedStyle: win.getComputedStyle,
  HTMLElement: win.HTMLElement,
  SVGElement: win.SVGElement,
  Element: win.Element,
  Node: win.Node,
  MutationObserver: win.MutationObserver,
  ShadowRoot: win.ShadowRoot,
  ResizeObserver: ResizeObserverStub,
  IS_REACT_ACT_ENVIRONMENT: true
});
after(() => win.close());

// Keep the form, rule editor, preview modal and all routing logic real.
// Only the shell and the design system's field wrappers are inlined.
mock.module('@gpustack/core-ui', {
  namedExports: {
    ScrollerModal: ({ children, footer }: any) =>
      h('section', null, children, footer),
    AutoTooltip: ({ children }: any) => h('span', null, children),
    MetadataList: ({ dataList, children }: any) =>
      h('div', null, ...dataList.map(children)),
    BaseSelect: ({ value }: any) => h('span', null, value)
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      locale: 'en-US',
      formatNumber: String,
      formatMessage: ({ id }: any, args: any = {}) =>
        [id, ...Object.values(args)].join(' ')
    })
  }
});
mock.module(new URL('../../../config/index.ts', import.meta.url).href, {
  namedExports: {
    LB_FORM_MODE: { weighted: 'weighted', policy: 'policy' },
    LB_POLICY_PLUGINS: { 'least-load': { titleId: 'least-load' } },
    LB_GROUP_NAME_PATTERN: /^[a-z][a-z0-9-]{0,62}$/,
    LB_HEADER_MATCH_TYPE: { exact: 'exact', prefix: 'prefix' },
    LB_GROUP_CONTEXT_TYPE: { bytes: 'bytes', tokens: 'tokens' },
    LB_GROUP_AUTO_NAME: 'group-',
    LB_DEFAULT_GROUP_NAME: 'default',
    LB_HEADER_MATCH_OPTIONS: []
  }
});

const { createRoot } = await import('react-dom/client');
const { Form } = await import('antd');
const { default: TargetGroupsSection } =
  await import('../target-groups-section.tsx');
const { toFormGroups } = await import('../../../utils/lb-groups.ts');

const groupsPath = ['plugins', 'lb', 'groups'];
const groups = toFormGroups([
  { name: 'vision', match: { has_image: true } },
  { name: 'long', match: { context_tokens: { min: 8192 } } },
  { name: 'regular', match: {} }
]);
const targets: RouteTargetFormItem[] = [
  { id: 8, model_id: 2, groups: ['vision', 'regular'], weight: 3 },
  {
    id: 9,
    model_id: 7,
    groups: [],
    weight: 0,
    fallback_status_codes: ['4xx', '5xx']
  },
  { id: 10, provider_id: 4, groups: ['long', 'regular'], weight: 1 }
];

async function mount() {
  const root = createRoot(document.getElementById('root')!);
  let form!: FormInstance;
  function Harness({ preview }: { preview: boolean }) {
    [form] = Form.useForm();
    return h(
      Form,
      {
        form,
        initialValues: {
          plugins: { lb: { groups } },
          targets,
          fallback_target: { id: 9 }
        }
      },
      h(TargetGroupsSection, {
        preview,
        closePreview: () => {},
        info: { labels: ['Alpha', 'Standby', 'Bravo'] }
      })
    );
  }
  const render = async (preview: boolean) =>
    act(async () => root.render(h(Harness, { preview })));
  await render(false);
  return {
    form,
    render,
    order: () =>
      (form.getFieldValue(groupsPath) as LbGroupFormItem[]).map((g) => g.name),
    members: () =>
      (form.getFieldValue('targets') as RouteTargetFormItem[]).map(
        (row) => row.groups
      ),
    unmount: () => act(async () => root.unmount())
  };
}

async function click(name: string) {
  const el = [...document.querySelectorAll<HTMLElement>('button,label')].find(
    (e) => e.getAttribute('aria-label') === name || e.textContent === name
  );
  assert.ok(el, 'expected control: ' + name);
  await act(async () => el.click());
}

test('the preview uses the first matching rule after reordering, and undo keeps a later weight edit', async () => {
  const { form, render, order, unmount } = await mount();
  try {
    await click('routes.lb.preview.down 1');
    assert.deepEqual(order(), ['long', 'vision', 'regular']);
    await render(true);
    await click('routes.lb.preview.both');
    const result = () =>
      document.querySelector('[role="dialog"] [aria-live="polite"]')!
        .textContent!;
    assert.match(result(), /routes.lb.preview.hit 1/);
    assert.match(result(), /Bravo\s+100%/);
    assert.doesNotMatch(result(), /Alpha/);
    assert.match(result(), /routes.lb.preview.errors 4xx or 5xx Standby/);
    await act(async () =>
      form.setFieldValue(['targets', 1, 'fallback_status_codes'], ['5xx'])
    );
    assert.match(result(), /routes.lb.preview.errors 5xx Standby/);
    assert.doesNotMatch(result(), /4xx/);
    await click('routes.lb.preview.unavailable');
    assert.match(result(), /routes.lb.preview.toBackup Standby/);
    await render(false);
    await act(async () => form.setFieldValue(['targets', 0, 'weight'], 5));
    await click('routes.lb.preview.undo');
    assert.deepEqual(order(), ['vision', 'long', 'regular']);
    assert.equal(form.getFieldValue(['targets', 0, 'weight']), 5);
  } finally {
    await unmount();
  }
});

test('the rule editor updates both memberships in the same form and undo retains later target changes', async () => {
  const { form, members, unmount } = await mount();
  try {
    await click('common.button.edit routes.lb.groups.image.yes');
    assert.ok(
      ![...document.querySelectorAll('label')].some(
        (label) => label.textContent === 'Standby'
      )
    );
    await click('Bravo');
    await click('routes.lb.ruleEditor.share Alpha');
    await click('common.button.confirm');
    assert.deepEqual(members(), [
      ['vision'],
      [],
      ['long', 'regular', 'vision']
    ]);
    assert.match(
      document.querySelector('tbody tr')!.textContent!,
      /Alpha75%Bravo25%/
    );
    await act(async () => {
      await form.validateFields([groupsPath]);
    });
    await act(async () =>
      form.setFieldValue(['targets', 2, 'max_running_requests'], 17)
    );
    await click('routes.lb.preview.undo');
    assert.deepEqual(
      members(),
      targets.map((t) => t.groups)
    );
    assert.equal(
      form.getFieldValue(['targets', 2, 'max_running_requests']),
      17
    );
    assert.deepEqual(form.getFieldValue(['targets', 1]), targets[1]);
  } finally {
    await unmount();
  }
});
