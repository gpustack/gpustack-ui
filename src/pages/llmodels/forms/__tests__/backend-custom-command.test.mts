import type { FormInstance } from 'antd';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, createRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

const empty = () => null;
const selectChanges = new Map<
  string,
  (value: string | null, option?: unknown) => void
>();
const InputField = ({ value, onChange, label, labelExtra }: any) =>
  createElement(
    'label',
    null,
    labelExtra,
    createElement('input', {
      'aria-label': label,
      value: value ?? '',
      onChange
    })
  );
mock.module('@gpustack/core-ui', {
  namedExports: {
    Input: { Input: InputField },
    Select: ({ footer, label, onChange }: any) => {
      selectChanges.set(label, onChange);
      return createElement('div', null, footer);
    },
    Textarea: ({ value, onChange, label, placeholder }: any) =>
      createElement('textarea', {
        'aria-label': label,
        value: value ?? '',
        onChange,
        placeholder
      }),
    TextAttribute: empty,
    ThemeTag: empty,
    TooltipList: empty,
    useAppUtils: () => ({ getRuleMessage: (_: string, id: string) => id })
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: any, values?: any) => values?.content ?? id
    }),
    useNavigate: () => empty
  }
});
mock.module('antd-style', {
  namedExports: { createStyles: () => () => ({ styles: {} }) }
});
mock.module(new URL('../envs-override-popover.tsx', import.meta.url).href, {
  defaultExport: empty
});

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  Element: { configurable: true, value: dom.window.Element },
  SVGElement: { configurable: true, value: dom.window.SVGElement },
  Node: { configurable: true, value: dom.window.Node },
  MutationObserver: { configurable: true, value: dom.window.MutationObserver },
  ShadowRoot: { configurable: true, value: dom.window.ShadowRoot },
  getComputedStyle: { configurable: true, value: dom.window.getComputedStyle },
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
after(() => dom.window.close());

const { Form } = await import('antd');
const { FormContext } = await import('../../config/form-context.ts');
const { default: BackendFields } = await import('../backend.tsx');

test('backend selections without option data preserve the role environment', async () => {
  const root = createRoot(dom.window.document.getElementById('root')!);
  const formRef = createRef<FormInstance>();
  const env = { GPUSTACK_SKIP_MODEL_EVALUATION: '1', LOG_LEVEL: 'debug' };
  const onValuesChange = mock.fn();
  const Harness = () => {
    const [form] = Form.useForm();
    return createElement(
      Form,
      {
        form,
        ref: formRef,
        initialValues: {
          roles: [{ backend: 'vLLM', backend_version: '1.0', env }]
        }
      },
      createElement(
        FormContext.Provider,
        {
          value: {
            backendOptions: [],
            flatBackendOptions: [],
            onValuesChange
          } as any
        },
        createElement(BackendFields, { namePrefix: ['roles', 0] })
      )
    );
  };
  const select = async (
    label: string,
    value: string | null,
    option?: unknown
  ) => {
    const change = selectChanges.get(label);
    assert.ok(change);
    await act(async () => change(value, option));
  };
  try {
    await act(async () => root.render(createElement(Harness)));
    const form = formRef.current!;

    await select('models.form.backendVersion', null);
    assert.equal(form.getFieldValue(['roles', 0, 'backend_version']), null);
    assert.deepEqual(form.getFieldValue(['roles', 0, 'env']), env);
    assert.equal(onValuesChange.mock.callCount(), 1);

    await select('models.form.backend', 'SGLang');
    assert.equal(form.getFieldValue(['roles', 0, 'backend']), 'SGLang');
    assert.deepEqual(form.getFieldValue(['roles', 0, 'env']), env);
    assert.deepEqual(
      form.getFieldValue(['roles', 0, 'backend_parameters']),
      []
    );
    assert.equal(onValuesChange.mock.callCount(), 2);

    const defaults = {
      GPUSTACK_SKIP_MODEL_EVALUATION: '0',
      VERSION_ENV: 'configured'
    };
    await select('models.form.backendVersion', '2.0', {
      data: { env: defaults }
    });
    assert.deepEqual(form.getFieldValue(['roles', 0, 'env']), defaults);
  } finally {
    await act(async () => root.unmount());
  }
});

