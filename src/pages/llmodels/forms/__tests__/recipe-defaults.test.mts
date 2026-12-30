import type { FormInstance } from 'antd';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, Fragment, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

const empty = () => null;
const InputField = ({ value, onChange, label, description }: any) =>
  createElement(
    'label',
    null,
    createElement('span', { 'data-description': label }, description),
    createElement('input', {
      'aria-label': label,
      value: value ?? '',
      onChange
    })
  );
mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: ({ children }: any) => createElement(Fragment, null, children),
    Input: {
      Input: InputField,
      Number: InputField,
      TextArea: InputField
    },
    Select: InputField,
    useAppUtils: () => ({ getRuleMessage: (_: string, id: string) => id })
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
mock.module(new URL('../../../../config/settings.ts', import.meta.url).href, {
  namedExports: { OPENAI_COMPATIBLE: 'v1' }
});
mock.module(
  new URL('../../../cluster-management/config/index.ts', import.meta.url).href,
  {
    namedExports: {
      ClusterStatusLabelMap: {},
      ClusterStatusValueMap: { Ready: 'ready' }
    }
  }
);
mock.module(new URL('../../config/index.ts', import.meta.url).href, {
  namedExports: {
    DeployFormKeyMap: { CATALOG: 'catalog' },
    mergeBackendParameters: (await import('../../config/backend-arguments.ts'))
      .mergeBackendParameters,
    sourceOptions: [],
    modelSourceMap: {
      local_path_value: 'local_path',
      huggingface_value: 'huggingface',
      modelscope_value: 'model_scope'
    }
  }
});
mock.module(
  new URL('../../style/cluster-option.module.less', import.meta.url).href,
  { defaultExport: {} }
);
mock.module(
  new URL('../../../../components/plugin-extra-fields.tsx', import.meta.url)
    .href,
  { defaultExport: empty }
);
for (const file of [
  'backend',
  'custom-backend',
  'local-path-source',
  'online-source',
  'recipe-config-field'
]) {
  mock.module(new URL(`../${file}.tsx`, import.meta.url).href, {
    defaultExport: empty
  });
}

mock.module(new URL('../roles/transform.ts', import.meta.url).href, {
  namedExports: { rolesSpecToForm: (v) => v }
});
const mockVariant = {
  name: 'preferred',
  backend: 'vLLM',
  default_features: [],
  features: []
};
let identifyOverride:
  | ((source: Record<string, any>) => Promise<{ matches: any[] }>)
  | null = null;
let renderOverride:
  | ((id: string, body: Record<string, any>) => Promise<Record<string, any>>)
  | null = null;
mock.module(new URL('../../apis/recipes.ts', import.meta.url).href, {
  namedExports: {
    identifyRecipes: async (params: Record<string, any>) =>
      identifyOverride
        ? identifyOverride(params)
        : {
            matches: [
              {
                recipe: { id: 'qwen' },
                matched_by:
                  params.local_path === '/models/copy'
                    ? 'fingerprint'
                    : 'repo_id',
                variants: ['preferred']
              }
            ]
          },
    queryRecipe: async (id: string) => ({
      id,
      variants: id === 'qwen' ? [mockVariant] : [],
      features: []
    }),
    evaluateRecipe: async () => ({
      variants: [{ name: 'preferred', fit: 'matched' }]
    }),
    renderRecipe: async (id: string, body: Record<string, any>) =>
      renderOverride
        ? renderOverride(id, body)
        : {
            backend: 'vLLM',
            backend_parameters: ['--recipe'],
            env: { B: 'recipe' },
            fields: {},
            categories: [],
            missing_vendors: []
          }
  }
});
mock.module(
  new URL('../../components/recipe/recipe-picker.tsx', import.meta.url).href,
  { defaultExport: empty }
);
mock.module(
  new URL('../../components/recipe/recipe-field.tsx', import.meta.url).href,
  {
    defaultExport: ({ options, onSelect }: any) =>
      options.length
        ? createElement(
            'button',
            { type: 'button', onClick: () => onSelect(options[0]) },
            options[0].variant.name
          )
        : null
  }
);
const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  Element: { configurable: true, value: dom.window.Element },
  SVGElement: { configurable: true, value: dom.window.SVGElement },
  Node: { configurable: true, value: dom.window.Node },
  MutationObserver: { configurable: true, value: dom.window.MutationObserver },
  ShadowRoot: { configurable: true, value: dom.window.ShadowRoot },
  getComputedStyle: { configurable: true, value: dom.window.getComputedStyle },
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
after(() => dom.window.close());

