import jsYaml from 'js-yaml';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import {
  act,
  createElement,
  createRef,
  forwardRef,
  useImperativeHandle
} from 'react';
import { createRoot } from 'react-dom/client';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'http://localhost/'
});
globalThis.window = dom.window as any;
globalThis.document = dom.window.document;
Object.defineProperty(globalThis, 'navigator', {
  value: dom.window.navigator,
  configurable: true
});
globalThis.Element = dom.window.Element;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.SVGElement = dom.window.SVGElement;
globalThis.Node = dom.window.Node;
globalThis.MutationObserver = dom.window.MutationObserver;
globalThis.getComputedStyle = dom.window.getComputedStyle.bind(dom.window);
globalThis.requestAnimationFrame = (cb: any) => setTimeout(cb, 0);
globalThis.cancelAnimationFrame = (id: any) => clearTimeout(id);
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

if (!window.matchMedia) {
  (window as any).matchMedia = () => ({
    matches: false,
    media: '',
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false
  });
}

after(() => {
  dom.window.close();
});

let latestForm: any = null;
let yamlValue = '';

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: { id: string }) => id
    })
  }
});

mock.module('@/config', {
  namedExports: {
    PageAction: { CREATE: 'create', EDIT: 'edit', COPY: 'copy' }
  }
});

mock.module('@/pages/backends/config', {
  namedExports: {
    json2Yaml: (obj: any) =>
      obj && Object.keys(obj).length > 0 ? jsYaml.dump(obj) : '',
    yaml2Json: (str: string) =>
      str && str.trim() ? (jsYaml.load(str) as Record<string, any>) || {} : {}
  }
});

mock.module('@gpustack/core-ui', {
  namedExports: {
    AlertBlockInfo: ({ message }: any) => createElement('div', null, message),
    CollapsePanel: ({ items }: any) =>
      createElement(
        'div',
        null,
        (items || []).map((item: any) =>
          createElement('div', { key: item.key }, item.children)
        )
      ),
    IconFont: ({ type }: any) => createElement('span', { 'data-icon': type }),
    ScrollSpyTabs: forwardRef(({ children }: any, ref: any) => {
      useImperativeHandle(ref, () => ({ handleTargetChange: () => {} }));
      return createElement('div', null, children);
    }),
    useFinishFailed: () => ({ handleOnFinishFailed: () => {} }),
    useScrollActiveChange: () => ({
      activeKey: 'basic',
      collapseKeys: ['supportedModels', 'advanced'],
      handleActiveChange: () => {},
      handleOnCollapseChange: () => {},
      updateActiveKey: () => {}
    }),
    useWrapperContext: () => ({
      getScrollElementScrollableHeight: () => 600
    })
  }
});

const moduleMock = (path: string, exports: any) =>
  mock.module(new URL(path, import.meta.url).href, exports);

moduleMock('../../hooks/use-provider-required-fields.tsx', {
  defaultExport: () => ({
    openai: [{ name: 'openaiCustomUrl', type: 'Input' }],
    claude: [{ name: 'claudeCustomUrl', type: 'Input' }]
  })
});

const { Form } = await import('antd');

moduleMock('../basic.tsx', {
  defaultExport: () => {
    latestForm = Form.useFormInstance();
    return createElement(
      'div',
      { 'data-basic': 'true' },
      createElement(Form.Item, { name: 'name' }, createElement('input')),
      createElement(
        Form.Item,
        { name: ['config', 'type'] },
        createElement('input')
      ),
      createElement(
        Form.Item,
        { name: ['config', 'openaiCustomUrl'] },
        createElement('input')
      ),
      createElement(Form.Item, { name: 'api_key' }, createElement('input'))
    );
  }
});

moduleMock('../supported-models.tsx', {
  defaultExport: () =>
    createElement(
      'div',
      { 'data-models': 'true' },
      createElement(Form.Item, { name: 'models' }, createElement('input'))
    )
});