for (const backend of ['vLLM', 'SGLang']) {
  for (const nested of [false, true]) {
    for (const savedCommand of [null, '', '--custom-command']) {
      test(`${backend} custom image command placeholder (${nested ? 'nested' : 'model'}, ${JSON.stringify(savedCommand)})`, async () => {
        const container = dom.window.document.getElementById('root')!;
        const root = createRoot(container);
        const namePrefix = nested ? ['roles', 0] : undefined;
        const path = (field: string) => [...(namePrefix || []), field];
        const runtime = {
          backend,
          backend_version: '1.0',
          image_name: null,
          run_command: savedCommand
        };
        const formRef = createRef<FormInstance>();
        const Harness = () => {
          const [form] = Form.useForm();
          const [imageModePicked, setImageModePicked] = useState(false);
          return createElement(
            Form,
            {
              form,
              ref: formRef,
              preserve: false,
              initialValues: nested
                ? { ...runtime, run_command: 'model command', roles: [runtime] }
                : runtime
            },
            createElement(
              FormContext.Provider,
              {
                value: {
                  backendOptions: [],
                  flatBackendOptions: [],
                  imageModePicked,
                  setImageModePicked
                } as any
              },
              createElement(BackendFields, { namePrefix })
            )
          );
        };
        const click = async (text: string) => {
          const button = Array.from(container.querySelectorAll('button')).find(
            (button) => button.textContent === text
          );
          assert.ok(button);
          await act(async () => button.click());
        };
        try {
          await act(async () => root.render(createElement(Harness)));
          const form = formRef.current!;
          await click('models.form.customImage.entry');
          const expectedPlaceholder = `${backend === 'SGLang' ? '--model-path ' : ''}{{model_path}} --host {{worker_ip}} --port {{port}} --served-model-name {{model_name}}`;
          const textarea =
            container.querySelector<HTMLTextAreaElement>('textarea')!;
          assert.equal(form.getFieldValue(path('run_command')), savedCommand);
          assert.equal(textarea.value, savedCommand ?? '');
          assert.equal(textarea.placeholder, expectedPlaceholder);
          assert.equal(form.getFieldValue(path('backend_version')), null);
          if (nested) {
            assert.equal(form.getFieldValue('run_command'), 'model command');
            assert.equal(form.getFieldValue('backend_version'), '1.0');
          }

          await act(async () =>
            form.setFieldValue(path('image_name'), 'custom/image:dev')
          );
          await act(async () => {
            const values = await form.validateFields();
            assert.equal(
              nested ? values.roles[0].run_command : values.run_command,
              savedCommand
            );
          });
          await click('models.form.customImage.backToVersion');
          assert.equal(form.getFieldValue(path('run_command')), null);
          assert.equal(form.getFieldValue(path('image_name')), null);
          await click('models.form.customImage.entry');
          assert.equal(form.getFieldValue(path('run_command')), null);
          assert.equal(textarea.value, '');
          assert.equal(textarea.placeholder, expectedPlaceholder);
        } finally {
          await act(async () => root.unmount());
        }
      });
    }
  }
}

test('custom image selection stays local to its role', async () => {
  const container = dom.window.document.getElementById('root')!;
  const root = createRoot(container);
  const Harness = () => {
    const [form] = Form.useForm();
    const [imageModePicked, setImageModePicked] = useState(false);
    return createElement(
      Form,
      {
        form,
        preserve: false,
        initialValues: {
          backend: 'vLLM',
          roles: [
            { backend: 'vLLM', backend_version: null },
            { backend: 'vLLM', backend_version: null }
          ]
        }
      },
      createElement(
        FormContext.Provider,
        {
          value: {
            backendOptions: [],
            flatBackendOptions: [],
            imageModePicked,
            setImageModePicked
          } as any
        },
        createElement(BackendFields),
        createElement(BackendFields, { namePrefix: ['roles', 0] }),
        createElement(BackendFields, { namePrefix: ['roles', 1] })
      )
    );
  };
  try {
    await act(async () => root.render(createElement(Harness)));
    const buttons = Array.from(container.querySelectorAll('button')).filter(
      (button) => button.textContent === 'models.form.customImage.entry'
    );
    assert.equal(buttons.length, 3);
    await act(async () => buttons[1].click());
    const visibleImages = Array.from(
      container.querySelectorAll<HTMLInputElement>(
        'input[aria-label="models.form.customImage"]'
      )
    ).filter((input) => !input.closest('.ant-form-item-hidden'));
    assert.equal(visibleImages.length, 1);
  } finally {
    await act(async () => root.unmount());
  }
});

