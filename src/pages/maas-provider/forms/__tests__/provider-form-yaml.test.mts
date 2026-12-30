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

let editorLoaded = true;
let editorValue: string | undefined = '';
let editorValidateMessage = '';
let collapseKeysSnapshot: string[] = [];

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      locale: 'en-US',
      formatMessage: ({ id }: { id: string }, values?: Record<string, any>) =>
        values ? `${id}:${JSON.stringify(values)}` : id
    })
  }
});

mock.module('antd', {
  namedExports: {
    Button: ({ children, ...rest }: any) =>
      createElement('button', rest, children),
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
            name: 'test-provider',
            config: {
              type: 'openai',
              openaiCustomUrl: 'https://api.example.com/v1'
            },
            api_key: 'sk-test',
            models: [{ name: 'gpt-4', category: 'llm' }]
          });
          const [form] = useState(() => {
            const instance: any = {
              __onFinish: null,
              setFieldsValue: (vals: Record<string, any>) => {
                Object.assign(store, vals);
              },
              setFieldValue: (key: string, val: any) => {
                store[key] = val;
              },
              getFieldsValue: () => ({ ...store }),
              getFieldValue: (key: any) =>
                Array.isArray(key)
                  ? key.reduce((acc, k) => acc?.[k], store)
                  : store[key],
              resetFields: () => {},
              submit: () => {
                // Real antd Form only passes mounted Form.Item fields to onFinish:
                // Basic only mounts `config.type` and the provider's required fields
                // (`openaiCustomUrl`), NOT custom YAML keys like `customHeader`/`timeout`.
                const mountedConfig = {
                  type: store.config?.type,
                  openaiCustomUrl: store.config?.openaiCustomUrl
                };
                instance.__onFinish?.({
                  ...store,
                  config: mountedConfig
                });
              }
            };
            return instance;
          });
          return [form];
        },
        useFormInstance: () => ({}),
        useWatch: () => undefined,
        Item: ({ children }: any) => createElement('div', null, children)
      }
    )
  }
});

mock.module('@gpustack/core-ui', {
  namedExports: {
    icons: {},
    AlertBlockInfo: () => null,
    IconFont: () => createElement('span'),
    Input: {
      TextArea: () => createElement('textarea')
    },
    ScrollSpyTabs: forwardRef(({ children }: any, ref: any) => {
      useImperativeHandle(ref, () => ({
        handleTargetChange: () => {}
      }));
      return createElement('div', null, children);
    }),
    CollapsePanel: ({ activeKey, items }: any) => {
      collapseKeysSnapshot = Array.isArray(activeKey) ? activeKey : [];
      return createElement(
        'div',
        { 'data-collapse-keys': collapseKeysSnapshot.join(',') },
        items.map((item: any) =>
          createElement('div', { key: item.key }, item.children)
        )
      );
    },
    useFinishFailed: () => ({ handleOnFinishFailed: () => {} }),
    useScrollActiveChange: ({ initalActiveKeys, initialCollapseKeys }: any) => {
      const [activeKey, setActiveKey] = useState<string[]>(
        initalActiveKeys || []
      );
      const [collapseKeys, setCollapseKeys] = useState<string[]>(
        initialCollapseKeys || []
      );
      return {
        activeKey,
        collapseKeys,
        handleActiveChange: setActiveKey,
        handleOnCollapseChange: (keys: string | string[]) =>
          setCollapseKeys(Array.isArray(keys) ? keys : [keys]),
        updateActiveKey: setActiveKey
      };
    },
    useWrapperContext: () => ({
      getScrollElementScrollableHeight: () => 500
    })
  }
});

mock.module('@gpustack/core-ui/yaml-editor', {
  namedExports: {
    YamlEditor: forwardRef((props: any, ref: any) => {
      editorValidateMessage = props.validateMessage || '';
      useImperativeHandle(ref, () => ({
        getValue: () => (editorLoaded ? editorValue : undefined),
        setValue: (v: string) => {
          if (editorLoaded) {
            editorValue = v;
          }
        }
      }));
      return createElement('textarea', {
        'data-yaml-editor': 'true',
        'data-validate-message': props.validateMessage || ''
      });
    })
  }
});

const moduleMock = (path: string, exports: any) =>
  mock.module(new URL(path, import.meta.url).href, exports);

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

moduleMock('../../hooks/use-provider-required-fields.tsx', {
  defaultExport: () => ({
    openai: [{ name: 'openaiCustomUrl' }]
  })
});

moduleMock('../basic.tsx', { defaultExport: () => null });
moduleMock('../supported-models.tsx', { defaultExport: () => null });
moduleMock('../api-keys.tsx', { defaultExport: () => null });
moduleMock('../proxy-config.tsx', { defaultExport: () => null });

