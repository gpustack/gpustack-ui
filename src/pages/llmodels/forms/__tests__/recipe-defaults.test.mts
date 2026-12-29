import type { FormInstance } from 'antd';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, Fragment } from 'react';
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
mock.module(new URL('../../apis/recipes.ts', import.meta.url).href, {
  namedExports: {
    identifyRecipes: async ({ local_path }: { local_path: string }) => ({
      matches: [
        {
          recipe: { id: 'qwen' },
          matched_by: local_path === '/models/copy' ? 'fingerprint' : 'repo_id',
          variants: ['preferred']
        }
      ]
    }),
    queryRecipe: async (id: string) => ({
      id,
      variants: id === 'qwen' ? [mockVariant] : [],
      features: []
    }),
    evaluateRecipe: async () => ({
      variants: [{ name: 'preferred', fit: 'matched' }]
    }),
    renderRecipe: async () => ({
      backend: 'vLLM',
      backend_parameters: ['--recipe'],
      env: { B: 'recipe' },
      fields: {},
      categories: [],
      missing_vendors: []
    })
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
        await act(async () => {
          form.setFieldValue('backend_parameters', []);
          root.render(createElement(Harness, { pdActive: true }));
        });
        await act(async () => resumeBackend!());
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
