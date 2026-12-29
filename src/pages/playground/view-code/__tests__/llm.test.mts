import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import test, { mock } from 'node:test';

mock.module(new URL('../../apis/index.ts', import.meta.url).href, {
  namedExports: {
    MODEL_PROXY: '/model/proxy',
    OPENAI_COMPATIBLE: 'v1'
  }
});

const dom = new JSDOM('<!doctype html>', { url: 'http://localhost:8080/' });
Object.defineProperty(globalThis, 'window', {
  configurable: true,
  value: dom.window
});

test('generateLLMCode omits tools when disabled and prints tool_calls fallback when enabled', async () => {
  const { generateLLMCode } = await import('../llm');

  const plain = generateLLMCode({
    api: '/v1/chat/completions',
    parameters: {
      model: 'qwen2.5-7b',
      messages: [{ role: 'user', content: 'Hello' }]
    }
  });
  assert.doesNotMatch(plain.curlCode, /"tools"/);
  assert.match(
    plain.pythonCode,
    /print\(response\.choices\[0\]\.message\.content\)/
  );
  assert.match(
    plain.nodeJsCode,
    /console\.log\(response\.choices\[0\]\.message\.content\);/
  );

  const withTools = generateLLMCode({
    api: '/v1/chat/completions',
    parameters: {
      model: 'qwen2.5-7b',
      tools: [
        {
          type: 'function',
          function: {
            name: 'calculator',
            description: 'Math',
            strict: true,
            parameters: {
              type: 'object',
              properties: {},
              additionalProperties: false
            }
          }
        }
      ],
      tool_choice: 'required',
      messages: [{ role: 'user', content: 'Compute 2+2' }]
    }
  });
  assert.match(withTools.curlCode, /"tools"/);
  assert.match(withTools.curlCode, /"strict": true/);
  assert.match(withTools.curlCode, /"tool_choice": "required"/);
  assert.match(withTools.pythonCode, /"strict": True/);
  assert.match(withTools.nodeJsCode, /"strict": true/);

  const nonFinite = generateLLMCode({
    api: '/v1/chat/completions',
    parameters: {
      model: 'qwen2.5-7b',
      temperature: Number.POSITIVE_INFINITY,
      messages: [{ role: 'user', content: 'Hi' }]
    }
  });
  assert.match(nonFinite.pythonCode, /temperature=None/);
  assert.doesNotMatch(nonFinite.pythonCode, /temperature=Infinity/);
  assert.match(
    withTools.pythonCode,
    /print\(response\.choices\[0\]\.message\.tool_calls or response\.choices\[0\]\.message\.content\)/
  );
  assert.match(
    withTools.nodeJsCode,
    /console\.log\(response\.choices\[0\]\.message\.tool_calls \|\| response\.choices\[0\]\.message\.content\);/
  );
});