moduleMock('../advance-config.tsx', {
  defaultExport: forwardRef((_props: any, ref: any) => {
    useImperativeHandle(ref, () => ({
      getYamlValue: () => yamlValue,
      setYamlValue: (v: string) => {
        yamlValue = v || '';
      }
    }));
    return createElement(
      'div',
      { 'data-advance': 'true' },
      createElement(Form.Item, { name: 'api_tokens' }, createElement('input')),
      createElement(
        Form.Item,
        { name: 'proxy_enabled', valuePropName: 'checked' },
        createElement('input', { type: 'checkbox' })
      ),
      createElement(Form.Item, { name: 'proxy_url' }, createElement('input')),
      createElement(
        Form.Item,
        { name: 'custom_config' },
        createElement('input')
      )
    );
  })
});

const { default: ProviderForm } = await import('../index.tsx');

const flush = async () => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
};

const mountForm = async (props: {
  action: 'create' | 'edit' | 'copy';
  currentData: any;
  onFinish?: (values: any) => Promise<void>;
  onNotice?: (notice: any) => void;
}) => {
  yamlValue = '';
  latestForm = null;
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const formRef = createRef<any>();
  const notices: any[] = [];
  const submitted: any[] = [];

  await act(async () => {
    root.render(
      createElement(ProviderForm, {
        ref: formRef,
        action: props.action as any,
        currentData: props.currentData,
        onFinish: async (payload: any) => {
          submitted.push(payload);
          await props.onFinish?.(payload);
        },
        onCredentialsClearedNoticeChange: (notice: any) => {
          notices.push(notice);
          props.onNotice?.(notice);
        }
      })
    );
  });
  await flush();

  return {
    formRef,
    notices,
    submitted,
    getForm: () => latestForm,
    unmount: async () => {
      await act(async () => {
        root.unmount();
      });
      container.remove();
    }
  };
};

test('opening an unchanged provider with custom URL and proxy never flashes the cleared-key notice', async () => {
  const provider = {
    id: 1,
    name: 'custom-openai',
    config: { type: 'openai', openaiCustomUrl: 'https://custom.example/v1' },
    proxy_url: 'http://corp-proxy.internal:8080',
    proxy_timeout: 30,
    api_tokens: [{ hash: 'H1' }, { hash: 'H2' }],
    models: [{ name: 'gpt-x', category: 'llm' }]
  };

  const mounted = await mountForm({ action: 'edit', currentData: provider });
  try {
    assert.equal(
      mounted.notices.some((n) => n.primary || n.fallback),
      false,
      `unexpected notice flash on initial mount: ${JSON.stringify(mounted.notices)}`
    );
    assert.equal(mounted.getForm().getFieldValue('api_key'), 'H1');
    assert.deepEqual(mounted.getForm().getFieldValue('api_tokens'), ['H2']);
  } finally {
    await mounted.unmount();
  }
});

