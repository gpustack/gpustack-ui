import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { act, forwardRef, createElement as h, useContext, useRef } from 'react';

const noop = () => {};
const childrenOnly = ({ children }: any) => children;

let currentModelsResponse: () => Promise<{ data: any[] }> = async () => ({
  data: []
});
let modelQueryCount = 0;
const submittedPayloads: any[] = [];
const compareSubmitCalls: {
  instanceId: symbol;
  message: any;
  latestModels: any;
}[] = [];
let compareMountedCount = 0;
let lastSubmitReturnValue: any = undefined;
let latestCompareContext: any = null;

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
    useSearchParams: () => [new URLSearchParams('')],
    request: async (url: string) => {
      if (url.endsWith('/models')) {
        modelQueryCount += 1;
        return currentModelsResponse();
      }
      return {};
    }
  }
});

mock.module('react-hotkeys-hook', {
  namedExports: {
    useHotkeys: noop
  }
});

mock.module('@gpustack/core-ui', {
  namedExports: {
    useWindowResize: () => ({ size: { width: 1440, height: 900 } }),
    useOverlayScroller: () => ({
      initialize: noop,
      updateScrollerPosition: noop
    }),
    Select: forwardRef((props: any, ref) =>
      h(
        'select',
        {
          ref,
          'aria-label': 'Model',
          disabled: props.disabled,
          value: props.value ?? '',
          onChange: (event: any) => props.onChange?.(event.target.value)
        },
        (props.options || []).map((option: any) =>
          h('option', { key: option.value, value: option.value }, option.label)
        )
      )
    ),
    FieldComponent: (props: any) =>
      h('input', {
        'aria-label':
          typeof props.label === 'string' ? props.label : props.label?.text,
        'data-max': props.max ?? '',
        value: props.value ?? '',
        onChange: (event: any) =>
          props.onChange?.(
            props.type === 'Slider'
              ? Number(event.target.value) || 0
              : Number(event.target.value)
          )
      })
  }
});

mock.module('../../../_components/page-box', {
  namedExports: {
    HeaderLeft: childrenOnly,
    HeaderRight: childrenOnly,
    usePageContentStyle: noop
  }
});

mock.module(
  new URL('../../hooks/use-assistant-context.ts', import.meta.url).href,
  {
    defaultExport: noop
  }
);

mock.module(
  new URL('../../hooks/use-chat-completion.ts', import.meta.url).href,
  {
    defaultExport: () => ({
      submitMessage: (payload: any) => {
        submittedPayloads.push(payload);
      },
      submitToolOutputs: (payload: any) => {
        submittedPayloads.push(payload);
      },
      handleStopConversation: noop,
      handleAddNewMessage: noop,
      handleClear: noop,
      setMessageList: noop,
      tokenResult: null,
      messageList: [],
      pendingToolCalls: null,
      loading: false
    })
  }
);

mock.module(
  new URL('../../components/message-input.tsx', import.meta.url).href,
  {
    defaultExport: (props: any) =>
      h(
        'div',
        null,
        h(
          'button',
          {
            type: 'button',
            'data-testid': 'send-btn',
            'data-loading': String(Boolean(props.loading)),
            'data-add-disabled': String(Boolean(props.addDisabled)),
            disabled: props.disabled,
            onClick: () => {
              lastSubmitReturnValue = props.handleSubmit?.({
                role: 'user',
                content: 'hello'
              });
            }
          },
          'Send'
        ),
        props.updateLayout
          ? h(
              'button',
              {
                type: 'button',
                'data-testid': 'layout-3-btn',
                onClick: () => props.updateLayout({ span: 8, count: 3 })
              },
              '3 cols'
            )
          : null
      )
  }
);

mock.module(
  new URL('../../components/multiple-chat/message-content.tsx', import.meta.url)
    .href,
  {
    defaultExport: () => null
  }
);

mock.module(
  new URL('../../components/multiple-chat/system-message.tsx', import.meta.url)
    .href,
  {
    defaultExport: () => null
  }
);