const dom = new JSDOM('<!doctype html><div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const { createRoot } = await import('react-dom/client');
const { default: ProviderForm } = await import('../index.tsx');

const existingProvider: any = {
  id: 7,
  name: 'corp-openai',
  description: 'corporate proxy',
  api_tokens: [{ hash: 'hash-1' }],
  config: {
    type: 'openai',
    openaiCustomUrl: 'https://api.example.com/v1',
    customHeader: 'x-tenant-a',
    timeout: 60
  },
  models: [{ name: 'gpt-4', category: 'llm' }]
};

const invalidYamlCases = [
  {
    name: 'wrong indentation',
    yaml: 'customHeader: x-tenant-a\n timeout: 60',
    expectPattern: /common\.yaml\.error\.invalidSyntax.*line 2, column \d+/
  },
  {
    name: 'unclosed quote',
    yaml: 'customHeader: "unclosed',
    expectPattern: /common\.yaml\.error\.invalidSyntax.*line \d+, column \d+/
  },
  {
    name: 'tab indentation',
    yaml: 'customHeader: x-tenant-a\n\ttimeout: 60',
    expectPattern: /common\.yaml\.error\.invalidSyntax.*line 2, column \d+/
  },
  {
    name: 'top-level list',
    yaml: '- customHeader: x-tenant-a',
    expectPattern: /common\.yaml\.error\.notMapping/
  },
  {
    name: 'plain string',
    yaml: 'just a plain string',
    expectPattern: /common\.yaml\.error\.notMapping/
  }
];

function resetState() {
  editorLoaded = true;
  editorValue = '';
  editorValidateMessage = '';
  collapseKeysSnapshot = [];
}

test('ProviderForm blocks invalid YAML across create, edit, and clone (#7825)', async (t) => {
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });

  for (const action of ['create', 'edit', 'copy'] as const) {
    for (const { name, yaml, expectPattern } of invalidYamlCases) {
      resetState();
      const submitted: any[] = [];
      const failed: any[] = [];
      const ref = createRef<any>();

      await act(async () => {
        root.render(
          createElement(ProviderForm, {
            ref,
            action,
            currentData: action === 'create' ? undefined : existingProvider,
            onFinish: async (v: any) => {
              submitted.push(v);
            },
            onFinishFailed: (e: any) => failed.push(e)
          })
        );
      });

      // Set invalid YAML after initial mount/effect
      editorValue = yaml;

      await act(async () => {
        ref.current.submit();
      });

      assert.equal(submitted.length, 0, `${action} should block (${name})`);
      assert.equal(
        failed.length,
        1,
        `${action} should invoke onFinishFailed (${name})`
      );
      assert.match(editorValidateMessage, expectPattern, `${action} (${name})`);
      assert.ok(
        collapseKeysSnapshot.includes('advanced'),
        `${action} should reveal Advanced (${name})`
      );
    }
  }
});

test('ProviderForm preserves stored custom config when editor has not loaded and clears when intentionally emptied across create, edit, and clone (#7825)', async (t) => {
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });

  // Edit & Clone with unloaded editor (`getValue()` returns undefined) -> keeps stored custom config
  for (const action of ['edit', 'copy'] as const) {
    resetState();
    editorLoaded = false;
    const submitted: any[] = [];
    const ref = createRef<any>();

    await act(async () => {
      root.render(
        createElement(ProviderForm, {
          ref,
          action,
          currentData: existingProvider,
          onFinish: async (v: any) => {
            submitted.push(v);
          }
        })
      );
    });

    await act(async () => {
      ref.current.submit();
    });

    assert.equal(submitted.length, 1, `${action} unloaded submit`);
    assert.equal(submitted[0].config.customHeader, 'x-tenant-a', action);
    assert.equal(submitted[0].config.timeout, 60, action);
    assert.equal(editorValidateMessage, '');
    if (action === 'copy') {
      assert.equal(submitted[0].clone_from_id, existingProvider.id);
    }
  }

  // Create with unloaded editor -> succeeds with empty custom config
  resetState();
  editorLoaded = false;
  const createSubmitted: any[] = [];
  const createRefObj = createRef<any>();
  await act(async () => {
    root.render(
      createElement(ProviderForm, {
        ref: createRefObj,
        action: 'create',
        onFinish: async (v: any) => {
          createSubmitted.push(v);
        }
      })
    );
  });
  await act(async () => {
    createRefObj.current.submit();
  });
  assert.equal(createSubmitted.length, 1);
  assert.equal(createSubmitted[0].config.type, 'openai');

  // Edit & Clone with intentionally emptied editor (`''`) -> clears custom config keys
  for (const action of ['edit', 'copy'] as const) {
    resetState();
    editorLoaded = true;
    const submitted: any[] = [];
    const ref = createRef<any>();

    await act(async () => {
      root.render(
        createElement(ProviderForm, {
          ref,
          action,
          currentData: existingProvider,
          onFinish: async (v: any) => {
            submitted.push(v);
          }
        })
      );
    });

    // User intentionally empties the editor
    editorValue = '';

    await act(async () => {
      ref.current.submit();
    });

    assert.equal(submitted.length, 1, `${action} empty submit`);
    assert.equal(
      'customHeader' in submitted[0].config,
      false,
      `${action} empty should drop customHeader`
    );
    assert.equal(
      'timeout' in submitted[0].config,
      false,
      `${action} empty should drop timeout`
    );
    assert.equal(editorValidateMessage, '');
  }
});
