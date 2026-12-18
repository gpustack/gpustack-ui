import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { act, createElement as h } from 'react';

const noop = () => {};

const toolOutputSubmissions: any[] = [];
let clearCalls = 0;

mock.module('ahooks', {
  namedExports: {
    useMemoizedFn: (fn: (...args: any[]) => any) => fn
  }
});

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      locale: 'en-US',
      formatMessage: ({ id }: { id: string }) => id
    }),
    useSearchParams: () => [new URLSearchParams('')]
  }
});

mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: ({ children }: any) => children,
    BaseSelect: (props: any) =>
      h(
        'select',
        {
          'aria-label': 'Panel Model',
          disabled: props.disabled,
          value: props.value ?? '',
          onChange: (event: any) => props.onChange?.(event.target.value)
        },
        (props.options || []).map((option: any) =>
          h('option', { key: option.value, value: option.value }, option.label)
        )
      ),
    IconFont: () => null,
    OverlayScroller: ({ children }: any) => children
  }
});

mock.module('antd', {
  namedExports: {
    Button: ({ children, onClick, ...rest }: any) =>
      h('button', { type: 'button', onClick, ...rest }, children),
    Checkbox: () => null,
    Dropdown: ({ menu }: any) =>
      h(
        'div',
        { 'data-testid': 'panel-menu' },
        (menu?.items || []).map((item: any) =>
          h(
            'button',
            {
              key: item.key,
              type: 'button',
              'data-testid': `menu-${item.key}`,
              disabled: item.disabled,
              onClick: item.onClick
            },
            item.label
          )
        )
      ),
    Popover: ({ children }: any) => children,
    Spin: () => null
  }
});

mock.module('simplebar-react/dist/simplebar.min.css', {
  defaultExport: {}
});

mock.module(new URL('../../../style/model-item.less', import.meta.url).href, {
  defaultExport: {}
});

mock.module(new URL('../../../chat/forms/index.tsx', import.meta.url).href, {
  defaultExport: () => null
});

mock.module(new URL('../../reference-params.tsx', import.meta.url).href, {
  defaultExport: () => null
});

mock.module(new URL('../../tools-config/index.tsx', import.meta.url).href, {
  defaultExport: () => null
});

mock.module(new URL('../../view-common-code.tsx', import.meta.url).href, {
  defaultExport: () => null
});

mock.module(new URL('../system-message.tsx', import.meta.url).href, {
  defaultExport: () => null
});

mock.module(new URL('../message-content.tsx', import.meta.url).href, {
  defaultExport: ({ onSubmitToolOutputs }: any) =>
    h(
      'button',
      {
        type: 'button',
        'data-testid': 'submit-tool-output',
        onClick: () =>
          onSubmitToolOutputs([
            { tool_call_id: 'call-1', name: 'tool', content: 'result' }
          ])
      },
      'Submit Tool Output'
    )
});

mock.module(
  new URL('../../../hooks/use-chat-completion.ts', import.meta.url).href,
  {
    defaultExport: () => ({
      submitMessage: noop,
      submitToolOutputs: (payload: any) => {
        toolOutputSubmissions.push(payload);
      },
      handleAddNewMessage: noop,
      handleClear: () => {
        clearCalls += 1;
      },
      setMessageList: noop,
      handleStopConversation: noop,
      tokenResult: null,
      messageList: [],
      pendingToolCalls: null,
      loading: false
    })
  }
);

test('ModelItem panel Clear invalidates pending tool-output refresh and refreshing disables panel model switching', async () => {
  toolOutputSubmissions.length = 0;
  clearCalls = 0;

  const dom = new JSDOM('<!doctype html><div id="root"></div>', {
    url: 'http://localhost/'
  });
  const keys = ['window', 'document', 'navigator', 'IS_REACT_ACT_ENVIRONMENT'];
  const saved = keys.map((key) =>
    Object.getOwnPropertyDescriptor(globalThis, key)
  );
  keys.forEach((key) =>
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value:
        key === 'IS_REACT_ACT_ENVIRONMENT' ? true : (dom.window as any)[key]
    })
  );

  const { createRoot } = await import('react-dom/client');
  const { default: CompareContext } =
    await import('../../../config/compare-context');
  const { default: ModelItem } = await import('../model-item');

  const container = dom.window.document.getElementById('root')!;
  const root = createRoot(container);

  const models = [
    { value: 'model-a', label: 'model-a', meta: { max_model_len: 8192 } },
    { value: 'model-b', label: 'model-b', meta: { max_model_len: 8192 } }
  ];
  const instanceId = Symbol('model-a');
  let resolveRefresh: ((value: any) => void) | null = null;
  let invalidated = 0;

  const renderItem = async (refreshing: boolean) => {
    await act(async () =>
      root.render(
        h(
          CompareContext.Provider,
          {
            value: {
              spans: { span: 12, count: 2 },
              globalParams: {},
              loadingStatus: {},
              modelFullList: models,
              refreshing,
              refreshModels: () =>
                new Promise((resolve) => {
                  resolveRefresh = resolve;
                }),
              invalidatePendingSubmit: () => {
                invalidated += 1;
              },
              handleApplySystemChangeToAll: noop,
              handleDeleteModel: noop,
              setGlobalParams: noop,
              setLoadingStatus: noop,
              setPendingToolsStatus: noop
            }
          },
          h(ModelItem as any, {
            model: 'model-a',
            modelList: [
              { value: 'model-a', label: 'model-a', uid: 1, instanceId },
              {
                value: 'model-b',
                label: 'model-b',
                uid: 2,
                instanceId: Symbol('b')
              },
              {
                value: 'model-c',
                label: 'model-c',
                uid: 3,
                instanceId: Symbol('c')
              }
            ],
            instanceId
          })
        )
      )
    );
  };

  try {
    await renderItem(false);

    const submitToolBtn = container.querySelector<HTMLButtonElement>(
      'button[data-testid="submit-tool-output"]'
    )!;
    const clearMenuBtn = container.querySelector<HTMLButtonElement>(
      'button[data-testid="menu-clear"]'
    )!;

    // Start tool-output submission while metadata refresh is pending.
    await act(async () => {
      submitToolBtn.click();
    });

    // Clearing the panel via its menu must invoke handleClearMessages and cancel the pending submit.
    await act(async () => {
      clearMenuBtn.click();
    });
    assert.equal(clearCalls, 1);

    await act(async () => {
      resolveRefresh?.(models);
    });
    assert.equal(toolOutputSubmissions.length, 0);

    // While Compare is refreshing, panel model selector and clear/delete menu items are disabled.
    await renderItem(true);
    const select = container.querySelector<HTMLSelectElement>(
      'select[aria-label="Panel Model"]'
    )!;
    const clearMenuBtnWhileRefreshing =
      container.querySelector<HTMLButtonElement>(
        'button[data-testid="menu-clear"]'
      )!;
    const deleteMenuBtn = container.querySelector<HTMLButtonElement>(
      'button[data-testid="menu-delete"]'
    )!;
    assert.equal(select.disabled, true);
    assert.equal(clearMenuBtnWhileRefreshing.disabled, true);
    assert.equal(deleteMenuBtn.disabled, true);
    assert.equal(invalidated, 0);
  } finally {
    await act(async () => root.unmount());
    keys.forEach((key, index) => {
      const descriptor = saved[index];
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as any)[key];
    });
    dom.window.close();
  }
});
