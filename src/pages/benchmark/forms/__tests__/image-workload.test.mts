import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

const dom = new JSDOM('<div id="root"></div>');
for (const key of [
  'window',
  'document',
  'navigator',
  'HTMLElement',
  'Element',
  'SVGElement',
  'Node',
  'MutationObserver',
  'ShadowRoot',
  'getComputedStyle'
]) {
  Object.defineProperty(globalThis, key, {
    configurable: true,
    value: key === 'window' ? dom.window : dom.window[key]
  });
}
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
  configurable: true,
  value: true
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

const colFlexes: string[] = [];
const antd = await import('antd');
const { Form, Col: RealCol } = antd;
const { default: _default, ...antdExports } = antd;
mock.module('antd', {
  namedExports: {
    ...antdExports,
    Col: (props: any) => {
      if (props.flex) colFlexes.push(String(props.flex));
      return createElement(RealCol, props);
    }
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    InputNumber: ({ label, value, onChange }: any) =>
      createElement('input', {
        'aria-label': label,
        value: value ?? '',
        onChange: (event: any) => onChange?.(Number(event.target.value))
      }),
    Select: ({ label, value, onChange, options = [] }: any) =>
      createElement(
        'select',
        {
          'aria-label': label,
          value: value ?? '',
          onChange: (event: any) => onChange?.(event.target.value)
        },
        options.map((option: any) =>
          createElement(
            'option',
            { key: option.value, value: option.value },
            option.label
          )
        )
      )
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: any, values?: Record<string, unknown>) =>
        id === 'benchmark.form.image.summary'
          ? `${values?.image}% image / ${values?.text}% text-only`
          : id
    })
  }
});

const { default: ImageWorkload } = await import('../image-workload.tsx');

test('ImageWorkload fits two columns in the 600px drawer and never announces negative text-only shares', async () => {
  colFlexes.length = 0;
  let formRef: any;
  const Harness = () => {
    const [form] = Form.useForm();
    formRef = form;
    return createElement(
      Form,
      {
        form,
        initialValues: {
          dataset_image: {
            image_request_percent: 60,
            images_per_request: 1,
            width: 1280,
            height: 720,
            format: 'jpeg'
          }
        }
      },
      createElement(ImageWorkload, { className: 'card', disabled: false })
    );
  };
  const root = createRoot(dom.window.document.getElementById('root')!);
  try {
    await act(async () => root.render(createElement(Harness)));
    await act(async () => {});

    assert.ok(colFlexes.length > 0);
    assert.ok(
      colFlexes.every((flex) => flex === '1 1 14rem'),
      `expected 2-column flex basis fitting inside 529px, got ${colFlexes.join(', ')}`
    );

    const liveText = () =>
      dom.window.document.querySelector('[aria-live="polite"]')?.textContent ??
      null;
    assert.equal(liveText(), '60% image / 40% text-only');

    await act(async () =>
      formRef.setFieldValue(['dataset_image', 'image_request_percent'], 150)
    );
    assert.equal(liveText(), null);
    assert.doesNotMatch(dom.window.document.body.textContent || '', /-50%/);

    await act(async () =>
      formRef.setFieldValue(['dataset_image', 'image_request_percent'], 0)
    );
    assert.equal(liveText(), null);

    await act(async () =>
      formRef.setFieldValue(['dataset_image', 'image_request_percent'], 100)
    );
    assert.equal(liveText(), '100% image / 0% text-only');
  } finally {
    await act(async () => root.unmount());
  }
});
