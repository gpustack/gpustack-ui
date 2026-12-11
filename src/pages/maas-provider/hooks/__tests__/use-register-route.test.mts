import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const navigated: string[] = [];
let written: any = undefined;

mock.module('@umijs/max', {
  namedExports: {
    useNavigate: () => (path: string) => navigated.push(path)
  }
});
mock.module('@/pages/llmodels/config', {
  namedExports: { modelCategoriesMap: { llm: 'llm', decision: 'decision' } }
});
mock.module('@/atoms/routes', {
  namedExports: { registerRouteConfigAtom: {} }
});
mock.module('jotai', {
  namedExports: {
    useAtom: () => [
      {},
      (value: any) => {
        written = value;
      }
    ]
  }
});
mock.module('../../config/providers.ts', {
  namedExports: {
    isDecisionServiceType: (type: unknown) => type === 'gpustack-lb-typesafe'
  }
});

const { default: useRegisterRoute } = await import('../use-register-route.ts');

const run = (record: any) => {
  written = undefined;
  navigated.length = 0;
  let handle: ((record: any) => void) | undefined;
  const Harness = () => {
    handle = useRegisterRoute().handleRegisterRoute;
    return null;
  };
  renderToStaticMarkup(createElement(Harness));
  handle!(record);
  return written;
};

// A decision service (TypeSafe / Jev) is routable now, but only as a route in
// the "decision" category: its engines are decision engines, never inference
// backends, so the category is pinned regardless of what the cached model
// row carries.
test('a decision service seeds a decision-category route', () => {
  const config = run({
    id: 7,
    config: { type: 'gpustack-lb-typesafe' },
    models: [{ name: 'jev-1.13.0', category: 'llm' }]
  });
  assert.deepEqual(config, {
    create: true,
    initialValues: {
      name: 'jev-1.13.0',
      categories: ['decision'],
      routeTargets: [
        { weight: 100, overridden_model_name: 'jev-1.13.0', provider_id: 7 }
      ]
    }
  });
  // The seeded route is reviewed on the routes page, which lives under
  // the Gateway group.
  assert.deepEqual(navigated, ['/gateway/routes']);
});

test('an inference provider keeps its model category', () => {
  const config = run({
    id: 8,
    config: { type: 'openai' },
    models: [{ name: 'text-embedding-3-small', category: 'embedding' }]
  });
  assert.deepEqual(config.initialValues.categories, ['embedding']);
  // No model category at all still falls back to llm.
  const fallback = run({
    id: 9,
    config: { type: 'openai' },
    models: [{ name: 'gpt-4o' }]
  });
  assert.deepEqual(fallback.initialValues.categories, ['llm']);
});
