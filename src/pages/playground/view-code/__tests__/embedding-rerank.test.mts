import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import test, { mock } from 'node:test';

mock.module(new URL('../../apis/index.ts', import.meta.url).href, {
  namedExports: {
    MODEL_PROXY: '/model/proxy',
    OPENAI_COMPATIBLE: 'v1'
  }
});

const dom = new JSDOM('<!doctype html>', { url: 'http://localhost:9000/' });
Object.defineProperty(globalThis, 'window', {
  configurable: true,
  value: dom.window
});

test('generateEmbeddingCode keeps OpenAI SDK for text-only embeddings', async () => {
  const { generateEmbeddingCode } = await import('../embedding');
  const { curlCode, pythonCode, nodeJsCode } = generateEmbeddingCode({
    api: '/v1/embeddings',
    parameters: {
      model: 'bge-m3',
      input: ['hello', 'world']
    }
  });
  assert.match(curlCode, /"input"/);
  assert.match(pythonCode, /client\.embeddings\.create/);
  assert.match(nodeJsCode, /openai\.embeddings\.create/);
});

test('generateEmbeddingCode emits runnable HTTP requests and truncates base64 for multimodal embeddings', async () => {
  const { generateEmbeddingCode } = await import('../embedding');
  const longBase64 = `data:image/jpeg;base64,${'B'.repeat(240)}`;
  const { curlCode, pythonCode, nodeJsCode } = generateEmbeddingCode({
    api: '/v1/embeddings',
    parameters: {
      model: 'Qwen3-VL-Embedding-2B',
      messages: [
        [
          {
            role: 'user',
            content: [
              { type: 'image_url', image_url: { url: longBase64 } },
              { type: 'text', text: 'cat' }
            ]
          }
        ]
      ]
    }
  });

  for (const snippet of [curlCode, pythonCode, nodeJsCode]) {
    assert.match(snippet, /data:image\/jpeg;base64,<BASE64_IMAGE_DATA>/);
    assert.doesNotMatch(snippet, /BBBBBBBBBB/);
  }
  assert.match(pythonCode, /requests\.post/);
  assert.match(nodeJsCode, /axios\.post/);
});

test('generateRerankCode emits Python literals and truncates base64 in multimodal query and documents', async () => {
  const { generateRerankCode } = await import('../rerank');
  const longBase64 = `data:image/png;base64,${'C'.repeat(240)}`;
  const { curlCode, pythonCode, nodeJsCode } = generateRerankCode({
    api: '/v1/rerank',
    parameters: {
      model: 'jina-reranker-m0',
      top_n: 3,
      return_documents: true,
      query: {
        content: [{ type: 'image_url', image_url: { url: longBase64 } }]
      },
      documents: [
        {
          content: [
            {
              type: 'image_url',
              image_url: { url: 'https://example.com/doc.png' }
            }
          ]
        }
      ]
    }
  });

  for (const snippet of [curlCode, pythonCode, nodeJsCode]) {
    assert.match(snippet, /data:image\/png;base64,<BASE64_IMAGE_DATA>/);
    assert.match(snippet, /https:\/\/example\.com\/doc\.png/);
    assert.doesNotMatch(snippet, /CCCCCCCCCC/);
  }
  assert.match(pythonCode, /"return_documents": True/);
  assert.doesNotMatch(pythonCode, /\b(true|false|null)\b/);
});