test('entering a new primary key does not dismiss the fallback-key notice while saved fallbacks remain cleared', async () => {
  const provider = {
    id: 2,
    name: 'multi-key-openai',
    config: { type: 'openai', openaiCustomUrl: 'https://source.example/v1' },
    proxy_url: null,
    api_tokens: [{ hash: 'H1' }, { hash: 'H2' }, { hash: 'H3' }],
    models: [{ name: 'gpt-x', category: 'llm' }]
  };

  const mounted = await mountForm({ action: 'edit', currentData: provider });
  try {
    await act(async () => {
      mounted
        .getForm()
        .setFieldValue(
          ['config', 'openaiCustomUrl'],
          'https://other.example/v1'
        );
    });
    await flush();

    assert.equal(mounted.getForm().getFieldValue('api_key'), '');
    assert.deepEqual(mounted.getForm().getFieldValue('api_tokens'), []);
    assert.deepEqual(mounted.notices.at(-1), {
      primary: true,
      fallback: true,
      fallbackCount: 2
    });

    // Entering only a primary key dismisses the primary notice but keeps the
    // fallback notice visible so H2 and H3 are not silently dropped on save.
    await act(async () => {
      mounted.getForm().setFieldValue('api_key', 'sk-new-primary');
    });
    await flush();

    assert.deepEqual(mounted.notices.at(-1), {
      primary: false,
      fallback: true,
      fallbackCount: 2
    });

    // Re-entering replacement fallback keys clears the fallback notice.
    await act(async () => {
      mounted.getForm().setFieldValue('api_tokens', ['sk-fb-1', 'sk-fb-2']);
    });
    await flush();

    assert.deepEqual(mounted.notices.at(-1), {
      primary: false,
      fallback: false,
      fallbackCount: 0
    });

    await act(async () => {
      mounted.formRef.current.submit();
    });
    await flush();

    assert.equal(mounted.submitted.length, 1);
    assert.deepEqual(mounted.submitted[0].api_tokens, [
      { input: 'sk-new-primary' },
      { input: 'sk-fb-1' },
      { input: 'sk-fb-2' }
    ]);
  } finally {
    await mounted.unmount();
  }
});

test('reverting the URL merges cleared fallback hashes back with newly added fallback keys', async () => {
  const provider = {
    id: 3,
    name: 'revert-merge-openai',
    config: { type: 'openai', openaiCustomUrl: 'https://source.example/v1' },
    proxy_url: null,
    api_tokens: [{ hash: 'H1' }, { hash: 'H2' }, { hash: 'H3' }],
    models: [{ name: 'gpt-x', category: 'llm' }]
  };

  const mounted = await mountForm({ action: 'edit', currentData: provider });
  try {
    // User adds a new fallback key before changing the URL.
    await act(async () => {
      mounted.getForm().setFieldValue('api_tokens', ['H2', 'H3', 'sk-extra']);
    });
    await flush();

    await act(async () => {
      mounted
        .getForm()
        .setFieldValue(
          ['config', 'openaiCustomUrl'],
          'https://other.example/v1'
        );
    });
    await flush();

    assert.equal(mounted.getForm().getFieldValue('api_key'), '');
    assert.deepEqual(mounted.getForm().getFieldValue('api_tokens'), [
      'sk-extra'
    ]);
    assert.deepEqual(mounted.notices.at(-1), {
      primary: true,
      fallback: true,
      fallbackCount: 2
    });

    // Reverting restores H1 and merges H2, H3 back ahead of sk-extra.
    await act(async () => {
      mounted
        .getForm()
        .setFieldValue(
          ['config', 'openaiCustomUrl'],
          'https://source.example/v1'
        );
    });
    await flush();

    assert.equal(mounted.getForm().getFieldValue('api_key'), 'H1');
    assert.deepEqual(mounted.getForm().getFieldValue('api_tokens'), [
      'H2',
      'H3',
      'sk-extra'
    ]);
    assert.deepEqual(mounted.notices.at(-1), {
      primary: false,
      fallback: false,
      fallbackCount: 0
    });

    await act(async () => {
      mounted.formRef.current.submit();
    });
    await flush();

    assert.equal(mounted.submitted.length, 1);
    assert.deepEqual(mounted.submitted[0].api_tokens, [
      { hash: 'H1' },
      { hash: 'H2' },
      { hash: 'H3' },
      { input: 'sk-extra' }
    ]);
  } finally {
    await mounted.unmount();
  }
});

