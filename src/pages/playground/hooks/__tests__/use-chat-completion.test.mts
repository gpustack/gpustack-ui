import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { act, createElement, useRef } from 'react';

mock.module('@umijs/max', {
  namedExports: {
    request: async () => ({})
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    useOverlayScroller: () => ({
      initialize() {},
      updateScrollerPosition() {}
    })
  }
});

const encoder = new TextEncoder();

async function withChatHook(
  run: (ctx: {
    getCurrent: () => any;
    setNextFetch: (
      impl: (input: any, init?: RequestInit) => Promise<Response>
    ) => void;
  }) => Promise<void>
) {
  const dom = new JSDOM('<!doctype html><div id="root"></div>');
  const keys = [
    'window',
    'document',
    'navigator',
    'IS_REACT_ACT_ENVIRONMENT',
    'fetch'
  ];
  const descriptors = keys.map((key) =>
    Object.getOwnPropertyDescriptor(globalThis, key)
  );
  let nextFetch: (
    input: any,
    init?: RequestInit
  ) => Promise<Response> = async () => {
    throw new Error('Unexpected fetch call');
  };

  keys.forEach((key) =>
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value:
        key === 'IS_REACT_ACT_ENVIRONMENT'
          ? true
          : key === 'fetch'
            ? (input: any, init?: RequestInit) => nextFetch(input, init)
            : (dom.window as any)[key]
    })
  );

  const { createRoot } = await import('react-dom/client');
  const { default: useChatCompletion } = await import('../use-chat-completion');
  const root = createRoot(dom.window.document.getElementById('root')!);
  let current: ReturnType<typeof useChatCompletion>;

  const Harness = () => {
    current = useChatCompletion(useRef(null));
    return null;
  };

  try {
    await act(async () => root.render(createElement(Harness)));
    await run({
      getCurrent: () => current,
      setNextFetch: (impl) => {
        nextFetch = impl;
      }
    });
  } finally {
    await act(async () => root.unmount());
    keys.forEach((key, index) => {
      const descriptor = descriptors[index];
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as any)[key];
    });
    dom.window.close();
  }
}

const sseResponse = (stream: ReadableStream<Uint8Array>) =>
  new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' }
  });

test('trailing usage after a stream error preserves error state and token usage', async () => {
  await withChatHook(async ({ getCurrent, setNextFetch }) => {
    setNextFetch(async () =>
      sseResponse(
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(
              encoder.encode('event: error\ndata: overloaded\n\n')
            );
            controller.enqueue(
              encoder.encode(
                'data: {"choices":[],"usage":{"total_tokens":2}}\n\n'
              )
            );
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
          }
        })
      )
    );

    await act(async () => {
      await getCurrent().submitMessage({
        current: { role: 'user', content: 'hi' },
        parameters: { model: 'test-model' }
      });
    });

    assert.equal(getCurrent().loading, false);
    assert.deepEqual(getCurrent().tokenResult, {
      error: true,
      errorMessage: 'overloaded',
      total_tokens: 2
    });
  });
});

test('stream error after usage preserves earlier usage and resists overwrite by subsequent transport errors', async () => {
  await withChatHook(async ({ getCurrent, setNextFetch }) => {
    let reads = 0;
    setNextFetch(async () =>
      sseResponse(
        new ReadableStream<Uint8Array>(
          {
            pull(controller) {
              if (reads === 0) {
                reads++;
                controller.enqueue(
                  encoder.encode(
                    'data: {"choices":[],"usage":{"prompt_tokens":3,"completion_tokens":4,"total_tokens":7}}\n\n'
                  )
                );
              } else if (reads === 1) {
                reads++;
                controller.enqueue(
                  encoder.encode('event: error\ndata: upstream overloaded\n\n')
                );
              } else {
                controller.error(new TypeError('network reset'));
              }
            }
          },
          { highWaterMark: 0 }
        )
      )
    );

    await act(async () => {
      await getCurrent().submitMessage({
        current: { role: 'user', content: 'hi' },
        parameters: { model: 'test-model' }
      });
    });

    assert.equal(getCurrent().loading, false);
    assert.deepEqual(getCurrent().tokenResult, {
      error: true,
      errorMessage: 'upstream overloaded',
      prompt_tokens: 3,
      completion_tokens: 4,
      total_tokens: 7
    });
  });
});

test('non-abort transport failure flushes throttled deltas into messageList and records error', async () => {
  await withChatHook(async ({ getCurrent, setNextFetch }) => {
    let reads = 0;
    setNextFetch(async () =>
      sseResponse(
        new ReadableStream<Uint8Array>(
          {
            pull(controller) {
              if (reads === 0) {
                reads++;
                controller.enqueue(
                  encoder.encode(
                    'data: {"choices":[{"delta":{"content":"A"}}]}\n\n'
                  )
                );
              } else if (reads === 1) {
                reads++;
                controller.enqueue(
                  encoder.encode(
                    'data: {"choices":[{"delta":{"content":"B"}}]}\n\n'
                  )
                );
              } else {
                controller.error(new TypeError('network error'));
              }
            }
          },
          { highWaterMark: 0 }
        )
      )
    );

    await act(async () => {
      await getCurrent().submitMessage({
        current: { role: 'user', content: 'hi' },
        parameters: { model: 'test-model' }
      });
    });

    const assistantMessages = getCurrent().messageList.filter(
      (item: any) => item.role === 'assistant'
    );
    assert.equal(assistantMessages.length, 1);
    assert.equal(assistantMessages[0].content, 'AB');
    assert.deepEqual(getCurrent().tokenResult, {
      error: true,
      errorMessage: 'network error'
    });
  });
});

test('stopping a stream with custom abort reason discards pending throttled deltas without setting error', async () => {
  await withChatHook(async ({ getCurrent, setNextFetch }) => {
    let reads = 0;
    let releaseThirdRead!: () => void;
    const thirdReadStarted = new Promise<void>((resolve) => {
      releaseThirdRead = resolve;
    });

    setNextFetch(async (_input, init) => {
      const signal = init?.signal;
      return sseResponse(
        new ReadableStream<Uint8Array>(
          {
            pull(controller) {
              if (reads === 0) {
                reads++;
                controller.enqueue(
                  encoder.encode(
                    'data: {"choices":[{"delta":{"content":"A"}}]}\n\n'
                  )
                );
              } else if (reads === 1) {
                reads++;
                controller.enqueue(
                  encoder.encode(
                    'data: {"choices":[{"delta":{"content":"B"}}]}\n\n'
                  )
                );
              } else {
                releaseThirdRead();
                return new Promise<void>((_resolve, reject) => {
                  signal?.addEventListener(
                    'abort',
                    () => reject(signal.reason),
                    { once: true }
                  );
                });
              }
            }
          },
          { highWaterMark: 0 }
        )
      );
    });

    let submitPromise!: Promise<void>;
    await act(async () => {
      submitPromise = getCurrent().submitMessage({
        current: { role: 'user', content: 'hi' },
        parameters: { model: 'test-model' }
      });
      await thirdReadStarted;
    });

    await act(async () => {
      getCurrent().handleStopConversation();
      await submitPromise;
    });

    await new Promise((resolve) => setTimeout(resolve, 230));

    const assistantMessages = getCurrent().messageList.filter(
      (item: any) => item.role === 'assistant'
    );
    assert.equal(assistantMessages.length, 1);
    assert.equal(assistantMessages[0].content, 'A');
    assert.equal(getCurrent().tokenResult, null);
    assert.equal(getCurrent().loading, false);
  });
});
