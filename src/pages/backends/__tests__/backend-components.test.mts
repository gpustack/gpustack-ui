import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const setFieldValueCalls: Array<[any, any]> = [];
let mockVersions: any[] = [];
let mockDefaultVersion: string | undefined;
let capturedRemoveClick: ((e: any) => void) | undefined;
let capturedVersionInputOnChange: ((e: any) => void) | undefined;
let capturedVersionInfoProps: any;

const mockForm = {
  getFieldValue: (path: any) => {
    if (path === 'version_configs') return mockVersions;
    if (path === 'default_version') return mockDefaultVersion;
    return undefined;
  },
  setFieldValue: (name: any, value: any) => {
    setFieldValueCalls.push([name, value]);
    if (name === 'default_version') {
      mockDefaultVersion = value;
    }
  },
  validateFields: async () => true
};

const box = ({ children }: any) => createElement('div', null, children);

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: { id: string }) => id
    })
  }
});

mock.module('@ant-design/icons', {
  namedExports: { MinusOutlined: box, PlusOutlined: box }
});

mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: ({ title, children }: any) =>
      createElement('span', { 'data-tooltip': String(title) }, children),
    BaseSelect: box,
    CollapseContainer: ({ children, right }: any) =>
      createElement('div', null, right, children),
    DropdownActions: box,
    IconFont: box,
    Input: {
      Input: (props: any) => {
        if (props.label === 'backend.version') {
          capturedVersionInputOnChange = props.onChange;
        }
        return createElement('input', { 'data-label': props.label });
      },
      TextArea: box
    },
    LabelSelector: box,
    ScrollerModal: ({ open, title, children }: any) =>
      open
        ? createElement('div', { 'data-modal': 'open' }, title, children)
        : null,
    Select: box,
    TagsWrapper: ({ dataList, renderTag }: any) =>
      createElement(
        'div',
        null,
        dataList.map((item: any) =>
          createElement('span', { key: item }, renderTag(item))
        )
      ),
    TemplateCard: ({ header, children }: any) =>
      createElement('div', null, header, children),
    Textarea: box,
    ThemeTag: ({ children, color, variant }: any) =>
      createElement(
        'span',
        {
          'data-theme-tag': 'true',
          'data-color': color,
          'data-variant': variant
        },
        children
      ),
    useAppUtils: () => ({ getRuleMessage: () => 'required' })
  }
});

mock.module('antd', {
  namedExports: {
    Button: ({ children, onClick }: any) => {
      if (onClick && !children?.props?.type) {
        capturedRemoveClick = onClick;
      }
      return createElement('button', { onClick }, children);
    },
    Flex: ({ children, gap, align }: any) =>
      createElement(
        'div',
        { 'data-flex': 'true', 'data-gap': gap, 'data-align': align },
        children
      ),
    Form: Object.assign(box, {
      Item: box,
      List: ({ children }: any) =>
        children(
          mockVersions.map((_, index) => ({ key: index, name: index })),
          { add: () => {}, remove: () => {} }
        ),
      useFormInstance: () => mockForm,
      useWatch: (path: any) =>
        path === 'version_configs' ? mockVersions : undefined
    }),
    Tag: ({ children }: any) => createElement('span', null, children)
  }
});

const moduleMock = (path: string, exports: any) =>
  mock.module(new URL(path, import.meta.url).href, exports);

moduleMock('../../../components/plugin-extra-fields.tsx', {
  defaultExport: () => null
});
moduleMock('../config/index.ts', {
  namedExports: {
    backendActions: [],
    BackendSourceLabelMap: { custom: 'backend.custom' },
    BackendSourceValueMap: {
      CUSTOM: 'custom',
      BUILTIN: 'built_in',
      COMMUNITY: 'community'
    },
    backendVisualIndex: () => 0,
    builtInBackendLogos: {},
    customColors: ['blue'],
    customIcons: ['∑'],
    frameworks: [{ label: 'CUDA', value: 'cuda' }],
    getGpuColor: () => 'green',
    TagColorMap: { custom: 'purple' }
  }
});
moduleMock('../forms/version-info.tsx', {
  defaultExport: (props: any) => {
    capturedVersionInfoProps = props;
    return createElement('div', {
      'data-version-count': props.versionConfigs.length
    });
  }
});

