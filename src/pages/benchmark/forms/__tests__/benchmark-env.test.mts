import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, Children, createElement, Fragment } from 'react';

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
    value: key === 'window' ? dom.window : dom.window[key]
  });
}
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
  configurable: true,
  value: true
});
Object.defineProperty(globalThis, 'ResizeObserver', {
  configurable: true,
  value: class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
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

const { createRoot } = await import('react-dom/client');
const { Form } = await import('antd');
const empty = () => null;
const passChildren = ({ children }: any) =>
  createElement(Fragment, null, children);
const controls = new Map<string, any>();

const Input = ({ label, id, value, onChange }: any) => {
  controls.set(label, { id, value, onChange });
  return createElement('input', { id, value: value ?? '', readOnly: true });
};

const Select = ({
  label,
  id,
  value,
  onChange,
  disabled,
  options,
  children
}: any) => {
  controls.set(label, { id, value, onChange, disabled });
  const items =
    options ?? Children.toArray(children).map((child: any) => child.props);
  return createElement(
    'select',
    {
      id,
      value: value ?? '',
      disabled,
      onChange: (event: any) => onChange(event.target.value)
    },
    items.map((item: any) =>
      createElement(
        'option',
        {
          key: item.value,
          value: item.value
        },
        item.label
      )
    )
  );
};

const LabelSelector = ({ label, btnText, value, onChange, disabled }: any) => {
  controls.set(label, { label, btnText, value, onChange, disabled });
  return createElement('div', {
    'data-testid': 'label-selector',
    'data-label': label,
    'data-btn-text': btnText,
    'data-disabled': String(Boolean(disabled)),
    'data-value': value ? JSON.stringify(value) : ''
  });
};

mock.module('@gpustack/core-ui', {
  namedExports: {
    ScrollSpyTabs: passChildren,
    CollapsePanel: ({ items }: any) =>
      createElement(
        Fragment,
        null,
        items.map((item: any) =>
          createElement(Fragment, { key: item.key }, item.children)
        )
      ),
    InputNumber: Input,
    Select,
    LabelSelector,
    MetadataList: ({ dataList = [], children }: any) =>
      createElement(
        Fragment,
        null,
        dataList.map((item: any, index: number) =>
          createElement(Fragment, { key: index }, children(item, index))
        )
      ),
    AutoTooltip: passChildren,
    IconFont: empty,
    useAppUtils: () => ({ getRuleMessage: (_: string, id: string) => id }),
    useWrapperContext: () => ({ getScrollElementScrollableHeight: () => 0 })
  }
});
mock.module('antd-style', {
  namedExports: { createStyles: () => () => ({ styles: {} }) }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ messages: {}, formatMessage: ({ id }: any) => id })
  }
});
mock.module(new URL('../../../../config/index.ts', import.meta.url).href, {
  namedExports: {
    PageAction: { CREATE: 'create', EDIT: 'edit' },
    StatusMaps: {}
  }
});
mock.module(
  new URL('../../components/distribution-chart.tsx', import.meta.url).href,
  { defaultExport: empty }
);

let form: any;
mock.module(new URL('../basic.tsx', import.meta.url).href, {
  defaultExport: function Basic() {
    form = Form.useFormInstance();
    return createElement(Form.Item, { name: 'name' }, createElement(Input));
  }
});

const { default: ProviderForm } = await import('../index.tsx');
const {
  normalizeBenchmarkEnv,
  prepareBenchmarkSubmitParams,
  validateBenchmarkEnv
} = await import('../../config/index');

const profiles = [
  {
    value: 'Max Throughput',
    label: 'Max Throughput',
    config: {
      dataset_name: 'Random',
      dataset_input_tokens: 1024,
      dataset_output_tokens: 128,
      load_type: 'fixed_rate',
      auto_tune: true
    }
  },
  {
    value: 'Custom',
    label: 'Custom',
    config: {
      dataset_name: 'Random',
      dataset_input_tokens: 1024,
      dataset_output_tokens: 128
    }
  }
];

