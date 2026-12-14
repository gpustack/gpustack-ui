import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readStreamData } from '../fetch-chunk-data';

const encoder = new TextEncoder();
const delta = (content: string) => ({ choices: [{ delta: { content } }] });
const usage = { choices: [], usage: { completion_tokens: 5 } };

async function replay(chunks: Uint8Array[]) {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    }
  });
  const received: unknown[] = [];
  await readStreamData(
    stream.getReader(),
    new TextDecoder('utf-8', { fatal: true }),
    (event) => received.push(event)
  );
  return received;
}

test('a heartbeat in its own network read preserves the next delta and the usage event', async () => {
  const expected = [delta('第一段 '), delta('第二段'), usage];
  const heartbeat = ': keep-alive\n\n';
  const body =
    expected.map((event) => `data: ${JSON.stringify(event)}\n\n`).join('') +
    'data: [DONE]\n\n';
  assert.deepEqual(await replay([encoder.encode(heartbeat + body)]), expected);
  assert.deepEqual(
    await replay([encoder.encode(heartbeat), encoder.encode(body)]),
    expected
  );
});

for (const eol of ['\n', '\r\n', '\r']) {
  test(`SSE events survive every byte split with ${JSON.stringify(eol)} line endings`, async () => {
    const expected = [delta('中 文 🙂'), usage];
    const bytes = encoder.encode(
      [
        ': first heartbeat',
        '',
        'id: 1',
        'event: message',
        'data: {"choices":',
        ': another heartbeat',
        'data: [{"delta":{"content":"中 文 🙂"}}]}',
        '',
        `data:${JSON.stringify(usage)}`,
        '',
        'data: [DONE]',
        '',
        ''
      ].join(eol)
    );
    for (let i = 1; i < bytes.length; i++) {
      assert.deepEqual(
        await replay([bytes.subarray(0, i), bytes.subarray(i)]),
        expected,
        `split at byte ${i}`
      );
    }
    assert.deepEqual(
      await replay(Array.from(bytes, (byte) => Uint8Array.of(byte))),
      expected
    );
  });
}

test('malformed events are isolated and stream errors reach the callback once, in order', async () => {
  const error = { message: 'upstream failed' };
  const text = JSON.stringify(error);
  assert.deepEqual(
    await replay([
      encoder.encode('data: {broken}\n\nerr'),
      encoder.encode(`or:${text}\n\nevent: error\ndata: ${text}\n\n`),
      encoder.encode(`data: ${JSON.stringify(usage)}\n\n`)
    ]),
    [{ error }, { error }, usage]
  );
});

test('a plain JSON error body can span reads and contain blank lines', async () => {
  assert.deepEqual(
    await replay([
      encoder.encode('{\n\n  "message": "upstream '),
      encoder.encode('unavailable"\n}')
    ]),
    [{ error: { message: 'upstream unavailable' } }]
  );
});

test('a JSON string error retains its spaces across reads', async () => {
  assert.deepEqual(
    await replay([
      encoder.encode('"upstream '),
      encoder.encode('unavailable"')
    ]),
    [{ error: 'upstream unavailable' }]
  );
});

