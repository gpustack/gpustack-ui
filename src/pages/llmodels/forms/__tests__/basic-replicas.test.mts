import type { FormInstance } from 'antd';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, Fragment } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

const empty = () => null;
const InputField = ({ value }: any) =>
  createElement('span', null, String(value ?? ''));
mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: ({ children }: any) => createElement(Fragment, null, children),
    Input: {
      Input: InputField,
      Number: InputField,
      TextArea: InputField
    },
    Select: ({ value, disabled, label }: any) =>
      createElement('input', {
        'aria-label': label,
        value: String(value ?? ''),
        disabled: Boolean(disabled),
        readOnly: true
      }),
    useAppUtils: () => ({ getRuleMessage: (_: string, id: string) => id })
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
mock.module(new URL('../../../../config/index.ts', import.meta.url).href, {
  namedExports: {
    PageAction: { CREATE: 'create', EDIT: 'edit' },
    modelNameReg: /.+/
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
    sourceOptions: []
  }
});
mock.module(
  new URL('../../style/cluster-option.module.less', import.meta.url).href,
  { defaultExport: {} }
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
mock.module(
  new URL('../../components/recipe/recipe-entry.tsx', import.meta.url).href,
  { defaultExport: empty }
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
const { GPUStackPluginManager } =
  await import('../../../../plugins/manager.ts');

for (const ordinaryReplicas of [9, 0]) {
  test(`the real BasicForm preserves replicas ${ordinaryReplicas} across its PD field swap`, async () => {
    const root = createRoot(dom.window.document.getElementById('root')!);
    let form!: FormInstance;
    const Harness = ({ pdActive }: { pdActive: boolean }) => {
      [form] = Form.useForm();
      return createElement(
        Form,
        {
          form,
          preserve: false,
          initialValues: {
            replicas: 7,
            name: 'model',
            source: 'local_path',
            cluster_id: 1,
            unrelated: 'initial'
          }
        },
        createElement(
          FormContext.Provider,
          { value: { action: 'edit', formKey: 'catalog' } as any },
          createElement(BasicForm, {
            pdActive,
            clusterList: [],
            handleClusterChange: empty,
            onClusterSeed: empty
          })
        ),
        !pdActive &&
          createElement(
            Form.Item,
            { name: 'unrelated', hidden: true },
            createElement(InputField)
          )
      );
    };
    try {
      await act(async () =>
        root.render(createElement(Harness, { pdActive: false }))
      );
      await act(async () => {
        form.setFieldValue('replicas', ordinaryReplicas);
        form.setFieldValue('unrelated', 'edited');
      });
      // Match the PD action: the owner writes the count before flushSync
      // commits BasicForm's visible/hidden replica-field registrations.
      await act(async () => {
        flushSync(() => {
          form.setFieldValue('replicas', 1);
          root.render(createElement(Harness, { pdActive: true }));
        });
      });
      assert.equal(form.getFieldValue('replicas'), 1);
      assert.equal(form.getFieldValue('unrelated'), 'initial');

      await act(async () => {
        flushSync(() => {
          form.setFieldValue('replicas', ordinaryReplicas);
          root.render(createElement(Harness, { pdActive: false }));
        });
      });
      assert.equal(form.getFieldValue('replicas'), ordinaryReplicas);
      await act(async () => {
        assert.equal(
          (await form.validateFields(['replicas'])).replicas,
          ordinaryReplicas
        );
      });
    } finally {
      await act(async () => root.unmount());
    }
  });
}

test('cluster_id is disabled only when editing a running PD deployment', async () => {
  const root = createRoot(dom.window.document.getElementById('root')!);
  const check = async (
    action: string,
    pdActive: boolean,
    deploymentReplicas: number,
    expectedDisabled: boolean
  ) => {
    await act(async () =>
      root.render(
        createElement(
          Form,
          { initialValues: { cluster_id: 1, name: 'm', source: 'local_path' } },
          createElement(
            FormContext.Provider,
            { value: { action, formKey: 'deployment' } as any },
            createElement(BasicForm, {
              pdActive,
              deploymentReplicas,
              clusterList: [],
              handleClusterChange: empty,
              onClusterSeed: empty
            })
          )
        )
      )
    );
    const cluster = dom.window.document.querySelector<HTMLInputElement>(
      'input[aria-label="clusters.title"]'
    )!;
    assert.equal(cluster.disabled, expectedDisabled);
  };
  try {
    await check('edit', true, 1, true);
    await check('edit', true, 0, false);
    await check('edit', false, 1, false);
    await check('create', true, 1, false);
  } finally {
    await act(async () => root.unmount());
  }
});

test('PD keeps replicas registered when the plugin replaces the replica field', async () => {
  const root = createRoot(dom.window.document.getElementById('root')!);
  let form!: FormInstance;
  GPUStackPluginManager.register('enterprise', {
    components: { DeploymentReplicaSection: empty }
  } as any);
  const Harness = () => {
    [form] = Form.useForm();
    return createElement(
      Form,
      { form, preserve: false, initialValues: { replicas: 1 } },
      createElement(
        FormContext.Provider,
        { value: { action: 'edit', formKey: 'catalog' } as any },
        createElement(BasicForm, {
          pdActive: true,
          clusterList: [],
          handleClusterChange: empty,
          onClusterSeed: empty
        })
      )
    );
  };
  try {
    await act(async () => root.render(createElement(Harness)));
    assert.equal(form.getFieldsValue().replicas, 1);
    await act(async () => form.setFieldValue('replicas', 0));
    assert.equal(form.getFieldsValue().replicas, 0);
  } finally {
    await act(async () => root.unmount());
    GPUStackPluginManager.getAll().delete('enterprise');
  }
});
