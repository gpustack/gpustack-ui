import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const capturedCategorySelectProps: any[] = [];
const capturedFormItemProps: any[] = [];

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});

mock.module('@gpustack/core-ui', {
  namedExports: {
    CheckboxField: () => null,
    Input: {
      Input: () => null,
      TextArea: () => null
    },
    useAppUtils: () => ({
      getRuleMessage: (a: string, b: string) => `${a}:${b}`
    })
  }
});

mock.module('@/components/plugin-extra-fields', {
  defaultExport: () => null
});

mock.module('@/pages/_components/doc-link', {
  defaultExport: () => null
});

mock.module('@/pages/_components/category-select', {
  defaultExport: (props: any) => {
    capturedCategorySelectProps.push(props);
    return createElement('div', { 'data-category-select': 'true' });
  }
});

mock.module('@/pages/llmodels/config', {
  namedExports: {
    modelCategoriesMap: { llm: 'llm', decision: 'decision' }
  }
});

mock.module('antd', {
  namedExports: {
    Col: ({ children }: any) => createElement('div', null, children),
    Row: ({ children }: any) => createElement('div', null, children),
    Form: Object.assign(
      ({ children }: any) => createElement('form', null, children),
      {
        useFormInstance: () => ({}),
        Item: (props: any) => {
          capturedFormItemProps.push(props);
          return createElement('div', null, props.children);
        }
      }
    )
  }
});

mock.module(new URL('../../config/index.ts', import.meta.url).href, {
  namedExports: {
    genericReferLink: ''
  }
});

const { default: FormContext } = await import('../../config/form-context.ts');
const { default: Basic } = await import('../basic.tsx');

test('Model Routes Basic form enables multi-category selection and normalizes without truncating', () => {
  capturedCategorySelectProps.length = 0;
  capturedFormItemProps.length = 0;

  renderToStaticMarkup(
    createElement(
      FormContext.Provider,
      {
        value: {
          action: 'edit',
          realAction: 'edit',
          currentData: { categories: ['llm', 'decision'] }
        } as any
      },
      createElement(Basic)
    )
  );

  const categoryItem = capturedFormItemProps.find(
    (props) => props.name === 'categories'
  );
  assert.ok(categoryItem);
  assert.equal(categoryItem.getValueProps, undefined);
  assert.deepEqual(categoryItem.normalize(['llm', 'decision']), [
    'llm',
    'decision'
  ]);
  assert.deepEqual(categoryItem.normalize([]), []);

  const selectProps = capturedCategorySelectProps.at(-1);
  assert.equal(selectProps.allowCombined, true);
  assert.equal(selectProps.allowNull, true);
  assert.equal(selectProps.emptyOption, 'other');
  assert.equal(selectProps.disabled, false);
});

test('Model Routes Basic form still locks CategorySelect when registering a decision provider', () => {
  capturedCategorySelectProps.length = 0;

  renderToStaticMarkup(
    createElement(
      FormContext.Provider,
      {
        value: {
          action: 'create',
          realAction: 'register',
          currentData: { categories: ['decision'] }
        } as any
      },
      createElement(Basic)
    )
  );

  const selectProps = capturedCategorySelectProps.at(-1);
  assert.equal(selectProps.allowCombined, true);
  assert.equal(selectProps.disabled, true);
});