async function render(options: { action?: string; currentData?: any } = {}) {
  controls.clear();
  const root = createRoot(dom.window.document.getElementById('root')!);
  const submitted = mock.fn(async (_values: any) => {});
  await act(async () =>
    root.render(
      createElement(ProviderForm, {
        action: options.action ?? 'create',
        currentData: options.currentData,
        open: true,
        profilesOptions: profiles,
        datasetList: [{ value: 'Random', label: 'Random' }],
        onFinish: submitted
      })
    )
  );
  await act(async () => {});
  return {
    submitted,
    rerender: async (next: { action?: string; currentData?: any }) => {
      await act(async () =>
        root.render(
          createElement(ProviderForm, {
            action: next.action ?? options.action ?? 'create',
            currentData: next.currentData,
            open: true,
            profilesOptions: profiles,
            datasetList: [{ value: 'Random', label: 'Random' }],
            onFinish: submitted
          })
        )
      );
      await act(async () => {});
    },
    changeProfile: async (value: string) =>
      act(async () => {
        controls.get('benchmark.form.profile').onChange(value);
      }),
    submit: async () =>
      act(async () => {
        await form.validateFields();
        form.submit();
        await new Promise((resolve) => setTimeout(resolve, 0));
      }),
    unmount: async () => act(async () => root.unmount())
  };
}

test('renders env LabelSelector, preserves env across profile switches, and normalizes on submit', async () => {
  const view = await render();
  try {
    const envControl = controls.get('models.form.env');
    assert.ok(envControl);
    assert.equal(envControl.btnText, 'common.button.vars');
    assert.equal(envControl.disabled, false);
    assert.deepEqual(envControl.value, {});

    // Submitting clean form with empty env omits env from API payload.
    await view.submit();
    const cleanSubmitted = view.submitted.mock.calls.at(-1)?.arguments[0];
    assert.deepEqual(cleanSubmitted.env, {});
    const cleanPayload = prepareBenchmarkSubmitParams(cleanSubmitted);
    assert.equal('env' in cleanPayload, false);

    // Updating env via LabelSelector persists across profile changes and submits.
    const nextEnv = {
      PYPI_PACKAGES_INSTALL: 'guidellm==0.2.0',
      HF_ENDPOINT: 'https://hf-mirror.com'
    };
    await act(async () => {
      controls.get('models.form.env').onChange(nextEnv);
    });
    await view.changeProfile('Custom');
    assert.deepEqual(form.getFieldValue('env'), nextEnv);
    assert.deepEqual(controls.get('models.form.env').value, nextEnv);

    await view.submit();
    const envSubmitted = view.submitted.mock.calls.at(-1)?.arguments[0];
    const envPayload = prepareBenchmarkSubmitParams(envSubmitted);
    assert.deepEqual(envPayload.env, nextEnv);
  } finally {
    await view.unmount();
  }
});

for (const action of ['create', 'edit'] as const) {
  test(`prefills env cleanly on ${action} and disables LabelSelector only on edit`, async () => {
    const sourceEnv = {
      PYPI_PACKAGES_INSTALL: 'vllm==0.8.0',
      DEBUG: '1'
    };
    const view = await render({
      action,
      currentData: {
        name: 'cloned-benchmark',
        profile: 'Custom',
        dataset_name: 'Random',
        dataset_input_tokens: 512,
        dataset_output_tokens: 64,
        auto_tune: true,
        env: sourceEnv
      }
    });
    try {
      const envControl = controls.get('models.form.env');
      assert.ok(envControl);
      assert.equal(envControl.disabled, action === 'edit');
      assert.deepEqual(envControl.value, sourceEnv);

      await view.submit();
      const submitted = view.submitted.mock.calls.at(-1)?.arguments[0];
      const payload = prepareBenchmarkSubmitParams(submitted);
      assert.deepEqual(payload.env, sourceEnv);
    } finally {
      await view.unmount();
    }
  });
}

