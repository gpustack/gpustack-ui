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

test('custom function named "calculator" pauses for mock input instead of running built-in calculator (#7357)', async () => {
  await withChatHook(async ({ getCurrent, setNextFetch }) => {
    let fetchCount = 0;
    setNextFetch(async () => {
      fetchCount += 1;
      return sseResponse(
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(
              encoder.encode(
                'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_custom_calc","type":"function","function":{"name":"calculator","arguments":"{\\"a\\":12,\\"b\\":7}"}}]}}]}\n\n'
              )
            );
            controller.enqueue(
              encoder.encode(
                'data: {"choices":[],"usage":{"prompt_tokens":100,"completion_tokens":20,"total_tokens":120}}\n\n'
              )
            );
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
          }
        })
      );
    });

    await act(async () => {
      await getCurrent().submitMessage({
        current: { role: 'user', content: 'Add 12 and 7' },
        parameters: { model: 'test-model' },
        builtinToolNames: new Set()
      });
    });

    // Must pause after 1 request without auto-executing built-in calculator
    assert.equal(fetchCount, 1);
    assert.equal(getCurrent().pendingToolCalls?.toolCalls.length, 1);
    assert.equal(
      getCurrent().pendingToolCalls?.toolCalls[0].function.name,
      'calculator'
    );
    assert.equal(getCurrent().pendingToolCalls?.toolCalls[0].isBuiltin, false);
    assert.equal(
      getCurrent().messageList.some((m: any) => m.role === 'tool'),
      false
    );
  });
});

test('tool-call follow-up strips prior reasoning_content and accumulates token usage across custom tool pause (#7358, #7365)', async () => {
  await withChatHook(async ({ getCurrent, setNextFetch }) => {
    const requestBodies: any[] = [];
    let callNum = 0;

    setNextFetch(async (_input, init) => {
      callNum += 1;
      requestBodies.push(JSON.parse(String(init?.body || '{}')));
      if (callNum === 1) {
        return sseResponse(
          new ReadableStream<Uint8Array>({
            start(controller) {
              controller.enqueue(
                encoder.encode(
                  'data: {"choices":[{"delta":{"reasoning_content":"Need to call lookup_order for A6741."}}]}\n\n'
                )
              );
              controller.enqueue(
                encoder.encode(
                  'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_order_1","type":"function","function":{"name":"lookup_order","arguments":"{\\"order_id\\":\\"A6741\\"}"}}]}}]}\n\n'
                )
              );
              controller.enqueue(
                encoder.encode(
                  'data: {"choices":[],"usage":{"prompt_tokens":180,"completion_tokens":50,"total_tokens":230}}\n\n'
                )
              );
              controller.enqueue(encoder.encode('data: [DONE]\n\n'));
              controller.close();
            }
          })
        );
      }
      return sseResponse(
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(
              encoder.encode(
                'data: {"choices":[{"delta":{"reasoning_content":"Order is shipped."}}]}\n\n'
              )
            );
            controller.enqueue(
              encoder.encode(
                'data: {"choices":[{"delta":{"content":"Order A6741 has shipped."}}]}\n\n'
              )
            );
            controller.enqueue(
              encoder.encode(
                'data: {"choices":[],"usage":{"prompt_tokens":200,"completion_tokens":62,"total_tokens":262}}\n\n'
              )
            );
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
          }
        })
      );
    });

    await act(async () => {
      await getCurrent().submitMessage({
        current: { role: 'user', content: 'Check order A6741' },
        parameters: { model: 'qwen3-0.6b' },
        builtinToolNames: new Set()
      });
    });

    const firstAssistant = getCurrent().messageList.find(
      (m: any) => m.role === 'assistant'
    );
    assert.equal(firstAssistant.content, '');
    assert.equal(
      firstAssistant.reasoning_content,
      'Need to call lookup_order for A6741.'
    );
    assert.equal(getCurrent().tokenResult?.total_tokens, 230);

    // Defensive guard: empty mock output must not trigger a request
    await act(async () => {
      await getCurrent().submitToolOutputs({
        outputs: [
          { tool_call_id: 'call_order_1', name: 'lookup_order', content: '   ' }
        ],
        parameters: { model: 'qwen3-0.6b' },
        builtinToolNames: new Set()
      });
    });
    assert.equal(callNum, 1);

    // Submit valid mock output
    await act(async () => {
      await getCurrent().submitToolOutputs({
        outputs: [
          {
            tool_call_id: 'call_order_1',
            name: 'lookup_order',
            content: '{"order_id":"A6741","status":"SHIPPED"}'
          }
        ],
        parameters: { model: 'qwen3-0.6b' },
        builtinToolNames: new Set()
      });
    });

    assert.equal(callNum, 2);
    // Second request must strip reasoning and send assistant content: null
    const secondReqMessages = requestBodies[1].messages;
    assert.equal(secondReqMessages[1].role, 'assistant');
    assert.equal(secondReqMessages[1].content, null);
    assert.equal('reasoning_content' in secondReqMessages[1], false);
    assert.equal('isBuiltin' in secondReqMessages[1].tool_calls[0], false);

    // Token usage must accumulate across the paused custom tool turn (230 + 262 = 492)
    assert.equal(getCurrent().tokenResult?.prompt_tokens, 380);
    assert.equal(getCurrent().tokenResult?.completion_tokens, 112);
    assert.equal(getCurrent().tokenResult?.total_tokens, 492);
  });
});

