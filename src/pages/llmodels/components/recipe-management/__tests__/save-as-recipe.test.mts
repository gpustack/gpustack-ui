import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

const local = (path: string) => new URL(path, import.meta.url).href;
const empty = () => null;
const list = async () => ({ items: [] });
const alike = {
  matched_by: 'fingerprint',
  recipe: { title: 'B', id: 'similar' }
};
let finishFirst: (value: any) => void;
const identifyRecipes = mock.fn(async (data: any) => {
  if (data.local_path === '/A')
    return new Promise((resolve) => {
      finishFirst = resolve;
    });
  if (data.local_path === '/similar/B') return { matches: [alike] };
  return {
    matches: [alike, { matched_by: 'repo_id', recipe: { title: 'B', id: 'b' } }]
  };
});
const addCustomVariant = mock.fn(async (data: any) => data);
const queryRecipe = mock.fn(async (id: string) => ({
  id,
  title: 'B',
  modelscope_ids: { 'org/B': 'ms/B' },
  variants: []
}));
mock.module(local('../../../apis/recipes.ts'), {
  namedExports: {
    identifyRecipes,
    addCustomVariant,
    queryRecipe,
    updateCustomRecipe: empty,
    queryRecipeList: list
  }
});
mock.module(local('../../../apis/index.ts'), {
  namedExports: { queryGPUList: list, queryModelsInstances: list }
});
mock.module(local('../../../config/index.ts'), {
  namedExports: { modelSourceMap: { local_path_value: 'local_path' } }
});
mock.module(local('../../../../../atoms/user.ts'), {
  namedExports: { getCurrentOrg: empty }
});
mock.module(local('../recipe-variant-drawer.tsx'), { defaultExport: empty });
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
const fields: Record<string, string> = {
  source: 'local_path',
  local_path: '/similar/B',
  model_title: 'B'
};
const form = {
  getFieldValue: (key: string) => fields[key],
  setFieldValue: (key: string, value: string) => {
    fields[key] = value;
  }
};
mock.module('antd-style', {
  namedExports: { createStyles: () => () => ({ styles: {} }) }
});
mock.module('antd', {
  namedExports: {
    message: { success: empty },
    Flex: empty,
    Form: {
      useFormInstance: () => form,
      useWatch: form.getFieldValue,
      Item: (props: any) => props.children
    }
  }
});
let input: any;
mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoComplete: (props: any) => {
      input = props;
      return null;
    }
  }
});
const { default: useSaveAsRecipe } = await import('../use-save-as-recipe.tsx');
const { default: ModelField } = await import('../model-field.tsx');
const setup = () => {
  const dom = new JSDOM('<div id="root"></div>');
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true
  });
  const root = createRoot(document.getElementById('root')!);
  return {
    root,
    close: async () => {
      await act(async () => root.unmount());
      dom.window.close();
    }
  };
};
test('save uses only the latest deployment and excludes model mappings from any-model variants', async () => {
  const { root, close } = setup();
  let api: any;
  const Harness = () => {
    api = useSaveAsRecipe();
    return null;
  };
  const model = { source: 'local_path', backend: 'vLLM', env: { FOO: 'bar' } };
  try {
    await act(async () => root.render(createElement(Harness)));
    const pending = api.open({ ...model, name: 'A', local_path: '/A' });
    await act(async () => api.open({ ...model, name: 'B', local_path: '/B' }));
    await act(async () => {
      finishFirst({ matches: [] });
      await pending;
    });
    const { recipe, initialValues, onOk } = api.drawer.props;
    assert.equal(recipe.id, 'b');
    assert.equal(initialValues.name, 'B');
    assert.deepEqual(initialValues.env, {});
    await act(async () => onOk({ ...initialValues, scope: 'any' }));
    const saved = addCustomVariant.mock.calls[0].arguments[0];
    assert.equal(saved.name, '*');
    assert.equal(saved.modelscope_ids, undefined);
    assert.equal(saved.variants[0].repo_id, '');
    assert.equal(api.drawer.props.open, false);
  } finally {
    await close();
  }
});
test('selecting an alike recipe with an unchanged checkpoint title explicitly binds its id', async () => {
  const { root, close } = setup();
  try {
    mock.timers.enable({ apis: ['setTimeout', 'Date'] });
    await act(async () =>
      root.render(createElement(ModelField, { onChange: empty }))
    );
    await act(async () => mock.timers.tick(500));
    assert.equal(fields.recipe_id, 'new');
    assert.equal(input.options[0].value, fields.model_title);
    await act(async () => input.onSelect('B', input.options[0]));
    assert.equal(fields.recipe_id, 'similar');
  } finally {
    mock.timers.reset();
    await close();
  }
});
