import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const capturedDescriptions: any[] = [];

mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: ({ children, ghost }: any) =>
      createElement(
        'span',
        { 'data-auto-tooltip': String(Boolean(ghost)) },
        children
      ),
    StatusDot: ({ statusValue }: any) =>
      createElement('span', { 'data-status-dot': 'true' }, statusValue?.text),
    ThemeTag: ({ children, style }: any) =>
      createElement(
        'span',
        {
          'data-theme-tag': 'true',
          'data-max-width': style?.maxWidth ?? ''
        },
        children
      )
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
    useIntl: () => ({
      formatMessage: ({ id }: any) => id,
      formatNumber: (value: number, options?: Intl.NumberFormatOptions) =>
        Intl.NumberFormat('en-US', options).format(value)
    })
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

  const tagEls = [...envRow.querySelectorAll('[data-theme-tag="true"]')];
  assert.deepEqual(
    tagEls.map((el) => el.getAttribute('data-max-width')),
    ['100%', '100%']
  );
  assert.deepEqual(
    tagEls.map((el) =>
      el.querySelector('[data-auto-tooltip]')?.getAttribute('data-auto-tooltip')
    ),
    ['true', 'true']
  );
  assert.deepEqual(
    tagEls.map((el) => el.textContent),
    [
      'PYPI_PACKAGES_INSTALL=guidellm==0.2.0',
      'HF_ENDPOINT=https://hf-mirror.com'
    ]
  );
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

for (const scenario of [
  {
    name: '0 preceding items',
    fields: {},
    expectedSpans: { env: 3 }
  },
  {
    name: '1 preceding item (turns)',
    fields: { turns: 4 },
    expectedSpans: { turns: 3, env: 3 }
  },
  {
    name: '2 preceding items (turns + warmup)',
    fields: { turns: 4, warmup: 0.1 },
    expectedSpans: { turns: undefined, warmup: 2, env: 3 }
  },
  {
    name: '3 preceding items (turns + warmup + cooldown)',
    fields: { turns: 4, warmup: 0.1, cooldown: 0.1 },
    expectedSpans: {
      turns: undefined,
      warmup: undefined,
      cooldown: undefined,
      env: 3
    }
  }
]) {
  test(`aligns Descriptions column=3 row spans cleanly with ${scenario.name} before env`, () => {
    renderSummary({
      dataset_name: 'Random',
      dataset_input_tokens: 1024,
      dataset_output_tokens: 128,
      profile: 'Custom',
      ...scenario.fields,
      env: { PYPI_PACKAGES_INSTALL: 'xgrammar==0.2.9 transformers>=5.26.0' }
    });

    const advancedGroup = capturedDescriptions.at(-1);
    assert.ok(advancedGroup);
    assert.equal(advancedGroup.column, 3);
    const actualSpans = Object.fromEntries(
      advancedGroup.items.map((item: any) => [item.key, item.span])
    );
    assert.deepEqual(actualSpans, scenario.expectedSpans);

    // Every row in the Descriptions grid must sum to <= 3 without overflow.
    let col = 0;
    for (const item of advancedGroup.items) {
      const span = item.span ?? 1;
      assert.ok(col + span <= 3, `overflow at ${item.key}: ${col} + ${span}`);
      col = (col + span) % 3;
    }
    assert.equal(col, 0);
  });
}

test('displays zero text tokens and omits incomplete dataset_image fields without NaN or undefined', () => {
  const incomplete = renderSummary({
    dataset_name: 'SyntheticImageText',
    dataset_input_tokens: 0,
    dataset_output_tokens: 128,
    dataset_image: {
      images_per_request: 2
    },
    profile: 'Custom'
  });

  assert.equal(
    incomplete.querySelector('[data-key="tokenLen"] dd')?.textContent,
    '0 / 128'
  );
  assert.equal(incomplete.querySelector('[data-key="imageShare"]'), null);
  assert.equal(incomplete.querySelector('[data-key="imageResolution"]'), null);
  assert.equal(incomplete.querySelector('[data-key="imageFormat"]'), null);
  assert.equal(
    incomplete.querySelector('[data-key="imageCount"] dd')?.textContent,
    '2'
  );
  const text = incomplete.body.textContent || '';
  assert.doesNotMatch(text, /NaN|undefined/);

  const complete = renderSummary({
    dataset_name: 'SyntheticImageText',
    dataset_input_tokens: 0,
    dataset_output_tokens: 0,
    dataset_image: {
      image_request_percent: 50,
      images_per_request: 1,
      width: 1280,
      height: 720,
      format: 'png'
    },
    profile: 'Custom'
  });

  assert.equal(
    complete.querySelector('[data-key="tokenLen"] dd')?.textContent,
    '0 / 0'
  );
  assert.equal(
    complete.querySelector('[data-key="imageShare"] dd')?.textContent,
    '50%'
  );
  assert.equal(
    complete.querySelector('[data-key="imageResolution"] dd')?.textContent,
    '1280 × 720'
  );
  assert.equal(
    complete.querySelector('[data-key="imageFormat"] dd')?.textContent,
    'PNG'
  );
});
