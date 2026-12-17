import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
const { mergeBackendParameters } =
  await import('../../../config/backend-arguments.ts');

const fields: Record<string, any> = {
  source: 'local_path',
  local_path: ' /models/A ',
  cluster_id: 1
};
const form = {
  getFieldValue: (key: string) => fields[key],
  setFieldValue: (key: string, value: any) => {
    fields[key] = value;
  },
  setFieldsValue: (next: any) => Object.assign(fields, next),
  resetFields: (keys: string[]) => keys.forEach((key) => delete fields[key])
};
const recipeEdited = { current: false };
let field: any;
let picker: any;
let resolveMatch: (value: any) => void;
const match = {
  matches: [{ recipe: { id: 'a' }, matched_by: 'repo_id', variants: ['one'] }]
};
const rendered = {
  backend: 'vLLM',
  backend_parameters: ['--tp', '2'],
  env: {},
  distributed_inference_across_workers: false,
  fields: { meta: { model: 'a' } }
};
const renderRecipe = mock.fn(async () => rendered);
const identifyRecipes = mock.fn(
  () =>
    new Promise((resolve) => {
      resolveMatch = resolve;
    })
);
mock.module('antd', {
  namedExports: {
    Form: { useFormInstance: () => form, useWatch: form.getFieldValue }
  }
});
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module(new URL('../../../config/index.ts', import.meta.url).href, {
  namedExports: {
    DeployFormKeyMap: { CATALOG: 'catalog' },
    modelSourceMap: { local_path_value: 'local_path' },
    mergeBackendParameters
  }
});
mock.module(new URL('../../../config/form-context.ts', import.meta.url).href, {
  namedExports: {
    useFormContext: () => ({
      recipeEdited,
      flatBackendOptions: [
        { value: 'vLLM', default_backend_param: ['--tp=4', '--base'] }
      ]
    })
  }
});
mock.module(new URL('../../../apis/recipes.ts', import.meta.url).href, {
  namedExports: {
    identifyRecipes,
    renderRecipe,
    queryRecipe: async (id: string) => ({
      features: [],
      variants:
        id === 'a'
          ? [
              {
                name: 'one',
                backend: 'vLLM',
                features: [],
                default_features: []
              }
            ]
          : []
    }),
    evaluateRecipe: async () => ({
      variants: [{ name: 'one', fit: 'matched' }]
    })
  }
});
mock.module(new URL('../apply-roles.ts', import.meta.url).href, {
  namedExports: {
    leaveRecipeGroup: async () => {},
    enterRecipeGroup: async () => {}
  }
});
mock.module(new URL('../recipe-field.tsx', import.meta.url).href, {
  defaultExport: (props: any) => {
    field = props;
    return null;
  }
});
mock.module(new URL('../recipe-picker.tsx', import.meta.url).href, {
  defaultExport: (props: any) => {
    picker = props;
    return null;
  }
});
const { default: RecipeEntry } = await import('../recipe-entry.tsx');

test('defaults can land during identification, but a manual choice or edit takes priority', async () => {
  const dom = new JSDOM('<div id="root"></div>');
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true
  });
  const root = createRoot(document.getElementById('root')!);
  const start = async (cluster: number) => {
    fields.cluster_id = cluster;
    await act(async () =>
      root.render(
        createElement(RecipeEntry, {
          allowAutoApply: () => true,
          markApplied: () => {}
        })
      )
    );
    await act(async () => {
      await new Promise((done) => setTimeout(done, 550));
    });
  };
  try {
    await start(1);
    fields.backend_parameters = ['--seed'];
    await act(async () => resolveMatch(match));
    assert.equal(field.value, 'a::one');
    assert.deepEqual(fields.backend_parameters, ['--base', '--tp', '2']);
    assert.equal(fields.distributed_inference_across_workers, false);
    await start(2);
    await act(async () =>
      picker.onApply({
        recipeId: 'b',
        selection: { variant: 'two' },
        variant: { name: 'two' },
        rendered: {
          ...rendered,
          fields: {},
          distributed_inference_across_workers: null
        }
      })
    );
    await act(async () => resolveMatch(match));
    assert.equal(field.value, 'b::two');
    assert.equal(fields.meta, undefined);
    assert.equal(fields.distributed_inference_across_workers, true);
    await start(3);
    recipeEdited.current = true;
    fields.backend_parameters = ['--user'];
    await act(async () => resolveMatch(match));
    assert.deepEqual(fields.backend_parameters, ['--user']);
    assert.equal(renderRecipe.mock.callCount(), 1);
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
  }
});