mock.module(
  new URL('../../components/reference-params.tsx', import.meta.url).href,
  {
    defaultExport: () => null
  }
);

mock.module(
  new URL('../../components/right-container.tsx', import.meta.url).href,
  {
    defaultExport: childrenOnly
  }
);

mock.module(
  new URL('../../components/tools-config/index.tsx', import.meta.url).href,
  {
    defaultExport: () => null
  }
);

mock.module(
  new URL('../../components/view-common-code.tsx', import.meta.url).href,
  {
    defaultExport: () => null
  }
);

mock.module(
  new URL('../../components/view-code-buttons.tsx', import.meta.url).href,
  {
    defaultExport: () => null
  }
);

mock.module(
  new URL('../../components/empty-models.tsx', import.meta.url).href,
  {
    defaultExport: () => h('div', { 'data-testid': 'empty-models' })
  }
);

const { default: CompareContext } =
  await import('../../config/compare-context');

mock.module(
  new URL('../../components/multiple-chat/active-models.tsx', import.meta.url)
    .href,
  {
    defaultExport: ({ modelSelections, setModelRefs }: any) => {
      latestCompareContext = useContext(CompareContext);
      const mountedIdsRef = useRef<Set<symbol>>(new Set());
      return h(
        'div',
        { 'data-testid': 'active-models' },
        modelSelections.map((item: any) => {
          if (!mountedIdsRef.current.has(item.instanceId)) {
            mountedIdsRef.current.add(item.instanceId);
            compareMountedCount += 1;
          }
          setModelRefs(item.instanceId, {
            submit: (message: any, latestModels: any) => {
              compareSubmitCalls.push({
                instanceId: item.instanceId,
                message,
                latestModels
              });
            },
            abortFetch: noop,
            addNewMessage: noop,
            clear: noop,
            setSystemMessage: noop
          });
          return h('div', { key: `${item.value}-${item.uid}` }, item.value);
        })
      );
    }
  }
);

for (const stylesheet of [
  'play-ground.less',
  'ground-llm.less',
  'system-message-wrap.less',
  'multiple-chat.less'
]) {
  mock.module(new URL(`../../style/${stylesheet}`, import.meta.url).href, {
    defaultExport: {}
  });
}

async function withDom(
  run: (ctx: { dom: JSDOM; container: HTMLElement }) => Promise<void>
) {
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

  try {
    await run({ dom, container: dom.window.document.getElementById('root')! });
  } finally {
    globals.forEach((key, index) => {
      const descriptor = saved[index];
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as any)[key];
    });
    dom.window.close();
  }
}

async function editInput(dom: JSDOM, input: HTMLInputElement, value: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(
      dom.window.HTMLInputElement.prototype,
      'value'
    )?.set?.call(input, value);
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  });
}

test('tab focus refreshes metadata once and updates the Max Tokens bound without setting a value', async () => {
  modelQueryCount = 0;
  submittedPayloads.length = 0;
  let routeContextLen = 262144;
  let resolveSecondFetch: ((value: { data: any[] }) => void) | null = null;

  currentModelsResponse = () => {
    if (modelQueryCount === 1) {
      return Promise.resolve({
        data: [
          {
            id: 'qa7213-manual',
            meta: { max_model_len: routeContextLen }
          }
        ]
      });
    }
    return new Promise((resolve) => {
      resolveSecondFetch = resolve;
    });
  };

  await withDom(async ({ dom, container }) => {
    const { createRoot } = await import('react-dom/client');
    const { default: Playground } = await import('../index');
    const root = createRoot(container);

    try {
      await act(async () => root.render(h(Playground)));

      const maxTokensInput = container.querySelector<HTMLInputElement>(
        'input[aria-label="Max Tokens"]'
      )!;
      assert.equal(modelQueryCount, 1);
      assert.equal(maxTokensInput.value, '');
      assert.equal(maxTokensInput.dataset.max, '262144');

      // Simulate switching back to the Playground tab (visibilitychange + focus).
      routeContextLen = 8192;
      Object.defineProperty(dom.window.document, 'visibilityState', {
        configurable: true,
        value: 'visible'
      });

      await act(async () => {
        dom.window.document.dispatchEvent(
          new dom.window.Event('visibilitychange')
        );
        dom.window.dispatchEvent(new dom.window.Event('focus'));
      });

      // Simultaneous visibilitychange + focus share one in-flight request.
      assert.equal(modelQueryCount, 2);

      await act(async () => {
        resolveSecondFetch?.({
          data: [
            {
              id: 'qa7213-manual',
              meta: { max_model_len: routeContextLen }
            }
          ]
        });
      });

      assert.equal(maxTokensInput.value, '');
      assert.equal(maxTokensInput.dataset.max, '8192');
    } finally {
      await act(async () => root.unmount());
    }
  });
});

