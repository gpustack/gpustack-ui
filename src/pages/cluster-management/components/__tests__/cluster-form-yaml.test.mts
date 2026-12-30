import jsYaml from 'js-yaml';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import {
  act,
  createElement,
  createRef,
  forwardRef,
  useImperativeHandle,
  useState
} from 'react';

let workerEditorLoaded = true;
let workerEditorValue: string | undefined = '';
let workerEditorValidateMessage = '';
let lastCollapseActiveKeys: string[] = [];

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      locale: 'en-US',
      formatMessage: ({ id }: { id: string }, values?: Record<string, any>) =>
        values ? `${id}:${JSON.stringify(values)}` : id
    })
  }
});

mock.module('jotai', {
  namedExports: {
    useAtomValue: () => ({})
  }
});

mock.module('@ant-design/icons', {
  namedExports: {
    QuestionCircleOutlined: () => createElement('span')
  }
});

mock.module('antd', {
  namedExports: {
    Button: ({ children, ...rest }: any) =>
      createElement('button', rest, children),
    Flex: ({ children }: any) => createElement('div', null, children),
    Tooltip: ({ children }: any) => createElement('span', null, children),
    Typography: {
      Paragraph: ({ children }: any) => createElement('p', null, children)
    },
    Form: Object.assign(
      ({ form, onFinish, children }: any) => {
        if (form) {
          form.__onFinish = onFinish;
        }
        return createElement('form', null, children);
      },
      {
        useForm: () => {
          const [store] = useState<Record<string, any>>({
            name: 'test-cluster',
            description: 'desc'
          });
          const [form] = useState(() => {
            const instance: any = {
              __onFinish: null,
              setFieldsValue: (vals: Record<string, any>) => {
                Object.assign(store, vals);
              },
              getFieldsValue: () => ({ ...store }),
              getFieldValue: (key: any) =>
                Array.isArray(key)
                  ? key.reduce((acc, k) => acc?.[k], store)
                  : store[key],
              resetFields: () => {},
              validateFields: async () => ({ ...store }),
              submit: () => {
                instance.__onFinish?.({ ...store });
              }
            };
            return instance;
          });
          return [form];
        },
        Item: ({ children }: any) => createElement('div', null, children)
      }
    )
  }
});

mock.module('@gpustack/core-ui', {
  namedExports: {
    Input: {
      Input: () => createElement('input'),
      TextArea: () => createElement('textarea')
    },
    Textarea: () => createElement('textarea'),
    IconFont: () => createElement('span'),
    CollapsePanel: ({ activeKey, items }: any) => {
      lastCollapseActiveKeys = Array.isArray(activeKey) ? activeKey : [];
      return createElement(
        'div',
        { 'data-collapse-keys': lastCollapseActiveKeys.join(',') },
        items.map((item: any) =>
          createElement('div', { key: item.key }, item.children)
        )
      );
    }
  }
});

mock.module('@gpustack/core-ui/yaml-editor', {
  namedExports: {
    YamlEditor: forwardRef((props: any, ref: any) => {
      if (props.path !== 'inmemory://model/chart-values.yaml') {
        workerEditorValidateMessage = props.validateMessage || '';
      }
      useImperativeHandle(ref, () => ({
        getValue: () =>
          props.path === 'inmemory://model/chart-values.yaml'
            ? ''
            : workerEditorLoaded
              ? workerEditorValue
              : undefined,
        setValue: (v: string) => {
          if (props.path !== 'inmemory://model/chart-values.yaml') {
            workerEditorValue = v;
          }
        }
      }));
      return createElement('textarea', {
        'data-yaml-path': props.path || 'worker-config',
        'data-validate-message': props.validateMessage || ''
      });
    })
  }
});

const moduleMock = (path: string, exports: any) =>
  mock.module(new URL(path, import.meta.url).href, exports);

moduleMock('../../../../atoms/system.ts', {
  systemConfigAtom: {}
});

