import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import relativeTime from 'dayjs/plugin/relativeTime.js';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

let locale = 'en-US';
mock.module('@umijs/max', { namedExports: { useIntl: () => ({ locale }) } });
mock.module('@/utils', { namedExports: { formatNumber: String } });
mock.module('@gpustack/core-ui', { namedExports: { IconFont: () => null } });
mock.module('@ant-design/icons', {
  namedExports: { DownloadOutlined: () => null, HeartOutlined: () => null }
});
mock.module(new URL('../../../config/index.ts', import.meta.url).href, {
  namedExports: { modelSourceMap: { huggingface_value: 'hugging_face' } }
});
mock.module(
  new URL('../../../style/hf-model-item.less', import.meta.url).href,
  {
    defaultExport: {}
  }
);
mock.module(new URL('../../incompatiable-info.tsx', import.meta.url).href, {
  defaultExport: () => null
});

const { default: HFModelItem } = await import('../hf-model-item.tsx');
dayjs.extend(relativeTime);

test('relative time follows the UI locale even when Day.js has another default', () => {
  const before = dayjs.locale();
  dayjs.locale('zh-cn');
  try {
    const props = {
      title: 'Qwen/Qwen3.5-0.8B',
      updatedAt: dayjs().subtract(4, 'month').toISOString(),
      active: false,
      downloads: 100,
      likes: 20
    };
    locale = 'en-US';
    assert.match(
      renderToStaticMarkup(createElement(HFModelItem, props)),
      /4 months ago/
    );
    locale = 'zh-CN';
    assert.match(
      renderToStaticMarkup(createElement(HFModelItem, props)),
      /4 个月前/
    );
    assert.equal(dayjs.locale(), 'zh-cn');
  } finally {
    dayjs.locale(before);
  }
});
