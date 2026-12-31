import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const form = {};
const useFormInstance = mock.fn(() => form);
const useWatch = mock.fn((_name: string, _form: object) => 'selected-model');

mock.module('antd', {
  namedExports: {
    Form: { useFormInstance, useWatch, Item: ({ children }: any) => children }
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: { Select: () => createElement('select') }
});
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module(
  new URL('../../../../components/plugin-extra-fields.tsx', import.meta.url)
    .href,
  {
    defaultExport: ({ name, context }: any) =>
      createElement('span', null, name, context.model)
  }
);

const { default: ModelSelect } = await import('../model-select.tsx');

test('a title without a model selector can render outside Form without subscribing', () => {
  const html = renderToStaticMarkup(
    createElement(ModelSelect, { showModelSelector: false, title: 'Settings' })
  );
  assert.match(html, /Settings/);
  assert.doesNotMatch(html, /select|PlaygroundModelNotice/);
  assert.equal(useFormInstance.mock.callCount(), 0);
  assert.equal(useWatch.mock.callCount(), 0);
});

test('the visible selector watches the model and provides it to the plugin notice', () => {
  const html = renderToStaticMarkup(createElement(ModelSelect));
  assert.match(html, /<select/);
  assert.match(html, /PlaygroundModelNoticeselected-model/);
  assert.deepEqual(useWatch.mock.calls.at(-1)?.arguments, ['model', form]);
});