moduleMock('../../../../components/plugin-extra-fields.tsx', {
  defaultExport: () => null
});

moduleMock('../../../../hooks/use-user-settings.ts', {
  defaultExport: () => ({ isDarkTheme: false })
});

moduleMock('../../../backends/config/index.ts', {
  namedExports: {
    json2Yaml: (obj: Record<string, any>) => {
      if (!obj || !Object.keys(obj).length) return '';
      return jsYaml.dump(JSON.parse(JSON.stringify(obj)));
    }
  }
});

moduleMock('../cloud-provider-form.tsx', { defaultExport: () => null });
moduleMock('../default-registry-field.tsx', { defaultExport: () => null });
moduleMock('../server-url-field.tsx', { defaultExport: () => null });
moduleMock('../k8s-pod-spec.tsx', {
  defaultExport: () => null,
  ClusterTypeSelector: () => null,
  K8sOptionsChangeWatcher: () => null,
  GpuServiceSettingsForm: () => null,
  OperatorImageForm: () => null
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
const { default: ClusterForm } = await import('../cluster-form.tsx');

const storedWorkerConfig = {
  image_name_override: 'registry.corp.example/gpustack/gpustack:custom',
  worker_port: 10160,
  service_port_range: '42000-42063',
  proxy_mode: 'direct'
};

const invalidYamlCases = [
  {
    name: 'wrong indentation',
    yaml: 'image_name_override: registry.corp.example/gpustack/gpustack:custom\n worker_port: 10161',
    expectPattern: /common\.yaml\.error\.invalidSyntax.*line 2, column \d+/
  },
  {
    name: 'unclosed quote',
    yaml: 'image_name_override: "unclosed',
    expectPattern: /common\.yaml\.error\.invalidSyntax.*line \d+, column \d+/
  },
  {
    name: 'tab indentation',
    yaml: 'image_name_override: custom\n\tworker_port: 10161',
    expectPattern: /common\.yaml\.error\.invalidSyntax.*line 2, column \d+/
  },
  {
    name: 'top-level list',
    yaml: '- worker_port: 10161',
    expectPattern: /common\.yaml\.error\.notMapping/
  },
  {
    name: 'plain string',
    yaml: 'just a plain string',
    expectPattern: /common\.yaml\.error\.notMapping/
  }
];

function resetEditorState() {
  workerEditorLoaded = true;
  workerEditorValue = '';
  workerEditorValidateMessage = '';
  lastCollapseActiveKeys = [];
}

test('ClusterForm edit blocks invalid YAML, preserves stored config when editor is unloaded, and clears when intentionally emptied (#7825)', async (t) => {
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });

  // 1. Invalid YAML cases must show error under editor, expand Advanced, and not submit
  for (const { name, yaml, expectPattern } of invalidYamlCases) {
    resetEditorState();
    workerEditorValue = yaml;
    const submitted: any[] = [];
    const failed: any[] = [];
    const ref = createRef<any>();

    await act(async () => {
      root.render(
        createElement(ClusterForm, {
          ref,
          action: 'edit',
          provider: 'Docker',
          currentData: {
            id: 1,
            name: 'docker-cluster',
            worker_config: storedWorkerConfig
          } as any,
          credentialList: [],
          onFinish: (v: any) => submitted.push(v),
          onFinishFailed: (e: any) => failed.push(e)
        })
      );
    });

    await act(async () => {
      ref.current.submit();
    });

    assert.equal(submitted.length, 0, `edit should block (${name})`);
    assert.equal(
      failed.length,
      1,
      `edit should invoke onFinishFailed (${name})`
    );
    assert.match(workerEditorValidateMessage, expectPattern, name);
    assert.ok(
      lastCollapseActiveKeys.includes('advanceConfig'),
      `edit should reveal Advanced (${name})`
    );
  }

  // 2. Editor has not loaded yet (`getValue()` returns undefined) -> keeps stored worker_config
  resetEditorState();
  workerEditorLoaded = false;
  const submittedUnloaded: any[] = [];
  const refUnloaded = createRef<any>();
  await act(async () => {
    root.render(
      createElement(ClusterForm, {
        ref: refUnloaded,
        action: 'edit',
        provider: 'Docker',
        currentData: {
          id: 1,
          name: 'docker-cluster',
          worker_config: storedWorkerConfig
        } as any,
        credentialList: [],
        onFinish: (v: any) => submittedUnloaded.push(v)
      })
    );
  });

  await act(async () => {
    refUnloaded.current.submit();
  });

  assert.equal(submittedUnloaded.length, 1);
  assert.deepEqual(submittedUnloaded[0].worker_config, storedWorkerConfig);
  assert.equal(workerEditorValidateMessage, '');

  // 3. Intentionally emptied editor (`''`) -> clears worker_config to `{}`
  resetEditorState();
  workerEditorLoaded = true;
  workerEditorValue = '';
  const submittedEmpty: any[] = [];
  const refEmpty = createRef<any>();
  await act(async () => {
    root.render(
      createElement(ClusterForm, {
        ref: refEmpty,
        action: 'edit',
        provider: 'Docker',
        currentData: {
          id: 1,
          name: 'docker-cluster',
          worker_config: storedWorkerConfig
        } as any,
        credentialList: [],
        onFinish: (v: any) => submittedEmpty.push(v)
      })
    );
  });

  await act(async () => {
    refEmpty.current.submit();
  });

  assert.equal(submittedEmpty.length, 1);
  assert.deepEqual(submittedEmpty[0].worker_config, {});
  assert.equal(workerEditorValidateMessage, '');
});

