import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { BackendVersionDefinition } from '../../config/types';

let watchedVersion: BackendVersionDefinition = {};
const setFieldValue = mock.fn();
const form = {
  getFieldValue: (path: string | (string | number)[]) => {
    if (path === 'version_configs') {
      return [watchedVersion];
    }
    const field = Array.isArray(path)
      ? (path[path.length - 1] as keyof BackendVersionDefinition)
      : (path as keyof BackendVersionDefinition);
    return watchedVersion[field];
  },
  getFieldsValue: () => ({ version_configs: [watchedVersion] }),
  resetFields: () => {},
  setFieldValue,
  setFieldsValue: () => {},
  submit: () => {},
  validateFields: () => Promise.resolve()
};

const box = ({ children }: any) => createElement('div', null, children);

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: any, values?: Record<string, string>) =>
        values?.content ? `${id}:${values.content}` : id
    })
  }
});
mock.module('@ant-design/icons', {
  namedExports: { MinusOutlined: box, PlusOutlined: box }
});
for (const logo of ['ascend', 'sglang', 'vllm', 'voxbox']) {
  mock.module(
    new URL(`../../../../assets/logo/${logo}.png`, import.meta.url).href,
    { defaultExport: logo }
  );
}
mock.module('@gpustack/core-ui', {
  namedExports: {
    icons: {},
    AutoTooltip: box,
    BaseSelect: box,
    CollapseContainer: ({ children }: any) =>
      createElement('div', null, children),
    CopyButton: ({ children }: any) => createElement('button', null, children),
    Input: {
      Input: ({ label, trim, placeholder }: any) =>
        createElement('input', {
          'data-label': label,
          'data-trim': String(!!trim),
          placeholder
        }),
      TextArea: ({ label, placeholder }: any) =>
        createElement('textarea', {
          'data-label': label,
          placeholder
        })
    },
    LabelSelector: ({ label }: any) =>
      createElement('div', { 'data-label-selector': label }),
    ListInput: ({ label }: any) =>
      createElement('div', { 'data-list-input': label }),
    MetadataList: ({ label }: any) =>
      createElement('div', { 'data-metadata-list': label }),
    Select: ({ label, options }: any) =>
      createElement('div', {
        'data-seal-select': label,
        'data-options': options?.map((option: any) => option.value).join(',')
      }),
    Textarea: ({ label, placeholder }: any) =>
      createElement('textarea', { 'data-label': label, placeholder }),
    ThemeTag: ({ children }: any) => createElement('span', null, children),
    useAppUtils: () => ({ getRuleMessage: () => 'required' })
  }
});
mock.module('antd', {
  namedExports: {
    Button: box,
    Empty: box,
    Form: Object.assign(
      ({ children }: any) => createElement('form', null, children),
      {
        Item: ({ name, hidden, initialValue, children }: any) =>
          createElement(
            'div',
            {
              'data-field': Array.isArray(name) ? name.join('.') : name,
              'data-hidden': String(!!hidden),
              ...(initialValue !== undefined
                ? { 'data-initial-value': String(initialValue) }
                : {})
            },
            children
          ),
        List: ({ children }: any) =>
          children([{ key: 0, name: 0 }], { add: () => {}, remove: () => {} }),
        useForm: () => [form],
        useFormInstance: () => form,
        useWatch: (path: string | (string | number)[]) => {
          if (path === 'version_configs') return [watchedVersion];
          if (path === 'backend_source') return 'built_in';
          if (Array.isArray(path) && path.length === 2) return watchedVersion;
          if (typeof path === 'function') return [];
          const field = Array.isArray(path)
            ? (path[path.length - 1] as keyof BackendVersionDefinition)
            : (path as keyof BackendVersionDefinition);
          return watchedVersion[field];
        }
      }
    ),
    Tag: box,
    Typography: { Text: box }
  }
});
mock.module(new URL('../../styles/form.less', import.meta.url).href, {
  defaultExport: {}
});
mock.module(
  new URL('../../../../components/plugin-extra-fields.tsx', import.meta.url)
    .href,
  {
    defaultExport: () => null
  }
);

