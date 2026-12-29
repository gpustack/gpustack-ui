import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { PDMode } from '../../config/types';

let listProps: any;
let envProps: any;
let locale = 'en-US';
const externalBackendLinks: Record<string, string> = {
  vLLM: 'https://docs.vllm.ai/en/stable/cli/serve.html',
  SGLang: 'https://docs.sglang.io/docs/advanced_features/server_arguments',
  'llama-box': 'https://github.com/gpustack/llama-box?tab=readme-ov-file#usage',
  operator:
    'https://docs.gpustack.ai/gpustack-operator/main/docs/operate/migration/'
};
mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoComplete: (props: any) =>
      createElement('input', {
        value: props.value,
        'data-status': Form.Item.useStatus().status,
        onChange: props.onInput
      }),
    LabelSelector: (props: any) => {
      envProps = props;
      return null;
    },
    ListInput: (props: any) => {
      listProps = props;
      return createElement(
        'div',
        null,
        props.description,
        ...(props.value || []).map((value: string, index: number) =>
          createElement(
            'div',
            { key: index },
            props.renderItem?.(
              { value },
              {
                onChange: (next: string) =>
                  props.onChange(
                    props.value.map((v: string, i: number) =>
                      i === index ? next : v
                    )
                  )
              }
            )
          )
        )
      );
    }
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      locale,
      formatMessage: ({ id }: { id: string }, values?: any) =>
        values?.replacement ??
        (values ? `${values.backend} <a href="${values.link}">docs</a>` : id)
    })
  }
});
mock.module(new URL('../../config/index.ts', import.meta.url).href, {
  namedExports: {
    backendParamsHolderTips: {
      vLLM: { holder: 'models.form.backend_parameters.vllm.placeholder' },
      SGLang: { holder: 'models.form.backend_parameters.sglang.placeholder' }
    },
    getBackendParamsTips: (backend: string) =>
      backend === 'Ascend MindIE'
        ? {
            backend,
            documentationPath:
              'user-guide/built-in-inference-backends/?h=parameters+reference#parameters-reference_2'
          }
        : { backend, link: externalBackendLinks[backend] }
  }
});

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  getComputedStyle: { configurable: true, value: dom.window.getComputedStyle },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  Element: { configurable: true, value: dom.window.Element },
  SVGElement: { configurable: true, value: dom.window.SVGElement },
  ShadowRoot: { configurable: true, value: dom.window.ShadowRoot },
  navigator: { configurable: true, value: dom.window.navigator },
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
const { Form } = await import('antd');
const { FormContext } = await import('../../config/form-context.ts');
const { default: BackendParametersList } =
  await import('../backend-parameters-list.tsx');

test('edited peers survive recipe updates and restored flags use the selected version', async () => {
  const container = dom.window.document.getElementById('root')!;
  const root = createRoot(container);
  let form: any;
  const field = ['roles', 0, 'backend_parameters'];
  const suppression = ['roles', 0, 'default_suppressions'];
  const render = async (optionalDefaults: string[]) =>
    act(async () => {
      root.render(
        createElement(
          FormContext.Provider,
          { value: { flatBackendOptions: [] } as any },
          createElement(
            Form,
            {
              ref: (value: any) => {
                form = value;
              },
              initialValues: {
                roles: [{ backend_parameters: ['--explicit yes'] }]
              }
            },
            createElement(BackendParametersList, {
              namePrefix: ['roles', 0],
              router: null,
              optionalDefaults
            })
          )
        )
      );
    });
  try {
    const peer = '--prefill http://{{peer.ip}}:{{peer.port}}';
    const edited = '--prefill http://{{peer.ip}}:{{peer.port}}/v1';
    await render(['--policy rr', peer]);
    assert.deepEqual(listProps.value, ['--policy rr', peer, '--explicit yes']);
    await act(async () =>
      listProps.onChange(['--policy rr', edited, '--explicit yes'])
    );
    assert.deepEqual(form.getFieldValue(field), [edited, '--explicit yes']);
    await act(async () => listProps.onChange([edited, '--explicit yes']));
    assert.deepEqual(form.getFieldValue(suppression), {
      backend_parameters: ['--policy'],
      env: []
    });
    await render(['--policy cache', peer.replace('http:', 'https:')]);
    assert.deepEqual(listProps.value, [edited, '--explicit yes']);
    await act(async () => container.querySelector('button')?.click());
    assert.deepEqual(listProps.value, [
      '--policy cache',
      edited,
      '--explicit yes'
    ]);
    assert.deepEqual(form.getFieldValue(field), [edited, '--explicit yes']);
    assert.equal(form.getFieldValue(suppression), undefined);
  } finally {
    await act(async () => root.unmount());
  }
});

