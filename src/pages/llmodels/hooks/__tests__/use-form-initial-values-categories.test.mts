import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

mock.module('@/atoms/models', {
  namedExports: {
    clusterListAtom: {}
  }
});
mock.module('@/pages/cluster-management/apis', {
  namedExports: {
    queryClusterList: async () => ({ items: [] })
  }
});
mock.module('@/pages/resources/apis', {
  namedExports: {
    queryWorker: async () => ({}),
    queryWorkersList: async () => ({ items: [] })
  }
});
mock.module('@/pages/resources/config', {
  namedExports: {
    WorkerStatusMap: { ready: 'ready' }
  }
});
mock.module('jotai', {
  namedExports: {
    useAtom: () => [[], () => {}]
  }
});
mock.module(new URL('../../apis/index.ts', import.meta.url).href, {
  namedExports: {
    queryGPUList: async () => ({ items: [] })
  }
});
mock.module(new URL('../../config/index.ts', import.meta.url).href, {
  namedExports: {
    ManualGPUModeMap: { VGPU: 'vgpu', FullGPU: 'full_gpu' },
    ScheduleValueMap: { Manual: 'manual', Auto: 'auto' }
  }
});
mock.module(new URL('../../forms/roles/transform.ts', import.meta.url).href, {
  namedExports: {
    rolesSpecToForm: (roles: any) => roles
  }
});
mock.module(new URL('../../utils/index.ts', import.meta.url).href, {
  namedExports: {
    getGPULabelSelector: (selector: any) => selector
  }
});

const { default: useFormInitialValues } =
  await import('../use-form-initial-values.ts');

test('generateFormValues preserves stored multiple categories instead of truncating to the first', () => {
  let result: any;
  let emptyResult: any;

  const Probe = () => {
    const { generateFormValues } = useFormInitialValues();
    result = generateFormValues(
      {
        id: 1,
        name: 'qwen-dual',
        categories: ['llm', 'decision']
      } as any,
      []
    );
    emptyResult = generateFormValues(
      {
        id: 2,
        name: 'qwen-auto',
        categories: []
      } as any,
      []
    );
    return null;
  };

  renderToStaticMarkup(createElement(Probe));
  assert.deepEqual(result.categories, ['llm', 'decision']);
  assert.deepEqual(emptyResult.categories, []);
});
