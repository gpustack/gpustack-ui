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