test('sending a chat message refreshes stale route metadata before submitting and falls back on refresh failure', async () => {
  modelQueryCount = 0;
  submittedPayloads.length = 0;
  let routeContextLen = 262144;
  let rejectPendingFetch: ((err: Error) => void) | null = null;
  let deferNextFetch = false;

  currentModelsResponse = () => {
    if (deferNextFetch) {
      return new Promise((_, reject) => {
        rejectPendingFetch = reject;
      });
    }
    return Promise.resolve({
      data: [
        {
          id: 'qa7213-manual',
          meta: { max_model_len: routeContextLen }
        }
      ]
    });
  };

  await withDom(async ({ dom, container }) => {
    const { createRoot } = await import('react-dom/client');
    const { default: Playground } = await import('../index');
    const root = createRoot(container);

    try {
      await act(async () => root.render(h(Playground)));

      const maxTokensInput = container.querySelector<HTMLInputElement>(
        'input[aria-label="Max Tokens"]'
      )!;
      assert.equal(maxTokensInput.value, '');
      await editInput(dom, maxTokensInput, '1024');

      // Route switches via REST API without leaving or focusing the browser tab.
      routeContextLen = 8192;

      const sendButton = container.querySelector<HTMLButtonElement>(
        'button[data-testid="send-btn"]'
      )!;
      await act(async () => {
        sendButton.click();
      });

      assert.equal(submittedPayloads.length, 1);
      assert.equal(submittedPayloads[0].parameters.model, 'qa7213-manual');
      assert.equal(submittedPayloads[0].parameters.max_tokens, 1024);
      assert.equal(maxTokensInput.value, '1024');
      assert.equal(maxTokensInput.dataset.max, '8192');

      // If a later refresh fails after a parameter edit during the in-flight request,
      // submission falls back to the latest ref-backed parameters instead of stale state.
      deferNextFetch = true;
      const originalConsoleError = console.error;
      console.error = noop;
      try {
        await act(async () => {
          sendButton.click();
        });

        const tempInput = container.querySelector<HTMLInputElement>(
          'input[aria-label="Temperature"]'
        )!;
        await editInput(dom, tempInput, '0.3');

        await act(async () => {
          rejectPendingFetch?.(new Error('network error'));
        });
      } finally {
        console.error = originalConsoleError;
      }

      assert.equal(submittedPayloads.length, 2);
      assert.equal(submittedPayloads[1].parameters.max_tokens, 1024);
      assert.equal(submittedPayloads[1].parameters.temperature, 0.3);
    } finally {
      await act(async () => root.unmount());
    }
  });
});

