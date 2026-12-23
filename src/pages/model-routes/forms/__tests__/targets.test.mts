import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, useEffect, useRef } from 'react';

const dep = (id: number, ready: number) => ({
  label: 'dep-' + id,
  value: id,
  replicaCounts: { ready, total: 3 },
  data: { model_id: id, parentId: 'deployments' }
});
const sources = [
  {
    value: 'deployments',
    label: 'Local',
    children: [dep(3, 3), dep(4, 0), dep(5, 1)]
  },
  {
    value: 7,
    label: 'Remote',
    children: [
      {
        label: 'flash',
        value: 'flash',
        data: { provider_id: 7, overridden_model_name: 'flash' }
      }
    ]
  }
];

let pickerProps: any;
mock.module('@gpustack/core-ui', {
  namedExports: {
    icons: {},
    AutoTooltip: ({ children }: any) => createElement('span', null, children),
    InputNumber: () => null,
    Cascader: (props: any) => {
      pickerProps = props;
      const { options, onChange, autoFocus, defaultOpen, size } = props;
      // The real picker reads these defaults at mount, not on every render.
      const initial = useRef({ autoFocus, defaultOpen }).current;
      return createElement(
        'button',
        {
          type: 'button',
          className: 'pick',
          'data-size': size,
          'data-focus': !!initial.autoFocus,
          'data-open': !!initial.defaultOpen,
          onClick: () => onChange([], [options[0], options[0].children[0]])
        },
        'choose'
      );
    }
  }
});
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module(
  new URL(
    '../../../maas-provider/components/provider-logo.tsx',
    import.meta.url
  ).href,
  { defaultExport: () => null }
);
mock.module(
  new URL('../../../llmodels/config/index.ts', import.meta.url).href,
  { namedExports: { modelCategoriesMap: { decision: 'decision' } } }
);
mock.module(new URL('../../../../config/index.ts', import.meta.url).href, {
  namedExports: {
    PageAction: { CREATE: 'create', EDIT: 'edit' },
    StatusMaps: {}
  }
});
mock.module(
  new URL('../../hooks/use-target-source-models.tsx', import.meta.url).href,
  {
    defaultExport: () => ({
      sourceModels: sources,
      fetchSourceModels: () => {}
    })
  }
);
mock.module(new URL('../target-performance.tsx', import.meta.url).href, {
  defaultExport: () => null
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
dom.window.getComputedStyle = (elt: any) => {
  try {
    return rawGetComputedStyle(elt);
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

const { createRoot } = await import('react-dom/client');
const { Form } = await import('antd');

const {
  default: Targets,
  TargetActions,
  TargetSummary
} = await import('../targets.tsx');
const { default: Context } = await import('../../config/form-context.ts');
let form: any;
let latest: unknown[] = [];
const rule = { name: 'default', headers: [], context: null, hasImage: null };
function Harness({ action, values }: any) {
  const [instance] = Form.useForm();
  const ref = useRef<any>(null);
  useEffect(() => {
    form = instance;
  }, [instance]);
  return createElement(
    Context.Provider,
    { value: { action } },
    createElement(
      Form,
      { form: instance, initialValues: values },
      createElement(TargetActions, {
        onAdd: (backup) => ref.current.addTarget(backup)
      }),
      createElement('div', { id: 'summary' }, createElement(TargetSummary)),
      createElement(Targets, {
        ref,
        onTargetLabelsChange: (labels: string[], ready?: unknown[]) => {
          latest = [labels, ready];
        }
      })
    )
  );
}
// Ant batches form watchers into the next task.
const flushForm = async () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
const render = async (action: string, values: any) => {
  const root = createRoot(document.getElementById('root')!);
  await act(async () =>
    root.render(createElement(Harness, { action, values }))
  );
  return async () => act(async () => root.unmount());
};

const addPrimary = '[data-field="targets_add"]';
const addBackup = '[data-field="targets_add_backup"]';
const rows = () => Array.from(document.querySelectorAll('tr.ant-table-row'));
const targets = () => form.getFieldValue('targets');
const click = async (selector: string, parent: ParentNode = document) => {
  const button = parent.querySelector<HTMLButtonElement>(selector);
  assert.ok(button, selector);
  assert.ok(!button.disabled, selector);
  await act(async () => button.click());
  await flushForm();
};
async function addInline(selector: string, index: number) {
  await click(selector);
  assert.equal(document.querySelector('.ant-modal'), null);
  const picker = rows()[index]?.querySelector<HTMLButtonElement>('button.pick');
  assert.ok(picker);
  assert.equal(picker.dataset.size, 'small');
  assert.equal(picker.dataset.focus, 'true');
  assert.equal(picker.dataset.open, 'true');
}

test('creating a route starts with one primary row and model selection preserves the default rule', async () => {
  const done = await render('create', { plugins: { lb: { groups: [rule] } } });
  try {
    assert.equal(targets().length, 1);
    assert.deepEqual(targets()[0].groups, ['default']);
    await flushForm();
    assert.deepEqual(latest, [[''], [undefined]]);
    await act(async () =>
      document.querySelector<HTMLButtonElement>('button.pick')!.click()
    );
    await flushForm();
    assert.equal(targets()[0].model_id, 3);
    assert.match(
      document.getElementById('summary')!.textContent!,
      /primary 1 · routes.form.target.fallback 0/
    );
    assert.deepEqual(targets()[0].groups, ['default']);
    assert.deepEqual(latest, [['dep-3'], [true]]);
  } finally {
    await done();
  }
});

test('browsing a different source survives form updates and selecting a model replaces the saved source', async () => {
  const done = await render('edit', {
    targets: [{ id: 1, model_id: 3, weight: 100 }]
  });
  const edit = () =>
    click('button[aria-label^="common.button.edit routes.form.target.model "]');
  try {
    await edit();
    const { value, styles } = pickerProps;
    assert.equal(pickerProps.expandTrigger, 'click');
    assert.ok(styles.popup.list.height);
    assert.deepEqual(value, ['deployments', 3]);

    // Cascader reactivates the saved branch when its value reference changes.
    await act(async () => form.setFieldValue(['targets', 0, 'weight'], 75));
    await flushForm();
    assert.equal(pickerProps.value, value);
    const remote = pickerProps.options[1];
    await act(async () =>
      pickerProps.onChange([7, 'flash'], [remote, remote.children[0]])
    );
    await flushForm();
    assert.equal(targets()[0].model_id, undefined);
    assert.equal(targets()[0].provider_id, 7);
    assert.equal(targets()[0].overridden_model_name, 'flash');

    await edit();
    assert.deepEqual(pickerProps.value, [7, 'flash']);
    assert.equal(
      pickerProps.styles.popup.list.height,
      styles.popup.list.height
    );
    await click('button.pick');
    assert.equal(targets()[0].model_id, 3);
    assert.equal(targets()[0].provider_id, undefined);
    assert.equal(targets()[0].overridden_model_name, null);
    assert.equal(targets()[0].weight, 75);
  } finally {
    await done();
  }
});

test('edits use form indices after visual role sorting and preserve externally changed rules', async () => {
  const backup = { id: 4, model_id: 4, weight: 0 };
  const primary = { id: 3, model_id: 3, weight: 50 };
  const done = await render('edit', {
    targets: [backup, primary],
    fallback_target: backup
  });
  try {
    const rows = [...document.querySelectorAll('tr.ant-table-row')];
    assert.equal(rows.length, 2);
    assert.match(rows[0].textContent || '', /dep-3/);
    assert.match(
      document.getElementById('summary')!.textContent!,
      /primary 1 · routes.form.target.fallback 1/
    );
    assert.match(rows[1].textContent || '', /dep-4/);
    assert.deepEqual(latest, [
      ['dep-4', 'dep-3'],
      [false, true]
    ]);
    await act(async () =>
      form.setFieldValue('targets', [
        backup,
        { ...primary, groups: ['images'], weight: 65 }
      ])
    );
    await flushForm();
    assert.match(rows[0].textContent || '', /65/);
    assert.equal(
      document.querySelector('[data-field="targets_add_backup"]'),
      null
    );
    await act(async () => form.validateFields().then(() => {}));
    assert.deepEqual(form.getFieldValue('targets')[1].groups, ['images']);
  } finally {
    await done();
  }
});

test('inline weight and request limit edits update the primary in a role-sorted table', async () => {
  const backup = { id: 4, model_id: 4, weight: 0 };
  const primary = { id: 3, model_id: 3, weight: 50 };
  const done = await render('edit', {
    targets: [backup, primary],
    fallback_target: backup
  });
  try {
    for (const [field, initial, next] of [
      ['weight', '50', '75'],
      ['maxRunningRequests', '', '12']
    ]) {
      const label = 'common.button.edit routes.form.target.' + field + ' dep-3';
      await click(`button[aria-label="${label}"]`, rows()[0]);
      const input = rows()[0].querySelector<HTMLInputElement>(
        `input[aria-label="${label}"]`
      );
      assert.ok(input);
      assert.equal(input.value, initial);
      await act(async () => {
        Object.getOwnPropertyDescriptor(
          dom.window.HTMLInputElement.prototype,
          'value'
        )!.set!.call(input, next);
        input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
      });
      await act(async () => input.blur());
      await flushForm();
      assert.ok(!rows()[0].querySelector('input'));
    }
    assert.deepEqual(targets(), [
      backup,
      { ...primary, weight: 75, max_running_requests: 12 }
    ]);
  } finally {
    await done();
  }
});

test('adding a primary focuses the seeded blank and repeated clicks never create duplicate drafts', async () => {
  const done = await render('create', { plugins: { lb: { groups: [rule] } } });
  try {
    await flushForm();
    const seed = targets()[0].rowKey;
    await addInline(addPrimary, 0);
    await addInline(addPrimary, 0);
    assert.equal(rows().length, 1);
    assert.equal(targets()[0].rowKey, seed);
    await click('button.pick');
    await addInline(addPrimary, 1);
    await addInline(addPrimary, 1);
    assert.equal(rows().length, 2);
    await click('button.pick');
    const [first, second] = targets();
    assert.notEqual(first.rowKey, second.rowKey);
    assert.equal(first.model_id, 3);
    assert.equal(second.model_id, 4);
    assert.equal(second.weight, 100);
    assert.deepEqual(second.groups, ['default']);
    await act(async () => form.validateFields().then(() => {}));
  } finally {
    await done();
  }
});

const primary = { id: 3, model_id: 3, weight: 50, groups: ['images'] };
const images = { ...rule, name: 'images', hasImage: true };
const other = { ...rule, name: 'ordinary' };

for (const { name, groups, expected } of [
  { name: 'named catch-all', groups: [images, other], expected: ['ordinary'] },
  { name: 'implicit unmatched requests', groups: [images], expected: [] }
]) {
  test(
    'a new primary joins only ' +
      name +
      ' and appears before the existing backup',
    async () => {
      const standby = { id: 4, model_id: 4, weight: 0 };
      const done = await render('edit', {
        targets: [standby, primary],
        fallback_target: standby,
        plugins: { lb: { groups } }
      });
      try {
        await addInline(addPrimary, 1);
        assert.match(rows()[2].textContent || '', /dep-4/);
        await click('button.pick');
        assert.deepEqual(
          targets().find((row: any) => row.id === 3),
          primary
        );
        const added = targets().find((row: any) => row.model_id === 5);
        assert.deepEqual(added.groups ?? [], expected);
        assert.equal(added.weight, 100);
        assert.match(rows()[1].textContent || '', /dep-5/);
        assert.deepEqual(form.getFieldValue('fallback_target'), standby);
        assert.deepEqual(
          form.getFieldValue(['plugins', 'lb', 'groups']),
          groups
        );
        await act(async () => form.validateFields().then(() => {}));
      } finally {
        await done();
      }
    }
  );
}

test('a pending primary uses the current catch-all when its model is chosen', async () => {
  const done = await render('edit', {
    targets: [primary],
    plugins: { lb: { groups: [images] } }
  });
  try {
    await addInline(addPrimary, 1);
    await act(async () =>
      form.setFieldValue(['plugins', 'lb', 'groups'], [images, other])
    );
    await flushForm();
    await click('button.pick');
    assert.deepEqual(targets()[0], primary);
    assert.deepEqual(targets()[1].groups, ['ordinary']);
  } finally {
    await done();
  }
});

test('an inline backup has a stable identity, no primary weight and no rule membership', async () => {
  const done = await render('edit', {
    targets: [primary],
    plugins: { lb: { groups: [images, other] } }
  });
  try {
    await addInline(addBackup, 1);
    const blank = targets()[1];
    assert.ok(blank.rowKey != null);
    assert.equal(blank.model_id, undefined);
    assert.equal(blank.weight, 0);
    assert.deepEqual(blank.groups ?? [], []);
    assert.equal(form.getFieldValue('fallback_target').rowKey, blank.rowKey);
    assert.equal(document.querySelector(addBackup), null);
    await act(async () => {
      await assert.rejects(form.validateFields());
    });
    assert.deepEqual(form.getFieldError('targets'), [
      'providers.form.rules.model'
    ]);
    assert.match(
      document.getElementById('summary')!.textContent!,
      /primary 1 · routes.form.target.fallback 0/
    );
    await click('button.pick');
    const [first, second] = targets();
    assert.deepEqual(first, primary);
    assert.equal(second.model_id, 4);
    assert.equal(second.weight, 0);
    assert.deepEqual(second.groups ?? [], []);
    assert.equal(form.getFieldValue('fallback_target').rowKey, blank.rowKey);
    assert.equal(form.getFieldValue('fallback_target').model_id, 4);
    await act(async () => form.validateFields().then(() => {}));
  } finally {
    await done();
  }
});

test('adding a primary while a backup is pending keeps the two drafts independent', async () => {
  const done = await render('edit', {
    targets: [primary],
    plugins: { lb: { groups: [images, other] } }
  });
  try {
    await addInline(addBackup, 1);
    const backupKey = form.getFieldValue('fallback_target').rowKey;
    await addInline(addPrimary, 1);
    assert.equal(rows().length, 3);
    assert.ok(
      rows()[0].querySelector<HTMLButtonElement>(
        'button[aria-label^="routes.form.target.remove"]'
      )?.disabled
    );
    await click('button.pick', rows()[1]);
    await click('button.pick', rows()[2]);
    const added = targets().find((row: any) => row.model_id === 4);
    assert.deepEqual(added.groups, ['ordinary']);
    assert.notEqual(added.rowKey, backupKey);
    assert.equal(form.getFieldValue('fallback_target').rowKey, backupKey);
    assert.equal(form.getFieldValue('fallback_target').model_id, 5);
    await act(async () => form.validateFields().then(() => {}));
  } finally {
    await done();
  }
});

test('blank primaries and backups can be removed in place without losing the selected primary', async () => {
  const done = await render('edit', {
    targets: [primary],
    plugins: { lb: { groups: [images, other] } }
  });
  try {
    for (const selector of [addPrimary, addBackup]) {
      await addInline(selector, 1);
      await click('button[aria-label^="routes.form.target.remove"]', rows()[1]);
      assert.equal(document.querySelector('.ant-modal'), null);
      assert.deepEqual(targets(), [primary]);
      assert.ok(!form.getFieldValue('fallback_target'));
      assert.ok(document.querySelector(addBackup));
    }
  } finally {
    await done();
  }
});

test('removing a primary that is the last member of a rule is blocked', async () => {
  const member = { id: 3, model_id: 3, weight: 50, groups: ['images'] };
  const other = { id: 4, model_id: 4, weight: 20, groups: ['default'] };
  const groups = [{ ...rule, name: 'images', hasImage: true }, rule];
  const done = await render('edit', {
    targets: [member, other],
    plugins: { lb: { groups } }
  });
  try {
    await act(async () =>
      document
        .querySelector<HTMLButtonElement>(
          'button[aria-label="routes.form.target.remove dep-3"]'
        )!
        .click()
    );
    assert.ok(
      document.querySelector<HTMLButtonElement>(
        '.ant-modal button.ant-btn-primary'
      )?.disabled
    );
    assert.match(
      document.querySelector('.ant-modal')?.textContent || '',
      /needsPrimary/
    );
    assert.deepEqual(form.getFieldValue('targets'), [member, other]);
  } finally {
    await done();
  }
});