test('parameter hints follow the router executable while engine roles retain engine hints', async () => {
  const container = dom.window.document.getElementById('root')!;
  const root = createRoot(container);
  const onValuesChange = mock.fn();
  let currentForm: any;
  let changeEnv: (value: Record<string, string>) => void;
  const EnvField = ({ onChange }: any) => {
    changeEnv = onChange;
    return null;
  };
  const commonParameter = '--engine-only-parameter';
  const render = async (
    backend: string,
    router?: PDMode['router'],
    ordinary = false,
    family?: 'vLLM' | 'SGLang'
  ) => {
    await act(async () => {
      root.render(
        createElement(
          FormContext.Provider,
          {
            value: {
              flatBackendOptions: [
                {
                  value: backend,
                  backend_family: family,
                  common_parameters: [commonParameter]
                }
              ],
              onValuesChange
            } as any
          },
          createElement(
            Form,
            {
              key: backend,
              initialValues: { backend },
              ref: (instance: any) => {
                currentForm = instance;
              }
            },
            createElement(
              Form.Item,
              { name: 'backend', hidden: true },
              createElement('input')
            ),
            createElement(
              Form.Item,
              { name: 'env', noStyle: true },
              createElement(EnvField)
            ),
            createElement(BackendParametersList, {
              namePrefix: ordinary ? undefined : ['roles', 0],
              router
            })
          )
        )
      );
    });
  };
  const option = (flag: string) =>
    listProps.options.find((item: any) => item.value === flag);
  const choices = (flag: string) =>
    option(flag)?.opts?.map((item: any) => item.value);
  const waitForDependentValidation = async () => {
    await act(async () => {
      for (
        let attempt = 0;
        attempt < 100 && currentForm.isFieldValidating('backend_parameters');
        attempt++
      ) {
        await new Promise((resolve) => setTimeout(resolve, 5));
      }
    });
    assert.equal(currentForm.isFieldValidating('backend_parameters'), false);
  };

  try {
    await render('vLLM', { entrypoint: ['vllm-router'] });
    assert.match(container.innerHTML, /vLLM Router/);
    assert.match(
      container.innerHTML,
      /https:\/\/github.com\/vllm-project\/router\//
    );
    assert.equal(
      listProps.placeholder,
      'models.form.backend_parameters.router.placeholder'
    );
    assert.ok(option('--request-timeout-secs'));
    assert.ok(option('--vllm-pd-disaggregation'));
    assert.ok(choices('--prefill-policy').includes('consistent_hash'));
    assert.equal(option('--max-model-len'), undefined);
    assert.equal(option(commonParameter), undefined);
    assert.equal(option('--prefill'), undefined);
    assert.equal(option('--decode'), undefined);
    listProps.onBlur();
    assert.equal(onValuesChange.mock.callCount(), 1);

    // The executable determines the hints even when the model backend differs.
    await render('vLLM', {
      entrypoint: ['python3', '-m', 'sglang_router.launch_router'],
      tunable_args: [
        { flag: '--prefill-policy', options: ['random', 'bucket'] },
        { flag: '--recipe-option', options: ['enabled'] }
      ]
    });
    assert.match(container.innerHTML, /SGLang Router/);
    assert.match(container.innerHTML, /sgl_model_gateway/);
    assert.ok(option('--pd-disaggregation'));
    assert.ok(option('--dp-aware'));
    assert.deepEqual(choices('--prefill-policy'), ['random', 'bucket']);
    assert.deepEqual(choices('--recipe-option'), ['enabled']);
    assert.equal(option('--vllm-pd-disaggregation'), undefined);
    assert.equal(option('--context-length'), undefined);
    assert.equal(option(commonParameter), undefined);

    for (const router of [
      null,
      { protocol: 'user_provided' },
      { entrypoint: ['other-router'] }
    ]) {
      await render('SGLang', router);
      assert.deepEqual(listProps.options, []);
      assert.equal(listProps.placeholder, '');
      assert.equal(container.querySelector('a'), null);
    }

    for (const [backend, flag, placeholder, family] of [
      ['vLLM', '--max-model-len', 'vllm', undefined],
      ['SGLang', '--context-length', 'sglang', undefined],
      ['vendor-vllm', '--max-model-len', 'vllm', 'vLLM'],
      ['vendor-sglang', '--context-length', 'sglang', 'SGLang']
    ] as const) {
      await render(backend, undefined, false, family);
      assert.ok(option(flag));
      assert.ok(option(commonParameter));
      assert.equal(
        listProps.placeholder,
        `models.form.backend_parameters.${placeholder}.placeholder`
      );
      assert.equal(
        container.querySelector('a')?.getAttribute('href'),
        externalBackendLinks[family ?? backend]
      );
    }

    await render('vLLM');
    await act(async () => {
      listProps.onChange(null);
    });
    await act(async () => {
      await currentForm.validateFields();
    });
    assert.equal(container.querySelector('input[data-status]'), null);
    await act(async () => {
      listProps.onChange([
        '--data-parallel-external-lb',
        '--data-parallel-multi-port-external-lb',
        '--max-model-len=4096'
      ]);
    });
    await act(async () => {
      await assert.rejects(currentForm.validateFields(), (error: any) => {
        assert.deepEqual(error.errorFields[0].errors, [
          'models.form.external.conflict'
        ]);
        return true;
      });
    });
    const statuses = [...container.querySelectorAll('input[data-status]')].map(
      (input) => input.getAttribute('data-status')
    );
    assert.deepEqual(statuses, ['error', 'error', '']);
    assert.doesNotMatch(
      container.textContent!,
      /models.form.external.help|models.form.smg.policy.help/
    );
    await act(async () => {
      listProps.onChange(['--data-parallel-size=4']);
    });
    await act(async () => {
      await currentForm.validateFields();
    });

    await render('vendor-vllm', undefined, true, 'vLLM');
    await act(async () => {
      currentForm.setFieldsValue({
        roles: [],
        env: {},
        backend_parameters: ['-dpe', '-dph']
      });
    });
    await act(async () => {
      await assert.rejects(currentForm.validateFields());
    });
    for (const enabled of ['1', ' TRUE ', 'yes', 'on']) {
      await act(async () => {
        changeEnv({ GPUSTACK_MANUAL_DP: enabled });
      });
      await waitForDependentValidation();
      assert.deepEqual(currentForm.getFieldError('backend_parameters'), []);
      await act(async () => {
        await currentForm.validateFields();
      });
      assert.ok(
        [...container.querySelectorAll('input[data-status]')].every(
          (input) => input.getAttribute('data-status') !== 'error'
        )
      );
    }
    await act(async () => {
      changeEnv({});
    });
    await waitForDependentValidation();
    assert.deepEqual(currentForm.getFieldError('backend_parameters'), [
      'models.form.external.conflict'
    ]);
    await act(async () => {
      await assert.rejects(currentForm.validateFields());
    });
    await act(async () => {
      currentForm.setFieldsValue({
        env: { GPUSTACK_MANUAL_DP: '1' },
        disaggregation: { mode: 'vllm-nixl' }
      });
    });
    await act(async () => {
      await assert.rejects(currentForm.validateFields());
    });
    await act(async () => {
      currentForm.setFieldsValue({
        disaggregation: null,
        roles: [{ name: 'prefill' }]
      });
    });
    await act(async () => {
      await assert.rejects(currentForm.validateFields());
    });

    for (const [language, prefix] of [
      ['en-US', ''],
      ['zh-CN', 'zh/'],
      ['ja-JP', 'ja/'],
      ['ru-RU', 'ru/'],
      ['tr-TR', 'tr/'],
      ['fr-FR', '']
    ]) {
      locale = language;
      await render('Ascend MindIE');
      assert.equal(
        container.querySelector('a')?.getAttribute('href'),
        `/help/${prefix}user-guide/built-in-inference-backends/?h=parameters+reference#parameters-reference_2`
      );

      for (const [backend, link] of Object.entries(externalBackendLinks)) {
        await render(backend);
        assert.equal(container.querySelector('a')?.getAttribute('href'), link);
      }

      await render('Ascend MindIE', { entrypoint: ['vllm-router'] });
      assert.equal(
        container.querySelector('a')?.getAttribute('href'),
        'https://github.com/vllm-project/router/'
      );
    }
  } finally {
    await act(async () => root.unmount());
  }
});