test('normalizeBenchmarkEnv and prepareBenchmarkSubmitParams normalize empty and populated env values', () => {
  assert.equal(normalizeBenchmarkEnv(undefined), undefined);
  assert.equal(normalizeBenchmarkEnv(null), undefined);
  assert.equal(normalizeBenchmarkEnv({}), undefined);
  assert.equal(normalizeBenchmarkEnv({ '   ': 'ignored' }), undefined);
  assert.deepEqual(
    normalizeBenchmarkEnv({
      ' FOO ': 'bar',
      PYPI_PACKAGES_INSTALL: 'foo==1.0',
      EMPTY_VAL: ''
    }),
    {
      FOO: 'bar',
      PYPI_PACKAGES_INSTALL: 'foo==1.0',
      EMPTY_VAL: ''
    }
  );

  const withoutEnv = prepareBenchmarkSubmitParams({
    name: 'clean',
    env: {},
    dataset_worker_id: 1,
    dataset_worker_name: 'w1',
    sharegpt_filter_enabled: false
  });
  assert.equal('env' in withoutEnv, false);
  assert.equal('dataset_worker_id' in withoutEnv, false);
  assert.equal('dataset_worker_name' in withoutEnv, false);
  assert.equal('sharegpt_filter_enabled' in withoutEnv, false);

  const withEnv = prepareBenchmarkSubmitParams({
    name: 'with-env',
    env: { ' HF_ENDPOINT ': 'https://hf-mirror.com' }
  });
  assert.deepEqual(withEnv.env, { HF_ENDPOINT: 'https://hf-mirror.com' });
});

test('validateBenchmarkEnv and form validator reject invalid, reserved, and NUL env entries', async () => {
  for (const badKey of ['my-var', '123_VAR', 'FOO.BAR', 'FOO BAR', 'FOO=BAR']) {
    assert.deepEqual(validateBenchmarkEnv({ [badKey]: '1' }), {
      type: 'invalid_key',
      key: badKey
    });
  }
  for (const reserved of [
    'GPUSTACK_TOKEN',
    'GPUSTACK_INSECURE_TLS',
    'SSL_CERT_FILE',
    'REQUESTS_CA_BUNDLE',
    'CURL_CA_BUNDLE'
  ]) {
    assert.deepEqual(validateBenchmarkEnv({ [reserved]: '1' }), {
      type: 'reserved_key',
      key: reserved
    });
  }
  assert.deepEqual(validateBenchmarkEnv({ GOOD_KEY: 'bad\0val' }), {
    type: 'nul_value',
    key: 'GOOD_KEY'
  });
  assert.equal(
    validateBenchmarkEnv({
      ' PYPI_PACKAGES_INSTALL ': 'xgrammar==0.2.9',
      _PRIVATE_1: '',
      '   ': 'ignored'
    }),
    null
  );

  const view = await render();
  try {
    await act(async () => {
      controls.get('models.form.env').onChange({ 'my-var': '1' });
    });
    await assert.rejects(
      () => form.validateFields(['env']),
      (err: any) =>
        err?.errorFields?.[0]?.errors?.[0] ===
        'benchmark.form.env.error.invalidKey'
    );

    await act(async () => {
      controls.get('models.form.env').onChange({ GPUSTACK_TOKEN: 'secret' });
    });
    await assert.rejects(
      () => form.validateFields(['env']),
      (err: any) =>
        err?.errorFields?.[0]?.errors?.[0] ===
        'benchmark.form.env.error.reservedKey'
    );

    await act(async () => {
      controls.get('models.form.env').onChange({ VALID_KEY: 'a\0b' });
    });
    await assert.rejects(
      () => form.validateFields(['env']),
      (err: any) =>
        err?.errorFields?.[0]?.errors?.[0] ===
        'benchmark.form.env.error.nulValue'
    );
  } finally {
    await view.unmount();
  }
});

test('reusing a mounted form across benchmarks replaces env without leaking stale keys', async () => {
  const base = {
    profile: 'Custom',
    dataset_name: 'Random',
    dataset_input_tokens: 512,
    dataset_output_tokens: 64,
    auto_tune: true
  };
  const view = await render({
    action: 'create',
    currentData: { ...base, name: 'first', env: { A: '1' } }
  });
  try {
    assert.deepEqual(form.getFieldValue('env'), { A: '1' });

    await view.rerender({
      action: 'create',
      currentData: { ...base, name: 'second', env: { B: '2' } }
    });
    assert.deepEqual(form.getFieldValue('env'), { B: '2' });
    assert.deepEqual(controls.get('models.form.env').value, { B: '2' });
  } finally {
    await view.unmount();
  }
});