const { FormContext } = await import('../config/form-context.ts');
const { default: BackendCard } = await import('../components/backend-card.tsx');
const { default: VersionInfoModal } =
  await import('../components/version-info-modal.tsx');
const { default: VersionsForm } = await import('../forms/versions-config.tsx');

test('backend cards and version details show the declared family', () => {
  const data: any = {
    backend_name: 'vendor-custom',
    backend_source: 'custom',
    backend_family: 'SGLang'
  };
  assert.match(
    renderToStaticMarkup(createElement(BackendCard, { data })),
    /SGLang/
  );
  assert.match(
    renderToStaticMarkup(
      createElement(VersionInfoModal, { open: true, currentData: data })
    ),
    /SGLang/
  );
});

test('BackendCard sorts framework versions without mutating input framework_index_map array', () => {
  const originalVersions = ['v0.1.0', 'v0.10.0', 'v0.2.0'];
  const data: any = {
    id: 1,
    backend_name: 'my-backend-custom',
    backend_source: 'custom',
    is_built_in: false,
    framework_index_map: {
      cuda: originalVersions
    }
  };

  const html = renderToStaticMarkup(createElement(BackendCard, { data }));

  assert.deepEqual(originalVersions, ['v0.1.0', 'v0.10.0', 'v0.2.0']);
  assert.match(html, /data-flex="true"/);
  assert.match(
    html,
    /data-theme-tag="true"[^>]*data-color="purple"[^>]*data-variant="filled"[^>]*>backend\.custom</
  );
});

test('VersionInfoModal derives versionConfigs immediately on initial render without useEffect', () => {
  capturedVersionInfoProps = undefined;
  const html = renderToStaticMarkup(
    createElement(VersionInfoModal, {
      open: true,
      currentData: {
        id: 1,
        backend_name: 'vLLM',
        backend_source: 'built_in',
        is_built_in: true,
        default_version: 'v0.12.0',
        built_in_version_configs: {
          'v0.12.0': {
            image_name: 'vllm/vllm-openai:v0.12.0',
            built_in_frameworks: ['cuda'],
            env: {}
          }
        },
        version_configs: {
          'v0.12.0-custom': {
            image_name: 'my/vllm:v0.12.0',
            custom_framework: 'rocm',
            env: {}
          }
        }
      } as any
    })
  );

  assert.match(html, /data-version-count="2"/);
  assert.equal(capturedVersionInfoProps.versionConfigs.length, 2);
  assert.equal(capturedVersionInfoProps.versionConfigs[0].is_default, true);
  assert.equal(capturedVersionInfoProps.versionConfigs[1].is_default, false);
});

test('VersionsForm updates default_version when renaming and clears default_version when deleting default version', () => {
  setFieldValueCalls.length = 0;
  capturedRemoveClick = undefined;
  capturedVersionInputOnChange = undefined;
  mockDefaultVersion = 'v1-custom';
  mockVersions = [
    { version_no: 'v1', is_default: true, image_name: 'img:v1', env: {} }
  ];

  renderToStaticMarkup(
    createElement(
      FormContext.Provider,
      {
        value: {
          action: 'edit',
          backendSource: 'community',
          showCustomSuffix: true
        }
      },
      createElement(VersionsForm, { action: 'edit' })
    )
  );

  // Rename default version v1 -> v2 updates default_version to v2-custom
  assert.ok(capturedVersionInputOnChange);
  capturedVersionInputOnChange({ target: { value: 'v2' } });
  assert.equal(mockDefaultVersion, 'v2-custom');

  // Clearing version_no clears default_version
  capturedVersionInputOnChange({ target: { value: '   ' } });
  assert.equal(mockDefaultVersion, undefined);

  // Restore and delete default version -> clears default_version
  mockDefaultVersion = 'v1-custom';
  assert.ok(capturedRemoveClick);
  capturedRemoveClick({ stopPropagation: () => {} });
  assert.equal(mockDefaultVersion, undefined);
});
