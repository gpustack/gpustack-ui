import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

let select: any;
let modal: any;
let modalProps: any;
let browseDetail: any;
const evaluateRecipe = mock.fn();
const renderRecipe = mock.fn();
let spinning = false;
const empty = () => null;
const children = (props: any) => props.children;
const error = mock.fn();
mock.module('@ant-design/icons', {
  namedExports: {
    DownOutlined: empty,
    ExportOutlined: empty,
    InfoCircleOutlined: empty,
    RightOutlined: empty,
    WarningOutlined: empty
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    ModalFooter: empty,
    ScrollerModal: (props: any) => {
      modal = props;
      modalProps = props;
      const footer =
        typeof props.footer === 'function'
          ? props.footer(null, {
              CancelBtn: () => createElement('button', null, props.cancelText),
              OkBtn: () =>
                createElement(
                  'button',
                  { disabled: props.okButtonProps.disabled },
                  props.okText
                )
            })
          : props.footer;
      return createElement('div', null, props.children, footer);
    }
  }
});
mock.module('antd', {
  namedExports: {
    Alert: empty,
    Checkbox: empty,
    Flex: children,
    Tag: empty,
    Tooltip: ({ title, children }: any) =>
      createElement('span', { title }, children),
    Typography: { Text: children, Paragraph: children },
    Modal: (props: any) => {
      modal = props;
      const footer = props.footer?.(null, {
        CancelBtn: () => createElement('button', null, props.cancelText),
        OkBtn: () =>
          createElement(
            'button',
            { disabled: props.okButtonProps.disabled },
            props.okText
          )
      });
      return createElement('div', null, props.children, footer);
    },
    Empty: () => 'empty',
    Select: (props: any) => {
      select = props;
      return null;
    },
    Spin: (props: any) => {
      spinning = props.spinning;
      return props.children;
    },
    message: { error }
  }
});
mock.module('antd-style', {
  namedExports: { createStyles: () => () => ({ styles: {}, cx: () => '' }) }
});
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module(new URL('../../../config/index.ts', import.meta.url).href, {
  namedExports: {
    RoleLabelMap: {},
    RoleOrder: ['encoder', 'prefill', 'decode', 'router', 'kv-conductor']
  }
});
mock.module(new URL('../fit-badge.tsx', import.meta.url).href, {
  namedExports: { RecipeFitBadge: empty, RecipeVerificationTag: empty }
});
let finishDetail: (value: any) => void;
let finishSearch: (value: any) => void;
const queryRecipe = mock.fn(async (id: string, options: any) => {
  if (browseDetail) return browseDetail;
  if (id === 'any-model') throw { response: { status: 404 } };
  return new Promise((resolve) => {
    finishDetail = resolve;
  });
});
const queryRecipeList = mock.fn(async (args: any) =>
  args.search === 'old'
    ? new Promise((resolve) => {
        finishSearch = resolve;
      })
    : { items: [{ id: 'new', title: 'New' }] }
);
mock.module(new URL('../../../apis/recipes.ts', import.meta.url).href, {
  namedExports: {
    queryRecipe,
    queryRecipeList,
    evaluateRecipe,
    renderRecipe
  }
});
const { default: RecipePicker } = await import('../recipe-picker.tsx');

test('picker isolates searches and loading across clusters and shows an absent generic recipe', async () => {
  const dom = new JSDOM('<div id="root"></div>');
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true
  });
  const root = createRoot(document.getElementById('root')!);
  const render = async (open: boolean, clusterId: number) =>
    act(async () =>
      root.render(
        createElement(RecipePicker, {
          open,
          clusterId,
          onApply: empty,
          onCancel: empty
        })
      )
    );
  try {
    await render(true, 1);
    assert.equal(modalProps.centered, true);
    assert.equal(modalProps.maxContentHeight, 'calc(100vh - 200px)');
    await act(async () => {
      select.onChange('pending');
      select.onSearch('cancelled');
    });
    assert.equal(spinning, true);
    await render(false, 1);
    await render(true, 2);
    assert.equal(spinning, false);
    await act(async () => finishDetail({ title: 'stale' }));
    assert.equal(select.value, undefined);
    await act(async () => select.onChange('any-model'));
    assert.equal(
      queryRecipe.mock.calls.at(-1)?.arguments[1].skipErrorHandler,
      true
    );
    assert.equal(error.mock.callCount(), 0);
    assert.match(document.body.textContent || '', /empty/);
    for (const text of ['old', 'new']) {
      await act(async () => {
        select.onSearch(text);
        await wait(340);
      });
    }
    await act(async () =>
      finishSearch({ items: [{ id: 'old', title: 'Old' }] })
    );
    assert.deepEqual(
      queryRecipeList.mock.calls.map((c) => c.arguments[0]),
      [
        { search: 'old', cluster_id: 2 },
        { search: 'new', cluster_id: 2 }
      ]
    );
    assert.deepEqual(
      select.options.map((o: any) => o.value),
      ['new', 'any-model']
    );
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
  }
});

