import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

mock.module('@ant-design/icons', {
  namedExports: {
    AudioOutlined: () => null,
    PictureOutlined: () => null,
    VideoCameraOutlined: () => null,
    WechatWorkOutlined: () => null
  }
});

mock.module('@gpustack/core-ui', {
  namedExports: {
    IconFont: () => null,
    ThemeTag: ({ children, color }: any) =>
      createElement('span', { 'data-tag': color }, children)
  }
});

mock.module('antd', {
  namedExports: {
    Flex: ({ children }: any) =>
      createElement('div', { 'data-tag-group': 'true' }, children)
  }
});

const { default: ModelTag } = await import('../model-tag.tsx');

test('ModelTag renders single and multiple valid categories without duplicates', () => {
  const singleHtml = renderToStaticMarkup(
    createElement(ModelTag, { categories: ['llm'] })
  );
  assert.ok(singleHtml.includes('LLM'));
  assert.ok(!singleHtml.includes('data-tag-group'));

  const dualHtml = renderToStaticMarkup(
    createElement(ModelTag, { categories: ['llm', 'decision', 'llm'] })
  );
  assert.ok(dualHtml.includes('data-tag-group'));
  assert.ok(dualHtml.includes('LLM'));
  assert.ok(dualHtml.includes('Decision'));
  assert.equal(dualHtml.match(/LLM/g)?.length, 1);

  const emptyHtml = renderToStaticMarkup(
    createElement(ModelTag, { categories: [] })
  );
  assert.equal(emptyHtml, '');
});