test('reverting the URL after adding an empty fallback row still restores saved fallback hashes', async () => {
  const provider = {
    id: 4,
    name: 'revert-empty-row-openai',
    config: { type: 'openai', openaiCustomUrl: 'https://source.example/v1' },
    proxy_url: null,
    api_tokens: [{ hash: 'H1' }, { hash: 'H2' }, { hash: 'H3' }],
    models: [{ name: 'gpt-x', category: 'llm' }]
  };

  const mounted = await mountForm({ action: 'edit', currentData: provider });
  try {
    await act(async () => {
      mounted
        .getForm()
        .setFieldValue(
          ['config', 'openaiCustomUrl'],
          'https://other.example/v1'
        );
    });
    await flush();

    // Simulate clicking "Add API Key" leaving an empty fallback row.
    await act(async () => {
      mounted.getForm().setFieldValue('api_tokens', ['']);
    });
    await flush();

    await act(async () => {
      mounted
        .getForm()
        .setFieldValue(
          ['config', 'openaiCustomUrl'],
          'https://source.example/v1'
        );
    });
    await flush();

    assert.equal(mounted.getForm().getFieldValue('api_key'), 'H1');
    assert.deepEqual(mounted.getForm().getFieldValue('api_tokens'), [
      'H2',
      'H3'
    ]);
  } finally {
    await mounted.unmount();
  }
});

test('saving an edited keyed provider after retargeting with cleared keys sends explicit empty api_tokens array', async () => {
  const provider = {
    id: 5,
    name: 'keyed-to-noauth',
    config: { type: 'openai' },
    proxy_url: null,
    api_tokens: [{ hash: 'H1' }],
    models: [{ name: 'gpt-x', category: 'llm' }]
  };

  const mounted = await mountForm({ action: 'edit', currentData: provider });
  try {
    await act(async () => {
      mounted
        .getForm()
        .setFieldValue(
          ['config', 'openaiCustomUrl'],
          'http://local-vllm.internal:8000/v1'
        );
    });
    await flush();

    assert.equal(mounted.getForm().getFieldValue('api_key'), '');
    assert.deepEqual(mounted.notices.at(-1), {
      primary: true,
      fallback: false,
      fallbackCount: 0
    });

    await act(async () => {
      mounted.formRef.current.submit();
    });
    await flush();

    assert.equal(mounted.submitted.length, 1);
    assert.deepEqual(mounted.submitted[0].api_tokens, []);
    assert.equal(
      mounted.submitted[0].config.openaiCustomUrl,
      'http://local-vllm.internal:8000/v1'
    );
  } finally {
    await mounted.unmount();
  }
});

test('removing a YAML-only endpoint field such as doubaoDomain triggers key clearing without initial flash', async () => {
  const provider = {
    id: 6,
    name: 'doubao-custom',
    config: { type: 'doubao', doubaoDomain: 'ark.custom.example' },
    proxy_url: null,
    api_tokens: [{ hash: 'H1' }],
    models: [{ name: 'doubao-pro', category: 'llm' }]
  };

  const mounted = await mountForm({ action: 'edit', currentData: provider });
  try {
    // Opening an unchanged Doubao provider with doubaoDomain in YAML does not
    // trigger a false destination change.
    assert.equal(
      mounted.notices.some((n) => n.primary || n.fallback),
      false
    );
    assert.equal(mounted.getForm().getFieldValue('api_key'), 'H1');

    // Deleting doubaoDomain from custom_config YAML detects destination change
    // even though the unmounted config.doubaoDomain key stays in the form store.
    await act(async () => {
      yamlValue = '';
      mounted.getForm().setFieldValue('custom_config', '');
    });
    await flush();

    assert.equal(mounted.getForm().getFieldValue('api_key'), '');
    assert.deepEqual(mounted.notices.at(-1), {
      primary: true,
      fallback: false,
      fallbackCount: 0
    });

    // Restoring doubaoDomain in YAML restores the saved hash and clears notice.
    await act(async () => {
      yamlValue = 'doubaoDomain: ark.custom.example\n';
      mounted.getForm().setFieldValue('custom_config', yamlValue);
    });
    await flush();

    assert.equal(mounted.getForm().getFieldValue('api_key'), 'H1');
    assert.deepEqual(mounted.notices.at(-1), {
      primary: false,
      fallback: false,
      fallbackCount: 0
    });
  } finally {
    await mounted.unmount();
  }
});
