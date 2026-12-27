import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { createElement as h } from 'react';

// Verifies two end-to-end contracts for Decision Playground error handling:
// 1. decisionQuery skips the global toast errorHandler by default so raw
//    backend errors are not duplicated as a global notification.
// 2. When an image decision fails with a raw backend extra_forbidden error on
//    body.assets, the page displays the localized friendly message in the
//    answer area rather than dumping raw Python dict validation noise.

const requestCalls: { url: string; options: any }[] = [];
let uploadProps: { handleUpdateImgList: (list: any[]) => void } | null = null;
let rejectNextDecision: any = null;

const fromRoot = (path: string) =>
  new URL(`../../../../${path}`, import.meta.url).href;

mock.module('@umijs/max', {
  namedExports: {
    request: async (url: string, options: any) => {
      requestCalls.push({ url, options });
      if (rejectNextDecision) {
        const err = rejectNextDecision;
        rejectNextDecision = null;
        throw err;
      }
      return { model: 'model-a', answers: {} };
    },
    useIntl: () => ({
      locale: 'en-US',
      formatMessage: (
        { id }: { id: string },
        values?: Record<string, unknown>
      ) => {
        if (!values) {
          return id;
        }
        const primitives = Object.fromEntries(
          Object.entries(values).filter(
            ([, v]) => typeof v === 'string' || typeof v === 'number'
          )
        );
        return Object.keys(primitives).length > 0
          ? `${id}:${JSON.stringify(primitives)}`
          : id;
      }
    }),
    useSearchParams: () => [new URLSearchParams('model=model-a')]
  }
});
mock.module('../../hooks/use-assistant-context.ts', {
  defaultExport: () => undefined
});
mock.module('ahooks', { namedExports: { useSize: () => undefined } });
mock.module('@gpustack/core-ui/json-editor', {
  namedExports: {
    JsonEditor: () => null
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    AlertInfo: ({ message }: { message?: React.ReactNode }) =>
      h('div', { 'data-testid': 'alert' }, message),
    IconFont: (props: Record<string, any>) =>
      h('span', { 'data-iconfont': props.type }),
    useOverlayScroller: () => ({
      initialize: () => {},
      updateScrollerPosition: () => {}
    }),
    useRequestToken: () => () => ({ token: {}, cancel: () => {} }),
    CopyButton: () => null,
    Select: (props: Record<string, any>) =>
      h('input', {
        'data-testid': 'model-select',
        value: props.value ?? '',
        onChange: (event: any) => props.onChange?.(event.target.value)
      })
  }
});
mock.module(new URL('../../components/upload-img', import.meta.url).href, {
  defaultExport: (props: any) => {
    uploadProps = props;
    return h(
      'button',
      { 'data-testid': 'upload-stub', type: 'button' },
      'upload'
    );
  }
});
mock.module(new URL('../../components/thumb-img', import.meta.url).href, {
  defaultExport: () => null
});
mock.module(
  new URL('../../components/view-common-code', import.meta.url).href,
  {
    defaultExport: () => null
  }
);
mock.module(new URL('../../style/decision.less', import.meta.url).href, {
  defaultExport: {}
});
mock.module(new URL('../../style/thumb-img.less', import.meta.url).href, {
  defaultExport: {}
});
mock.module(new URL('../../style/ground-llm.less', import.meta.url).href, {
  defaultExport: {}
});
mock.module(
  new URL('../../style/params-container.module.less', import.meta.url).href,
  {
    defaultExport: { wrapper: 'wrapper', box: 'box', collapsed: 'collapsed' }
  }
);
mock.module(
  new URL('../../style/reference-params.less', import.meta.url).href,
  {
    defaultExport: {}
  }
);
mock.module(fromRoot('hooks/use-user-settings.ts'), {
  defaultExport: () => ({ isDarkTheme: false })
});

test('decisionQuery sets skipErrorHandler: true by default and allows override', async () => {
  const { decisionQuery } = await import('../../apis/index.ts');
  requestCalls.length = 0;

  await decisionQuery({ model: 'model-a', state: 'hi', questions: {} });
  assert.equal(requestCalls.length, 1);
  assert.equal(requestCalls[0].options.skipErrorHandler, true);

  await decisionQuery(
    { model: 'model-a', state: 'hi', questions: {} },
    { skipErrorHandler: false }
  );
  assert.equal(requestCalls.length, 2);
  assert.equal(requestCalls[1].options.skipErrorHandler, false);
});

test('Decision Playground shows a friendly error message on incompatible assets 400', async () => {
  const dom = new JSDOM('<!doctype html><div id="root"></div>', {
    url: 'http://localhost/'
  });
  const previous = new Map<string, PropertyDescriptor | undefined>();
  const globals = [
    'window',
    'document',
    'navigator',
    'IS_REACT_ACT_ENVIRONMENT',
    ...Object.getOwnPropertyNames(dom.window).filter(
      (key) => !(key in globalThis)
    )
  ];
  for (const key of globals) {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
  }
  Object.defineProperties(
    globalThis,
    Object.fromEntries(
      globals.map((key) => [
        key,
        {
          configurable: true,
          value:
            key === 'IS_REACT_ACT_ENVIRONMENT' ? true : (dom.window as any)[key]
        }
      ])
    )
  );
  (dom.window as any).matchMedia ??= (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false
  });
  (globalThis as any).ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };

  try {
    const { act } = await import('react');
    const { createRoot } = await import('react-dom/client');
    const { App } = await import('antd');
    const { default: GroundDecision } = await import('../page.tsx');

    const container = dom.window.document.getElementById('root')!;
    const root = createRoot(container);

    await act(async () => {
      root.render(
        h(
          App,
          null,
          h(GroundDecision, {
            modelList: [{ label: 'model-a', value: 'model-a' }]
          })
        )
      );
    });

    assert.ok(uploadProps, 'UploadImg stub should mount');
    await act(async () => {
      uploadProps!.handleUpdateImgList([
        { dataUrl: 'data:image/png;base64,AAAA' }
      ]);
    });

    requestCalls.length = 0;
    rejectNextDecision = {
      message: 'Request failed with status code 400',
      response: {
        status: 400,
        data: {
          error: {
            message:
              "1 validation error:\n  {'type': 'extra_forbidden', 'loc': ('body', 'assets'), 'msg': 'Extra inputs are not permitted', 'input': {'img-1': {'type': 'image'}}}",
            type: 'Bad Request',
            param: 'body.assets',
            code: 400
          }
        }
      }
    };

    const runBtn = Array.from(container.querySelectorAll('button')).find(
      (button) => button.textContent?.includes('playground.decision.run')
    );
    assert.ok(runBtn, 'Run button should render');

    await act(async () => {
      runBtn!.click();
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    assert.equal(requestCalls.length, 1);
    assert.equal(requestCalls[0].options.skipErrorHandler, true);

    const alert = container.querySelector('[data-testid="alert"]');
    assert.ok(alert, 'Error alert should render in the answers panel');
    assert.equal(
      alert!.textContent,
      'playground.decision.error.incompatibleImageParam:{"field":"assets"}'
    );
    assert.ok(!alert!.textContent?.includes('extra_forbidden'));

    await act(async () => {
      root.unmount();
    });
  } finally {
    for (const [key, desc] of previous) {
      if (desc) {
        Object.defineProperty(globalThis, key, desc);
      } else {
        delete (globalThis as any)[key];
      }
    }
    dom.window.close();
  }
});