test('ClusterForm create (validateFields) blocks invalid YAML, preserves unloaded state, and allows empty editor (#7825)', async (t) => {
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });

  for (const { name, yaml, expectPattern } of invalidYamlCases) {
    resetEditorState();
    workerEditorValue = yaml;
    const ref = createRef<any>();

    await act(async () => {
      root.render(
        createElement(ClusterForm, {
          ref,
          action: 'create',
          provider: 'Docker',
          credentialList: [],
          onFinish: () => {}
        })
      );
    });

    await act(async () => {
      await assert.rejects(
        () => ref.current.validateFields(),
        (err: any) => {
          assert.ok(err instanceof Error, name);
          assert.ok(err.values, `should carry values snapshot (${name})`);
          return true;
        }
      );
    });

    assert.match(workerEditorValidateMessage, expectPattern, name);
    assert.ok(
      lastCollapseActiveKeys.includes('advanceConfig'),
      `create should reveal Advanced (${name})`
    );
  }

  // Unloaded editor in create wizard -> falls back to comment template (empty config)
  resetEditorState();
  workerEditorLoaded = false;
  const refUnloaded = createRef<any>();
  await act(async () => {
    root.render(
      createElement(ClusterForm, {
        ref: refUnloaded,
        action: 'create',
        provider: 'Docker',
        credentialList: [],
        onFinish: () => {}
      })
    );
  });
  let validated: any;
  await act(async () => {
    validated = await refUnloaded.current.validateFields();
  });
  assert.deepEqual(validated.worker_config, {});

  // Intentionally empty editor in create wizard -> valid empty worker_config
  resetEditorState();
  workerEditorLoaded = true;
  workerEditorValue = '';
  const refEmpty = createRef<any>();
  await act(async () => {
    root.render(
      createElement(ClusterForm, {
        ref: refEmpty,
        action: 'create',
        provider: 'Docker',
        credentialList: [],
        onFinish: () => {}
      })
    );
  });
  await act(async () => {
    validated = await refEmpty.current.validateFields();
  });
  assert.deepEqual(validated.worker_config, {});
  assert.equal(workerEditorValidateMessage, '');
});
