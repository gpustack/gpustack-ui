import type { FormInstance } from 'antd';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test, type TestContext } from 'node:test';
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
const success = mock.fn();
const request = mock.fn(async (_url: string, _options: unknown) => []);
mock.method(App, 'useApp', () => ({ message: { error, success } }));
mock.module('@umijs/max', {
  namedExports: {
    request,
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
mock.module(new URL('../../../../config/index.ts', import.meta.url).href, {
  namedExports: { PageAction: { CREATE: 'create' }, StatusMaps: {} }
});
mock.module(
  new URL('../../../../hooks/use-user-settings.ts', import.meta.url).href,
  { defaultExport: () => ({ isDarkTheme: true }) }
);
mock.module('@gpustack/core-ui', {
  namedExports: {
    FormDrawer: ({ children, onSubmit }: any) =>
      h(
        'section',
        null,
        children,
        h('button', { id: 'submit', onClick: onSubmit }, 'Import')
      ),
    HighlightCode: ({ code, lang, theme }: any) =>
      h('code', { lang, 'data-theme': theme }, code),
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
  const read = mock.method(file, 'text');
  Object.defineProperty(input, 'files', { configurable: true, value: [file] });
  await act(async () => {
    input.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  });
  return read;
}

async function renderImport(t: TestContext) {
  request.mock.resetCalls();
  error.mock.resetCalls();
  success.mock.resetCalls();
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => act(async () => root.unmount()));
  const onImported = mock.fn();
  await act(async () =>
    root.render(h(ImportBenchmark, { clusterList: [], onImported }))
  );
  return onImported;
}

test('rejects files over 1 MB before reading and accepts the exact limit', async (t) => {
  await renderImport(t);
  const config = JSON.stringify({ name: 'run', dataset_name: 'Random' });
  const limit = 1024 * 1024;
  const read = await upload(config.padEnd(limit + 1));
  assert.equal(read.mock.callCount(), 0);
  assert.equal(error.mock.calls[0].arguments[0], 'common.file.size.limit');
  assert.equal(document.querySelector('#submit'), null);

  await upload(config.padEnd(limit));
  assert.equal(error.mock.callCount(), 1);
  assert.ok(document.querySelector('#submit'));
});

test('a failed submission preserves the target for retry without a second toast', async (t) => {
  const onImported = await renderImport(t);
  await upload(JSON.stringify({ name: 'run', dataset_name: 'Random' }));
  await act(async () =>
    form.setFieldsValue({ model_id: 7, model_instance_name: 'replica' })
  );
  request.mock.mockImplementationOnce(async () => {
    throw new Error('Import failed');
  });
  await act(async () => document.getElementById('submit')!.click());
  assert.equal(request.mock.callCount(), 1);
  assert.equal(error.mock.callCount(), 0);
  assert.equal(success.mock.callCount(), 0);
  assert.equal(onImported.mock.callCount(), 0);
  assert.equal(form.getFieldValue('model_instance_name'), 'replica');

  await act(async () => document.getElementById('submit')!.click());
  assert.equal(request.mock.callCount(), 2);
  assert.deepEqual(
    request.mock.calls[1].arguments,
    request.mock.calls[0].arguments
  );
  assert.equal(onImported.mock.callCount(), 1);
  assert.equal(document.querySelector('#submit'), null);
});

test('invalid uploads are rejected and only the selected workload is imported', async (t) => {
  const onImported = await renderImport(t);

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
  const preview = document.querySelector('code')!;
  assert.equal(preview.dataset.theme, 'dark');
  assert.equal(preview.lang, 'json');
  assert.equal(JSON.parse(preview.textContent!).name, 'second');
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
