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

test('generateMessagesByListContent strips assistant reasoning_content, inline <think> tags, and internal tool metadata (#7358, #7357)', async () => {
  const { generateMessagesByListContent, Roles } = await import('../index');

  const serialized = generateMessagesByListContent([
    {
      uid: 1,
      role: Roles.User,
      content: 'Explain <think>tag</think> and query order A6741'
    },
    {
      uid: 2,
      role: Roles.Assistant,
      content: '',
      reasoning_content: 'I should call lookup_order for A6741.',
      tool_calls: [
        {
          id: 'call_1',
          type: 'function',
          isBuiltin: false,
          function: { name: 'lookup_order', arguments: '{"order_id":"A6741"}' }
        }
      ]
    },
    {
      uid: 3,
      role: Roles.Tool,
      tool_call_id: 'call_1',
      name: 'lookup_order',
      content: '{"status":"SHIPPED","note":"<think>keep raw tool text</think>"}'
    },
    {
      uid: 4,
      role: Roles.Assistant,
      content: '<think>unclosed reasoning only',
      tool_calls: [
        {
          id: 'call_2',
          type: 'function',
          isBuiltin: true,
          function: { name: 'calculator', arguments: '{"expression":"1+1"}' }
        }
      ]
    },
    {
      uid: 5,
      role: Roles.Tool,
      tool_call_id: 'call_2',
      name: 'calculator',
      content: '{"expression":"1+1","result":2}'
    },
    {
      uid: 6,
      role: Roles.Assistant,
      content: '<think>Final verification</think>\n\nOrder A6741 is shipped.'
    },
    {
      uid: 7,
      role: Roles.Assistant,
      content:
        'Use `<think>` tags like <think>this</think> and </think> in prompts.',
      reasoning_content: 'Structured reasoning'
    },
    {
      uid: 8,
      role: Roles.Assistant,
      content: 'Use `<think>` tags like <think>this</think> in prompts.'
    }
  ]);

  assert.deepEqual(serialized, [
    {
      role: 'user',
      content: 'Explain <think>tag</think> and query order A6741'
    },
    {
      role: 'assistant',
      content: null,
      tool_calls: [
        {
          id: 'call_1',
          type: 'function',
          function: { name: 'lookup_order', arguments: '{"order_id":"A6741"}' }
        }
      ]
    },
    {
      role: 'tool',
      tool_call_id: 'call_1',
      content: '{"status":"SHIPPED","note":"<think>keep raw tool text</think>"}'
    },
    {
      role: 'assistant',
      content: null,
      tool_calls: [
        {
          id: 'call_2',
          type: 'function',
          function: { name: 'calculator', arguments: '{"expression":"1+1"}' }
        }
      ]
    },
    {
      role: 'tool',
      tool_call_id: 'call_2',
      content: '{"expression":"1+1","result":2}'
    },
    {
      role: 'assistant',
      content: 'Order A6741 is shipped.'
    },
    {
      role: 'assistant',
      content:
        'Use `<think>` tags like <think>this</think> and </think> in prompts.'
    },
    {
      role: 'assistant',
      content: 'Use `<think>` tags like <think>this</think> in prompts.'
    }
  ]);
});
