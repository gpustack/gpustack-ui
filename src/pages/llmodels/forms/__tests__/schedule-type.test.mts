import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

const empty = () => null;
const manual = 'manual';
const fullGPU = 'full';
const missingGPU = 'models.form.gpuselector';
let cascader: any;
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module('antd-style', {
  namedExports: { createStyles: () => () => ({ styles: {} }) }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    Cascader: (props: any) => {
      cascader = props;
      return createElement('input', {
        'data-gpu-selector': '',
        required: props.required
      });
    },
    LabelInfo: empty,
    LabelSelector: empty,
    LabelSelectorProvider: empty,
    Select: empty,
    TooltipList: empty,
    useAppUtils: () => ({ getRuleMessage: (_: string, id: string) => id })
  }
});
mock.module(
  new URL('../../../cluster-management/config/index.ts', import.meta.url).href,
  { namedExports: { ProviderValueMap: { Docker: 'docker' } } }
);
mock.module(new URL('../../config/index.ts', import.meta.url).href, {
  namedExports: {
    ManualGPUModeMap: { FullGPU: fullGPU, VGPU: 'vgpu' },
    ScheduleValueMap: { Manual: manual, Auto: 'auto' },
    placementStrategyOptions: [],
    scheduleList: []
  }
});
mock.module(new URL('../../config/form-context.ts', import.meta.url).href, {
  namedExports: { useFormContext: () => ({ clusterList: [] }) }
});
mock.module(new URL('../../components/gpu-card.tsx', import.meta.url).href, {
  defaultExport: empty
});
mock.module(new URL('../../style/gpu-selector.less', import.meta.url).href, {
  defaultExport: {}
});
mock.module(new URL('../vgpu-type.tsx', import.meta.url).href, {
  defaultExport: empty
});

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  getComputedStyle: { configurable: true, value: dom.window.getComputedStyle },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  Element: { configurable: true, value: dom.window.Element },
  SVGElement: { configurable: true, value: dom.window.SVGElement },
  ShadowRoot: { configurable: true, value: dom.window.ShadowRoot },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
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

const { Form } = await import('antd');
const { default: ScheduleTypeForm } = await import('../schedule-type.tsx');

test('manual scheduling requires specific GPU devices even when gpus_per_replica is set', async () => {
  const prefix = ['roles', 0];
  const selectorPath = [...prefix, 'gpu_selector'];
  const root = createRoot(document.getElementById('root')!);
  let form: any;
  const validate = async () => {
    let error: any;
    await act(async () => {
      try {
        await form.validateFields();
      } catch (validationError) {
        error = validationError;
      }
    });
    return error;
  };
  try {
    await act(async () =>
      root.render(
        createElement(
          Form,
          {
            initialValues: {
              roles: [
                {
                  scheduleType: manual,
                  manualGpuMode: fullGPU,
                  gpu_selector: { gpu_ids: null, gpus_per_replica: 8 }
                }
              ]
            },
            ref: (instance: any) => {
              form = instance;
            }
          },
          createElement(ScheduleTypeForm, { namePrefix: prefix })
        )
      )
    );
    assert.deepEqual((await validate()).errorFields[0].errors, [missingGPU]);
    assert.ok(document.querySelector('[data-gpu-selector][required]'));

    await act(async () =>
      form.setFieldValue(
        [...selectorPath, 'gpu_ids'],
        [['worker', 'worker:cuda:0']]
      )
    );
    assert.equal(await validate(), undefined);

    // Only the text of a chosen GPU has its number; the stored value stays.
    const { displayRender } = cascader;
    assert.equal(
      displayRender(
        ['worker', 'NVIDIA A10'],
        [{ value: 'worker' }, { value: 'worker:cuda:0', index: 0 }]
      ),
      'worker / GPU 0 · NVIDIA A10'
    );
    // One that is gone, or not read yet, is named by what is stored.
    assert.equal(
      displayRender(['worker', 'worker:cuda:0'], [undefined, undefined]),
      'worker / worker:cuda:0'
    );
    assert.deepEqual(form.getFieldValue([...selectorPath, 'gpu_ids']), [
      ['worker', 'worker:cuda:0']
    ]);
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
  }
});