const { Form } = await import('antd');
const { FormContext } = await import('../../config/form-context.ts');
const { default: BasicForm } = await import('../basic.tsx');

for (const scenario of [
  'create',
  'copy',
  'manual',
  'pd',
  'fingerprint',
  'pd-during-backend'
]) {
  test(`recipe defaults respect the ${scenario} form`, async () => {
    const root = createRoot(dom.window.document.getElementById('root')!);
    let form!: FormInstance;
    const recipeEdited = { current: false };
    const duringSwitch = scenario === 'pd-during-backend';
    let resumeBackend: (() => void) | undefined;
    const EditParameters = ({ onChange }: any) =>
      createElement('button', {
        type: 'button',
        id: 'edit-parameters',
        onClick: () => onChange(['--user'])
      });
    const Harness = ({ pdActive }: { pdActive: boolean }) => {
      [form] = Form.useForm();
      const copy = scenario === 'copy';
      return createElement(
        Form,
        {
          form,
          onValuesChange: () => {
            recipeEdited.current = true;
          },
          initialValues: {
            name: 'model',
            source: 'local_path',
            cluster_id: 1,
            local_path:
              scenario === 'fingerprint' ? '/models/copy' : '/models/model',
            backend: 'SGLang',
            backend_parameters: ['--original'],
            env: { A: 'original' },
            replicas: 1
          }
        },
        createElement(
          FormContext.Provider,
          {
            value: {
              action: copy ? 'edit' : 'create',
              realAction: copy ? 'copy' : 'create',
              recipeEdited,
              onBackendChange: duringSwitch
                ? async (
                    _: string,
                    _option: unknown,
                    current: () => boolean
                  ) => {
                    await new Promise<void>((done) => {
                      resumeBackend = done;
                    });
                    // The form writes engine defaults only if still current.
                    if (current())
                      form.setFieldValue('backend_parameters', ['--backend']);
                  }
                : undefined,
              formKey: 'deployment'
            } as any
          },
          createElement(BasicForm, {
            pdActive,
            clusterList: [],
            handleClusterChange: empty,
            onClusterSeed: empty
          })
        ),
        createElement(
          Form.Item,
          { name: 'local_path' },
          createElement('input')
        ),
        createElement(
          Form.Item,
          { name: 'backend_parameters' },
          createElement(EditParameters)
        )
      );
    };
    try {
      await act(async () =>
        root.render(createElement(Harness, { pdActive: scenario === 'pd' }))
      );
      if (scenario === 'pd')
        await act(async () =>
          root.render(createElement(Harness, { pdActive: false }))
        );
      if (scenario === 'manual')
        await act(async () =>
          dom.window.document.getElementById('edit-parameters')!.click()
        );
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 650));
      });
      if (duringSwitch) {
        assert.ok(resumeBackend, 'the recipe should be switching engines');
        // Commit pdActive via flushSync and resume synchronously in the same
        // turn so a passive useEffect would miss the window.
        await act(async () => {
          form.setFieldValue('backend_parameters', []);
          flushSync(() => {
            root.render(createElement(Harness, { pdActive: true }));
          });
          resumeBackend!();
        });
        assert.deepEqual(form.getFieldValue('backend_parameters'), []);
        assert.deepEqual(form.getFieldValue('env'), { A: 'original' });
        return;
      }
      assert.equal(
        form.getFieldValue('backend'),
        scenario === 'create' ? 'vLLM' : 'SGLang'
      );
      assert.deepEqual(form.getFieldValue('backend_parameters'), [
        scenario === 'create'
          ? '--recipe'
          : scenario === 'manual'
            ? '--user'
            : '--original'
      ]);
      assert.deepEqual(
        form.getFieldValue('env'),
        scenario === 'create' ? { B: 'recipe' } : { A: 'original' }
      );
      if (scenario === 'fingerprint') {
        const suggestion = dom.window.document.querySelector('button');
        assert.equal(suggestion?.textContent, 'preferred');
        await act(async () => suggestion!.click());
        assert.equal(form.getFieldValue('backend'), 'vLLM');
        assert.deepEqual(form.getFieldValue('backend_parameters'), [
          '--recipe'
        ]);
      }
    } finally {
      await act(async () => root.unmount());
    }
  });
}