for (const generic of [false, true]) {
  test(`browse ${generic ? 'any model' : 'a model'} without evaluating a cluster`, async () => {
    const dom = new JSDOM('<div id="root"></div>');
    Object.assign(globalThis, {
      window: dom.window,
      document: dom.window.document,
      IS_REACT_ACT_ENVIRONMENT: true
    });
    const root = createRoot(document.getElementById('root')!);
    const recipeId = generic ? 'any-model' : 'model';
    const onDeploy = mock.fn();
    const variant = {
      backend: 'vLLM',
      repo_id: generic ? '' : 'org/model',
      origin: { source: 'custom' },
      backend_version: '>=0.18.1',
      features: [],
      default_features: [],
      default_modes: {},
      env: { OMP_NUM_THREADS: '8' }
    };
    browseDetail = {
      title: 'Model',
      features: [],
      notes: [],
      variants: [
        { ...variant, name: 'first', backend_parameters: ['--first'] },
        {
          ...variant,
          name: 'selected',
          ...(!generic && {
            disaggregation: {
              mode: 'vllm-ascend-mooncake',
              features: ['kv_event_routing', 'hybrid_fallback'],
              roles: ['kv-conductor', 'router', 'decode', 'prefill'].map(
                (name) => ({
                  name,
                  backend_parameters: ['--' + name],
                  env: {},
                  ...(name === 'router' && { backend: 'MindIE-Motor' })
                })
              )
            }
          }),
          backend_parameters: ['--max-model-len=8192']
        }
      ]
    };
    try {
      await act(async () =>
        root.render(
          createElement(RecipePicker, {
            open: true,
            recipeId,
            onCancel: empty,
            browse: { variant: 'selected', onDeploy }
          })
        )
      );
      const active = document.querySelector<HTMLButtonElement>(
        'button[aria-pressed="true"]'
      )!;
      assert.equal(active.textContent, 'vLLM');
      await act(async () => active.click());
      const preview = document.querySelector('pre')!.textContent!;
      assert.match(preview, /--max-model-len=8192/);
      assert.match(preview, /OMP_NUM_THREADS=8/);
      if (!generic) {
        assert.match(
          preview,
          /--prefill[\s\S]*--decode[\s\S]*MindIE-Motor[\s\S]*--router[\s\S]*--kv-conductor/
        );
        assert.match(
          preview,
          /models\.form\.pd\.preview\.kvEvents · models\.form\.pd\.preview\.hybridFallback/
        );
        assert.doesNotMatch(preview, /hybrid_fallback/);
      }
      assert.match(document.body.textContent!, /vLLM >=0.18.1/);
      assert.equal(modal.cancelText, 'common.button.close');
      assert.equal(modal.okText, 'common.button.deploy');
      assert.equal(modal.okButtonProps.disabled, generic);
      await act(async () => modal.onOk());
      if (generic) {
        const deploy = document.querySelector<HTMLButtonElement>(
          '[title="models.recipe.manage.anyModelDeployTips"] button'
        );
        assert.equal(deploy?.textContent, 'common.button.deploy');
        assert.equal(deploy?.disabled, true);
        assert.match(document.body.textContent!, /common.button.close/);
        assert.doesNotMatch(
          document.body.textContent!,
          /models.recipe.checkpoint/
        );
        assert.equal(onDeploy.mock.callCount(), 0);
      } else {
        assert.notEqual(typeof modal.footer, 'function');
        assert.deepEqual(onDeploy.mock.calls[0].arguments[0], {
          recipeId,
          backend: 'vLLM',
          variant: 'selected',
          choices: {},
          advanced: [],
          generic: false
        });
      }
      assert.equal(evaluateRecipe.mock.callCount(), 0);
      assert.equal(renderRecipe.mock.callCount(), 0);
    } finally {
      browseDetail = undefined;
      await act(async () => root.unmount());
      dom.window.close();
    }
  });
}

for (const offline of [true, false]) {
  test(`browsing reports a ${offline ? 'network' : 'server'} failure only once`, async () => {
    const dom = new JSDOM('<div id="root"></div>');
    Object.assign(globalThis, {
      window: dom.window,
      document: dom.window.document,
      IS_REACT_ACT_ENVIRONMENT: true
    });
    const root = createRoot(document.getElementById('root')!);
    const onCancel = mock.fn();
    error.mock.resetCalls();
    queryRecipe.mock.mockImplementationOnce(async () => {
      throw offline ? new Error('offline') : { response: { status: 503 } };
    });
    try {
      await act(async () =>
        root.render(
          createElement(RecipePicker, {
            open: true,
            recipeId: 'model',
            onCancel,
            browse: { variant: 'selected', onDeploy: empty }
          })
        )
      );
      assert.equal(onCancel.mock.callCount(), 1);
      assert.equal(error.mock.callCount(), offline ? 1 : 0);
      if (offline)
        assert.equal(
          error.mock.calls[0].arguments[0],
          'models.recipe.manage.loadFailed'
        );
    } finally {
      await act(async () => root.unmount());
      dom.window.close();
    }
  });
}