test('MultiCompare preserves mounted panels across modelList refreshes and refreshes once before submit', async () => {
  compareSubmitCalls.length = 0;
  compareMountedCount = 0;

  const initialModels = [
    { value: 'route-a', label: 'route-a', meta: { max_model_len: 262144 } },
    { value: 'route-b', label: 'route-b', meta: { max_model_len: 32768 } }
  ];
  const updatedModels = [
    { value: 'route-a', label: 'route-a', meta: { max_model_len: 8192 } },
    { value: 'route-b', label: 'route-b', meta: { max_model_len: 32768 } }
  ];

  let refreshCount = 0;
  const refreshModels = async () => {
    refreshCount += 1;
    return updatedModels;
  };

  await withDom(async ({ container }) => {
    const { createRoot } = await import('react-dom/client');
    const { default: MultiCompare } =
      await import('../../components/multiple-chat/index');
    const root = createRoot(container);

    try {
      await act(async () =>
        root.render(
          h(MultiCompare, {
            active: true,
            loaded: true,
            modelList: initialModels,
            refreshModels
          })
        )
      );
      assert.equal(compareMountedCount, 2);

      // Re-rendering with refreshed modelList must not recreate panel instances.
      await act(async () =>
        root.render(
          h(MultiCompare, {
            active: true,
            loaded: true,
            modelList: updatedModels,
            refreshModels
          })
        )
      );
      assert.equal(compareMountedCount, 2);

      const sendButton = container.querySelector<HTMLButtonElement>(
        'button[data-testid="send-btn"]'
      )!;
      await act(async () => {
        sendButton.click();
      });

      assert.equal(refreshCount, 1);
      assert.equal(compareSubmitCalls.length, 2);
      assert.deepEqual(compareSubmitCalls[0].latestModels, updatedModels);
      assert.deepEqual(compareSubmitCalls[1].latestModels, updatedModels);
    } finally {
      await act(async () => root.unmount());
    }
  });
});

test('older in-flight refresh resolving after a newer refresh does not overwrite newer route metadata', async () => {
  modelQueryCount = 0;
  submittedPayloads.length = 0;

  let resolveOlderRefresh: ((value: { data: any[] }) => void) | null = null;
  let resolveNewerRefresh: ((value: { data: any[] }) => void) | null = null;

  currentModelsResponse = () => {
    if (modelQueryCount === 1) {
      return Promise.resolve({
        data: [{ id: 'qa7213-manual', meta: { max_model_len: 262144 } }]
      });
    }
    if (modelQueryCount === 2) {
      return new Promise((resolve) => {
        resolveOlderRefresh = resolve;
      });
    }
    return new Promise((resolve) => {
      resolveNewerRefresh = resolve;
    });
  };

  await withDom(async ({ dom, container }) => {
    const { createRoot } = await import('react-dom/client');
    const { default: Playground } = await import('../index');
    const root = createRoot(container);

    try {
      await act(async () => root.render(h(Playground)));

      const maxTokensInput = container.querySelector<HTMLInputElement>(
        'input[aria-label="Max Tokens"]'
      )!;
      const sendButton = container.querySelector<HTMLButtonElement>(
        'button[data-testid="send-btn"]'
      )!;

      assert.equal(modelQueryCount, 1);
      assert.equal(maxTokensInput.value, '');
      await editInput(dom, maxTokensInput, '8192');
      assert.equal(maxTokensInput.value, '8192');

      // Start an earlier focus refresh (request #2) that remains pending.
      Object.defineProperty(dom.window.document, 'visibilityState', {
        configurable: true,
        value: 'visible'
      });
      await act(async () => {
        dom.window.dispatchEvent(new dom.window.Event('focus'));
      });
      assert.equal(modelQueryCount, 2);

      // Submit triggers a forced refresh (request #3) while request #2 is still in flight.
      await act(async () => {
        sendButton.click();
      });
      assert.equal(modelQueryCount, 3);

      // Newer response (#3) arrives first with the smaller context window.
      await act(async () => {
        resolveNewerRefresh?.({
          data: [{ id: 'qa7213-manual', meta: { max_model_len: 8192 } }]
        });
      });

      assert.equal(submittedPayloads.length, 1);
      // The manual limit now equals the context window and must be reset.
      assert.equal(submittedPayloads[0].parameters.max_tokens, undefined);
      assert.equal(maxTokensInput.value, '');
      assert.equal(maxTokensInput.dataset.max, '8192');

      // Older response (#2) resolves late with stale metadata and must be ignored.
      await act(async () => {
        resolveOlderRefresh?.({
          data: [{ id: 'qa7213-manual', meta: { max_model_len: 262144 } }]
        });
      });

      assert.equal(maxTokensInput.value, '');
      assert.equal(maxTokensInput.dataset.max, '8192');
    } finally {
      await act(async () => root.unmount());
    }
  });
});