for (const [source, repoKey] of [
  ['huggingface', 'huggingface_repo_id'],
  ['model_scope', 'model_scope_model_id'],
  ['local_path', 'local_path']
]) {
  test(`a second ${source} selection gets its own default in the same drawer`, async () => {
    const root = createRoot(dom.window.document.getElementById('root')!);
    let form!: FormInstance;
    const recipeEdited = { current: false };
    const base = source === 'local_path' ? '/models' : 'org';
    const Harness = () => {
      [form] = Form.useForm();
      return createElement(
        Form,
        {
          form,
          initialValues: { source, cluster_id: 1, [repoKey]: `${base}/first` }
        },
        createElement(
          FormContext.Provider,
          {
            value: {
              action: 'create',
              realAction: 'create',
              recipeEdited,
              formKey: 'deployment'
            } as any
          },
          createElement(BasicForm, {
            clusterList: [],
            handleClusterChange: empty,
            onClusterSeed: empty
          })
        ),
        createElement(Form.Item, { name: repoKey }, createElement('input')),
        createElement(
          Form.Item,
          { name: 'backend_parameters' },
          createElement('input')
        )
      );
    };
    const settle = () =>
      act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 650));
      });
    const select = (repo: string) =>
      act(async () => {
        form.setFieldsValue({
          [repoKey]: repo,
          backend_parameters: ['--search-default']
        });
      });
    try {
      await act(async () => root.render(createElement(Harness)));
      await settle();
      assert.deepEqual(form.getFieldValue('backend_parameters'), ['--recipe']);
      await select(`${base}/second`);
      await settle();
      assert.deepEqual(form.getFieldValue('backend_parameters'), ['--recipe']);
      assert.equal(form.getFieldValue(repoKey), `${base}/second`);
      recipeEdited.current = true;
      await select(`${base}/third`);
      await settle();
      assert.deepEqual(form.getFieldValue('backend_parameters'), [
        '--search-default'
      ]);
    } finally {
      await act(async () => root.unmount());
    }
  });
}

