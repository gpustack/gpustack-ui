import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, useEffect } from 'react';
import { createRoot } from 'react-dom/client';

// Framework hooks and core-ui stay stubbed; the contract under test is the
// seam's behaviour against the form store: when it reveals, what it seeds,
// and the bounds each input carries. antd's Form and Button are real so the
// click and the store updates go through the same paths as in the app.
const inputProps: any[] = [];
const StubInput = (props: any) => {
  inputProps.push(props);
  return createElement('span', { className: 'stub-input' }, props.label);
};
mock.module('@gpustack/core-ui', {
  namedExports: {
    InputNumber: StubInput,
    IconFont: () => createElement('i', null)
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
mock.module(new URL('../../config/index.ts', import.meta.url).href, {
  namedExports: {
    LB_RESELECTIONS: {
      min: 0,
      max: 100
    }
  }
});

const dom = new JSDOM('<!doctype html><div id="root"></div>', {
  url: 'http://localhost/'
});
// nwsapi (jsdom's selector engine) crashes compiling one of the class
// selectors antd's lazily injected validation styles carry — a jsdom bug,
// not a component bug. It surfaces through getComputedStyle's sheet
// iteration, so wrap that: on the failing selector, fall back to an inert
// style object.
const rawGetComputedStyle = dom.window.getComputedStyle.bind(dom.window);
dom.window.getComputedStyle = (elt: any, pseudoElt?: any) => {
  try {
    return rawGetComputedStyle(elt, pseudoElt);
  } catch {
    return { getPropertyValue: () => '' } as unknown as CSSStyleDeclaration;
  }
};
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  // antd-style probes prefers-color-scheme at import time through the bare
  // global matchMedia — jsdom ships none, so stub it before any import.
  matchMedia: {
    configurable: true,
    value: (media: string) => ({
      matches: false,
      media,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent: () => false
    })
  },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  SVGElement: { configurable: true, value: dom.window.SVGElement },
  ShadowRoot: { configurable: true, value: dom.window.ShadowRoot },
  Element: { configurable: true, value: dom.window.Element },
  Node: { configurable: true, value: dom.window.Node },
  MutationObserver: { configurable: true, value: dom.window.MutationObserver },
  getComputedStyle: { configurable: true, value: dom.window.getComputedStyle },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
dom.window.matchMedia = (media: string) => ({
  matches: false,
  media,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false
});
// antd observes its trigger for overflow; jsdom ships no ResizeObserver.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Object.defineProperty(globalThis, 'ResizeObserver', {
  configurable: true,
  value: ResizeObserverStub
});
Object.defineProperty(dom.window, 'ResizeObserver', {
  configurable: true,
  value: ResizeObserverStub
});
after(() => dom.window.close());

const { Form } = await import('antd');
const { default: ReselectionBudgetField } =
  await import('../reselection-budget-field.tsx');

let form: any;
const Harness = ({ lb }: { lb: Record<string, any> }) => {
  const [instance] = Form.useForm();
  useEffect(() => {
    form = instance;
  }, [instance]);
  return createElement(
    Form,
    { form: instance, initialValues: { plugins: { lb } } },
    createElement(ReselectionBudgetField, {
      backupCodes: lb.backupCodes,
      creating: lb.creating
    })
  );
};

const render = async (lb: Record<string, any>) => {
  inputProps.length = 0;
  const root = createRoot(dom.window.document.getElementById('root')!);
  await act(async () => root.render(createElement(Harness, { lb })));
  return async () => act(async () => root.unmount());
};

const toggle = () =>
  dom.window.document.querySelector<HTMLButtonElement>('button[aria-expanded]');
const inputs = () => [...dom.window.document.querySelectorAll('.stub-input')];

test('new route budgets are set even when Advanced stays collapsed', async () => {
  const unmount = await render({
    creating: true,
    max_reselections: 2,
    fallback_max_reselections: 2
  });
  try {
    assert.equal(toggle()?.getAttribute('aria-expanded'), 'false');
    assert.equal(form.getFieldValue(['plugins', 'lb', 'max_reselections']), 2);
    assert.equal(
      form.getFieldValue(['plugins', 'lb', 'fallback_max_reselections']),
      2
    );
    await act(async () => toggle()!.click());
    assert.equal(toggle()?.getAttribute('aria-expanded'), 'true');
    const backup = inputProps.at(-1);
    assert.ok(!backup.disabled);
    await act(async () => backup.onChange(0));
    assert.equal(
      form.getFieldValue(['plugins', 'lb', 'fallback_max_reselections']),
      0
    );
    assert.equal(form.getFieldValue(['plugins', 'lb', 'max_reselections']), 2);
  } finally {
    await unmount();
  }
});

test('a route without a budget stays collapsed until the seam is opened', async () => {
  const unmount = await render({ enabled: true, max_reselections: 0 });
  try {
    // An unset or 0 budget is not a reason to reveal the seam.
    assert.ok(toggle(), 'the Advanced toggle is rendered');
    assert.equal(toggle()!.getAttribute('aria-expanded'), 'false');
    // Mounted but hidden: the fields are registered for the watches, which
    // is how a stored budget can reveal the seam once it arrives.
    assert.equal(inputs().length, 2);
    assert.ok(
      inputs().every((node) => node.closest('[style*="display: none"]')),
      'the inputs are hidden while the seam is shut'
    );

    await act(async () => toggle()!.click());
    assert.equal(toggle()?.getAttribute('aria-expanded'), 'true');
    // Revealing settings never overrides the gateway's defaults.
    assert.equal(form.getFieldValue(['plugins', 'lb', 'max_reselections']), 0);
    assert.equal(
      form.getFieldValue(['plugins', 'lb', 'fallback_max_reselections']),
      undefined
    );
    assert.deepEqual(
      inputs().map((node) => node.textContent),
      ['routes.lb.failoverRetries', 'routes.lb.fallbackFailoverRetries']
    );
    assert.ok(
      inputProps.every(
        (props) => props.min === 0 && props.max === 100 && props.precision === 0
      ),
      'every input is a whole number in 0..100'
    );
    assert.ok(!inputProps.at(-1).disabled);
    await act(async () => toggle()!.click());
    assert.equal(toggle()?.getAttribute('aria-expanded'), 'false');
  } finally {
    await unmount();
  }
});

test('a stored budget arriving after mount reveals the seam', async () => {
  // A route opened for edit fills the store after this field mounts: the
  // watches must see the late value, which they only do for registered
  // fields -- hence the fields stay mounted while hidden.
  const unmount = await render({ enabled: true });
  try {
    assert.ok(toggle(), 'nothing stored yet: the seam is shut');
    await act(async () => {
      form.setFieldValue(['plugins', 'lb', 'max_reselections'], 3);
    });
    assert.equal(toggle()?.getAttribute('aria-expanded'), 'true');
    assert.equal(form.getFieldValue(['plugins', 'lb', 'max_reselections']), 3);
    assert.ok(
      inputs().every((node) => !node.closest('[style*="display: none"]')),
      'the inputs are shown'
    );
  } finally {
    await unmount();
  }
});

test('either tier above 0 reveals the seam on load', async () => {
  const unmount = await render({ enabled: true, max_reselections: 4 });
  try {
    assert.equal(toggle()?.getAttribute('aria-expanded'), 'true');
    assert.equal(inputs().length, 2);
    // A stored value is shown as is, never re-seeded.
    assert.equal(form.getFieldValue(['plugins', 'lb', 'max_reselections']), 4);
    // The unset fallback tier is not seeded until the seam is opened.
    assert.equal(
      form.getFieldValue(['plugins', 'lb', 'fallback_max_reselections']),
      undefined
    );
  } finally {
    await unmount();
  }
});

test('a configured backup exposes its independent budget', async () => {
  const unmount = await render({
    backupCodes: '5xx',
    fallback_max_reselections: 2
  });
  try {
    assert.equal(toggle()?.getAttribute('aria-expanded'), 'true');
    assert.ok(!inputProps.at(-1).disabled);
    assert.equal(
      form.getFieldValue(['plugins', 'lb', 'fallback_max_reselections']),
      2
    );
  } finally {
    await unmount();
  }
});