test('clearing Max Tokens via Slider (emitting 0) omits max_tokens and keeps it omitted after refresh', async () => {
  modelQueryCount = 0;
  submittedPayloads.length = 0;
  let routeContextLen = 262144;

  currentModelsResponse = async () => ({
    data: [{ id: 'qa7213-manual', meta: { max_model_len: routeContextLen } }]
  });

  await withDom(async ({ dom, container }) => {
    const { createRoot } = await import('react-dom/client');
    const { default: Playground } = await import('../index');
    const root = createRoot(container);

    try {
      await act(async () => root.render(h(Playground)));

      const maxTokensInput = container.querySelector<HTMLInputElement>(
        'input[aria-label="Max Tokens"]'
      )!;
      const sendButton = container.querySelector<HTMLButtonElement>(
        'button[data-testid="send-btn"]'
      )!;

      assert.equal(maxTokensInput.value, '');
      await editInput(dom, maxTokensInput, '1024');
      assert.equal(maxTokensInput.value, '1024');

      // Clearing the numeric field causes Slider to emit 0; ChatParamsConfig normalizes it to undefined.
      await editInput(dom, maxTokensInput, '');

      assert.equal(maxTokensInput.value, '');

      // Route switches to a smaller context window before submit.
      routeContextLen = 8192;
      await act(async () => {
        sendButton.click();
      });

      assert.equal(submittedPayloads.length, 1);
      const params = JSON.parse(
        JSON.stringify(submittedPayloads[0].parameters)
      );
      assert.ok(!('max_tokens' in params));
      assert.equal(maxTokensInput.dataset.max, '8192');
      assert.equal(maxTokensInput.value, '');
    } finally {
      await act(async () => root.unmount());
    }
  });
});

test('SingleChat exposes loading while refreshing metadata and rejects duplicate submissions synchronously', async () => {
  modelQueryCount = 0;
  submittedPayloads.length = 0;
  lastSubmitReturnValue = undefined;
  let resolveRefresh: ((value: { data: any[] }) => void) | null = null;

  currentModelsResponse = () => {
    if (modelQueryCount === 1) {
      return Promise.resolve({
        data: [{ id: 'qa7213-manual', meta: { max_model_len: 262144 } }]
      });
    }
    return new Promise((resolve) => {
      resolveRefresh = resolve;
    });
  };

  await withDom(async ({ container }) => {
    const { createRoot } = await import('react-dom/client');
    const { default: Playground } = await import('../index');
    const root = createRoot(container);

    try {
      await act(async () => root.render(h(Playground)));

      const sendButton = container.querySelector<HTMLButtonElement>(
        'button[data-testid="send-btn"]'
      )!;
      const modelSelect = container.querySelector<HTMLSelectElement>(
        'select[aria-label="Model"]'
      )!;
      assert.equal(sendButton.dataset.loading, 'false');
      assert.equal(sendButton.dataset.addDisabled, 'false');
      assert.equal(modelSelect.disabled, false);

      await act(async () => {
        sendButton.click();
      });
      assert.equal(lastSubmitReturnValue, true);
      assert.equal(sendButton.dataset.loading, 'true');
      assert.equal(sendButton.dataset.addDisabled, 'true');
      assert.equal(modelSelect.disabled, true);

      // Duplicate submit while refresh is pending is synchronously rejected.
      await act(async () => {
        sendButton.click();
      });
      assert.equal(lastSubmitReturnValue, false);
      assert.equal(modelQueryCount, 2);

      await act(async () => {
        resolveRefresh?.({
          data: [{ id: 'qa7213-manual', meta: { max_model_len: 8192 } }]
        });
      });

      assert.equal(sendButton.dataset.loading, 'false');
      assert.equal(sendButton.dataset.addDisabled, 'false');
      assert.equal(modelSelect.disabled, false);
      assert.equal(submittedPayloads.length, 1);
      assert.equal(submittedPayloads[0].parameters.max_tokens, undefined);
    } finally {
      await act(async () => root.unmount());
    }
  });
});