test('a recipe that enables PD does not block defaults on subsequent models and leaves its PD group', async () => {
  const root = createRoot(dom.window.document.getElementById('root')!);
  let form!: FormInstance;
  let setPdActive!: (next: boolean) => void;
  let currentPdActive = false;
  let stashedBeforePD: Record<string, any> | null = null;
  const recipeEdited = { current: false };

  renderOverride = async (_id, body) => {
    const repo = body?.huggingface_repo_id;
    if (repo === 'org/pd-model') {
      return {
        backend: 'vLLM',
        backend_parameters: ['--pd-recipe'],
        env: { PD: '1' },
        fields: {
          disaggregation: { mode: 'vllm-nixl' },
          roles: [{ name: 'prefill' }, { name: 'decode' }]
        },
        categories: [],
        missing_vendors: []
      };
    }
    return {
      backend: 'vLLM',
      backend_parameters: ['--plain-recipe'],
      env: { PLAIN: '1' },
      fields: {},
      categories: [],
      missing_vendors: []
    };
  };

  const setPDEnabled = async (
    next: boolean,
    isCurrent?: () => boolean,
    install?: () => void
  ) => {
    if (isCurrent && !isCurrent()) return true;
    flushSync(() => {
      install?.();
      if (next) {
        stashedBeforePD = {
          backend_parameters: form.getFieldValue('backend_parameters'),
          speculative_config: form.getFieldValue('speculative_config')
        };
        currentPdActive = true;
        setPdActive(true);
      } else {
        form.setFieldValue('roles', null);
        form.setFieldValue('disaggregation', null);
        currentPdActive = false;
        setPdActive(false);
        if (stashedBeforePD) {
          Object.entries(stashedBeforePD).forEach(([k, v]) =>
            form.setFieldValue(k, v)
          );
          stashedBeforePD = null;
        }
      }
    });
    if (next) {
      form.setFieldValue('backend_parameters', []);
      form.setFieldValue('speculative_config', { enabled: false });
    }
    return true;
  };

  const Harness = () => {
    [form] = Form.useForm();
    const [pdActive, setActive] = useState(false);
    setPdActive = setActive;
    return createElement(
      Form,
      {
        form,
        initialValues: {
          source: 'huggingface',
          cluster_id: 1,
          huggingface_repo_id: 'org/pd-model',
          distributed_inference_across_workers: true,
          restart_on_error: true,
          speculative_config: { enabled: false }
        }
      },
      createElement(
        FormContext.Provider,
        {
          value: {
            action: 'create',
            realAction: 'create',
            recipeEdited,
            setPDEnabled,
            formKey: 'deployment'
          } as any
        },
        createElement(BasicForm, {
          pdActive,
          clusterList: [],
          handleClusterChange: empty,
          onClusterSeed: empty
        })
      ),
      createElement(
        Form.Item,
        { name: 'huggingface_repo_id' },
        createElement('input')
      ),
      createElement(
        Form.Item,
        { name: 'backend_parameters' },
        createElement('input')
      )
    );
  };

  const settle = () =>
    act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 650));
    });

  try {
    await act(async () => root.render(createElement(Harness)));
    await settle();
    assert.equal(currentPdActive, true);
    assert.equal(form.getFieldValue('disaggregation')?.mode, 'vllm-nixl');
    assert.equal(form.getFieldValue('roles')?.length, 2);

    // Switching to a second model leaves the recipe's PD group and applies the
    // second model's default recipe.
    await act(async () => {
      form.resetFields(['env']);
      form.setFieldsValue({
        huggingface_repo_id: 'org/plain-model',
        backend_parameters: ['--m2-seed'],
        env: { M2: '1' }
      });
    });
    await settle();
    assert.equal(currentPdActive, false);
    assert.equal(form.getFieldValue('roles'), null);
    assert.equal(form.getFieldValue('disaggregation'), null);
    assert.deepEqual(form.getFieldValue('backend_parameters'), [
      '--plain-recipe'
    ]);
    assert.deepEqual(form.getFieldValue('env'), { PLAIN: '1' });

    // User manually turning PD on and off DOES latch pdConfigured and blocks
    // subsequent auto-apply.
    await act(async () => {
      flushSync(() => {
        currentPdActive = true;
        setPdActive(true);
      });
    });
    await act(async () => {
      flushSync(() => {
        currentPdActive = false;
        setPdActive(false);
      });
    });
    await act(async () => {
      form.resetFields(['env']);
      form.setFieldsValue({
        huggingface_repo_id: 'org/third-model',
        backend_parameters: ['--m3-seed'],
        env: { M3: '1' }
      });
    });
    await settle();
    assert.deepEqual(form.getFieldValue('backend_parameters'), ['--m3-seed']);
    assert.deepEqual(form.getFieldValue('env'), { M3: '1' });
  } finally {
    renderOverride = null;
    await act(async () => root.unmount());
  }
});

