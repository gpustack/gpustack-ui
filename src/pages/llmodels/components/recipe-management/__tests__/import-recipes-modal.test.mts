import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { act, createElement, useRef } from 'react';
import { createRoot } from 'react-dom/client';

let editor: any;
let modal: any;
const success = mock.fn();
const onImported = mock.fn();
const pending: any[] = [];
const importCustomRecipes = () =>
  new Promise((resolve, reject) => pending.push({ resolve, reject }));
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module('file-saver', { namedExports: { saveAs: () => {} } });
mock.module(
  new URL('../../../../../hooks/use-user-settings.ts', import.meta.url).href,
  { defaultExport: () => ({}) }
);
mock.module(new URL('../../../apis/recipes.ts', import.meta.url).href, {
  namedExports: { importCustomRecipes }
});
mock.module('antd', {
  namedExports: {
    message: { success },
    Modal: (props: any) => {
      modal = props;
      return props.children;
    },
    Typography: { Paragraph: () => null }
  }
});
mock.module('@gpustack/core-ui/yaml-editor', {
  namedExports: {
    YamlEditor: (props: any) => {
      editor = props;
      return null;
    }
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    useSubmitLock: () => {
      const lock = useRef(false);
      return {
        guard: (fn: any) => {
          if (!lock.current) {
            lock.current = true;
            fn();
          }
        },
        run: (fn: any) =>
          fn().finally(() => {
            lock.current = false;
          })
      };
    }
  }
});
const { default: ImportRecipesModal } =
  await import('../import-recipes-modal.tsx');

test('imports show server details, suppress double submits and isolate reopened editors', async () => {
  const dom = new JSDOM('<div id="root"></div>');
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true
  });
  const root = createRoot(document.getElementById('root')!);
  const render = async (open: boolean) =>
    act(async () =>
      root.render(
        createElement(ImportRecipesModal, {
          open,
          onImported,
          onCancel: () => {}
        })
      )
    );
  try {
    await render(true);
    await act(async () => editor.onChange('one'));
    await act(async () => {
      modal.onOk();
      modal.onOk();
    });
    assert.equal(pending.length, 1);
    await render(false);
    await render(true);
    assert.equal(editor.value, '');
    await act(async () => editor.onChange('two'));
    for (const data of [
      { detail: 'bad input' },
      { error: { message: 'bad input' } }
    ]) {
      await act(async () => modal.onOk());
      await act(async () => pending.pop().reject({ response: { data } }));
      assert.equal(editor.validateMessage, 'bad input');
    }
    await act(async () => pending[0].resolve({ variants: 1 }));
    assert.equal(success.mock.callCount(), 0);
    assert.equal(onImported.mock.callCount(), 0);
    assert.equal(editor.value, 'two');
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
  }
});
