import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test, { mock } from 'node:test';
import { forwardRef, createElement as h, useImperativeHandle } from 'react';

let nextId = 0;
let mockResponse: any = {
  results: [{ index: 0, relevance_score: 0.9 }],
  usage: { total_tokens: 10 }
};
let latestViewCode: any = null;
let latestTokenResult: any = null;
let latestTopNFieldProps: any = null;
const requests: { url: string; method: string; data: any }[] = [];
const noop = () => {};
const childrenOnly = ({ children }: any) => children;

const require = createRequire(import.meta.url);
mock.module('ahooks', {
  namedExports: {
    useMemoizedFn: require('ahooks/lib/useMemoizedFn').default
  }
});

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      locale: 'en-US',
      formatMessage: ({ id }: { id: string }) => id
    }),
    useLocation: () => ({ pathname: '/playground/rerank' }),
    useModel: () => ({ initialState: { currentUser: { id: 1 } } }),
    useSearchParams: () => [new URLSearchParams('')],
    request: async (url: string, options: any) => {
      requests.push({ url, method: options.method, data: options.data });
      return mockResponse;
    }
  }
});

mock.module('@gpustack/core-ui', {
  namedExports: {
    Select: forwardRef<HTMLSelectElement, any>((props, ref) =>
      h(
        'select',
        {
          ref,
          id: props.id,
          'aria-label': 'Model',
          value: props.value ?? '',
          onChange: (event: any) => props.onChange?.(event.target.value)
        },
        props.options.map((option: any) =>
          h('option', { key: option.value, value: option.value }, option.label)
        )
      )
    ),
    FieldComponent: (props: any) => {
      if (props.type === 'InputNumber') {
        latestTopNFieldProps = props;
      }
      return h('input', {
        'aria-label': props.label?.text ?? props.label,
        type: 'text',
        placeholder:
          typeof props.placeholder === 'string' ? props.placeholder : '',
        value: props.value ?? '',
        onChange: (event: any) => {
          const raw = event.target.value;
          // Mirror Ant Design InputNumber: clearing emits null
          props.onChange?.(raw === '' ? null : Number(raw));
        }
      });
    },
    InputNumber: () => null,
    AlertInfo: () => null,
    DropdownActions: childrenOnly,
    ImageURLInput: forwardRef(() => null),
    SmallCloseButton: () => null,
    ThumbImage: () => null,
    UploadImage: () => null,
    useOverlayScroller: () => ({
      initialize: noop,
      updateScrollerPosition: noop
    }),
    useRequestToken: () => () => ({ token: {}, cancel: noop })
  }
});

mock.module('styled-components', {
  defaultExport: Object.assign((component: any) => () => component, {
    div: () => 'div'
  })
});

mock.module(new URL('../../components/input-list.tsx', import.meta.url).href, {
  defaultExport: forwardRef((_props, ref) => {
    useImperativeHandle(ref, () => ({ setMessageId: () => ++nextId }));
    return null;
  })
});

mock.module(
  new URL('../../components/right-container.tsx', import.meta.url).href,
  {
    defaultExport: childrenOnly
  }
);

mock.module(new URL('../../components/token-usage.tsx', import.meta.url).href, {
  defaultExport: (props: any) => {
    latestTokenResult = props.tokenResult;
    return null;
  }
});

mock.module(
  new URL('../../components/view-common-code.tsx', import.meta.url).href,
  {
    defaultExport: (props: any) => {
      latestViewCode = props.viewCodeContent;
      return null;
    }
  }
);

for (const stylesheet of [
  'ground-llm.less',
  'rerank.less',
  'system-message-wrap.less'
]) {
  mock.module(new URL(`../../style/${stylesheet}`, import.meta.url).href, {
    defaultExport: {}
  });
}
mock.module(
  new URL('../components/rerank-query-input.module.less', import.meta.url).href,
  {
    defaultExport: {}
  }
);
mock.module(
  new URL('../../hooks/use-assistant-context.ts', import.meta.url).href,
  {
    defaultExport: () => undefined
  }
);