test('MultiCompare invalidates pending submit on panel model or layout change and preserves panels across temporary empty modelList', async () => {
  compareSubmitCalls.length = 0;
  compareMountedCount = 0;
  latestCompareContext = null;

  const initialModels = [
    { value: 'route-a', label: 'route-a', meta: { max_model_len: 262144 } },
    { value: 'route-b', label: 'route-b', meta: { max_model_len: 32768 } }
  ];
  const updatedModels = [
    { value: 'route-a', label: 'route-a', meta: { max_model_len: 8192 } },
    { value: 'route-b', label: 'route-b', meta: { max_model_len: 32768 } }
  ];

  const pendingResolvers: Array<(value: any) => void> = [];
  const refreshModels = () =>
    new Promise<any>((resolve) => {
      pendingResolvers.push(resolve);
    });

  await withDom(async ({ container }) => {
    const { createRoot } = await import('react-dom/client');
    const { default: MultiCompare } =
      await import('../../components/multiple-chat/index');
    const root = createRoot(container);

    try {
      await act(async () =>
        root.render(
          h(MultiCompare, {
            active: true,
            loaded: true,
            modelList: initialModels,
            refreshModels
          })
        )
      );
      assert.equal(compareMountedCount, 2);

      const sendButton = container.querySelector<HTMLButtonElement>(
        'button[data-testid="send-btn"]'
      )!;
      const layoutButton = container.querySelector<HTMLButtonElement>(
        'button[data-testid="layout-3-btn"]'
      )!;

      // 1. Switching a panel's model while refresh is in flight invalidates the pending submit.
      await act(async () => {
        sendButton.click();
      });
      assert.equal(sendButton.dataset.loading, 'true');
      assert.equal(sendButton.dataset.addDisabled, 'true');
      assert.equal(latestCompareContext.refreshing, true);
      assert.equal(pendingResolvers.length, 1);

      await act(async () => {
        latestCompareContext.invalidatePendingSubmit();
      });
      assert.equal(sendButton.dataset.loading, 'false');
      assert.equal(sendButton.dataset.addDisabled, 'false');
      assert.equal(latestCompareContext.refreshing, false);

      await act(async () => {
        pendingResolvers.shift()?.(updatedModels);
      });
      assert.equal(compareSubmitCalls.length, 0);

      // 2. Changing layout while refresh is in flight also invalidates the pending submit.
      await act(async () => {
        sendButton.click();
      });
      assert.equal(pendingResolvers.length, 1);

      await act(async () => {
        layoutButton.click();
      });
      await act(async () => {
        pendingResolvers.shift()?.(updatedModels);
      });
      assert.equal(compareSubmitCalls.length, 0);

      // 3. Temporarily empty modelList preserves mounted panels and disables submission.
      const mountedBeforeEmpty = compareMountedCount;
      await act(async () =>
        root.render(
          h(MultiCompare, {
            active: true,
            loaded: true,
            modelList: [],
            refreshModels
          })
        )
      );
      assert.equal(
        container.querySelector('[data-testid="empty-models"]'),
        null
      );
      assert.notEqual(
        container.querySelector('[data-testid="active-models"]'),
        null
      );
      assert.equal(compareMountedCount, mountedBeforeEmpty);
      assert.equal(sendButton.disabled, true);

      // 4. Models recover: mounted panels stay intact and submission works again.
      await act(async () =>
        root.render(
          h(MultiCompare, {
            active: true,
            loaded: true,
            modelList: updatedModels,
            refreshModels
          })
        )
      );
      assert.equal(compareMountedCount, mountedBeforeEmpty);
      assert.equal(sendButton.disabled, false);

      await act(async () => {
        sendButton.click();
      });
      await act(async () => {
        pendingResolvers.shift()?.(updatedModels);
      });
      assert.equal(compareSubmitCalls.length, 3);
    } finally {
      await act(async () => root.unmount());
    }
  });
});