test('SGLang version hints preserve existing labels and choices', async () => {
  const { sglangParameterHints } =
    await import('../../constants/backend-parameters/sglang.ts');
  const hint = {
    label: 'Attention DP size',
    value: '--attn-dp-size',
    opts: [{ label: '2', value: 2 }]
  };
  const hints = sglangParameterHints([hint], '1.0.0');
  assert.deepEqual(
    hints.filter((item) => item.value === hint.value),
    [hint]
  );
});

test('SGLang hints follow model and role versions without changing saved parameters', async () => {
  const root = createRoot(document.getElementById('root')!);
  const legacy = '--enable-dp-attention';
  const dpa = '--attn-dp-size';
  const explicit = [legacy, '--tool-call-parser=qwen25'];
  const flatBackendOptions = [
    {
      value: 'SGLang',
      common_parameters: [
        ...explicit,
        '--cuda-graph-max-bs=16',
        '--image-processor-backend',
        '--tool-call-parser',
        '--tool-call-parser glm45',
        '--extra'
      ]
    },
    { value: 'vendor-sglang', backend_family: 'SGLang' }
  ];
  let form: any;
  const render = async (pd = false, resolvedBackendVersion?: string) => {
    const initialValues = {
      backend: 'SGLang',
      backend_version: '1.0.0',
      backend_parameters: explicit,
      roles: pd ? [{ name: 'prefill', backend_parameters: explicit }] : []
    };
    const params = createElement(BackendParametersList, {
      namePrefix: pd ? ['roles', 0] : undefined,
      resolvedBackendVersion
    });
    const ref = (instance: any) => {
      form = instance;
    };
    await act(async () =>
      root.render(
        createElement(
          FormContext.Provider,
          { value: { flatBackendOptions } as any },
          createElement(Form, { key: String(pd), ref, initialValues }, params)
        )
      )
    );
  };
  const set = async (
    path: string | (string | number)[],
    value: string | string[] | null
  ) => act(async () => form.setFieldValue(path, value));
  const tips = () =>
    [...document.querySelectorAll('.anticon-question-circle')].map((icon) =>
      icon.getAttribute('aria-label')
    );
  const hint = (flag: string) =>
    listProps.options.find((option: any) => option.value === flag);
  const choices = (flag: string) =>
    hint(flag).opts.map((option: any) => option.value);
  try {
    await render();
    for (const flag of [
      '--extra',
      dpa,
      '--cuda-graph-max-bs-decode',
      '--cuda-graph-max-bs-prefill'
    ])
      assert.ok(hint(flag), flag);
    for (const flag of [
      ...explicit,
      '--tool-call-parser glm45',
      '--disable-cuda-graph',
      '--enable-pdmux',
      '--show-time-cost'
    ])
      assert.equal(hint(flag), undefined, flag);
    assert.ok(choices('--tool-call-parser').includes('qwen'));
    assert.ok(!choices('--tool-call-parser').includes('qwen25'));
    assert.ok(!choices('--tool-call-parser').includes('glm45'));
    assert.ok(choices('--reasoning-parser').includes('glm45'));
    assert.ok(!choices('--attention-backend').includes('nsa'));
    assert.deepEqual(listProps.value, explicit);
    assert.deepEqual(tips(), ['--tool-call-parser=qwen']);
    await set('backend_parameters', ['--enable-priority-scheduling']);
    assert.deepEqual(tips(), [
      'models.form.backend_parameters.priorityScheduling.tips'
    ]);
    const glm = ['--tool-call-parser glm45', '--reasoning-parser=glm45'];
    await set('backend_parameters', glm);
    assert.deepEqual(tips(), ['--tool-call-parser=glm']);
    await act(async () => {
      assert.deepEqual(await form.validateFields(), {
        backend_parameters: glm
      });
    });
    await set('backend_parameters', explicit);

    await set('backend_version', '0.5.6.post2');
    assert.deepEqual(tips(), []);
    assert.ok(hint(legacy));
    assert.ok(choices('--tool-call-parser').includes('qwen25'));
    assert.equal(hint(dpa), undefined);
    assert.equal(hint('--cuda-graph-max-bs-decode'), undefined);
    assert.ok(hint('--cuda-graph-max-bs'));
    for (const release of ['0.5.14', '0.5.20', '0.5.23']) {
      await set('backend_version', release);
      assert.equal(hint('--cuda-graph-max-bs'), undefined, release);
      assert.equal(hint('--cuda-graph-max-bs=16'), undefined, release);
      assert.ok(hint('--cuda-graph-max-bs-decode'), release);
    }
    await set('backend_version', '0.5.22');
    assert.ok(hint(dpa), dpa);
    assert.ok(hint(legacy));
    await set('backend_version', null);
    assert.deepEqual(tips(), []);
    assert.equal(hint(legacy), undefined);
    assert.equal(hint(dpa), undefined);
    assert.equal(hint('--image-processor-backend'), undefined);
    assert.equal(hint('--cuda-graph-max-bs-decode'), undefined);
    await set('backend_version', '1.0.0-custom');
    assert.deepEqual(tips(), []);
    assert.ok(hint(legacy));
    assert.ok(hint('--cuda-graph-max-bs=16'));
    await set('backend', 'vendor-sglang');
    await set('backend_version', '1.0.0');
    assert.deepEqual(tips(), []);
    assert.ok(hint(legacy));
    assert.deepEqual(form.getFieldValue('backend_parameters'), explicit);

    await render(true);
    assert.ok(hint(dpa), dpa);
    await set('backend_version', '0.5.6.post2');
    assert.ok(hint(legacy));
    await set(['roles', 0, 'backend'], 'SGLang');
    assert.equal(hint(legacy), undefined);
    await render(true, '1.0.0');
    assert.ok(hint(dpa), dpa);
    assert.deepEqual(tips(), ['--tool-call-parser=qwen']);
    await set(['roles', 0, 'backend_version'], '0.5.23');
    assert.ok(hint(legacy));
    await set(['roles', 0, 'backend_version'], null);
    await set(['roles', 0, 'image_name'], 'example/engine');
    assert.deepEqual(tips(), []);
    assert.ok(hint(legacy));
    assert.ok(hint('--tool-call-parser=qwen25'));
    assert.deepEqual(listProps.value, explicit);
  } finally {
    await act(async () => root.unmount());
  }
});

