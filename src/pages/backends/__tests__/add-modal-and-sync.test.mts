import jsYaml from 'js-yaml';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, forwardRef, useImperativeHandle } from 'react';

let capturedFormProps: any;
let formDraft: any = {};
let formSetFieldsCalls: any[] = [];
let formResetCalls = 0;

let yamlEditorValue = '';
let yamlEditorMarkers: Array<{ message: string }> = [];
let yamlEditorValidateCalls = 0;
let yamlEditorValidateMessage = '';

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: { id: string }) => id
    })
  }
});

mock.module('antd', {
  namedExports: {
    Tabs: ({ items, activeKey }: any) =>
      createElement(
        'div',
        { 'data-tabs': activeKey },
        items.map((item: any) =>
          createElement(
            'div',
            { key: item.key, 'data-tab': item.key },
            item.children
          )
        )
      )
  }
});

mock.module('@gpustack/core-ui', {
  namedExports: {
    icons: {},
    AlertBlockInfo: ({ message }: any) => createElement('div', null, message),
    ColumnWrapper: ({ children, footer }: any) =>
      createElement('div', null, children, footer),
    GSDrawer: ({ open, children }: any) =>
      open ? createElement('div', { 'data-drawer': 'open' }, children) : null,
    IconFont: ({ type }: any) => createElement('span', { 'data-icon': type }),
    ModalFooter: ({ onOk, onCancel }: any) =>
      createElement(
        'div',
        null,
        createElement('button', { onClick: onCancel }, 'cancel'),
        createElement('button', { 'data-ok-btn': 'true', onClick: onOk }, 'ok')
      ),
    SegmentLine: ({ value, onChange, options }: any) =>
      createElement(
        'div',
        { 'data-segment': value },
        options.map((opt: any) =>
          createElement(
            'button',
            {
              key: opt.value,
              'data-tab-btn': opt.value,
              onClick: () => onChange(opt.value)
            },
            opt.value
          )
        )
      ),
    useSubmitLock: () => ({
      loading: false,
      guard: (fn: () => void) => fn(),
      run: async (fn: () => Promise<any>) => await fn(),
      release: () => {}
    })
  }
});

mock.module('@gpustack/core-ui/yaml-editor', {
  namedExports: {
    preloadYamlEditor: () => {},
    YamlEditor: forwardRef((props: any, ref: any) => {
      if (!yamlEditorValue) yamlEditorValue = props.value;
      yamlEditorValidateMessage = props.validateMessage || '';
      useImperativeHandle(ref, () => ({
        getValue: () => yamlEditorValue,
        setValue: (v: string) => {
          yamlEditorValue = v;
        },
        validate: () => {
          yamlEditorValidateCalls++;
          return yamlEditorMarkers;
        }
      }));
      return createElement('textarea', {
        'data-yaml-editor': 'true',
        'data-validate-message': props.validateMessage || '',
        defaultValue: props.value
      });
    })
  }
});

const moduleMock = (path: string, exports: any) =>
  mock.module(new URL(path, import.meta.url).href, exports);

moduleMock('../../../hooks/use-user-settings.ts', {
  defaultExport: () => ({ isDarkTheme: false })
});

for (const logo of ['ascend', 'sglang', 'vllm', 'voxbox']) {
  moduleMock(`../../../assets/logo/${logo}.png`, { defaultExport: logo });
}

moduleMock('../forms/index.tsx', {
  defaultExport: forwardRef((props: any, ref: any) => {
    capturedFormProps = props;
    useImperativeHandle(ref, () => ({
      resetFields: () => {
        formResetCalls++;
      },
      submit: () => {
        props.onFinish(formDraft);
      },
      setFieldsValue: (values: any) => {
        formSetFieldsCalls.push(values);
      },
      getDraft: () => formDraft
    }));
    return createElement('div', { 'data-mock-form': 'true' });
  })
});

