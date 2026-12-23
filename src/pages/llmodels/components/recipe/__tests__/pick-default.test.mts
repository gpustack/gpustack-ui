import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

const renderRecipe = mock.fn(async () => ({
  backend: 'vLLM',
  backend_parameters: ['--max-num-seqs=64'],
  fields: {},
  env: {}
}));
mock.module(new URL('../../../apis/recipes.ts', import.meta.url).href, {
  namedExports: {
    queryRecipe: mock.fn(),
    evaluateRecipe: async () => ({
      variants: [
        { name: 'first', fit: 'matched' },
        { name: 'selected', fit: 'incompatible' }
      ]
    }),
    renderRecipe
  }
});
const { pickDefault } = await import('../pick-default.ts');

const detail = {
  revision: 'rev',
  variants: ['first', 'selected'].map((name) => ({
    name,
    backend: 'vLLM',
    features: ['tool'],
    default_features: [],
    default_modes: {}
  })),
  features: [{ name: 'tool', backend: 'vLLM' }]
};
const preferred = {
  recipeId: 'model',
  backend: 'vLLM',
  variant: 'selected',
  choices: { tool: { enabled: true, mode: null } },
  advanced: ['--max-num-seqs']
};

test('the cluster renders the builder selection with its features and tuning even when another variant fits better', async () => {
  const { picked } = await pickDefault('model', detail, {
    clusterId: 7,
    preferred
  });
  assert.deepEqual(renderRecipe.mock.calls.at(-1)?.arguments, [
    'model',
    {
      cluster_id: 7,
      variant: 'selected',
      revision: 'rev',
      features: preferred.choices
    }
  ]);
  assert.deepEqual(picked?.rendered.backend_parameters, ['--max-num-seqs=256']);
  assert.equal(picked?.fit, 'incompatible');
  assert.equal(picked?.adjusted, true);
  assert.deepEqual(picked?.selection, preferred);
});

test('builder choices cannot land on a different configuration', async () => {
  const count = renderRecipe.mock.callCount();
  for (const mismatch of [
    { variant: 'missing' },
    { backend: 'SGLang' },
    { recipeId: 'other' }
  ]) {
    const result = await pickDefault('model', detail, {
      clusterId: 7,
      preferred: { ...preferred, ...mismatch }
    });
    assert.equal(result.missingSelection, true);
    assert.equal(result.picked, undefined);
    assert.equal(result.options.length, 2);
  }
  assert.equal(renderRecipe.mock.callCount(), count);
});

test('direct deployment from the list retains the variant defaults', async () => {
  const { picked } = await pickDefault('model', detail, {
    clusterId: 7,
    preferred: 'first'
  });
  assert.deepEqual(picked?.selection.choices, {
    tool: { enabled: false, mode: null }
  });
  assert.equal(picked?.adjusted, false);
  assert.deepEqual(picked?.rendered.backend_parameters, ['--max-num-seqs=64']);
});