for (const [source, repoKey] of [
  ['huggingface', 'huggingface_repo_id'],
  ['model_scope', 'model_scope_model_id']
]) {
  for (const nextKind of ['none', 'fingerprint']) {
    test(`switching ${source} to a model with ${nextKind} default clears previous recipe fields and PD roles`, async () => {
      const root = createRoot(dom.window.document.getElementById('root')!);
      let form!: FormInstance;
      let setPdActive!: (next: boolean) => void;
      let currentPdActive = false;
      let stashedBeforePD: Record<string, any> | null = null;
      const recipeEdited = { current: false };

      identifyOverride = async (params) => {
        const repo = params[repoKey];
        if (repo === 'org/first') {
          return {
            matches: [
              {
                recipe: { id: 'qwen' },
                matched_by: 'repo_id',
                variants: ['preferred']
              }
            ]
          };
        }
        return nextKind === 'fingerprint'
          ? {
              matches: [
                {
                  recipe: { id: 'qwen' },
                  matched_by: 'fingerprint',
                  variants: ['preferred']
                }
              ]
            }
          : { matches: [] };
      };
      renderOverride = async () => ({
        backend: 'vLLM',
        backend_version: '0.8.0',
        backend_parameters: ['--r1'],
        distributed_inference_across_workers: false,
        env: { R1: '1' },
        fields: {
          restart_on_error: false,
          speculative_config: { enabled: true, draft_model: 'org/draft' },
          disaggregation: { mode: 'vllm-nixl' },
          roles: [{ name: 'prefill' }, { name: 'decode' }]
        },
        categories: ['llm'],
        missing_vendors: []
      });

      const setPDEnabled = async (
        next: boolean,
        isCurrent?: () => boolean,
        install?: () => void
      ) => {
        if (isCurrent && !isCurrent()) return true;
        flushSync(() => {
          install?.();
          if (next) {
            stashedBeforePD = {
              backend_parameters: form.getFieldValue('backend_parameters'),
              speculative_config: form.getFieldValue('speculative_config')
            };
            currentPdActive = true;
            setPdActive(true);
          } else {
            form.setFieldValue('roles', null);
            form.setFieldValue('disaggregation', null);
            currentPdActive = false;
            setPdActive(false);
            if (stashedBeforePD) {
              Object.entries(stashedBeforePD).forEach(([k, v]) =>
                form.setFieldValue(k, v)
              );
              stashedBeforePD = null;
            }
          }
        });
        if (next) {
          form.setFieldValue('backend_parameters', []);
        }
        return true;
      };

      const Harness = () => {
        [form] = Form.useForm();
        const [pdActive, setActive] = useState(false);
        setPdActive = setActive;
        return createElement(
          Form,
          {
            form,
            initialValues: {
              source,
              cluster_id: 1,
              [repoKey]: 'org/first',
              backend: 'vLLM',
              distributed_inference_across_workers: true,
              restart_on_error: true,
              speculative_config: { enabled: false, draft_model: null }
            }
          },
          createElement(
            FormContext.Provider,
            {
              value: {
                action: 'create',
                realAction: 'create',
                recipeEdited,
                setPDEnabled,
                formKey: 'deployment'
              } as any
            },
            createElement(BasicForm, {
              pdActive,
              clusterList: [],
              handleClusterChange: empty,
              onClusterSeed: empty
            })
          ),
          createElement(Form.Item, { name: repoKey }, createElement('input')),
          createElement(
            Form.Item,
            { name: 'backend_parameters' },
            createElement('input')
          )
        );
      };

      const settle = () =>
        act(async () => {
          await new Promise((resolve) => setTimeout(resolve, 650));
        });

      try {
        await act(async () => root.render(createElement(Harness)));
        await settle();
        assert.equal(currentPdActive, true);
        assert.equal(form.getFieldValue('restart_on_error'), false);
        assert.equal(
          form.getFieldValue('distributed_inference_across_workers'),
          false
        );

        // Simulate deploy-modal selecting a second repository (which seeds
        // backend/params/env/runtime but does not reset speculative/distributed/
        // restart_on_error or PD roles).
        await act(async () => {
          form.resetFields(['env']);
          form.setFieldsValue({
            [repoKey]: 'org/second',
            backend: 'SGLang',
            backend_version: null,
            backend_parameters: ['--m2-seed'],
            env: { M2: '1' }
          });
        });
        await settle();

        assert.equal(currentPdActive, false);
        assert.equal(form.getFieldValue('roles'), null);
        assert.equal(form.getFieldValue('disaggregation'), null);
        assert.equal(form.getFieldValue('restart_on_error'), true);
        assert.equal(
          form.getFieldValue('distributed_inference_across_workers'),
          true
        );
        assert.deepEqual(form.getFieldValue('speculative_config'), {
          enabled: false,
          draft_model: null
        });
        // Newly seeded Model 2 values must survive PD exit without being
        // overwritten by Model 1's pre-PD stash.
        assert.equal(form.getFieldValue('backend'), 'SGLang');
        assert.deepEqual(form.getFieldValue('backend_parameters'), [
          '--m2-seed'
        ]);
        assert.deepEqual(form.getFieldValue('env'), { M2: '1' });
      } finally {
        identifyOverride = null;
        renderOverride = null;
        await act(async () => root.unmount());
      }
    });
  }
}