const dom = new JSDOM('<!doctype html><div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const { createRoot } = await import('react-dom/client');
const { default: AddModal } = await import('../components/add-modal.tsx');
const { yamlTemplate } = await import('../config/index.ts');

function resetState() {
  capturedFormProps = undefined;
  formDraft = {};
  formSetFieldsCalls = [];
  formResetCalls = 0;
  yamlEditorValue = '';
  yamlEditorMarkers = [];
  yamlEditorValidateCalls = 0;
  yamlEditorValidateMessage = '';
}

function clickButton(selector: string) {
  const el = document.querySelector<HTMLButtonElement>(selector);
  assert.ok(el, `Missing button: ${selector}`);
  el.click();
}

test('Built-in Backend edit preserves health_check_path and default_run_command on submit and Form -> YAML sync', async (t) => {
  resetState();
  const submitted: any[] = [];
  const currentData: any = {
    id: 1,
    backend_name: 'vLLM',
    backend_source: 'built_in',
    is_built_in: true,
    default_version: 'v0.12.0',
    default_entrypoint: 'vllm serve',
    default_run_command: '{{model_path}} --port {{port}}',
    health_check_path: '/health',
    description: 'vLLM engine',
    built_in_version_configs: {
      'v0.12.0': {
        image_name: 'vllm/vllm-openai:v0.12.0',
        built_in_frameworks: ['cuda'],
        env: {}
      }
    },
    version_configs: {}
  };

  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });

  await act(async () => {
    root.render(
      createElement(AddModal, {
        action: 'edit',
        open: true,
        currentData,
        onClose: () => {},
        onSubmit: (v: any) => submitted.push(v),
        onSubmitYaml: () => {}
      })
    );
  });

  // First render already derives formContent without an empty flash
  assert.equal(capturedFormProps.currentData.backend_name, 'vLLM');
  assert.equal(capturedFormProps.currentData.health_check_path, '/health');

  // Form submit omits unmounted built-in fields (health_check_path, default_run_command, default_entrypoint)
  formDraft = {
    backend_name: 'vLLM',
    description: 'edited description',
    version_configs: []
  };

  await act(async () => {
    clickButton('[data-ok-btn="true"]');
  });

  assert.equal(submitted.length, 1);
  assert.equal(submitted[0].health_check_path, '/health');
  assert.equal(
    submitted[0].default_run_command,
    '{{model_path}} --port {{port}}'
  );
  assert.equal(submitted[0].default_entrypoint, 'vllm serve');

  // Switch Form -> YAML also retains health_check_path & default_run_command
  await act(async () => {
    clickButton('[data-tab-btn="yaml"]');
  });
  const parsedYaml = jsYaml.load(yamlEditorValue) as Record<string, any>;
  assert.equal(parsedYaml.health_check_path, '/health');
  assert.equal(
    parsedYaml.default_run_command,
    '{{model_path}} --port {{port}}'
  );
  assert.equal(parsedYaml.default_entrypoint, 'vllm serve');
});

test('Community Backend editing preserves catalog default_version v1 when custom v1-custom exists', async (t) => {
  resetState();
  const submitted: any[] = [];
  const currentData: any = {
    id: 2,
    backend_name: 'Kokoro',
    backend_source: 'community',
    is_built_in: false,
    default_version: 'v1',
    built_in_version_configs: {
      v1: {
        image_name: 'kokoro:v1',
        env: {}
      }
    },
    version_configs: {
      'v1-custom': {
        image_name: 'my/kokoro:v1',
        custom_framework: 'cuda',
        env: {}
      }
    }
  };

  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });

  await act(async () => {
    root.render(
      createElement(AddModal, {
        action: 'edit',
        open: true,
        currentData,
        onClose: () => {},
        onSubmit: (v: any) => submitted.push(v),
        onSubmitYaml: () => {}
      })
    );
  });

  // v1-custom must NOT be marked is_default when default_version is catalog 'v1'
  assert.equal(
    capturedFormProps.currentData.version_configs[0].version_no,
    'v1'
  );
  assert.equal(
    capturedFormProps.currentData.version_configs[0].is_default,
    false
  );
  assert.equal(
    capturedFormProps.currentData.built_in_version_configs.v1.is_default,
    true
  );

  // Submitting form preserves 'v1' instead of flipping to 'v1-custom'
  formDraft = {
    backend_name: 'Kokoro',
    default_version: 'v1',
    version_configs: [
      {
        ...capturedFormProps.currentData.version_configs[0],
        version_no: 'v1-custom'
      }
    ]
  };
  await act(async () => {
    clickButton('[data-ok-btn="true"]');
  });
  assert.equal(submitted.length, 1);
  assert.equal(submitted[0].default_version, 'v1');

  // When default_version IS 'v1-custom', v1-custom IS marked is_default
  await act(async () => {
    root.render(
      createElement(AddModal, {
        action: 'edit',
        open: true,
        currentData: { ...currentData, default_version: 'v1-custom' },
        onClose: () => {},
        onSubmit: (v: any) => submitted.push(v),
        onSubmitYaml: () => {}
      })
    );
  });
  assert.equal(
    capturedFormProps.currentData.version_configs[0].is_default,
    true
  );
  assert.equal(
    capturedFormProps.currentData.built_in_version_configs.v1.is_default,
    false
  );
});

