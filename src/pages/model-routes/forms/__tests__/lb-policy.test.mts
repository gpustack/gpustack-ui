import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, Fragment, createElement as h } from 'react';

// Exercise real antd form registration, controls and preservation across
// modes. The decision service's provider picker has a separate test suite.
const dom = new JSDOM('<div id="root"></div>');
const { window } = dom;
const { document } = window;
window.matchMedia = (media) => ({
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
for (const [key, value] of Object.entries({
  window,
  document,
  navigator: window.navigator,
  matchMedia: window.matchMedia,
  HTMLElement: window.HTMLElement,
  SVGElement: window.SVGElement,
  Element: window.Element,
  ShadowRoot: window.ShadowRoot,
  Node: window.Node,
  MutationObserver: window.MutationObserver,
  ResizeObserver: ResizeObserverStub,
  IS_REACT_ACT_ENVIRONMENT: true,
  getComputedStyle: window.getComputedStyle.bind(window)
})) {
  Object.defineProperty(globalThis, key, { configurable: true, value });
}
after(() => window.close());
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: any, params?: any) => id + (params?.index || '')
    })
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    icons: {},
    CardRadioGroup: ({ value, options, onChange }: any) =>
      h(
        'div',
        { role: 'radiogroup' },
        options.map((option: any) =>
          h(
            'button',
            {
              type: 'button',
              role: 'radio',
              key: option.value,
              'aria-checked': value === option.value,
              onClick: () => onChange(option.value)
            },
            option.label,
            option.description
          )
        )
      ),
    ThemeTag: 'span',
    AutoTooltip: ({ children }: any) => children,
    BaseSelect: () => null,
    ScrollerModal: ({ children, open, footer }: any) =>
      open ? h('div', { role: 'dialog' }, children, footer) : null,
    MetadataList: ({ children, dataList }: any) =>
      dataList.map((row: any, i: number) =>
        h(Fragment, { key: i }, children(row, i))
      )
  }
});
mock.module(
  new URL(
    '../../components/lb-policy/decision-service-fields.tsx',
    import.meta.url
  ).href,
  {
    defaultExport: () => null
  }
);
mock.module(new URL('../../config/index.ts', import.meta.url).href, {
  namedExports: {
    LB_FORM_MODE: { weighted: 'weighted', policy: 'policy' },
    LB_POLICY_PLUGINS: {
      'session-affinity': { titleId: 'session', tipsId: 'session.tips' },
      'least-load': { titleId: 'load', tipsId: 'load.tips' },
      'decision-service': { titleId: 'decision', tipsId: 'decision.tips' }
    },
    DEFAULT_SESSION_KEYS: [
      { type: 'header', key: 'session-id' },
      { type: 'bodyKey', key: 'prompt_cache_key' }
    ],
    SESSION_KEY_SOURCE: { header: 'header', bodyKey: 'bodyKey' },
    POLICY_WEIGHT_CONFIG: {
      influence: { min: 0.1, max: 2, step: 0.1, defaultValue: 1 }
    }
  }
});
const { createRoot } = await import('react-dom/client');
const { Form } = await import('antd');
const { default: LbPolicySection } = await import('../lb-policy.tsx');

async function setup() {
  const root = createRoot(document.getElementById('root')!);
  let form: ReturnType<typeof Form.useForm>[0];
  const Harness = () => {
    [form] = Form.useForm();
    return h(
      Form,
      {
        form,
        initialValues: {
          lb_policy_mode: 'weighted',
          plugins: {
            'least-load': { enabled: false, weight: 1.6 },
            lb: { groups: [{ name: 'default' }] }
          }
        }
      },
      h(LbPolicySection, {
        getTargetModelNames: () => [],
        onModeChange: (value: string) =>
          form.setFieldValue('lb_policy_mode', value)
      })
    );
  };
  await act(async () => root.render(h(Harness)));
  return { form: form!, unmount: () => act(async () => root.unmount()) };
}

const click = async (selector: string) => {
  const el = document.querySelector<HTMLElement>(selector);
  assert.ok(el, selector);
  await act(async () => el.click());
};
const selectMode = (index: number) =>
  click('[role="radio"]:nth-of-type(' + index + ')');