const modelList = [
  { value: 'qa-qwen3-reranker-06b', label: 'Qwen3', meta: {} }
];

function mountDom() {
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
  class ResizeObserverStub {
    observe = noop;
    unobserve = noop;
    disconnect = noop;
  }
  for (const key of globals) {
    Object.defineProperty(globalThis, key, {
      configurable: true,
      writable: true,
      value:
        key === 'IS_REACT_ACT_ENVIRONMENT'
          ? true
          : key === 'ResizeObserver'
            ? ResizeObserverStub
            : (dom.window as any)[key]
    });
  }
  dom.window.matchMedia = () =>
    ({
      matches: false,
      media: '',
      onchange: null,
      addListener: noop,
      removeListener: noop,
      addEventListener: noop,
      removeEventListener: noop,
      dispatchEvent: () => false
    }) as any;

  return {
    dom,
    cleanup: () => {
      dom.window.close();
      for (const key of globals) {
        delete (globalThis as any)[key];
      }
    }
  };
}

test('rerank defaults top_n to 3, omits top_n when cleared in request and View Code, and tolerates empty results', async () => {
  requests.length = 0;
  latestViewCode = null;
  latestTokenResult = null;
  latestTopNFieldProps = null;
  mockResponse = {
    results: [{ index: 0, relevance_score: 0.9 }],
    usage: { total_tokens: 10 }
  };

  const { dom, cleanup } = mountDom();
  const { act } = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { default: GroundReranker } = await import('../page');

  const container = dom.window.document.getElementById('root')!;
  const root = createRoot(container);

  try {
    await act(async () => root.render(h(GroundReranker, { modelList })));

    assert.equal(latestTopNFieldProps?.alwaysFocus, true);
    assert.equal(latestTopNFieldProps?.min, 1);
    assert.equal(latestTopNFieldProps?.precision, 0);
    assert.equal(
      latestTopNFieldProps?.placeholder,
      'playground.rerank.topN.placeholder'
    );
    assert.equal(
      latestTopNFieldProps?.description,
      'playground.rerank.topN.tips'
    );

    const submitButton = container.querySelector<HTMLButtonElement>(
      'button.ant-btn-primary'
    )!;
    assert.ok(submitButton);

    // 1. Default submission sends top_n: 3
    await act(async () => submitButton.click());
    assert.equal(requests.length, 1);
    assert.equal(requests[0].data.top_n, 3);
    assert.match(latestViewCode.curlCode, /"top_n": 3/);
    assert.match(latestViewCode.pythonCode, /"top_n": 3/);
    assert.match(latestViewCode.nodeJsCode, /"top_n": 3/);

    // 2. Clearing Top N (AntD InputNumber emits null) omits top_n from request & View Code
    const topNInput = container.querySelector<HTMLInputElement>(
      'input[aria-label="Top N"]'
    )!;
    assert.ok(topNInput);

    const valueSetter = Object.getOwnPropertyDescriptor(
      dom.window.HTMLInputElement.prototype,
      'value'
    )!.set!;
    await act(async () => {
      valueSetter.call(topNInput, '');
      topNInput.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    });

    assert.doesNotMatch(latestViewCode.curlCode, /"top_n"/);
    assert.doesNotMatch(latestViewCode.pythonCode, /"top_n"/);
    assert.doesNotMatch(latestViewCode.nodeJsCode, /"top_n"/);

    await act(async () => submitButton.click());
    assert.equal(requests.length, 2);
    assert.equal('top_n' in requests[1].data, false);
    assert.equal(latestTokenResult?.error, undefined);

    // 3. Empty results array does not crash result rendering
    mockResponse = { results: [], usage: { total_tokens: 5 } };
    await act(async () => submitButton.click());
    assert.equal(requests.length, 3);
    assert.equal(latestTokenResult?.error, undefined);
    assert.equal(latestTokenResult?.total_tokens, 5);
  } finally {
    await act(async () => root.unmount());
    cleanup();
  }
});