test('YAML -> Form sync clears omitted optional fields and default_version for Community backends without resetFields resurrection', async (t) => {
  resetState();
  const currentData: any = {
    id: 3,
    backend_name: 'Kokoro',
    backend_source: 'community',
    is_built_in: false,
    description: 'old description',
    health_check_path: '/old-health',
    default_version: 'v1',
    built_in_version_configs: {
      v1: { image_name: 'kokoro:v1', env: {} }
    },
    version_configs: {
      'v2-custom': {
        image_name: 'my/kokoro:v2',
        custom_framework: 'cuda',
        env: {}
      }
    }
  };

  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });

  await act(async () => {
    root.render(
      createElement(AddModal, {
        action: 'edit',
        open: true,
        currentData,
        onClose: () => {},
        onSubmit: () => {},
        onSubmitYaml: () => {}
      })
    );
  });

  formDraft = {
    backend_name: 'Kokoro',
    description: 'old description',
    health_check_path: '/old-health',
    default_version: 'v1',
    version_configs: [
      {
        version_no: 'v2-custom',
        image_name: 'my/kokoro:v2',
        custom_framework: 'cuda',
        is_default: false
      }
    ]
  };

  // Switch Form -> YAML
  await act(async () => {
    clickButton('[data-tab-btn="yaml"]');
  });

  // Delete description, health_check_path, and default_version in YAML
  yamlEditorValue = jsYaml.dump({
    version_configs: {
      'v2-custom': {
        image_name: 'my/kokoro:v2',
        custom_framework: 'cuda'
      }
    }
  });
  yamlEditorMarkers = [];

  // Switch YAML -> Form
  await act(async () => {
    clickButton('[data-tab-btn="form"]');
  });

  assert.equal(formResetCalls, 0);
  assert.equal(formSetFieldsCalls.length, 1);
  const synced = formSetFieldsCalls[0];
  assert.equal('description' in synced, true);
  assert.equal(synced.description, undefined);
  assert.equal('health_check_path' in synced, true);
  assert.equal(synced.health_check_path, undefined);
  assert.equal('default_version' in synced, true);
  assert.equal(synced.default_version, undefined);
});

test('YAML submit always validates schema before submitting non-empty invalid YAML', async (t) => {
  resetState();
  const submittedYaml: any[] = [];
  const currentData: any = {
    id: 4,
    backend_name: 'my-custom',
    backend_source: 'custom',
    is_built_in: false,
    version_configs: {
      v1: { image_name: 'img:v1', custom_framework: 'cuda', env: {} }
    }
  };

  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });

  await act(async () => {
    root.render(
      createElement(AddModal, {
        action: 'edit',
        open: true,
        currentData,
        onClose: () => {},
        onSubmit: () => {},
        onSubmitYaml: (v: any) => submittedYaml.push(v)
      })
    );
  });

  formDraft = {
    backend_name: 'my-custom',
    version_configs: [
      { version_no: 'v1', image_name: 'img:v1', custom_framework: 'cuda' }
    ]
  };

  await act(async () => {
    clickButton('[data-tab-btn="yaml"]');
  });

  // Non-empty YAML that fails schema validation (e.g. unknown property)
  yamlEditorValue = jsYaml.dump({
    unknown_field: 'bad',
    version_configs: {
      v1: { image_name: 'img:v1', custom_framework: 'cuda' }
    }
  });
  yamlEditorMarkers = [{ message: 'Property unknown_field is not allowed.' }];
  yamlEditorValidateCalls = 0;

  await act(async () => {
    clickButton('[data-ok-btn="true"]');
  });

  assert.equal(yamlEditorValidateCalls, 1);
  assert.equal(submittedYaml.length, 0);
  assert.equal(
    yamlEditorValidateMessage,
    'Property unknown_field is not allowed.'
  );

  // Clear markers -> submit succeeds
  yamlEditorMarkers = [];
  await act(async () => {
    clickButton('[data-ok-btn="true"]');
  });
  assert.equal(yamlEditorValidateCalls, 2);
  assert.equal(submittedYaml.length, 1);
});

