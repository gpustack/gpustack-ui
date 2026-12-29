import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { act, createElement as h } from 'react';

const noop = () => {};

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      locale: 'en-US',
      formatMessage: ({ id }: { id: string }) => id
    })
  }
});

mock.module('react-hotkeys-hook', {
  namedExports: {
    useHotkeys: noop
  }
});

mock.module('@gpustack/core-ui', {
  namedExports: {
    IconFont: () => null,
    SimpleAudio: () => null,
    UploadAudio: () => null
  }
});

mock.module('styled-components', {
  defaultExport: Object.assign(() => () => null, {
    div: Object.assign(
      () =>
        ({ children }: any) =>
          h('div', null, children),
      {
        attrs:
          () =>
          () =>
          ({ children }: any) =>
            h('div', null, children)
      }
    )
  })
});

mock.module(new URL('../../hooks/use-add-image.tsx', import.meta.url).href, {
  defaultExport: () => ({
    ImageURLInput: null,
    UploadImageButton: null
  })
});

mock.module(new URL('../thumb-img.tsx', import.meta.url).href, {
  defaultExport: () => null
});

mock.module(new URL('../../style/message-input.less', import.meta.url).href, {
  defaultExport: {}
});

test('MessageInput preserves the draft when handleSubmit returns false or while loading, and clears it when accepted', async () => {
  const dom = new JSDOM('<!doctype html><div id="root"></div>', {
    url: 'http://localhost/'
  });
  const globals = [
    'window',
    'document',
    'navigator',
    'ResizeObserver',
    'IS_REACT_ACT_ENVIRONMENT',
    ...Object.getOwnPropertyNames(dom.window).filter(
      (key) => !(key in globalThis)
    )
  ];
  const saved = globals.map((key) =>
    Object.getOwnPropertyDescriptor(globalThis, key)
  );
  class ResizeObserverStub {
    observe = noop;
    unobserve = noop;
    disconnect = noop;
  }
  globals.forEach((key) =>
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value:
        key === 'IS_REACT_ACT_ENVIRONMENT'
          ? true
          : key === 'ResizeObserver'
            ? ResizeObserverStub
            : (dom.window as any)[key]
    })
  );
  dom.window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: noop,
    removeListener: noop,
    addEventListener: noop,
    removeEventListener: noop,
    dispatchEvent: () => false
  });

  const { createRoot } = await import('react-dom/client');
  const { default: MessageInput } = await import('../message-input');
  const container = dom.window.document.getElementById('root')!;
  const root = createRoot(container);

  const submitted: string[] = [];
  const added: string[] = [];
  const layoutUpdates: Array<{ span: number; count: number }> = [];
  let acceptNext = false;

  const handleSubmit = (msg: { content: string }) => {
    if (!acceptNext) {
      return false;
    }
    submitted.push(msg.content);
    return true;
  };

  try {
    await act(async () =>
      root.render(
        h(MessageInput, {
          loading: false,
          disabled: false,
          handleSubmit,
          addMessage: (msg: { content: string }) => added.push(msg.content),
          updateLayout: (value: { span: number; count: number }) =>
            layoutUpdates.push(value),
          handleAbortFetch: noop,
          clearAll: noop
        })
      )
    );

    const textarea = container.querySelector<HTMLTextAreaElement>('textarea')!;
    const setDraft = async (value: string) => {
      await act(async () => {
        Object.getOwnPropertyDescriptor(
          dom.window.HTMLTextAreaElement.prototype,
          'value'
        )?.set?.call(textarea, value);
        textarea.dispatchEvent(
          new dom.window.Event('input', { bubbles: true })
        );
      });
    };

    await setDraft('second draft');
    assert.equal(textarea.value, 'second draft');

    // Rejected submission (returning false) must keep the draft intact.
    const submitBtn = container.querySelector<HTMLButtonElement>(
      'button.ant-btn-primary'
    )!;
    await act(async () => {
      submitBtn.click();
    });
    assert.equal(submitted.length, 0);
    assert.equal(textarea.value, 'second draft');

    // While loading (e.g. awaiting metadata refresh), Enter, Add, and layout buttons must be disabled.
    acceptNext = true;
    await act(async () =>
      root.render(
        h(MessageInput, {
          loading: true,
          disabled: false,
          handleSubmit,
          addMessage: (msg: { content: string }) => added.push(msg.content),
          updateLayout: (value: { span: number; count: number }) =>
            layoutUpdates.push(value),
          handleAbortFetch: noop,
          clearAll: noop
        })
      )
    );
    await act(async () => {
      textarea.dispatchEvent(
        new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
      );
    });
    const buttonsWhileLoading = Array.from(
      container.querySelectorAll<HTMLButtonElement>('button')
    );
    const addBtnWhileLoading = buttonsWhileLoading.find(
      (btn) => btn.textContent?.trim() === 'common.button.add'
    )!;
    assert.equal(addBtnWhileLoading.disabled, true);
    await act(async () => {
      addBtnWhileLoading.click();
    });
    // All layout buttons in the toolbar must also be disabled while loading.
    const layoutButtonsWhileLoading = buttonsWhileLoading.filter(
      (btn) => btn !== addBtnWhileLoading && !btn.className.includes('primary')
    );
    for (const btn of layoutButtonsWhileLoading) {
      await act(async () => {
        btn.click();
      });
    }
    assert.equal(submitted.length, 0);
    assert.equal(added.length, 0);
    assert.equal(layoutUpdates.length, 0);
    assert.equal(textarea.value, 'second draft');

    // Once loading clears and handleSubmit accepts, submission succeeds and clears the draft.
    await act(async () =>
      root.render(
        h(MessageInput, {
          loading: false,
          disabled: false,
          handleSubmit,
          addMessage: (msg: { content: string }) => added.push(msg.content),
          updateLayout: (value: { span: number; count: number }) =>
            layoutUpdates.push(value),
          handleAbortFetch: noop,
          clearAll: noop
        })
      )
    );
    const activeSubmitBtn = container.querySelector<HTMLButtonElement>(
      'button.ant-btn-primary'
    )!;
    await act(async () => {
      activeSubmitBtn.click();
    });
    assert.deepEqual(submitted, ['second draft']);
    assert.equal(textarea.value, '');
  } finally {
    await act(async () => root.unmount());
    globals.forEach((key, index) => {
      const descriptor = saved[index];
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as any)[key];
    });
    dom.window.close();
  }
});
