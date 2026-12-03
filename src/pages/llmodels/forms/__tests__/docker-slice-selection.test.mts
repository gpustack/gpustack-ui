import { atom } from 'jotai';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import type { CascaderOption, FormData } from '../../config/types';

const dom = new JSDOM('<div id="root"></div>');
for (const key of [
  'window',
  'document',
  'navigator',
  'HTMLElement',
  'Element',
  'SVGElement',
  'Node',
  'MutationObserver',
  'ShadowRoot',
  'getComputedStyle'
] as const) {
  Object.defineProperty(globalThis, key, {
    configurable: true,
    value: key === 'window' ? dom.window : dom.window[key]
  });
}
dom.window.matchMedia = (media) => ({
  matches: false,
  media,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false
});
Object.defineProperty(globalThis, 'matchMedia', {
  configurable: true,
  value: dom.window.matchMedia
});
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
  configurable: true,
  value: true
});
after(() => dom.window.close());

const { Form, Cascader } = await import('antd');
const { createRoot } = await import('react-dom/client');
const empty = () => null;
const cancel = mock.fn();
let request: Promise<any>;
let selectGpu: (selection: string[] | undefined) => void;
let displayedGpu: string[] | undefined;
mock.module('@gpustack/core-ui', {
  namedExports: {
    LabelInfo: empty,
    LabelSelector: empty,
    LabelSelectorProvider: empty,
    Select: empty,
    TooltipList: empty,
    AutoTooltip: empty,
    Cascader: ({ value, options, multiple, onChange }: any) => {
      selectGpu = onChange;
      displayedGpu = value;
      return createElement(Cascader as any, {
        value,
        options,
        multiple,
        onChange
      });
    },
    useAppUtils: () => ({ getRuleMessage: (_: string, id: string) => id }),
    createAxiosToken: () => ({ cancel, token: null })
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: { id: string }) => id,
      formatNumber: (value: number) => String(value)
    })
  }
});
mock.module(new URL('../../../../atoms/models.ts', import.meta.url).href, {
  namedExports: { clusterListAtom: atom([]), workerListAtom: atom([{ id: 1 }]) }
});
mock.module(new URL('../../../resources/apis/index.ts', import.meta.url).href, {
  namedExports: { queryModelFilesList: async () => ({ items: [] }) }
});
mock.module(
  new URL('../../../cluster-management/config/index.ts', import.meta.url).href,
  {
    namedExports: { ProviderValueMap: { Docker: 'Docker' } }
  }
);
mock.module(new URL('../../apis/index.ts', import.meta.url).href, {
  namedExports: { evaluationsModelSpec: () => request }
});
for (const file of [
  '../vgpu-type.tsx',
  '../../components/gpu-card.tsx',
  '../../../_components/number-selection/index.tsx',
  '../../style/gpu-selector.less'
]) {
  mock.module(new URL(file, import.meta.url).href, { defaultExport: empty });
}
const { FormContext } = await import('../../config/form-context.ts');
const { useCheckCompatibility } = await import('../../hooks/index.ts');
const { default: ScheduleType } = await import('../schedule-type.tsx');

const gpuId = 'worker:cuda:0';
const initialValues = {
  source: 'local_path',
  local_path: '/models/test',
  backend: 'vLLM',
  replicas: 1,
  cluster_id: 1,
  scheduleType: 'manual',
  manualGpuMode: 'docker_slice',
  gpu_selector: {
    gpu_ids: ['worker', gpuId],
    docker_slice: {
      memory_percent: 40,
      compute_percent: 25,
      gpu_uuid: 'GPU-original'
    }
  }
};

