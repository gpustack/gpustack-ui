import assert from 'node:assert/strict';
import test, { mock } from 'node:test';

mock.module(new URL('../../apis/index.ts', import.meta.url).href, {
  namedExports: { CREAT_IMAGE_API: '/v1/images/generations' }
});

test('generateMessagesByListContent serializes assistant tool_calls and tool role messages cleanly', async () => {
  const { generateMessagesByListContent, Roles } = await import('../index');

  const serialized = generateMessagesByListContent([
    { uid: 1, role: Roles.User, content: 'What is 6 * 7?' },
    {
      uid: 2,
      role: Roles.Assistant,
      content: '',
      tool_calls: [
        {
          id: 'call_abc',
          type: 'function',
          function: { name: 'calculator', arguments: '{"expression":"6 * 7"}' }
        }
      ]
    },
    {
      uid: 3,
      role: Roles.Tool,
      tool_call_id: 'call_abc',
      name: 'calculator',
      content: '{"expression":"6 * 7","result":42}'
    },
    { uid: 4, role: Roles.Assistant, content: 'The answer is 42.' }
  ]);

  assert.deepEqual(serialized, [
    { role: 'user', content: 'What is 6 * 7?' },
    {
      role: 'assistant',
      content: null,
      tool_calls: [
        {
          id: 'call_abc',
          type: 'function',
          function: { name: 'calculator', arguments: '{"expression":"6 * 7"}' }
        }
      ]
    },
    {
      role: 'tool',
      tool_call_id: 'call_abc',
      content: '{"expression":"6 * 7","result":42}'
    },
    { role: 'assistant', content: 'The answer is 42.' }
  ]);
});
