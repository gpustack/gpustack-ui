import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: { id: string }) => id
    })
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: ({ children }: any) => createElement('span', null, children),
    LabelInfo: ({ label }: any) => createElement('span', null, label)
  }
});
mock.module('antd-style', {
  namedExports: { createStyles: () => () => ({ styles: {} }) }
});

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
after(() => dom.window.close());

const { Form } = await import('antd');
const { OverrideGroupMap } = await import('../../config/index.ts');
const { default: OverrideSection } =
  await import('../roles/override-section.tsx');

const container = dom.window.document.getElementById('root')!;
const emptyNoteId = 'models.form.roles.override.empty';

async function mountSection(props: {
  group: string;
  alwaysOpen?: boolean;
  role: Record<string, any>;
}) {
  const root = createRoot(container);
  let form!: ReturnType<typeof Form.useForm>[0];

  function Fixture() {
    [form] = Form.useForm();
    return createElement(
      Form,
      {
        form,
        initialValues: {
          roles: [props.role]
        }
      },
      createElement(
        OverrideSection,
        {
          group: props.group,
          index: 0,
          alwaysOpen: props.alwaysOpen,
          seedFromModel: false
        },
        createElement('div', { 'data-testid': 'section-body' }, 'body')
      )
    );
  }

  await act(async () => root.render(createElement(Fixture)));
  return {
    form,
    unmount: () => act(async () => root.unmount())
  };
}

test('alwaysOpen OverrideSection never displays empty-override warning even when all fields are empty', async () => {
  const { unmount } = await mountSection({
    group: OverrideGroupMap.Parameters,
    alwaysOpen: true,
    role: {
      name: 'router',
      backend_parameters: [],
      env: {},
      overrides: { parameters: true }
    }
  });
  try {
    assert.equal(container.textContent?.includes(emptyNoteId), false);
  } finally {
    await unmount();
  }
});

test('switchable OverrideSection treats empty plain objects ({}) as empty and clears warning once populated', async () => {
  const { form, unmount } = await mountSection({
    group: OverrideGroupMap.Parameters,
    alwaysOpen: false,
    role: {
      name: 'prefill',
      backend_parameters: [],
      env: {},
      overrides: { parameters: true }
    }
  });
  try {
    assert.equal(
      container.textContent?.includes(emptyNoteId),
      true,
      'empty plain object env: {} must count as empty'
    );

    await act(async () => {
      form.setFieldValue(['roles', 0, 'env'], { FOO: 'bar' });
    });
    assert.equal(
      container.textContent?.includes(emptyNoteId),
      false,
      'populated env object must clear the empty-override warning'
    );
  } finally {
    await unmount();
  }
});

test('switchable scheduling OverrideSection treats empty worker_selector ({}) as empty', async () => {
  const { unmount } = await mountSection({
    group: OverrideGroupMap.Scheduling,
    alwaysOpen: false,
    role: {
      name: 'router',
      gpu_selector: null,
      gpu_type_selector: null,
      worker_selector: {},
      overrides: { scheduling: true }
    }
  });
  try {
    assert.equal(container.textContent?.includes(emptyNoteId), true);
  } finally {
    await unmount();
  }
});
