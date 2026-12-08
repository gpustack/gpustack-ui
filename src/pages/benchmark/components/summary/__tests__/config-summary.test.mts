import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: any) => id
    })
  }
});
mock.module('antd-style', {
  namedExports: {
    createStyles: () => () => ({ styles: { bar: 'bar' } })
  }
});
mock.module(new URL('../../../../../config/index.ts', import.meta.url).href, {
  namedExports: { StatusMaps: {} }
});

let detailData: any = {};
mock.module(
  new URL('../../../config/detail-context.ts', import.meta.url).href,
  {
    namedExports: {
      useDetailContext: () => ({
        detailData,
        profilesOptions: []
      })
    }
  }
);

const { default: ConfigSummary } = await import('../config-summary.tsx');

const renderItems = (data: any) => {
  detailData = data;
  const doc = new JSDOM(renderToStaticMarkup(createElement(ConfigSummary)))
    .window.document;
  return Object.fromEntries(
    [...doc.querySelectorAll('.item')].map((item) => [
      item.querySelector('.label')?.textContent?.replace(/:$/, '') || '',
      item.querySelector('.value')?.textContent || ''
    ])
  );
};

test('router-first P/D and E/P/D snapshots display the engine member backend instead of a dash', () => {
  const pdItems = renderItems({
    model_name: 'qwen-pd',
    model_instance_name: 'qwen-pd-router-1',
    profile: 'Custom',
    load_type: 'concurrency',
    dataset_name: 'Random',
    snapshot: {
      instances: {
        router: {
          name: 'qwen-pd-router-1',
          role: 'router',
          backend: null,
          backend_version: null,
          resolved_path: ''
        },
        prefill: {
          name: 'qwen-pd-prefill-1',
          role: 'prefill',
          backend: 'vLLM',
          backend_version: '0.8.2',
          resolved_path: '/models/qwen'
        }
      }
    }
  });
  assert.equal(pdItems['models.form.backend'], 'vLLM (0.8.2)');

  const epdItems = renderItems({
    model_name: 'qwen-vl-epd',
    model_instance_name: 'qwen-vl-router-1',
    profile: 'Custom',
    load_type: 'fixed_rate',
    dataset_name: 'SyntheticImageText',
    snapshot: {
      instances: {
        router: {
          name: 'qwen-vl-router-1',
          role: 'router',
          backend: null
        },
        encoder: {
          name: 'qwen-vl-encoder-1',
          role: 'encoder',
          backend: 'SGLang',
          backend_version: '0.4.5'
        }
      }
    }
  });
  assert.equal(epdItems['models.form.backend'], 'SGLang (0.4.5)');
  assert.equal(epdItems['benchmark.detail.image.topology'], 'E/P/D');
});