test('YAML -> Form sync passes exact reduced or cleared default_env after deleting one or all keys', async (t) => {
  resetState();
  const currentData: any = {
    id: 5,
    backend_name: 'my-custom',
    backend_source: 'custom',
    is_built_in: false,
    default_env: { A: '1', B: '2' },
    version_configs: {
      v1: { image_name: 'img:v1', custom_framework: 'cuda', env: {} }
    }
  };

  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });

  await act(async () => {
    root.render(
      createElement(AddModal, {
        action: 'edit',
        open: true,
        currentData,
        onClose: () => {},
        onSubmit: () => {},
        onSubmitYaml: () => {}
      })
    );
  });

  formDraft = {
    backend_name: 'my-custom',
    default_env: { A: '1', B: '2' },
    version_configs: [
      { version_no: 'v1', image_name: 'img:v1', custom_framework: 'cuda' }
    ]
  };

  // Form -> YAML
  await act(async () => {
    clickButton('[data-tab-btn="yaml"]');
  });

  // Delete single key B in YAML while keeping A
  yamlEditorValue = jsYaml.dump({
    default_env: { A: '1' },
    version_configs: {
      v1: { image_name: 'img:v1', custom_framework: 'cuda' }
    }
  });
  yamlEditorMarkers = [];

  await act(async () => {
    clickButton('[data-tab-btn="form"]');
  });

  assert.equal(formSetFieldsCalls.length, 1);
  assert.deepEqual(formSetFieldsCalls[0].default_env, { A: '1' });

  // Form -> YAML again, then delete default_env completely
  formDraft = {
    ...formDraft,
    default_env: { A: '1' }
  };
  await act(async () => {
    clickButton('[data-tab-btn="yaml"]');
  });
  yamlEditorValue = jsYaml.dump({
    version_configs: {
      v1: { image_name: 'img:v1', custom_framework: 'cuda' }
    }
  });
  yamlEditorMarkers = [];

  await act(async () => {
    clickButton('[data-tab-btn="form"]');
  });

  assert.equal(formSetFieldsCalls.length, 2);
  assert.equal('default_env' in formSetFieldsCalls[1], true);
  assert.equal(formSetFieldsCalls[1].default_env, undefined);
});

test('a family selected before naming a backend survives Form and YAML changes', async (t) => {
  resetState();
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });
  await act(async () => {
    root.render(
      createElement(AddModal, {
        action: 'create',
        open: true,
        onClose: () => {},
        onSubmit: () => {},
        onSubmitYaml: () => {}
      })
    );
  });
  formDraft = { backend_name: '-custom', backend_family: null };
  await act(async () => clickButton('[data-tab-btn="yaml"]'));
  assert.equal(yamlEditorValue, yamlTemplate);
  await act(async () => clickButton('[data-tab-btn="form"]'));
  formDraft = { backend_name: '-custom', backend_family: 'vLLM' };
  await act(async () => clickButton('[data-tab-btn="yaml"]'));
  assert.equal((jsYaml.load(yamlEditorValue) as any)?.backend_family, 'vLLM');
  await act(async () => clickButton('[data-tab-btn="form"]'));
  formDraft.backend_family = null;
  await act(async () => clickButton('[data-tab-btn="yaml"]'));
  assert.equal(yamlEditorValue, yamlTemplate);

  for (const family of ['SGLang', null]) {
    yamlEditorValue = jsYaml.dump({
      backend_name: 'vendor-custom',
      backend_family: family,
      version_configs: {
        v1: { image_name: 'img:v1', custom_framework: 'cuda' }
      }
    });
    await act(async () => clickButton('[data-tab-btn="form"]'));
    formDraft = formSetFieldsCalls.at(-1);
    assert.equal(formDraft.backend_family, family);
    await act(async () => clickButton('[data-tab-btn="yaml"]'));
    const roundTrip = jsYaml.load(yamlEditorValue) as any;
    assert.equal(roundTrip.backend_family, family);
    assert.equal(roundTrip.version_configs.v1.image_name, 'img:v1');
  }
});

test('YAML edits preserve an omitted family and submit an explicit null after switching to form', async (t) => {
  resetState();
  const submitted: any[] = [];
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });
  await act(async () => {
    root.render(
      createElement(AddModal, {
        action: 'edit',
        open: true,
        currentData: {
          backend_name: 'vendor',
          backend_source: 'community',
          backend_family: 'SGLang',
          version_configs: {}
        } as any,
        onClose: () => {},
        onSubmit: (values) => submitted.push(values),
        onSubmitYaml: () => {}
      })
    );
  });
  formDraft = capturedFormProps.currentData;
  await act(async () => clickButton('[data-tab-btn="yaml"]'));
  assert.equal((jsYaml.load(yamlEditorValue) as any).backend_family, 'SGLang');
  yamlEditorValue = 'version_configs: {}';
  await act(async () => clickButton('[data-tab-btn="form"]'));
  assert.equal(formSetFieldsCalls.at(-1).backend_family, 'SGLang');
  await act(async () => clickButton('[data-tab-btn="yaml"]'));
  yamlEditorValue = 'version_configs: {}\nbackend_family: null';
  await act(async () => clickButton('[data-tab-btn="form"]'));
  formDraft = { backend_name: 'vendor', version_configs: [] };
  await act(async () => clickButton('[data-ok-btn="true"]'));
  assert.equal(submitted[0].backend_family, null);
});