const { FormContext } = await import('../../config/form-context.ts');
const { default: BasicForm } = await import('../basic.tsx');
const { default: BackendForm } = await import('../index.tsx');
const { default: VersionsForm } = await import('../versions-config.tsx');
const { VersionItem } = await import('../version-info.tsx');

test('only custom backend forms offer an engine family selector', () => {
  for (const [action, backendSource] of [
    ['create', 'custom'],
    ['edit', 'custom'],
    ['edit', 'community'],
    ['edit', 'built_in']
  ] as const) {
    const html = renderToStaticMarkup(
      createElement(
        FormContext.Provider,
        {
          value: { action, backendSource, showCustomSuffix: false }
        },
        createElement(BasicForm)
      )
    );
    if (backendSource === 'custom') {
      assert.match(
        html,
        /data-seal-select="backend.form.family" data-options=",vLLM,SGLang"/
      );
    }
    assert.equal(
      html.includes('data-field="backend_family"'),
      backendSource === 'custom'
    );
  }
});

test('Engine create and edit render standard version fields without router or KV Conductor sections', () => {
  watchedVersion = {};
  for (const action of ['create', 'edit'] as const) {
    const html = renderToStaticMarkup(
      createElement(
        FormContext.Provider,
        {
          value: {
            action,
            backendSource: 'custom',
            showCustomSuffix: false
          }
        },
        createElement(VersionsForm, { action })
      )
    );
    assert.match(html, /data-seal-select="backend\.framework"/);
    assert.match(html, /vllm\/vllm-openai:v0\.12\.0/);
    assert.doesNotMatch(html, /data-initial-value="cpu"/);
    assert.doesNotMatch(html, /data-panel="router"/);
    assert.doesNotMatch(html, /data-panel="settings"/);
    assert.doesNotMatch(html, /kv_conductor|kvConductor|pd_router/);
  }
});

test('VersionItem renders engine versions with auto-image for built-in and image name for custom', () => {
  const builtInHtml = renderToStaticMarkup(
    createElement(VersionItem, {
      data: {
        version_no: 'v0.12.0',
        image_name: 'vllm/vllm-openai:v0.12.0',
        is_built_in: true,
        is_default: false,
        env: {},
        availableFrameworks: ['cuda']
      }
    })
  );
  assert.match(builtInHtml, /backend\.versionInfo\.autoImage/);
  assert.match(builtInHtml, /cuda/);

  const customHtml = renderToStaticMarkup(
    createElement(VersionItem, {
      data: {
        version_no: 'v0.12.0-custom',
        image_name: 'custom/vllm:v0.12.0',
        is_built_in: false,
        is_default: true,
        env: {},
        availableFrameworks: ['cuda']
      }
    })
  );
  assert.match(customHtml, /custom\/vllm:v0\.12\.0/);
  assert.match(customHtml, /backend\.isDefault/);
});

test('BackendForm renders BasicForm and VersionsForm without KV Conductor summary', () => {
  watchedVersion = {};
  const html = renderToStaticMarkup(
    createElement(BackendForm, {
      action: 'edit',
      currentData: {
        id: 10,
        backend_name: 'vLLM',
        backend_source: 'built_in',
        is_built_in: true,
        icon: '',
        recommend_models: [],
        built_in_version_configs: {
          '0.12.0': {
            is_default: true,
            env: {}
          }
        }
      } as any,
      onFinish: () => {}
    })
  );
  assert.match(html, /data-field="backend_name"/);
  assert.doesNotMatch(html, /data-field="backend_family"/);
  assert.match(html, /data-seal-select="backend\.framework"/);
  assert.doesNotMatch(html, /data-motor-kv-conductor-summary|kvConductor/);
});