test('retrying a failed custom tool continuation preserves initial turn usage without double-counting (#7365)', async () => {
  await withChatHook(async ({ getCurrent, setNextFetch }) => {
    let callNum = 0;

    setNextFetch(async () => {
      callNum += 1;
      if (callNum === 1) {
        return sseResponse(
          new ReadableStream<Uint8Array>({
            start(controller) {
              controller.enqueue(
                encoder.encode(
                  'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_retry","type":"function","function":{"name":"lookup_order","arguments":"{\\"order_id\\":\\"A1\\"}"}}]}}]}\n\n'
                )
              );
              controller.enqueue(
                encoder.encode(
                  'data: {"choices":[],"usage":{"prompt_tokens":100,"completion_tokens":30,"total_tokens":130}}\n\n'
                )
              );
              controller.enqueue(encoder.encode('data: [DONE]\n\n'));
              controller.close();
            }
          })
        );
      }
      if (callNum === 2) {
        throw new TypeError('temporary network failure');
      }
      return sseResponse(
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(
              encoder.encode(
                'data: {"choices":[{"delta":{"content":"Recovered answer."}}]}\n\n'
              )
            );
            controller.enqueue(
              encoder.encode(
                'data: {"choices":[],"usage":{"prompt_tokens":120,"completion_tokens":40,"total_tokens":160}}\n\n'
              )
            );
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
          }
        })
      );
    });

    await act(async () => {
      await getCurrent().submitMessage({
        current: { role: 'user', content: 'Check order A1' },
        parameters: { model: 'test-model' },
        builtinToolNames: new Set()
      });
    });

    // Attempt 1 fails with transport error -> restores pending state
    await act(async () => {
      await getCurrent().submitToolOutputs({
        outputs: [
          {
            tool_call_id: 'call_retry',
            name: 'lookup_order',
            content: '{"status":"OK"}'
          }
        ],
        parameters: { model: 'test-model' },
        builtinToolNames: new Set()
      });
    });
    assert.equal(getCurrent().pendingToolCalls?.toolCalls.length, 1);

    // Retry succeeds -> total_tokens is 130 + 160 = 290 (not lost, not double-counted)
    await act(async () => {
      await getCurrent().submitToolOutputs({
        outputs: [
          {
            tool_call_id: 'call_retry',
            name: 'lookup_order',
            content: '{"status":"OK"}'
          }
        ],
        parameters: { model: 'test-model' },
        builtinToolNames: new Set()
      });
    });
    assert.equal(getCurrent().pendingToolCalls, null);
    assert.equal(getCurrent().tokenResult?.total_tokens, 290);
  });
});