test('a complete SSE event reaches the consumer before EOF, only after the blank line', async () => {
  const event = delta('first token');
  const received: unknown[] = [];
  let reads = 0;
  const stream = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        if (reads++ === 0) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(event)}\r\n`)
          );
        } else if (reads === 2) {
          assert.deepEqual(received, []);
          controller.enqueue(encoder.encode('\r\n'));
        } else {
          assert.deepEqual(received, [event]);
          controller.close();
        }
      }
    },
    { highWaterMark: 0 }
  );
  await readStreamData(stream.getReader(), new TextDecoder(), (data) =>
    received.push(data)
  );
  assert.deepEqual(received, [event]);
});

test('EOF preserves a complete last JSON event and discards an incomplete one', async () => {
  assert.deepEqual(
    await replay([encoder.encode(`data: ${JSON.stringify(usage)}`)]),
    [usage]
  );
  assert.deepEqual(await replay([encoder.encode('data: {"choices":')]), []);
});

test('plain-text error events are preserved instead of silently dropped', async () => {
  assert.deepEqual(
    await replay([
      encoder.encode('data: {broken}\n\n'),
      encoder.encode('event: error\ndata: upstream timeout\n\n'),
      encoder.encode('error: Internal Server Error\n\n'),
      encoder.encode(`data: ${JSON.stringify(usage)}\n\n`)
    ]),
    [{ error: 'upstream timeout' }, { error: 'Internal Server Error' }, usage]
  );
});

test('aborting mid-stream cancels pending throttled flushes without invoking the callback', async () => {
  const first = delta('first');
  const second = delta('second');
  const received: unknown[] = [];
  let reads = 0;
  const abortError = Object.assign(new Error('Stream aborted'), {
    name: 'AbortError'
  });

  const stream = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        if (reads === 0) {
          reads++;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(first)}\n\n`)
          );
        } else if (reads === 1) {
          reads++;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(second)}\n\n`)
          );
        } else {
          controller.error(abortError);
        }
      }
    },
    { highWaterMark: 0 }
  );

  await assert.rejects(
    readStreamData(
      stream.getReader(),
      new TextDecoder('utf-8', { fatal: true }),
      (event) => received.push(event),
      50
    ),
    abortError
  );

  // Leading flush delivered `first`; `second` was queued for the trailing
  // throttle window and must neither flush synchronously on abort nor fire
  // later when the throttle timer would have elapsed.
  assert.deepEqual(received, [first]);
  await new Promise((resolve) => setTimeout(resolve, 80));
  assert.deepEqual(received, [first]);
});

test('leading UTF-8 BOM, empty streams, and heartbeat-only streams are handled cleanly', async () => {
  const bom = new Uint8Array([0xef, 0xbb, 0xbf]);
  const event = delta('hello');
  const sseWithBom = new Uint8Array([
    ...bom,
    ...encoder.encode(`data: ${JSON.stringify(event)}\n\n`)
  ]);

  assert.deepEqual(await replay([sseWithBom]), [event]);
  assert.deepEqual(await replay([]), []);
  assert.deepEqual(await replay([encoder.encode(': keep-alive\n\n')]), []);
});

test('non-abort transport error mid-stream flushes parsed pending events once and rethrows original error', async () => {
  const first = delta('A');
  const second = delta('B');
  const received: unknown[] = [];
  let reads = 0;
  const networkError = new TypeError('network error');

  const stream = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        if (reads === 0) {
          reads++;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(first)}\n\n`)
          );
        } else if (reads === 1) {
          reads++;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(second)}\n\n`)
          );
        } else {
          controller.error(networkError);
        }
      }
    },
    { highWaterMark: 0 }
  );

  await assert.rejects(
    readStreamData(
      stream.getReader(),
      new TextDecoder('utf-8', { fatal: true }),
      (event) => received.push(event),
      200
    ),
    (err) => err === networkError
  );

  // `first` flushed on leading edge; `second` was queued in the throttle
  // window and must flush once before rethrowing the transport failure.
  assert.deepEqual(received, [first, second]);
  await new Promise((resolve) => setTimeout(resolve, 230));
  assert.deepEqual(received, [first, second]);
});

test('aborting with a custom string reason via AbortSignal skips flushing pending events', async () => {
  const first = delta('first');
  const second = delta('second');
  const received: unknown[] = [];
  const abortController = new AbortController();
  let reads = 0;

  const stream = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        if (reads === 0) {
          reads++;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(first)}\n\n`)
          );
        } else if (reads === 1) {
          reads++;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(second)}\n\n`)
          );
        } else {
          abortController.abort('stop');
          controller.error(abortController.signal.reason);
        }
      }
    },
    { highWaterMark: 0 }
  );

  await assert.rejects(
    readStreamData(
      stream.getReader(),
      new TextDecoder('utf-8', { fatal: true }),
      (event) => received.push(event),
      50,
      abortController.signal
    ),
    (err) => err === 'stop'
  );

  assert.deepEqual(received, [first]);
  await new Promise((resolve) => setTimeout(resolve, 80));
  assert.deepEqual(received, [first]);
});

test('callback failures propagate directly and recovery callback failures do not mask stream errors', async () => {
  const first = delta('A');
  const second = delta('B');
  const callbackError = new Error('consumer failed');
  let calls = 0;

  const stream1 = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify(first)}\n\ndata: ${JSON.stringify(second)}\n\n`
        )
      );
      controller.close();
    }
  });

  await assert.rejects(
    readStreamData(
      stream1.getReader(),
      new TextDecoder('utf-8', { fatal: true }),
      () => {
        calls++;
        throw callbackError;
      },
      50
    ),
    (err) => err === callbackError
  );
  assert.equal(calls, 1);

  // Transport error triggers a recovery flush; if the callback throws during
  // that flush, the original transport error must still be thrown.
  const networkError = new TypeError('connection reset');
  let reads = 0;
  let recoveryCalls = 0;
  const stream2 = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        if (reads === 0) {
          reads++;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(first)}\n\n`)
          );
        } else if (reads === 1) {
          reads++;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(second)}\n\n`)
          );
        } else {
          controller.error(networkError);
        }
      }
    },
    { highWaterMark: 0 }
  );

  await assert.rejects(
    readStreamData(
      stream2.getReader(),
      new TextDecoder('utf-8', { fatal: true }),
      () => {
        recoveryCalls++;
        if (recoveryCalls === 2) throw new Error('secondary callback failure');
      },
      200
    ),
    (err) => err === networkError
  );
  assert.equal(recoveryCalls, 2);
});

test('non-abort transport failure discards incomplete buffered frames', async () => {
  const received: unknown[] = [];
  const networkError = new TypeError('truncated stream');
  let reads = 0;

  const stream = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        if (reads === 0) {
          reads++;
          controller.enqueue(
            encoder.encode('data: {"choices":[{"delta":{"content":"partial"')
          );
        } else {
          controller.error(networkError);
        }
      }
    },
    { highWaterMark: 0 }
  );

  await assert.rejects(
    readStreamData(
      stream.getReader(),
      new TextDecoder('utf-8', { fatal: true }),
      (event) => received.push(event),
      50
    ),
    (err) => err === networkError
  );

  assert.deepEqual(received, []);
});

test('callback failures on trailing throttled flushes reject readStreamData and cancel the reader', async () => {
  const first = delta('A');
  const second = delta('B');
  const trailingError = new Error('trailing consumer failure');
  let reads = 0;
  let calls = 0;
  let cancelled = false;
  let cancelReason: unknown;

  const stream = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        if (reads === 0) {
          reads++;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(first)}\n\n`)
          );
        } else if (reads === 1) {
          reads++;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(second)}\n\n`)
          );
        } else {
          // Stay pending longer than the throttle delay so the trailing timer
          // fires while reader.read() is awaiting.
          return new Promise<void>(() => {});
        }
      },
      cancel(reason) {
        cancelled = true;
        cancelReason = reason;
      }
    },
    { highWaterMark: 0 }
  );

  await assert.rejects(
    readStreamData(
      stream.getReader(),
      new TextDecoder('utf-8', { fatal: true }),
      () => {
        calls++;
        if (calls === 2) throw trailingError;
      },
      30
    ),
    (err) => err === trailingError
  );

  assert.equal(calls, 2);
  assert.equal(cancelled, true);
  assert.equal(cancelReason, trailingError);
});
