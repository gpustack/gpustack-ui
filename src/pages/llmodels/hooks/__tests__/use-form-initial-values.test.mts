import { atom } from 'jotai';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

mock.module(new URL('../../../../atoms/models.ts', import.meta.url).href, {
  namedExports: {
    clusterListAtom: atom([]),
    workerListAtom: atom([])
  }
});
mock.module(
  new URL('../../../cluster-management/apis/index.ts', import.meta.url).href,
  {
    namedExports: {
      queryClusterList: async () => ({ items: [] })
    }
  }
);
mock.module(
  new URL('../../../resources/apis/index.ts', import.meta.url).href,
  {
    namedExports: {
      queryWorkersList: async () => ({ items: [] })
    }
  }
);
mock.module(
  new URL('../../../resources/config/index.ts', import.meta.url).href,
  {
    namedExports: {
      WorkerStatusMap: {}
    }
  }
);
mock.module(new URL('../../apis/index.ts', import.meta.url).href, {
  namedExports: {
    queryGPUList: async () => ({ items: [] })
  }
});

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});

const { default: useFormInitialValues } = await import(
  '../use-form-initial-values.ts'
);

test('generateFormValues normalizes count-only gpu_selector to auto scheduling for non-PD and PD models', async () => {
  const root = createRoot(document.getElementById('root')!);
  let generateFormValues!: ReturnType<
    typeof useFormInitialValues
  >['generateFormValues'];

  const Harness = () => {
    ({ generateFormValues } = useFormInitialValues());
    return null;
  };

  try {
    await act(async () => root.render(createElement(Harness)));

    for (const gpu_ids of [null, []]) {
      const nonPD = generateFormValues(
        {
          id: 1,
          name: 'qwen',
          gpu_selector: { gpu_ids, gpus_per_replica: 8 }
        } as any,
        []
      );
      assert.equal(nonPD.gpu_selector, null);
      assert.equal(nonPD.scheduleType, 'auto');

      const pd = generateFormValues(
        {
          id: 2,
          name: 'qwen-pd',
          gpu_selector: { gpu_ids, gpus_per_replica: 8 },
          roles: [
            {
              name: 'prefill',
              replicas: 1,
              gpu_selector: { gpu_ids, gpus_per_replica: 8 }
            }
          ]
        } as any,
        []
      );
      assert.equal(pd.gpu_selector, null);
      assert.equal(pd.scheduleType, 'auto');
      assert.equal(pd.roles?.[0].gpu_selector, null);
      assert.equal((pd.roles?.[0] as any).scheduleType, 'auto');
    }

    const explicitManual = generateFormValues(
      {
        id: 3,
        name: 'qwen-manual',
        gpu_selector: { gpu_ids: ['worker-a:cuda:0'], gpus_per_replica: 1 }
      } as any,
      []
    );
    assert.deepEqual(explicitManual.gpu_selector, {
      gpu_ids: ['worker-a:cuda:0'],
      gpus_per_replica: 1
    });
    assert.equal(explicitManual.scheduleType, 'manual');
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
  }
});
