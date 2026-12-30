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
      formatMessage: ({ id }: { id: string }, values?: Record<string, any>) =>
        values ? `${id}:${JSON.stringify(values)}` : id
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

test('YAML mode shows errors and preserves text for invalid YAML on create, edit, and switch to Form (#7826)', async (t) => {
  const invalidCases = [
    {
      name: 'unclosed quote',
      yaml: 'backend_name: qa-custom\nversion_configs:\n  v1:\n    image_name: engine:1\n    env:\n      SAMPLE: "QAYPOST0ZZ',
      expectPattern: /common\.yaml\.error\.invalidSyntax.*line \d+, column \d+/
    },
    {
      name: 'unclosed [',
      yaml: 'backend_name: qa-custom\ndefault_backend_param: [\nversion_configs:\n  v1:\n    image_name: engine:1',
      expectPattern: /common\.yaml\.error\.invalidSyntax.*line \d+, column \d+/
    },
    {
      name: 'wrong indentation',
      yaml: 'backend_name: qa-custom\n version_configs:\n  v1:\n    image_name: engine:1',
      expectPattern: /common\.yaml\.error\.invalidSyntax.*line \d+, column \d+/
    },
    {
      name: 'tab indentation',
      yaml: 'backend_name: qa-custom\n\tversion_configs:\n  v1:\n    image_name: engine:1',
      expectPattern: /common\.yaml\.error\.invalidSyntax.*line \d+, column \d+/
    },
    {
      name: 'plain string',
      yaml: 'just a plain string',
      expectPattern: /common\.yaml\.error\.notMapping/
    },
    {
      name: 'top-level list',
      yaml: '- backend_name: qa-custom',
      expectPattern: /common\.yaml\.error\.notMapping/
    },
    {
      name: 'empty document',
      yaml: '   \n  ',
      expectPattern: /common\.yaml\.error\.empty/
    },
    {
      name: 'comment-only document',
      yaml: '# only comments\n',
      expectPattern: /common\.yaml\.error\.empty/
    }
  ];

  const editCurrentData: any = {
    id: 10,
    backend_name: 'qa-custom',
    backend_source: 'custom',
    is_built_in: false,
    version_configs: {
      v1: { image_name: 'engine:1', custom_framework: 'cuda', env: {} }
    }
  };

  for (const mode of ['create', 'edit'] as const) {
    for (const { name, yaml, expectPattern } of invalidCases) {
      resetState();
      const submittedYaml: any[] = [];
      const root = createRoot(document.getElementById('root')!);

      await act(async () => {
        root.render(
          createElement(AddModal, {
            action: mode,
            open: true,
            currentData: mode === 'edit' ? editCurrentData : undefined,
            onClose: () => {},
            onSubmit: () => {},
            onSubmitYaml: (v: any) => submittedYaml.push(v)
          })
        );
      });

      await act(async () => clickButton('[data-tab-btn="yaml"]'));

      yamlEditorValue = yaml;
      yamlEditorMarkers = [];

      // Attempt Save -> must show error, not submit, preserve text
      await act(async () => clickButton('[data-ok-btn="true"]'));
      assert.equal(submittedYaml.length, 0, `${mode} save (${name})`);
      const saveMsg =
        document
          .querySelector('[data-yaml-editor]')
          ?.getAttribute('data-validate-message') || '';
      assert.match(
        saveMsg,
        expectPattern,
        `${mode} save error (${name}): ${saveMsg}`
      );
      assert.equal(yamlEditorValue, yaml, `${mode} save text (${name})`);

      // Attempt Switch YAML -> Form -> must show error, stay in YAML mode, preserve text
      await act(async () => clickButton('[data-tab-btn="form"]'));
      const activeTabs = document
        .querySelector('[data-tabs]')
        ?.getAttribute('data-tabs');
      assert.equal(activeTabs, 'yaml', `${mode} switch (${name})`);
      const switchMsg =
        document
          .querySelector('[data-yaml-editor]')
          ?.getAttribute('data-validate-message') || '';
      assert.match(
        switchMsg,
        expectPattern,
        `${mode} switch error (${name}): ${switchMsg}`
      );
      assert.equal(yamlEditorValue, yaml, `${mode} switch text (${name})`);
      assert.equal(formSetFieldsCalls.length, 0, `${mode} form sync (${name})`);

      await act(async () => root.unmount());
    }
  }
});

test('YAML -> Form rejects unquoted dates and numeric version names while preserving quoted values and raw save text (#7821)', async (t) => {
  resetState();
  const submittedYaml: any[] = [];
  const currentData: any = {
    id: 11,
    backend_name: 'qa-valid-date-custom',
    backend_source: 'custom',
    is_built_in: false,
    description: 'original',
    version_configs: {
      'v1-custom': { image_name: 'engine:1', custom_framework: 'cuda', env: {} }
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

  await act(async () => clickButton('[data-tab-btn="yaml"]'));

  // 1. Unquoted invalid and valid dates rejected when switching YAML -> Form
  for (const dateVal of ['2024-02-30', '2024-13-45', '2024-02-28']) {
    const raw = `description: ${dateVal}\nversion_configs:\n  v1-custom:\n    image_name: engine:1`;
    yamlEditorValue = raw;
    yamlEditorMarkers = [];

    await act(async () => clickButton('[data-tab-btn="form"]'));
    assert.equal(
      document.querySelector('[data-tabs]')?.getAttribute('data-tabs'),
      'yaml'
    );
    assert.equal(
      document
        .querySelector('[data-yaml-editor]')
        ?.getAttribute('data-validate-message'),
      'backend.yaml.error.unquotedDate'
    );
    assert.equal(yamlEditorValue, raw);
    assert.equal(formSetFieldsCalls.length, 0);

    // Direct save in YAML mode sends raw edited text unchanged to caller
    await act(async () => clickButton('[data-ok-btn="true"]'));
    assert.equal(submittedYaml.at(-1).content, raw);
  }

  // 2. Unquoted numeric version names rejected when switching YAML -> Form
  for (const numericVer of ['24.10', '1e3']) {
    const raw = `description: original\nversion_configs:\n  ${numericVer}:\n    image_name: engine:1`;
    yamlEditorValue = raw;
    yamlEditorMarkers = [];

    await act(async () => clickButton('[data-tab-btn="form"]'));
    assert.equal(
      document.querySelector('[data-tabs]')?.getAttribute('data-tabs'),
      'yaml'
    );
    assert.equal(
      document
        .querySelector('[data-yaml-editor]')
        ?.getAttribute('data-validate-message'),
      'backend.yaml.error.numericVersionName'
    );
    assert.equal(yamlEditorValue, raw);
    assert.equal(formSetFieldsCalls.length, 0);
  }

  // 3. Quoted dates and quoted numeric version names succeed and stay unchanged
  yamlEditorValue = [
    'description: "2024-02-30"',
    'version_configs:',
    '  "24.10":',
    '    image_name: engine:1'
  ].join('\n');
  yamlEditorMarkers = [];
  await act(async () => clickButton('[data-tab-btn="form"]'));
  assert.equal(
    document.querySelector('[data-tabs]')?.getAttribute('data-tabs'),
    'form'
  );
  assert.equal(formSetFieldsCalls.length, 1);
  assert.equal(formSetFieldsCalls[0].description, '2024-02-30');
  assert.equal(formSetFieldsCalls[0].version_configs[0].version_no, '24.10');
});