test('clearing the single GPU cancels its request and any delayed status', async () => {
  const root = createRoot(dom.window.document.getElementById('root')!);
  let compatibility!: ReturnType<typeof useCheckCompatibility>;
  let form!: ReturnType<typeof Form.useForm>[0];
  const input = (name: string) =>
    createElement(
      Form.Item,
      { key: name, name, hidden: true },
      createElement('span')
    );
  const Harness = () => {
    compatibility = useCheckCompatibility();
    [form] = Form.useForm();
    return createElement(
      FormContext.Provider,
      {
        value: {
          clusterList: [{ value: 1, provider: 'Docker' }],
          flatBackendOptions: [{ value: 'vLLM', isBuiltIn: true }],
          gpuOptions: [
            {
              label: 'Worker',
              value: 'worker',
              children: [
                {
                  label: 'GPU',
                  value: gpuId,
                  uuid: 'GPU-original',
                  docker_slice_supported: true
                }
              ]
            }
          ],
          onValuesChange: (changedValues: any, allValues: any) =>
            compatibility.handleEvaluateOnChange({
              changedValues,
              allValues,
              source: 'local_path'
            })
        } as any
      },
      createElement(
        Form as any,
        { form, initialValues },
        ...['source', 'local_path', 'backend', 'cluster_id', 'replicas'].map(
          input
        ),
        createElement(ScheduleType)
      )
    );
  };
  const clearGPU = async () => {
    const clear = dom.window.document.querySelector('.ant-select-clear');
    assert.ok(clear);
    await act(async () =>
      clear.dispatchEvent(
        new dom.window.MouseEvent('mousedown', { bubbles: true })
      )
    );
  };
  const model = {
    ...initialValues,
    gpu_selector: { ...initialValues.gpu_selector, gpu_ids: [gpuId] }
  } as FormData;
  const result = {
    results: [{ compatible: false, compatibility_messages: ['old warning'] }]
  };
  try {
    await act(async () => root.render(createElement(Harness)));
    let finish!: (value: unknown) => void;
    request = new Promise((resolve) => {
      finish = resolve;
    });
    let pending: unknown;
    await act(async () => {
      pending = compatibility.handleDoEvalute(model);
    });
    await clearGPU();
    assert.equal(cancel.mock.callCount(), 1);
    await act(async () => {
      finish(result);
      await pending;
    });
    assert.equal(compatibility.warningStatus.show, false);

    await act(async () => selectGpu(['worker', gpuId]));
    request = Promise.resolve(result);
    await act(async () => compatibility.handleDoEvalute(model));
    await clearGPU();
    await act(async () => new Promise((resolve) => setTimeout(resolve, 350)));
    assert.equal(compatibility.warningStatus.show, false);
  } finally {
    await act(async () => root.unmount());
  }
});

test('stale index cannot change the GPU until the user picks a different device', async () => {
  const root = createRoot(dom.window.document.getElementById('root')!);
  let form!: ReturnType<typeof Form.useForm>[0];
  const original = {
    value: gpuId,
    label: 'Original GPU',
    uuid: 'GPU-original',
    docker_slice_supported: true
  };
  const other = {
    ...original,
    label: 'Other GPU',
    uuid: 'GPU-other',
    docker_slice_capacity: {
      memory_bytes: 0,
      compute_percent: 0,
      whole_card_busy: false,
      duplicate_registration: true
    }
  };
  const Harness = ({ inventory }: { inventory: CascaderOption[] }) => {
    [form] = Form.useForm();
    return createElement(
      FormContext.Provider,
      {
        value: {
          clusterList: [{ value: 1, provider: 'Docker' }],
          flatBackendOptions: [{ value: 'vLLM', isBuiltIn: true }],
          gpuOptions: [
            { label: 'Worker', value: 'worker', children: inventory }
          ]
        } as any
      },
      createElement(
        Form as any,
        { form, initialValues },
        ...['backend', 'cluster_id'].map((name) =>
          createElement(
            Form.Item,
            { key: name, name, hidden: true },
            createElement('span')
          )
        ),
        createElement(ScheduleType)
      )
    );
  };
  const render = (inventory: CascaderOption[]) =>
    act(async () => root.render(createElement(Harness, { inventory })));
  const uuidPath = ['gpu_selector', 'docker_slice', 'gpu_uuid'];
  try {
    await render([original]);
    assert.deepEqual(displayedGpu, ['worker', gpuId]);
    await render([other, { ...original, value: 'worker:cuda:1' }]);
    assert.deepEqual(displayedGpu, ['worker', 'worker:cuda:1']);
    await act(async () => {
      await form.validateFields();
    });
    assert.equal(form.getFieldValue(uuidPath), 'GPU-original');

    await render([other]);
    assert.deepEqual(displayedGpu, []);
    await act(async () => {
      await assert.rejects(form.validateFields());
    });
    assert.equal(form.getFieldValue(uuidPath), 'GPU-original');

    await act(async () => selectGpu(['worker', gpuId]));
    await act(async () => {
      await form.validateFields();
    });
    assert.equal(form.getFieldValue(uuidPath), 'GPU-other');
    assert.match(
      dom.window.document.body.textContent || '',
      /duplicateRegistration/
    );
  } finally {
    await act(async () => root.unmount());
  }
});
