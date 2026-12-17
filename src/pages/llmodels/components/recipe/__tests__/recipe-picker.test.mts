import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

let select: any;
let spinning = false;
const empty = () => null;
const children = (props: any) => props.children;
const error = mock.fn();
mock.module('antd', {
  namedExports: {
    Alert: empty,
    Checkbox: empty,
    Flex: children,
    Tag: empty,
    Tooltip: children,
    Typography: {},
    Modal: children,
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
  namedExports: { RoleLabelMap: {} }
});
mock.module(new URL('../fit-badge.tsx', import.meta.url).href, {
  namedExports: { RecipeFitBadge: empty, RecipeVerificationTag: empty }
});
let finishDetail: (value: any) => void;
let finishSearch: (value: any) => void;
const queryRecipe = mock.fn(async (id: string, options: any) => {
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
    evaluateRecipe: empty,
    renderRecipe: empty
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