const hint = () => document.querySelector('[aria-live="polite"]')?.textContent;
const typeValue = (input: HTMLInputElement, value: string) =>
  act(async () => {
    input.focus();
    Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value'
    )!.set!.call(input, value);
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });

test('mode and influence controls keep saved weights and group definitions while switching', async () => {
  const { form, unmount } = await setup();
  try {
    const cards = document.querySelectorAll<HTMLElement>('[role="radio"]');
    assert.equal(cards.length, 2);
    assert.match(cards[0].textContent!, /weighted.tips/);
    assert.match(cards[1].textContent!, /policy.tips/);
    assert.equal(cards[0].getAttribute('aria-checked'), 'true');
    await selectMode(2);
    assert.equal(hint(), 'routes.lb.routeBy.rr.tips');
    await click('button[aria-label="load"]');
    assert.equal(hint(), '');
    await click('input[type="checkbox"]');
    assert.equal(hint(), 'routes.lb.showWeight.tips');
    const influence = () =>
      document.querySelector<HTMLInputElement>(
        'input[aria-label="load routes.lb.influence"]'
      );
    assert.equal(influence()?.value, '1.6');
    await selectMode(1);
    assert.equal(influence(), null);
    await selectMode(2);
    assert.equal(influence()?.value, '1.6');
    assert.deepEqual(form.getFieldValue('plugins'), {
      'least-load': { enabled: true, weight: 1.6 },
      lb: { groups: [{ name: 'default' }] }
    });
  } finally {
    await unmount();
  }
});

test('clearing an influence removes the override and displays the plugin default', async () => {
  const { form, unmount } = await setup();
  try {
    await selectMode(2);
    await click('button[aria-label="load"]');
    await click('input[type="checkbox"]');
    const input = document.querySelector<HTMLInputElement>(
      'input[aria-label="load routes.lb.influence"]'
    );
    assert.ok(input);
    assert.equal(input.value, '1.6');
    await typeValue(input, '');
    await act(async () => input.blur());
    assert.equal(
      form.getFieldValue(['plugins', 'least-load', 'weight']),
      undefined
    );
    assert.equal(Number(input.value), 1);
  } finally {
    await unmount();
  }
});

test('edited session keys trim on blur, keep their order on save and revert on cancel', async () => {
  const { form, unmount } = await setup();
  try {
    await selectMode(2);
    await click('button[aria-label="session"]');
    const keys = () =>
      form.getFieldValue(['plugins', 'session-affinity', 'sessionKeys']);
    assert.equal(keys()[0].key, 'session-id');
    const reorder = async () => {
      await click('button[aria-label="common.button.edit session"]');
      const input = document.querySelector<HTMLInputElement>(
        'input[aria-label="routes.lb.sessionKeys.key1"]'
      );
      assert.ok(input);
      assert.equal(input.value, 'session-id');
      await typeValue(input, '  x-client-id  ');
      assert.equal(input.value, '  x-client-id  ');
      await act(async () => input.blur());
      assert.equal(input.value, 'x-client-id');
      await click('button[aria-label="routes.lb.sessionKeys.down1"]');
      assert.equal(keys()[0].type, 'bodyKey');
    };
    await reorder();
    await click('[role="dialog"] button.ant-btn-default');
    assert.equal(keys()[0].key, 'session-id');
    await reorder();
    await click('[role="dialog"] button.ant-btn-primary');
    assert.deepEqual(keys(), [
      { type: 'bodyKey', key: 'prompt_cache_key' },
      { type: 'header', key: 'x-client-id' }
    ]);
    await click('button[aria-label="session"]');
    assert.equal(hint(), 'routes.lb.routeBy.rr.tips');
    await click('button[aria-label="session"]');
    assert.equal(keys()[0].key, 'prompt_cache_key');
  } finally {
    await unmount();
  }
});

test('arrow keys change the mode and move focus to the selected card', async () => {
  const { form, unmount } = await setup();
  try {
    const cards = document.querySelectorAll<HTMLElement>('[role="radio"]');
    cards[0].focus();
    await act(async () => {
      cards[0].dispatchEvent(
        new window.KeyboardEvent('keydown', {
          key: 'ArrowRight',
          bubbles: true
        })
      );
    });
    assert.equal(form.getFieldValue('lb_policy_mode'), 'policy');
    assert.equal(document.activeElement, cards[1]);
  } finally {
    await unmount();
  }
});
