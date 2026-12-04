import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module('antd-style', {
  namedExports: {
    createStyles: () => () => ({ styles: { affinity: 'qa-affinity' } })
  }
});
const FieldLabel = ({ label, description }: any) =>
  createElement(
    'div',
    null,
    createElement('span', { 'data-qa-label': '' }, label),
    createElement('span', { 'data-qa-help': '' }, description)
  );
mock.module('@gpustack/core-ui', {
  namedExports: {
    LabelInfo: FieldLabel,
    Select: ({
      value,
      onChange,
      options,
      label,
      description,
      'aria-label': ariaLabel
    }: any) =>
      createElement(
        'div',
        null,
        label ? createElement(FieldLabel, { label, description }) : null,
        createElement(
          'select',
          {
            value,
            'aria-label': ariaLabel,
            onChange: (event: any) => onChange(event.target.value)
          },
          options.map((option: any) =>
            createElement(
              'option',
              { key: option.value, value: option.value },
              option.label
            )
          )
        )
      )
  }
});
mock.module(
  new URL('../../../cluster-management/apis/index.ts', import.meta.url).href,
  { namedExports: { queryClusterTopology: async () => ({ layers: [] }) } }
);
mock.module(
  new URL('../../../cluster-management/config/index.ts', import.meta.url).href,
  { namedExports: { topologyLayerLabel: () => '' } }
);
mock.module(
  new URL('../../../cluster-management/config/types.ts', import.meta.url).href,
  { namedExports: { NODE_LAYER: 'builtin-000004' } }
);
const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  getComputedStyle: { configurable: true, value: dom.window.getComputedStyle },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  Element: { configurable: true, value: dom.window.Element },
  SVGElement: { configurable: true, value: dom.window.SVGElement },
  ShadowRoot: { configurable: true, value: dom.window.ShadowRoot },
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

const { default: GatherLocality } = await import('../gather-locality.tsx');

const { Form } = await import('antd');
test('Topology Affinity labels the selector outside the fallback border', async () => {
  const root = createRoot(document.getElementById('root')!);
  let form: any;
  try {
    await act(async () =>
      root.render(
        createElement(
          Form,
          {
            ref: (instance: any) => {
              form = instance;
            }
          },
          createElement(GatherLocality)
        )
      )
    );
    const border = document.querySelector('.qa-affinity')!;
    assert.equal(border.querySelector('[data-qa-label]'), null);
    assert.equal(border.querySelector('[data-qa-help]'), null);
    assert.equal(
      document.querySelector('[data-qa-label]')?.textContent,
      'models.form.gather.title'
    );
    assert.equal(
      document.querySelector('[data-qa-help]')?.textContent,
      'models.form.gather.target.tips'
    );
    assert.equal(
      border.querySelector('select')?.getAttribute('aria-label'),
      'models.form.gather.title'
    );
    assert.equal(border.querySelector('.unmet-row'), null);
    const choose = async (value: string) => {
      await act(async () => {
        const select = border.querySelector('select')!;
        select.value = value;
        select.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
      });
    };
    await choose('builtin-000004');
    assert.ok(border.querySelector('.unmet-row'));
    assert.deepEqual(form.getFieldValue('gather'), {
      layer: 'builtin-000004',
      strategy: 'PreferGather'
    });
    await choose('auto');
    assert.equal(border.querySelector('.unmet-row'), null);
    assert.equal(form.getFieldValue('gather').layer, undefined);
  } finally {
    await act(async () => root.unmount());
  }
});