test('changing the deployment backend asks before replacing saved settings', async () => {
  const root = createRoot(document.getElementById('root')!);
  const formRef = createRef<FormInstance>();
  const onBackendChange = mock.fn();
  const initialValues = {
    backend: 'vLLM',
    backend_parameters: ['--gpu-memory-utilization 0.4'],
    env: { USER_ENV: 'kept until accepted' }
  };
  const Harness = () => {
    const [form] = Form.useForm();
    return createElement(
      Form,
      { form, ref: formRef, initialValues },
      createElement(
        FormContext.Provider,
        {
          value: {
            action: 'edit',
            backendOptions: [],
            flatBackendOptions: [],
            onBackendChange,
            setImageModePicked: empty
          } as any
        },
        createElement(BackendFields)
      )
    );
  };
  const choose = async () =>
    act(async () =>
      selectChanges.get('models.form.backend')!('SGLang', {
        default_env: { NEXT_ENV: 'new' }
      })
    );
  try {
    await act(async () => root.render(createElement(Harness)));
    const form = formRef.current!;
    await choose();
    const dialog = document.querySelector('[role="dialog"]')!;
    assert.match(
      dialog?.textContent || '',
      /models\.form\.backendSwitch\.description/
    );
    assert.equal(form.getFieldValue('backend'), 'vLLM');
    assert.deepEqual(form.getFieldValue('env'), initialValues.env);
    assert.deepEqual(
      form.getFieldValue('backend_parameters'),
      initialValues.backend_parameters
    );
    assert.equal(onBackendChange.mock.callCount(), 0);

    await act(async () =>
      dialog
        .querySelector<HTMLButtonElement>('button:not(.ant-btn-primary)')!
        .click()
    );
    assert.equal(form.getFieldValue('backend'), 'vLLM');
    assert.deepEqual(form.getFieldValue('env'), initialValues.env);

    await choose();
    const confirmation = Array.from(
      document.querySelectorAll('[role="dialog"]')
    ).at(-1)!;
    await act(async () =>
      confirmation
        .querySelector<HTMLButtonElement>('button.ant-btn-primary')!
        .click()
    );
    assert.equal(form.getFieldValue('backend'), 'SGLang');
    assert.deepEqual(form.getFieldValue('env'), { NEXT_ENV: 'new' });
    assert.equal(onBackendChange.mock.callCount(), 1);
  } finally {
    await act(async () => root.unmount());
  }
});

test('changing the deployment backend in PD edit mode asks before replacing inherited role parameters', async () => {
  const root = createRoot(document.getElementById('root')!);
  const formRef = createRef<FormInstance>();
  const onBackendChange = mock.fn();
  const initialValues = {
    backend: 'vLLM',
    backend_parameters: [],
    env: {},
    roles: [
      {
        name: 'prefill',
        replicas: 1,
        backend: null,
        backend_parameters: [],
        overrides: { backend: false }
      },
      {
        name: 'decode',
        replicas: 1,
        backend: null,
        backend_parameters: ['--gpu-memory-utilization=0.5'],
        overrides: { backend: false }
      },
      {
        name: 'router',
        replicas: 1,
        backend: null,
        backend_parameters: [],
        overrides: { backend: false }
      }
    ]
  };
  const Harness = () => {
    const [form] = Form.useForm();
    return createElement(
      Form,
      { form, ref: formRef, initialValues },
      createElement(
        FormContext.Provider,
        {
          value: {
            action: 'edit',
            backendOptions: [],
            flatBackendOptions: [],
            onBackendChange,
            setImageModePicked: empty
          } as any
        },
        createElement(BackendFields)
      )
    );
  };
  try {
    await act(async () => root.render(createElement(Harness)));
    const form = formRef.current!;
    await act(async () =>
      selectChanges.get('models.form.backend')!('SGLang', {})
    );
    const dialog = Array.from(document.querySelectorAll('[role="dialog"]')).at(
      -1
    )!;
    assert.match(
      dialog?.textContent || '',
      /models\.form\.backendSwitch\.description/
    );
    assert.equal(form.getFieldValue('backend'), 'vLLM');
    assert.equal(onBackendChange.mock.callCount(), 0);

    await act(async () =>
      dialog.querySelector<HTMLButtonElement>('button.ant-btn-primary')!.click()
    );
    assert.equal(form.getFieldValue('backend'), 'SGLang');
    assert.equal(onBackendChange.mock.callCount(), 1);
  } finally {
    await act(async () => root.unmount());
  }
});