test('idle stop preserves pending turn usage and switching models resets accumulated turn usage', async () => {
  await withChatHook(async ({ getCurrent, setNextFetch }) => {
    let callNum = 0;

    setNextFetch(async () => {
      callNum += 1;
      if (callNum === 1) {
        return sseResponse(
          new ReadableStream<Uint8Array>({
            start(controller) {
              controller.enqueue(
                encoder.encode(
                  'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_m1","type":"function","function":{"name":"lookup_order","arguments":"{\\"order_id\\":\\"A1\\"}"}}]}}]}\n\n'
                )
              );
              controller.enqueue(
                encoder.encode(
                  'data: {"choices":[],"usage":{"prompt_tokens":100,"completion_tokens":30,"total_tokens":130}}\n\n'
                )
              );
              controller.enqueue(encoder.encode('data: [DONE]\n\n'));
              controller.close();
            }
          })
        );
      }
      return sseResponse(
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(
              encoder.encode(
                'data: {"choices":[{"delta":{"content":"Done."}}]}\n\n'
              )
            );
            controller.enqueue(
              encoder.encode(
                'data: {"choices":[],"usage":{"prompt_tokens":80,"completion_tokens":20,"total_tokens":100}}\n\n'
              )
            );
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
          }
        })
      );
    });

    await act(async () => {
      await getCurrent().submitMessage({
        current: { role: 'user', content: 'Check order A1' },
        parameters: { model: 'model-a' },
        builtinToolNames: new Set()
      });
    });

    // Calling stop while idle (e.g. during metadata refresh) must NOT drop paused turn usage
    await act(async () => {
      getCurrent().handleStopConversation();
    });
    assert.equal(getCurrent().tokenResult?.total_tokens, 130);

    // Switching to a different model before submitting tool output must NOT sum model-a + model-b tokens
    await act(async () => {
      await getCurrent().submitToolOutputs({
        outputs: [
          {
            tool_call_id: 'call_m1',
            name: 'lookup_order',
            content: '{"status":"OK"}'
          }
        ],
        parameters: { model: 'model-b' },
        builtinToolNames: new Set()
      });
    });

    assert.equal(getCurrent().tokenResult?.total_tokens, 100);
  });
});

test('built-in calculator auto-executes when present in builtinToolNames and accumulates usage (#7357, #7359)', async () => {
  await withChatHook(async ({ getCurrent, setNextFetch }) => {
    let callNum = 0;
    const requestBodies: any[] = [];

    setNextFetch(async (_input, init) => {
      callNum += 1;
      requestBodies.push(JSON.parse(String(init?.body || '{}')));
      if (callNum === 1) {
        return sseResponse(
          new ReadableStream<Uint8Array>({
            start(controller) {
              controller.enqueue(
                encoder.encode(
                  'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_calc_1","type":"function","function":{"name":"calculator","arguments":"{\\"expression\\":\\"(125 + 35) × 6\\"}"}}]}}]}\n\n'
                )
              );
              controller.enqueue(
                encoder.encode(
                  'data: {"choices":[],"usage":{"prompt_tokens":100,"completion_tokens":20,"total_tokens":120}}\n\n'
                )
              );
              controller.enqueue(encoder.encode('data: [DONE]\n\n'));
              controller.close();
            }
          })
        );
      }
      return sseResponse(
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(
              encoder.encode(
                'data: {"choices":[{"delta":{"content":"The result is 960."}}]}\n\n'
              )
            );
            controller.enqueue(
              encoder.encode(
                'data: {"choices":[],"usage":{"prompt_tokens":150,"completion_tokens":30,"total_tokens":180}}\n\n'
              )
            );
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
          }
        })
      );
    });

    await act(async () => {
      await getCurrent().submitMessage({
        current: { role: 'user', content: 'Compute (125 + 35) × 6' },
        parameters: { model: 'test-model' },
        builtinToolNames: new Set(['calculator'])
      });
    });

    assert.equal(callNum, 2);
    assert.equal(getCurrent().pendingToolCalls, null);
    assert.equal(getCurrent().tokenResult?.total_tokens, 300);
    const toolMsg = requestBodies[1].messages.find(
      (m: any) => m.role === 'tool'
    );
    assert.deepEqual(JSON.parse(toolMsg.content), {
      expression: '(125 + 35) × 6',
      result: 960
    });
  });
});
