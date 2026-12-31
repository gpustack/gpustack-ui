import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const capturedSelectProps: any[] = [];

mock.module('@ant-design/icons', {
  namedExports: {
    AudioOutlined: () => createElement('span', null, 'audio-icon'),
    PictureOutlined: () => createElement('span', null, 'picture-icon'),
    QuestionCircleOutlined: () => createElement('span', null, 'question-icon'),
    ScanOutlined: () => createElement('span', null, 'scan-icon'),
    VideoCameraOutlined: () => createElement('span', null, 'video-icon'),
    WechatWorkOutlined: () => createElement('span', null, 'chat-icon')
  }
});

mock.module('@gpustack/core-ui', {
  namedExports: {
    BaseSelect: (props: any) => {
      capturedSelectProps.push({ component: 'BaseSelect', ...props });
      return createElement('div', { 'data-select': 'base' });
    },
    Select: (props: any) => {
      capturedSelectProps.push({ component: 'Select', ...props });
      return createElement('div', { 'data-select': 'seal' });
    },
    IconFont: ({ type }: any) => createElement('span', null, type),
    ThemeTag: ({ children }: any) => createElement('span', null, children)
  }
});

mock.module('antd', {
  namedExports: {
    Flex: ({ children }: any) => createElement('div', null, children),
    Space: ({ children }: any) => createElement('span', null, children)
  }
});

mock.module(new URL('../category-select.module.less', import.meta.url).href, {
  defaultExport: {
    icon: 'icon'
  }
});

const { default: CategorySelect } = await import('../category-select.tsx');

test('CategorySelect with allowCombined adds LLM + Decision right after LLM and maps to string[]', () => {
  capturedSelectProps.length = 0;
  const emitted: any[] = [];

  renderToStaticMarkup(
    createElement(CategorySelect, {
      allowCombined: true,
      allowNull: true,
      emptyOption: 'auto',
      value: ['decision', 'llm'],
      onChange: (next: any) => emitted.push(next)
    })
  );

  const selectProps = capturedSelectProps.at(-1);
  assert.equal(selectProps.mode, undefined);
  assert.equal(selectProps.value, 'llm+decision');

  const optionValues = selectProps.options.map((o: any) => o.value);
  assert.equal(optionValues[0], null);
  assert.equal(optionValues[1], 'llm');
  assert.equal(optionValues[2], 'llm+decision');

  const combinedLabelHtml = renderToStaticMarkup(
    selectProps.labelRender({ value: 'llm+decision', label: 'LLM + Decision' })
  );
  assert.ok(combinedLabelHtml.includes('LLM + Decision'));
  assert.ok(combinedLabelHtml.includes('icon-quickreply_outlined'));

  selectProps.onChange('llm+decision', {});
  assert.deepEqual(emitted.at(-1), ['llm', 'decision']);

  selectProps.onChange('embedding', {});
  assert.deepEqual(emitted.at(-1), ['embedding']);

  selectProps.onChange(null, {});
  assert.deepEqual(emitted.at(-1), []);
});

test('CategorySelect with allowCombined displays an unexpected stored combination cleanly', () => {
  capturedSelectProps.length = 0;

  renderToStaticMarkup(
    createElement(CategorySelect, {
      allowCombined: true,
      emptyOption: 'auto',
      value: ['llm', 'embedding']
    })
  );

  const selectProps = capturedSelectProps.at(-1);
  assert.equal(selectProps.value, 'llm+embedding');
  const html = renderToStaticMarkup(
    selectProps.labelRender({ value: 'llm+embedding', label: 'llm+embedding' })
  );
  assert.ok(html.includes('LLM + Embedding'));

  const fallbackHtml = renderToStaticMarkup(selectProps.labelRender(undefined));
  assert.ok(fallbackHtml.includes('LLM + Embedding'));
});

test('CategorySelect without allowCombined omits the combined option', () => {
  capturedSelectProps.length = 0;
  renderToStaticMarkup(
    createElement(CategorySelect, {
      emptyOption: 'auto',
      value: null
    })
  );
  const singleProps = capturedSelectProps.at(-1);
  assert.equal(singleProps.value, null);
  assert.ok(
    !singleProps.options.some((option: any) => option.value === 'llm+decision')
  );
});
