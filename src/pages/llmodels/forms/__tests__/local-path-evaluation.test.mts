import { atom } from 'jotai';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, forwardRef, Fragment, createElement as h } from 'react';
import type {
  EvaluateResult,
  EvaluateSpec,
  FormData
} from '../../config/types';

const empty = () => null;
const ScrollSpyTabs = forwardRef(({ children }: any, _ref) => children);
const VALID_PATH = '/var/lib/gpustack/valid.gguf';
const MISSING_PATH = '/var/lib/gpustack/qa7438-missing.gguf';
const MISSING_MESSAGE =
  'The model file path you specified does not exist. Please ensure the model file is accessible from at least one node.';

const evaluateModel = async (
  spec: EvaluateSpec
): Promise<{ results: Partial<EvaluateResult>[] }> => {
  if (spec.local_path === VALID_PATH) {
    return {
      results: [
        {
          compatible: true,
          cluster_id: 1,
          resource_claim_by_cluster_id: {
            1: { ram: 420 * 1024 * 1024, vram: 1428000000 }
          }
        }
      ]
    };
  }
  return {
    results: [
      {
        compatible: false,
        cluster_id: 1,
        compatibility_messages: [MISSING_MESSAGE]
      }
    ]
  };
};

const request = mock.fn(async (url: string, options: any) => {
  if (url === '/model-evaluations') {
    return evaluateModel(options.data.model_specs[0]);
  }
  throw new Error(`Unexpected request ${url}`);
});

mock.module('@umijs/max', {
  namedExports: {
    request,
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    AlertBlockInfo: empty,
    CollapsePanel: ({ items }: any) =>
      items.map(({ key, children }: any) => h(Fragment, { key }, children)),
    IconFont: empty,
    Input: {
      Input: ({
        label,
        description: _description,
        allowClear: _allowClear,
        required: _required,
        value,
        onChange,
        onBlur,
        onFocus
      }: any) =>
        h('input', {
          'aria-label': label,
          value: value ?? '',
          onChange,
          onBlur,
          onFocus
        })
    },
    ScrollSpyTabs,
    TooltipList: empty,
    createAxiosToken: () => ({ cancel() {}, token: {} }),
    useAppUtils: () => ({ getRuleMessage: (_: string, id: string) => id }),
    useWrapperContext: () => ({ getScrollElementScrollableHeight: () => 800 })
  }
});
mock.module('antd-style', {
  namedExports: { createStyles: () => () => ({ styles: {} }) }
});
mock.module(new URL('../../../../config/index.ts', import.meta.url).href, {
  namedExports: {
    PageAction: { CREATE: 'create', EDIT: 'edit' },
    StatusMaps: {}
  }
});
mock.module(new URL('../../../../atoms/models.ts', import.meta.url).href, {
  namedExports: { clusterListAtom: atom([{ value: 1, workers: 1 }]) }
});
mock.module(new URL('../../../resources/apis/index.ts', import.meta.url).href, {
  namedExports: { queryModelFilesList: async () => ({ items: [] }) }
});
mock.module(
  new URL('../../../cluster-management/config/index.ts', import.meta.url).href,
  {
    namedExports: { ProviderValueMap: { Docker: 'Docker' } }
  }
);
mock.module(
  new URL('../../hooks/use-query-backends.ts', import.meta.url).href,
  {
    defaultExport: () => ({
      backendOptions: [],
      flatBackendOptions: [{ value: 'llama-box', isBuiltIn: false }],
      getBackendOptions: async () => {}
    })
  }
);
mock.module(
  new URL('../../hooks/use-form-initial-values.ts', import.meta.url).href,
  {
    namedExports: {
      useGenerateGPUOptions: () => ({
        gpuOptions: [],
        workerLabelOptions: [],
        getGPUOptionList: async () => {}
      })
    }
  }
);
mock.module(
  new URL('../../services/use-query-context-length.ts', import.meta.url).href,
  {
    namedExports: { useQueryContextLength: () => ({}) }
  }
);
for (const path of [
  '../advance-config.tsx',
  '../performance.tsx',
  '../pd-disaggregation.tsx',
  '../roles/index.tsx',
  '../schedule-type.tsx',
  '../scheduled-scaling.tsx'
]) {
  mock.module(new URL(path, import.meta.url).href, { defaultExport: empty });
}

const dom = new JSDOM('<div id="root"></div>', { pretendToBeVisual: true });
for (const name of [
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
] as const) {
  Object.defineProperty(globalThis, name, {
    configurable: true,
    value: name === 'window' ? dom.window : dom.window[name]
  });
}
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', { value: true });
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

const { Form, Input } = await import('antd');
const { createRoot } = await import('react-dom/client');
const { default: LocalPathSource } = await import('../local-path-source.tsx');

mock.module(new URL('../basic.tsx', import.meta.url).href, {
  defaultExport: () =>
    h(
      Fragment,
      null,
      ['backend', 'cluster_id', 'replicas', 'name', 'source'].map((name) =>
        h(Form.Item, { key: name, name, hidden: true }, h(Input))
      ),
      h(LocalPathSource)
    )
});

