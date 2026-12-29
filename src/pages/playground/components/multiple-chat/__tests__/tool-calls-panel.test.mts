import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { act, createElement as h } from 'react';

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      locale: 'en-US',
      formatMessage: ({ id }: { id: string }) => id
    })
  }
});

mock.module('@gpustack/core-ui', {
  namedExports: {
    CopyButton: ({ text }: any) =>
      h('button', { type: 'button', 'data-copy': text }, 'copy'),
    TextAttribute: ({ children }: any) =>
      h('span', { 'data-testid': 'tool-tag' }, children)
  }
});

mock.module('antd-style', {
  namedExports: {
    createStyles: () => () => ({
      styles: new Proxy({}, { get: (_t, prop) => String(prop) }),
      cx: (...classes: any[]) => classes.filter(Boolean).join(' ')
    })
  }
});

mock.module('antd', {
  namedExports: {
    Button: ({ children, onClick, ...rest }: any) =>
      h('button', { type: 'button', onClick, ...rest }, children),
    Flex: ({
      children,
      vertical: _vertical,
      justify: _justify,
      align: _align,
      gap: _gap,
      ...rest
    }: any) => h('div', rest, children),
    Input: {
      TextArea: ({ value, onChange, status, placeholder }: any) =>
        h('textarea', {
          value,
          'data-status': status || '',
          placeholder,
          onChange
        })
    },
    Typography: {
      Text: ({ children, type }: any) =>
        h('span', { 'data-text-type': type || '' }, children)
    }
  }
});

mock.module('@ant-design/icons', {
  namedExports: {
    CheckCircleFilled: () => null,
    ClockCircleFilled: () => null,
    CloseCircleFilled: () => null,
    DownOutlined: () => null,
    LoadingOutlined: () => null,
    SendOutlined: () => null,
    ToolOutlined: () => null
  }
});

async function withDom(
  run: (container: HTMLElement, dom: JSDOM) => Promise<void>
) {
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

  try {
    await run(dom.window.document.getElementById('root')!, dom);
  } finally {
    keys.forEach((key, index) => {
      const descriptor = saved[index];
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as any)[key];
    });
    dom.window.close();
  }
}

test('ToolCallsPanel blocks submitting empty parallel mock outputs, displays large integers losslessly, and reflects real isBuiltin tag', async () => {
  await withDom(async (container, dom) => {
    const { createRoot } = await import('react-dom/client');
    const { default: ToolCallsPanel } = await import('../tool-calls-panel');
    const root = createRoot(container);

    const submissions: any[] = [];
    const toolCalls = [
      {
        id: 'call_1',
        type: 'function' as const,
        isBuiltin: false,
        function: {
          name: 'calculator',
          arguments: '{"event_id":1234567890123456789}'
        }
      },
      {
        id: 'toString',
        type: 'function' as const,
        isBuiltin: false,
        function: {
          name: 'lookup_order',
          arguments:
            '{"ids":[9007199254740991,9007199254740992,9007199254740993]}'
        }
      }
    ];

    try {
      await act(async () =>
        root.render(
          h(ToolCallsPanel, {
            toolCalls,
            isPendingTurn: true,
            onSubmitToolOutputs: (outputs: any[]) => submissions.push(outputs)
          })
        )
      );

      // #7357: custom tool named "calculator" renders Custom tag, not Built-in
      const tags = [
        ...container.querySelectorAll('[data-testid="tool-tag"]')
      ].map((el) => el.textContent);
      assert.deepEqual(tags, [
        'playground.tools.tag.custom',
        'playground.tools.tag.custom'
      ]);

      // #7363: large integers preserved without rounding in arguments display
      const pres = [...container.querySelectorAll('pre')].map(
        (el) => el.textContent
      );
      assert.match(pres[0] || '', /1234567890123456789/);
      assert.doesNotMatch(pres[0] || '', /1234567890123456800/);
      assert.match(pres[1] || '', /9007199254740993/);

      // #7365 supplementary: clear first parallel call's mock output and try to submit
      const textareas = container.querySelectorAll('textarea');
      assert.equal(textareas.length, 2);

      const setTextareaValue = (el: HTMLTextAreaElement, val: string) => {
        const setter = Object.getOwnPropertyDescriptor(
          dom.window.HTMLTextAreaElement.prototype,
          'value'
        )?.set;
        setter?.call(el, val);
        el.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
      };

      await act(async () => {
        setTextareaValue(textareas[0], '   ');
      });

      const submitBtn = [...container.querySelectorAll('button')].find((btn) =>
        btn.textContent?.includes('playground.tools.submitOutput')
      )!;
      assert.ok(submitBtn);

      await act(async () => {
        submitBtn.click();
      });

      assert.equal(submissions.length, 0);
      assert.equal(textareas[0].getAttribute('data-status'), 'error');
      assert.ok(
        container.textContent?.includes(
          'playground.tools.error.emptyMockOutput'
        )
      );

      // Fill first textarea with valid mock result and submit
      await act(async () => {
        setTextareaValue(textareas[0], '{"result": 19}');
      });
      await act(async () => {
        submitBtn.click();
      });

      assert.equal(submissions.length, 1);
      assert.equal(submissions[0].length, 2);
      assert.equal(submissions[0][0].content, '{"result": 19}');
    } finally {
      await act(async () => root.unmount());
    }
  });
});