test('changing the deployment backend switches silently when settings are empty or whitespace-only, and changing version never confirms', async () => {
  const root = createRoot(document.getElementById('root')!);
  const formRef = createRef<FormInstance>();
  const onBackendChange = mock.fn();
  const Harness = () => {
    const [form] = Form.useForm();
    return createElement(
      Form,
      {
        form,
        ref: formRef,
        initialValues: {
          backend: 'vLLM',
          backend_version: '0.18.0',
          backend_parameters: ['   '],
          env: { '': 'ignored' }
        }
      },
      createElement(
        FormContext.Provider,
        {
          value: {
            action: 'edit',
            backendOptions: [],
            flatBackendOptions: [],
            onBackendChange,
            setImageModePicked: empty
          } as any
        },
        createElement(BackendFields)
      )
    );
  };
  try {
    await act(async () => root.render(createElement(Harness)));
    const form = formRef.current!;

    const dialogsBefore = document.querySelectorAll('[role="dialog"]').length;
    await act(async () =>
      selectChanges.get('models.form.backendVersion')!('0.19.0', {
        data: { env: {} }
      })
    );
    assert.equal(
      document.querySelectorAll('[role="dialog"]').length,
      dialogsBefore
    );

    await act(async () =>
      selectChanges.get('models.form.backend')!('SGLang', {
        default_env: {}
      })
    );
    assert.equal(
      document.querySelectorAll('[role="dialog"]').length,
      dialogsBefore
    );
    assert.equal(form.getFieldValue('backend'), 'SGLang');
    assert.equal(onBackendChange.mock.callCount(), 1);
  } finally {
    await act(async () => root.unmount());
  }
});

test('create mode without a baseline (catalog) confirms before discarding non-empty parameters or env', async () => {
  const root = createRoot(document.getElementById('root')!);
  const formRef = createRef<FormInstance>();
  const onBackendChange = mock.fn();
  const initialValues = {
    backend: 'vLLM',
    backend_parameters: ['--max-model-len=32768'],
    env: { CATALOG_ENV: '1' }
  };
  const Harness = () => {
    const [form] = Form.useForm();
    return createElement(
      Form,
      { form, ref: formRef, initialValues },
      createElement(
        FormContext.Provider,
        {
          value: {
            action: 'create',
            formKey: 'catalog',
            backendOptions: [],
            flatBackendOptions: [],
            onBackendChange,
            setImageModePicked: empty
          } as any
        },
        createElement(BackendFields)
      )
    );
  };
  try {
    await act(async () => root.render(createElement(Harness)));
    const form = formRef.current!;

    await act(async () =>
      selectChanges.get('models.form.backend')!('SGLang', {
        default_env: {}
      })
    );
    const dialog = Array.from(document.querySelectorAll('[role="dialog"]')).at(
      -1
    )!;
    assert.match(
      dialog?.textContent || '',
      /models\.form\.backendSwitch\.description/
    );
    assert.equal(form.getFieldValue('backend'), 'vLLM');
    assert.deepEqual(
      form.getFieldValue('backend_parameters'),
      initialValues.backend_parameters
    );
    assert.deepEqual(form.getFieldValue('env'), initialValues.env);
    assert.equal(onBackendChange.mock.callCount(), 0);

    await act(async () =>
      dialog
        .querySelector<HTMLButtonElement>('button:not(.ant-btn-primary)')!
        .click()
    );
    assert.equal(form.getFieldValue('backend'), 'vLLM');
    assert.equal(onBackendChange.mock.callCount(), 0);

    await act(async () =>
      selectChanges.get('models.form.backend')!('SGLang', {
        default_env: {}
      })
    );
    const confirmation = Array.from(
      document.querySelectorAll('[role="dialog"]')
    ).at(-1)!;
    await act(async () =>
      confirmation
        .querySelector<HTMLButtonElement>('button.ant-btn-primary')!
        .click()
    );
    assert.equal(form.getFieldValue('backend'), 'SGLang');
    assert.deepEqual(form.getFieldValue('env'), {});
    assert.equal(onBackendChange.mock.callCount(), 1);
  } finally {
    await act(async () => root.unmount());
  }
});