test('switching local_path to a model without an auto-applied recipe clears all settings of the first recipe', async () => {
  const root = createRoot(dom.window.document.getElementById('root')!);
  let form!: FormInstance;
  let setPdActive!: (next: boolean) => void;
  let currentPdActive = false;
  let imageModePicked = false;
  let stashedBeforePD: Record<string, any> | null = null;
  const recipeEdited = { current: false };

  identifyOverride = async ({ local_path }) =>
    local_path === '/models/first'
      ? {
          matches: [
            {
              recipe: { id: 'qwen' },
              matched_by: 'repo_id',
              variants: ['preferred']
            }
          ]
        }
      : { matches: [] };
  renderOverride = async () => ({
    backend: 'vLLM',
    backend_version: '0.8.0',
    backend_parameters: ['--r1'],
    distributed_inference_across_workers: false,
    env: { R1: '1' },
    fields: {
      image_name: 'vllm/vllm-openai:v0.8.0',
      run_command: 'vllm serve',
      restart_on_error: false,
      speculative_config: { enabled: true, draft_model: '/models/draft' },
      disaggregation: { mode: 'vllm-nixl' },
      roles: [{ name: 'prefill' }, { name: 'decode' }]
    },
    categories: ['llm'],
    missing_vendors: []
  });

  const setPDEnabled = async (
    next: boolean,
    isCurrent?: () => boolean,
    install?: () => void
  ) => {
    if (isCurrent && !isCurrent()) return true;
    flushSync(() => {
      install?.();
      if (next) {
        stashedBeforePD = {
          backend_parameters: form.getFieldValue('backend_parameters'),
          speculative_config: form.getFieldValue('speculative_config')
        };
        currentPdActive = true;
        setPdActive(true);
      } else {
        form.setFieldValue('roles', null);
        form.setFieldValue('disaggregation', null);
        currentPdActive = false;
        setPdActive(false);
        if (stashedBeforePD) {
          Object.entries(stashedBeforePD).forEach(([k, v]) =>
            form.setFieldValue(k, v)
          );
          stashedBeforePD = null;
        }
      }
    });
    if (next) {
      form.setFieldValue('backend_parameters', []);
      form.setFieldValue('speculative_config', { enabled: false });
    }
    return true;
  };

  const Harness = () => {
    [form] = Form.useForm();
    const [pdActive, setActive] = useState(false);
    setPdActive = setActive;
    return createElement(
      Form,
      {
        form,
        initialValues: {
          source: 'local_path',
          cluster_id: 1,
          local_path: '/models/first',
          backend: 'SGLang',
          backend_version: null,
          image_name: null,
          run_command: null,
          backend_parameters: ['--original'],
          env: { A: 'original' },
          categories: null,
          distributed_inference_across_workers: true,
          restart_on_error: true,
          speculative_config: { enabled: false, draft_model: null }
        }
      },
      createElement(
        FormContext.Provider,
        {
          value: {
            action: 'create',
            realAction: 'create',
            recipeEdited,
            setPDEnabled,
            setImageModePicked: (val: boolean) => {
              imageModePicked = val;
            },
            formKey: 'deployment'
          } as any
        },
        createElement(BasicForm, {
          pdActive,
          clusterList: [],
          handleClusterChange: empty,
          onClusterSeed: empty
        })
      ),
      createElement(Form.Item, { name: 'local_path' }, createElement('input')),
      createElement(
        Form.Item,
        { name: 'backend_parameters' },
        createElement('input')
      )
    );
  };

  const settle = () =>
    act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 650));
    });

  try {
    await act(async () => root.render(createElement(Harness)));
    await settle();
    assert.equal(currentPdActive, true);
    assert.equal(imageModePicked, true);
    assert.equal(form.getFieldValue('backend'), 'vLLM');
    assert.equal(form.getFieldValue('image_name'), 'vllm/vllm-openai:v0.8.0');
    assert.equal(form.getFieldValue('run_command'), 'vllm serve');
    assert.equal(form.getFieldValue('restart_on_error'), false);
    assert.equal(
      form.getFieldValue('distributed_inference_across_workers'),
      false
    );

    // Changing only local_path (as when typing a new directory) clears all
    // settings applied by the first recipe.
    await act(async () => {
      form.setFieldsValue({ local_path: '/models/no-recipe' });
    });
    await settle();

    assert.equal(currentPdActive, false);
    assert.equal(imageModePicked, false);
    assert.equal(form.getFieldValue('roles'), null);
    assert.equal(form.getFieldValue('disaggregation'), null);
    assert.equal(form.getFieldValue('backend'), 'SGLang');
    assert.equal(form.getFieldValue('backend_version'), null);
    assert.equal(form.getFieldValue('image_name'), null);
    assert.equal(form.getFieldValue('run_command'), null);
    assert.deepEqual(form.getFieldValue('backend_parameters'), ['--original']);
    assert.deepEqual(form.getFieldValue('env'), { A: 'original' });
    assert.equal(form.getFieldValue('categories'), null);
    assert.equal(form.getFieldValue('restart_on_error'), true);
    assert.equal(
      form.getFieldValue('distributed_inference_across_workers'),
      true
    );
    assert.deepEqual(form.getFieldValue('speculative_config'), {
      enabled: false,
      draft_model: null
    });
  } finally {
    identifyOverride = null;
    renderOverride = null;
    await act(async () => root.unmount());
  }
});
