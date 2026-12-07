import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const capturedDescriptions: any[] = [];

mock.module('@gpustack/core-ui', {
  namedExports: {
    ThemeTag: ({ children }: any) =>
      createElement('span', { 'data-theme-tag': 'true' }, children)
  }
});
mock.module('antd-style', {
  namedExports: {
    createStyles: () => () => ({
      styles: { wrapper: 'wrapper', stageTable: 'stageTable' }
    })
  }
});
mock.module('antd', {
  namedExports: {
    Descriptions: (props: any) => {
      capturedDescriptions.push(props);
      return createElement(
        'dl',
        null,
        (props.items || []).map((item: any) =>
          createElement(
            'div',
            {
              key: item.key,
              'data-key': item.key,
              'data-span': item.span ?? ''
            },
            createElement('dt', null, item.label),
            createElement('dd', null, item.children)
          )
        )
      );
    },
    Flex: ({ children, gap, wrap }: any) =>
      createElement('div', { 'data-flex': `${gap}:${wrap}` }, children)
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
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

const { default: BenchmarkSummary } = await import('../benchmark.tsx');

const renderSummary = (data: any) => {
  capturedDescriptions.length = 0;
  detailData = data;
  const html = renderToStaticMarkup(createElement(BenchmarkSummary));
  return new JSDOM(html).window.document;
};

test('renders env tags with full-width span under Advanced when env is populated', () => {
  const doc = renderSummary({
    dataset_name: 'Random',
    dataset_input_tokens: 1024,
    dataset_output_tokens: 128,
    profile: 'Max Throughput',
    env: {
      PYPI_PACKAGES_INSTALL: 'guidellm==0.2.0',
      HF_ENDPOINT: 'https://hf-mirror.com'
    }
  });

  const groupLabels = [...doc.querySelectorAll('.group-label')].map(
    (el) => el.textContent
  );
  assert.ok(groupLabels.includes('benchmark.form.group.advanced'));

  const envRow = doc.querySelector('[data-key="env"]');
  assert.ok(envRow);
  assert.equal(envRow.getAttribute('data-span'), '3');
  assert.equal(envRow.querySelector('dt')?.textContent, 'models.form.env');

  assert.equal(
    envRow.querySelector('[data-flex]')?.getAttribute('data-flex'),
    '4px 8px:wrap'
  );

  const tags = [...envRow.querySelectorAll('[data-theme-tag="true"]')].map(
    (el) => el.textContent
  );
  assert.deepEqual(tags, [
    'PYPI_PACKAGES_INSTALL=guidellm==0.2.0',
    'HF_ENDPOINT=https://hf-mirror.com'
  ]);
});

for (const emptyEnv of [undefined, null, {}]) {
  test(`hides env row and empty Advanced group when env is ${JSON.stringify(emptyEnv)}`, () => {
    const doc = renderSummary({
      dataset_name: 'Random',
      dataset_input_tokens: 1024,
      dataset_output_tokens: 128,
      profile: 'Max Throughput',
      env: emptyEnv
    });

    assert.equal(doc.querySelector('[data-key="env"]'), null);
    const groupLabels = [...doc.querySelectorAll('.group-label')].map(
      (el) => el.textContent
    );
    assert.equal(groupLabels.includes('benchmark.form.group.advanced'), false);
  });
}

test('keeps other Advanced rows when env is empty and renders both when populated', () => {
  const withoutEnv = renderSummary({
    dataset_name: 'Random',
    dataset_input_tokens: 1024,
    dataset_output_tokens: 128,
    profile: 'Custom',
    turns: 4,
    env: {}
  });
  assert.ok(withoutEnv.querySelector('[data-key="turns"]'));
  assert.equal(withoutEnv.querySelector('[data-key="env"]'), null);

  const withEnv = renderSummary({
    dataset_name: 'Random',
    dataset_input_tokens: 1024,
    dataset_output_tokens: 128,
    profile: 'Custom',
    turns: 4,
    env: { DEBUG: '1' }
  });
  assert.ok(withEnv.querySelector('[data-key="turns"]'));
  const envRow = withEnv.querySelector('[data-key="env"]');
  assert.ok(envRow);
  assert.equal(envRow.getAttribute('data-span'), '3');
  assert.deepEqual(
    [...envRow.querySelectorAll('[data-theme-tag="true"]')].map(
      (el) => el.textContent
    ),
    ['DEBUG=1']
  );
});