test('create mode with a deploy baseline switches silently for untouched auto-seeded values and confirms after manual edits', async () => {
  const root = createRoot(document.getElementById('root')!);
  const formRef = createRef<FormInstance>();
  const onBackendChange = mock.fn();
  const baseline = {
    backend_parameters: ['--max-model-len=131072'],
    env: { VLLM_DEFAULT: '1' }
  };
  const Harness = () => {
    const [form] = Form.useForm();
    return createElement(
      Form,
      {
        form,
        ref: formRef,
        initialValues: {
          backend: 'vLLM',
          backend_parameters: ['--max-model-len=131072'],
          env: { VLLM_DEFAULT: '1' }
        }
      },
      createElement(
        FormContext.Provider,
        {
          value: {
            action: 'create',
            formKey: 'deployment',
            backendOptions: [],
            flatBackendOptions: [],
            onBackendChange,
            getBackendSwitchBaseline: () => baseline,
            setImageModePicked: empty
          } as any
        },
        createElement(BackendFields)
      )
    );
  };
  try {
    await act(async () => root.render(createElement(Harness)));
    const form = formRef.current!;

    const dialogsBefore = document.querySelectorAll('[role="dialog"]').length;
    await act(async () =>
      selectChanges.get('models.form.backend')!('SGLang', {
        default_env: { SGLANG_DEFAULT: '1' }
      })
    );
    assert.equal(
      document.querySelectorAll('[role="dialog"]').length,
      dialogsBefore
    );
    assert.equal(form.getFieldValue('backend'), 'SGLang');
    assert.equal(onBackendChange.mock.callCount(), 1);

    // Simulate deploy modal updating baseline for the new backend, then user editing env.
    baseline.backend_parameters = ['--context-length=65536'];
    baseline.env = { SGLANG_DEFAULT: '1' };
    await act(async () => {
      form.setFieldsValue({
        backend_parameters: ['--context-length=65536'],
        env: { SGLANG_DEFAULT: '1', USER_VAR: 'custom' }
      });
    });

    await act(async () =>
      selectChanges.get('models.form.backend')!('vLLM', {
        default_env: { VLLM_DEFAULT: '1' }
      })
    );
    const dialog = Array.from(document.querySelectorAll('[role="dialog"]')).at(
      -1
    )!;
    assert.match(
      dialog?.textContent || '',
      /models\.form\.backendSwitch\.description/
    );
    assert.equal(form.getFieldValue('backend'), 'SGLang');
    assert.deepEqual(form.getFieldValue('env'), {
      SGLANG_DEFAULT: '1',
      USER_VAR: 'custom'
    });
    assert.equal(onBackendChange.mock.callCount(), 1);

    await act(async () =>
      dialog.querySelector<HTMLButtonElement>('button.ant-btn-primary')!.click()
    );
    assert.equal(form.getFieldValue('backend'), 'vLLM');
    assert.deepEqual(form.getFieldValue('env'), { VLLM_DEFAULT: '1' });
    assert.equal(onBackendChange.mock.callCount(), 2);
  } finally {
    await act(async () => root.unmount());
  }
});
