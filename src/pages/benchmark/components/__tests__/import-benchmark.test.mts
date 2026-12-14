import type { FormInstance } from 'antd';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, Fragment, createElement as h } from 'react';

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
]) {
  Object.defineProperty(globalThis, key, {
    configurable: true,
    value: dom.window[key]
  });
}
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', { value: true });
after(() => dom.window.close());

const { createRoot } = await import('react-dom/client');
const { App, Form } = await import('antd');
const error = mock.fn();
const request = mock.fn(async (_url: string, _options: unknown) => []);
mock.method(App, 'useApp', () => ({ message: { error, success() {} } }));
mock.module('@umijs/max', {
  namedExports: {
    request,
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
mock.module(new URL('../../../../config/index.ts', import.meta.url).href, {
  namedExports: { PageAction: { CREATE: 'create' }, StatusMaps: {} }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    FormDrawer: ({ children, onSubmit }: any) =>
      h(
        'section',
        null,
        children,
        h('button', { id: 'submit', onClick: onSubmit }, 'Import')
      ),
    Select: ({ options, value, onChange }: any) =>
      h(
        'select',
        { value, onChange: (e) => onChange(Number(e.currentTarget.value)) },
        options.map((item: any) =>
          h('option', { key: item.value, value: item.value }, item.label)
        )
      ),
    useSubmitLock: () => ({
      guard: (action: () => void) => action(),
      run: (action: () => Promise<void>) => action()
    })
  }
});

// Keep the real upload, form store and submit path. The target picker has
// its own coverage for model discovery and destination validation.
let form: FormInstance;
mock.module(new URL('../../forms/basic.tsx', import.meta.url).href, {
  defaultExport: function BasicFields() {
    form = Form.useFormInstance();
    return h(
      Fragment,
      null,
      ['name', 'model_id', 'model_instance_name', 'target_mode'].map((name) =>
        h(Form.Item, { key: name, name, noStyle: true }, h('span'))
      )
    );
  }
});
const { default: ImportBenchmark } = await import('../import-benchmark.tsx');

async function upload(text: string) {
  const input = document.querySelector<HTMLInputElement>('input[type=file]')!;
  const file = new File([text], 'config.json', { type: 'application/json' });
  Object.defineProperty(input, 'files', { configurable: true, value: [file] });
  await act(async () => {
    input.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  });
}

test('invalid uploads are rejected and only the selected workload is imported', async (t) => {
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => act(async () => root.unmount()));
  const onImported = mock.fn();
  await act(async () =>
    root.render(h(ImportBenchmark, { clusterList: [], onImported }))
  );

  await upload('invalid JSON');
  assert.equal(error.mock.calls[0].arguments[0], 'benchmark.import.invalid');
  assert.equal(document.querySelector('#submit'), null);
  assert.equal(request.mock.callCount(), 0);

  await upload(
    JSON.stringify([
      { name: 'first', dataset_name: 'ShareGPT', target_mode: 'route' },
      {
        name: 'second',
        dataset_name: 'Random',
        dataset_seed: 42,
        dataset_seed_random: false
      }
    ])
  );
  const select = document.querySelector('select')!;
  assert.equal(select.options[1].text, 'second');
  assert.equal(form.getFieldValue('target_mode'), 'route');
  await act(async () => form.setFieldValue('model_id', 1));
  await act(async () => {
    select.value = '1';
    select.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  });
  assert.equal(form.getFieldValue('model_id'), undefined);
  assert.equal(form.getFieldValue('target_mode'), 'model_instance');
  assert.equal(request.mock.callCount(), 0);
  await act(async () =>
    form.setFieldsValue({
      name: 'rerun',
      model_id: 7,
      model_instance_name: 'replica'
    })
  );
  await act(async () => document.getElementById('submit')!.click());
  assert.equal(request.mock.callCount(), 1);
  assert.deepEqual(request.mock.calls[0].arguments, [
    '/benchmarks/import-config',
    {
      method: 'POST',
      data: {
        name: 'rerun',
        description: undefined,
        dataset_name: 'Random',
        dataset_seed: 42,
        dataset_seed_random: false,
        target_mode: 'model_instance',
        target: { model_id: 7, model_instance_name: 'replica' }
      }
    }
  ]);
  assert.equal(onImported.mock.callCount(), 1);
  assert.equal(document.querySelector('#submit'), null);
});