test('absent backend parameters have no load balancing conflicts', async () => {
  const { conflictingExternalLBParameters, hasConflictingExternalLB } =
    await import('../../constants/backend-parameters/vllm.ts');
  for (const parameters of [undefined, null, []]) {
    assert.deepEqual(conflictingExternalLBParameters(parameters), []);
    assert.equal(hasConflictingExternalLB(parameters), false);
  }
});

test('external modes are mutually exclusive with either CLI argument spelling', async () => {
  const { hasConflictingExternalLB } =
    await import('../../constants/backend-parameters/vllm.ts');
  assert.equal(hasConflictingExternalLB(['--data-parallel-size=4']), false);
  assert.equal(
    hasConflictingExternalLB(['--data-parallel-external-lb']),
    false
  );
  assert.equal(
    hasConflictingExternalLB([
      '--data-parallel-external-lb',
      '--data-parallel-multi-port-external-lb'
    ]),
    true
  );
  assert.equal(
    hasConflictingExternalLB([
      '--data-parallel-external-lb=true --data-parallel-multi-port-external-lb'
    ]),
    true
  );
});

test('external aliases conflict only as independent flags, including mixed spellings', async () => {
  const { hasConflictingExternalLB } =
    await import('../../constants/backend-parameters/vllm.ts');
  for (const parameters of [
    ['-dpe', '-dpm'],
    ['-dpe --data-parallel-multi-port-external-lb'],
    ['--data-parallel-external-lb', '-dpm'],
    ['-dpe=true', '-dpm=true']
  ])
    assert.equal(
      hasConflictingExternalLB(parameters),
      true,
      JSON.stringify(parameters)
    );
  for (const parameters of [
    [
      '--data-parallel-external-lb',
      '--chat-template="example --data-parallel-multi-port-external-lb"'
    ],
    [
      '--data-parallel-external-lb',
      '--chat-template "example --data-parallel-multi-port-external-lb"'
    ],
    ['-dpe', '--metadata={"description":"example -dpm"}'],
    ['-dpe', 'opaque value -dpm'],
    ['-dpn=0', '-dpr=0', '--data-parallel-size=4']
  ])
    assert.equal(
      hasConflictingExternalLB(parameters),
      false,
      JSON.stringify(parameters)
    );
});