const { default: DataForm } = await import('../index.tsx');
const { useCheckCompatibility } = await import('../../hooks/index.ts');
const source = 'local_path';

const Harness = ({
  formRef,
  initialValues
}: {
  formRef: React.Ref<any>;
  initialValues?: Partial<FormData>;
}) => {
  const { handleOnValuesChange, warningStatus } = useCheckCompatibility();
  return h(
    Fragment,
    null,
    h(DataForm, {
      ref: formRef,
      initialValues: {
        backend: 'llama-box',
        cluster_id: 1,
        local_path: VALID_PATH,
        replicas: 1,
        source,
        name: 'gguf-model',
        ...initialValues
      },
      source,
      action: 'create',
      formKey: 'deployment',
      isGGUF: true,
      clusterList: [],
      onOk: empty,
      onValuesChange: (changedValues, allValues) =>
        handleOnValuesChange({ changedValues, allValues, source })
    }),
    h(
      'output',
      {
        'data-show': String(warningStatus.show),
        'data-type': warningStatus.type ?? ''
      },
      warningStatus.show ? String(warningStatus.message) : ''
    )
  );
};

const document = dom.window.document;
const wait = (ms: number) =>
  act(async () => new Promise((resolve) => setTimeout(resolve, ms)));
const find = <T extends HTMLElement>(selector: string) => {
  const element = document.querySelector<T>(selector);
  assert.ok(element, `Missing ${selector}`);
  return element;
};
const pathInput = () =>
  find<HTMLInputElement>('input[aria-label="models.form.filePath"]');
const output = () => find('output');
const requests = () =>
  request.mock.calls.filter(
    ({ arguments: [url] }) => url === '/model-evaluations'
  );
const setInputValue = (input: HTMLInputElement, value: string) => {
  Object.getOwnPropertyDescriptor(
    dom.window.HTMLInputElement.prototype,
    'value'
  )!.set!.call(input, value);
  input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
};

test('changing local_path and blurring re-evaluates in both valid-to-invalid and invalid-to-valid directions', async () => {
  const root = createRoot(find('#root'));
  const formRef = { current: null as any };
  request.mock.resetCalls();

  try {
    await act(async () => root.render(h(Harness, { formRef })));

    // Initial evaluation for the valid local GGUF path.
    await act(async () => {
      pathInput().focus();
      pathInput().blur();
    });
    await wait(350);
    assert.equal(requests().length, 1);
    assert.equal(
      requests()[0].arguments[1].data.model_specs[0].local_path,
      VALID_PATH
    );
    assert.equal(output().getAttribute('data-type'), 'success');

    // Change only local_path to a missing file and blur.
    request.mock.resetCalls();
    await act(async () => {
      const input = pathInput();
      input.focus();
      setInputValue(input, MISSING_PATH);
      input.blur();
    });
    assert.equal(requests().length, 1);
    assert.equal(
      requests()[0].arguments[1].data.model_specs[0].local_path,
      MISSING_PATH
    );
    await wait(350);
    assert.equal(
      requests().length,
      1,
      'blur should cancel pending debounce and avoid a duplicate evaluation'
    );
    assert.equal(output().getAttribute('data-type'), 'warning');
    assert.equal(output().textContent, MISSING_MESSAGE);

    // Change the invalid path back to a valid path and blur.
    request.mock.resetCalls();
    await act(async () => {
      const input = pathInput();
      input.focus();
      setInputValue(input, VALID_PATH);
      input.blur();
    });
    await wait(350);
    assert.equal(requests().length, 1);
    assert.equal(
      requests()[0].arguments[1].data.model_specs[0].local_path,
      VALID_PATH
    );
    assert.equal(output().getAttribute('data-type'), 'success');
  } finally {
    await act(async () => root.unmount());
  }
});

test('typing local_path without blurring refreshes evaluation after debounce and clearing resets status', async () => {
  const root = createRoot(find('#root'));
  const formRef = { current: null as any };
  request.mock.resetCalls();

  try {
    await act(async () => root.render(h(Harness, { formRef })));

    // Establish initial compatible status.
    await act(async () => {
      pathInput().focus();
      pathInput().blur();
    });
    await wait(350);
    assert.equal(output().getAttribute('data-type'), 'success');

    // Edit local_path without blurring; debounced evaluation should fire.
    request.mock.resetCalls();
    await act(async () => {
      setInputValue(pathInput(), MISSING_PATH);
    });
    assert.equal(
      requests().length,
      0,
      'typing should debounce before sending /model-evaluations'
    );
    await wait(350);
    assert.equal(requests().length, 1);
    assert.equal(
      requests()[0].arguments[1].data.model_specs[0].local_path,
      MISSING_PATH
    );
    await wait(350);
    assert.equal(output().getAttribute('data-type'), 'warning');
    assert.equal(output().textContent, MISSING_MESSAGE);

    // Clearing local_path (e.g. allowClear) clears the stale warning immediately.
    request.mock.resetCalls();
    await act(async () => {
      setInputValue(pathInput(), '');
    });
    await wait(50);
    assert.equal(requests().length, 0);
    assert.equal(output().getAttribute('data-show'), 'false');
    assert.equal(output().textContent, '');
  } finally {
    await act(async () => root.unmount());
  }
});