test('LB conflict validation follows effective native flags and preserves opaque values', async () => {
  const { hasConflictingExternalLB } =
    await import('../../constants/backend-parameters/vllm.ts');
  for (const [parameters, expected] of [
    [['-dpe', '--no-data-parallel-external-lb', '-dpm'], false],
    [['--no-data-parallel-external-lb', '-dpe', '-dpm'], true],
    [['--data-parallel-external-lb=false', '-dpm'], false],
    [['--data-parallel-external-lb', 'false', '-dpm'], false],
    [["--data-parallel-external-lb='FALSE'", '-dpm'], false],
    [['--data_parallel_external_lb', '--data_parallel_hybrid_lb'], true],
    [['-dpe', '-dph'], true],
    [['-dpm', '-dph'], true],
    [['-dpe', '-dph', '--no-data-parallel-hybrid-lb'], false],
    [['-dpm', '-dph', '--no-data-parallel-hybrid-lb'], false],
    [['-dpe -dph --no-data-parallel-external-lb'], false],
    [['-dpe --data-parallel-start-rank=0'], true],
    [['-dpm --data-parallel-start-rank=0'], false],
    [['-dpm --data-parallel-rank=0'], true],
    [['--constructor', '-dpe'], false],
    [['-dpe', '--chat-template=example\\ -dph'], false],
    [['-dpe', '--chat-template example\\ -dph'], false],
    [['--data-parallel-external-lb=fal"se"', '-dpm'], false],
    [['--data-parallel-external-lb=fa\\lse', '-dpm'], false],
    [['--data-parallel-external-lb', '"false"', '-dpm'], true],
    [['--data-parallel-external-lb=" false "', '-dpm'], true],
    [['-dpe', '--config={"description": "-dph" , "value": 2}'], false],
    [['-dpe', '--metadata=["label", "-dph" , "other"]'], false],
    [['-dpe --chat-template=example{ -dph'], true],
    [['-dpe', '--max-model-len', '-1\\\n-dph'], true],
    [['-dpe', '--chat-template=example\u00a0-dph'], false],
    [['-dpe', '--chat-template=example\u2003-dph'], false],
    [['-dpe', '--chat-template', '\ufeff-dph'], false],
    [
      ['-dpe', '--chat-template="example -dph --no-data-parallel-external-lb"'],
      false
    ],
    [['-dpe', '--chat-template', 'opaque text -dph'], false]
  ] as [string[], boolean][]) {
    assert.equal(
      hasConflictingExternalLB(parameters),
      expected,
      JSON.stringify(parameters)
    );
  }
});

test('IGW routing offers the global policy and warns about a saved stage override', async () => {
  const container = document.getElementById('root')!;
  const root = createRoot(container);
  try {
    await act(async () =>
      root.render(
        createElement(
          FormContext.Provider,
          { value: { flatBackendOptions: [] } as any },
          createElement(
            Form,
            {
              initialValues: {
                roles: [
                  { backend_parameters: ['--decode-policy consistent_hash'] }
                ]
              }
            },
            createElement(BackendParametersList, {
              namePrefix: ['roles', 0],
              router: { entrypoint: ['vllm-router'] },
              globalPolicyOnly: true
            } as any)
          )
        )
      )
    );
    const hints = listProps.options.map((item: any) => item.value);
    assert.ok(hints.includes('--policy'));
    assert.ok(!hints.includes('--prefill-policy'));
    assert.ok(!hints.includes('--decode-policy'));
    assert.match(
      container.textContent || '',
      /models\.form\.pd\.igwStagePolicy/
    );
    assert.deepEqual(listProps.value, ['--decode-policy consistent_hash']);
  } finally {
    await act(async () => root.unmount());
  }
});

test('RoleEnvironment drops an edited env var when reverted back to its optional default', async () => {
  envProps = undefined;
  const { default: RoleEnvironment } =
    await import('../roles/role-environment.tsx');
  const container = document.getElementById('root')!;
  const root = createRoot(container);
  let form: any;
  try {
    await act(async () =>
      root.render(
        createElement(
          Form,
          {
            ref: (instance: any) => {
              form = instance;
            },
            initialValues: { roles: [{ env: {} }] }
          },
          createElement(RoleEnvironment, {
            index: 0,
            optionalDefaults: { FOO: '1' }
          })
        )
      )
    );
    await act(async () => envProps.onChange({ FOO: '2' }));
    assert.deepEqual(form.getFieldValue(['roles', 0, 'env']), { FOO: '2' });
    await act(async () => envProps.onChange({ FOO: '1' }));
    assert.deepEqual(form.getFieldValue(['roles', 0, 'env']), {});
    // Newly added env entry whose value is undefined must not be stripped.
    await act(async () =>
      envProps.onChange({ FOO: '1', NEW_VAR: undefined as any })
    );
    assert.deepEqual(form.getFieldValue(['roles', 0, 'env']), {
      NEW_VAR: undefined
    });
  } finally {
    await act(async () => root.unmount());
  }
});

after(() => dom.window.close());
