import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_IMAGE_FILE_SIZE_BYTES,
  buildContentParts,
  buildEmbeddingRequestPayload,
  buildRerankDocumentsPayload,
  buildRerankQueryPayload,
  buildSGLangEmbeddingPayload,
  buildSGLangRerankDocumentsPayload,
  buildSGLangRerankQueryPayload,
  buildSingleEmbeddingMessagesPayload,
  formatEmbeddingPointLabel,
  hasMultimodalContent,
  isValidImageUrl,
  mergeEmbeddingResponses,
  replaceSingleImage,
  sanitizeBase64ForViewCode,
  shouldFallbackEmbeddingBatch,
  shouldFallbackEmbeddingToSGLang,
  shouldFallbackRerankToSGLang,
  validateImageFile
} from '../multimodal-input';

test('hasMultimodalContent handles text, whitespace, and images', () => {
  assert.equal(hasMultimodalContent({ content: '' }), false);
  assert.equal(hasMultimodalContent({ content: '   ' }), false);
  assert.equal(hasMultimodalContent({ content: 'hello' }), true);
  assert.equal(
    hasMultimodalContent({
      content: '',
      imgs: [{ uid: 1, dataUrl: 'https://example.com/a.png' }]
    }),
    true
  );
});

test('validateImageFile enforces allowed formats and 1MB size limit', () => {
  assert.equal(
    validateImageFile({ type: 'image/png', size: MAX_IMAGE_FILE_SIZE_BYTES }),
    null
  );
  assert.equal(validateImageFile({ type: 'image/webp', size: 1024 }), null);
  assert.equal(
    validateImageFile({
      type: 'image/jpeg',
      size: MAX_IMAGE_FILE_SIZE_BYTES + 1
    }),
    'size'
  );
  assert.equal(validateImageFile({ type: 'image/gif', size: 1024 }), 'format');
  assert.equal(
    validateImageFile({ type: 'application/pdf', size: 1024 }),
    'format'
  );
});

test('isValidImageUrl accepts http, https, and base64 image data URLs', () => {
  assert.equal(isValidImageUrl('https://example.com/a.png'), true);
  assert.equal(isValidImageUrl('http://127.0.0.1:8000/img.jpg'), true);
  assert.equal(
    isValidImageUrl('data:image/png;base64,iVBORw0KGgoAAAANSUhEUg=='),
    true
  );
  assert.equal(isValidImageUrl(''), false);
  assert.equal(isValidImageUrl('not-a-url'), false);
  assert.equal(isValidImageUrl('javascript:alert(1)'), false);
  assert.equal(isValidImageUrl('ftp://example.com/a.png'), false);
});

test('buildContentParts orders image parts before text part', () => {
  const parts = buildContentParts({
    content: 'A dog on a beach',
    imgs: [
      { uid: 1, dataUrl: 'https://example.com/1.png' },
      { uid: 2, dataUrl: 'https://example.com/2.png' }
    ]
  });
  assert.deepEqual(parts, [
    { type: 'image_url', image_url: { url: 'https://example.com/1.png' } },
    { type: 'image_url', image_url: { url: 'https://example.com/2.png' } },
    { type: 'text', text: 'A dog on a beach' }
  ]);
});

test('buildEmbeddingRequestPayload returns string input array when text-only', () => {
  const res = buildEmbeddingRequestPayload([
    { uid: 1, content: 'hello', name: '1', role: 'user' },
    { uid: 2, content: '   ', name: '2', role: 'user' },
    { uid: 3, content: 'world', name: '3', role: 'user' }
  ]);
  assert.equal(res.isMultimodal, false);
  assert.equal(res.validItems.length, 2);
  assert.deepEqual(res.payload, { input: ['hello', 'world'] });
});

test('buildEmbeddingRequestPayload emits 2D messages batch when any item has images', () => {
  const res = buildEmbeddingRequestPayload([
    {
      uid: 1,
      content: '',
      imgs: [{ uid: 'i1', dataUrl: 'https://example.com/cat.png' }],
      name: '1',
      role: 'user'
    },
    {
      uid: 2,
      content: 'a cat in snow',
      imgs: [{ uid: 'i2', dataUrl: 'https://example.com/snow.png' }],
      name: '2',
      role: 'user'
    },
    {
      uid: 3,
      content: 'plain text row',
      name: '3',
      role: 'user'
    }
  ]);

  assert.equal(res.isMultimodal, true);
  assert.equal(res.validItems.length, 3);
  assert.deepEqual(res.payload, {
    messages: [
      [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: { url: 'https://example.com/cat.png' }
            }
          ]
        }
      ],
      [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: { url: 'https://example.com/snow.png' }
            },
            { type: 'text', text: 'a cat in snow' }
          ]
        }
      ],
      [
        {
          role: 'user',
          content: [{ type: 'text', text: 'plain text row' }]
        }
      ]
    ]
  });
});

test('buildSingleEmbeddingMessagesPayload creates single conversation fallback', () => {
  const payload = buildSingleEmbeddingMessagesPayload({
    uid: 1,
    content: 'caption',
    imgs: [{ uid: 'i1', dataUrl: 'https://example.com/a.png' }],
    name: '1',
    role: 'user'
  });
  assert.deepEqual(payload, {
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: { url: 'https://example.com/a.png' }
          },
          { type: 'text', text: 'caption' }
        ]
      }
    ]
  });
});

test('shouldFallbackEmbeddingBatch only triggers on vLLM messages-batch schema 400/422 errors', () => {
  // FastAPI / Pydantic structured 422 from vLLM < v0.24.0
  assert.equal(
    shouldFallbackEmbeddingBatch({
      response: {
        status: 422,
        data: {
          detail: [
            {
              type: 'dict_type',
              loc: ['body', 'messages', 0],
              msg: 'Input should be a valid dictionary'
            }
          ]
        }
      }
    }),
    true
  );
  // vLLM OpenAI-formatted 400 string error
  assert.equal(
    shouldFallbackEmbeddingBatch({
      response: {
        status: 400,
        data: {
          error: {
            message:
              '1 validation error for EmbeddingChatRequest\nmessages.0\n  Input should be a valid dictionary'
          }
        }
      }
    }),
    true
  );
  // Non-schema 400 errors (text-only model, bad image, external provider) must NOT retry
  assert.equal(
    shouldFallbackEmbeddingBatch({
      response: {
        status: 400,
        data: { error: { message: 'MultiModal inputs are not supported' } }
      }
    }),
    false
  );
  assert.equal(
    shouldFallbackEmbeddingBatch({
      response: {
        status: 400,
        data: { error: { message: 'Failed to fetch image from URL' } }
      }
    }),
    false
  );
  assert.equal(
    shouldFallbackEmbeddingBatch({
      response: {
        status: 400,
        data: { error: { message: "Missing required parameter: 'input'" } }
      }
    }),
    false
  );
  assert.equal(
    shouldFallbackEmbeddingBatch({
      response: {
        status: 500,
        data: { detail: 'messages Input should be a valid dictionary' }
      }
    }),
    false
  );
  assert.equal(
    shouldFallbackEmbeddingBatch({
      code: 'ERR_CANCELED',
      response: {
        status: 422,
        data: { detail: 'messages Input should be a valid dictionary' }
      }
    }),
    false
  );
  assert.equal(shouldFallbackEmbeddingBatch(null), false);
});

test('shouldFallbackEmbeddingToSGLang matches SGLang missing input 400/422 errors', () => {
  assert.equal(
    shouldFallbackEmbeddingToSGLang({
      response: {
        status: 400,
        data: {
          code: 400,
          message:
            "1 validation error:\n  {'type': 'missing', 'loc': ('body', 'input'), 'msg': 'Field required'}",
          object: 'error',
          type: 'Bad Request'
        }
      }
    }),
    true
  );
  assert.equal(
    shouldFallbackEmbeddingToSGLang({
      response: {
        status: 422,
        data: {
          detail: [
            { type: 'missing', loc: ['body', 'input'], msg: 'Field required' }
          ]
        }
      }
    }),
    true
  );
  assert.equal(
    shouldFallbackEmbeddingToSGLang({
      response: {
        status: 400,
        data: { error: { message: 'Failed to fetch image from URL' } }
      }
    }),
    false
  );
});

test('buildSGLangEmbeddingPayload builds SGLang MultimodalEmbeddingInput list', () => {
  const payload = buildSGLangEmbeddingPayload([
    {
      uid: 1,
      content: '',
      imgs: [{ uid: 'i1', dataUrl: 'https://example.com/a.png' }],
      name: '1',
      role: 'user'
    },
    {
      uid: 2,
      content: 'a cute cat',
      imgs: [{ uid: 'i2', dataUrl: 'https://example.com/b.png' }],
      name: '2',
      role: 'user'
    },
    {
      uid: 3,
      content: 'text only',
      name: '3',
      role: 'user'
    }
  ]);
  assert.deepEqual(payload, {
    input: [
      { image: 'https://example.com/a.png' },
      { text: 'a cute cat', image: 'https://example.com/b.png' },
      { text: 'text only' }
    ]
  });
});

test('SGLang rerank helpers unwrap content wrapper and detect schema mismatch', () => {
  assert.deepEqual(
    buildSGLangRerankQueryPayload('find cat', [
      { uid: 'q1', dataUrl: 'https://example.com/q.png' }
    ]),
    [
      { type: 'image_url', image_url: { url: 'https://example.com/q.png' } },
      { type: 'text', text: 'find cat' }
    ]
  );
  assert.deepEqual(
    buildSGLangRerankDocumentsPayload([
      {
        uid: 1,
        content: '',
        imgs: [{ uid: 'd1', dataUrl: 'https://example.com/d.png' }],
        name: '1',
        role: 'user'
      },
      {
        uid: 2,
        content: 'plain doc',
        name: '2',
        role: 'user'
      }
    ]),
    [
      [{ type: 'image_url', image_url: { url: 'https://example.com/d.png' } }],
      'plain doc'
    ]
  );
  assert.equal(
    shouldFallbackRerankToSGLang({
      response: {
        status: 400,
        data: {
          message:
            "1 validation error:\n  {'type': 'list_type', 'loc': ('body', 'documents', 0), 'msg': 'Input should be a valid list'}"
        }
      }
    }),
    true
  );
  assert.equal(
    shouldFallbackRerankToSGLang({
      response: {
        status: 400,
        data: { message: 'MultiModalParam is not supported for this model' }
      }
    }),
    false
  );
});

test('mergeEmbeddingResponses re-indexes embeddings and aggregates token usage', () => {
  const merged = mergeEmbeddingResponses([
    {
      data: [{ index: 0, object: 'embedding', embedding: [0.1, 0.2] }],
      usage: { prompt_tokens: 10, total_tokens: 10 }
    },
    {
      data: [{ index: 0, object: 'embedding', embedding: [0.3, 0.4] }],
      usage: { prompt_tokens: 25, total_tokens: 25 }
    }
  ]);

  assert.deepEqual(merged, {
    data: [
      { index: 0, object: 'embedding', embedding: [0.1, 0.2] },
      { index: 1, object: 'embedding', embedding: [0.3, 0.4] }
    ],
    usage: { prompt_tokens: 35, total_tokens: 35 }
  });
});

test('buildRerankQueryPayload supports text, image, and mixed queries', () => {
  assert.equal(buildRerankQueryPayload('slm markdown', []), 'slm markdown');
  assert.deepEqual(
    buildRerankQueryPayload('', [
      { uid: 1, dataUrl: 'https://example.com/q.png' }
    ]),
    {
      content: [
        { type: 'image_url', image_url: { url: 'https://example.com/q.png' } }
      ]
    }
  );
  assert.deepEqual(
    buildRerankQueryPayload('find matching chart', [
      { uid: 1, dataUrl: 'https://example.com/q.png' }
    ]),
    {
      content: [
        { type: 'image_url', image_url: { url: 'https://example.com/q.png' } },
        { type: 'text', text: 'find matching chart' }
      ]
    }
  );
});

test('buildRerankDocumentsPayload emits vLLM v0.16+ ScoreMultiModalParam array when images exist', () => {
  const textOnly = buildRerankDocumentsPayload([
    { uid: 1, content: 'doc A', name: '1', role: 'user' },
    { uid: 2, content: 'doc B', name: '2', role: 'user' }
  ]);
  assert.equal(textOnly.isMultimodal, false);
  assert.deepEqual(textOnly.documents, ['doc A', 'doc B']);

  const mixed = buildRerankDocumentsPayload([
    {
      uid: 1,
      content: '',
      imgs: [{ uid: 'i1', dataUrl: 'https://example.com/1.png' }],
      name: '1',
      role: 'user'
    },
    {
      uid: 2,
      content: 'text doc',
      name: '2',
      role: 'user'
    }
  ]);
  assert.equal(mixed.isMultimodal, true);
  assert.deepEqual(mixed.documents, [
    {
      content: [
        { type: 'image_url', image_url: { url: 'https://example.com/1.png' } }
      ]
    },
    {
      content: [{ type: 'text', text: 'text doc' }]
    }
  ]);
});

test('sanitizeBase64ForViewCode truncates long data URLs while keeping remote URLs intact', () => {
  const longBase64 = `data:image/png;base64,${'A'.repeat(200)}`;
  const remoteUrl = 'https://example.com/preview.png';
  const sanitized = sanitizeBase64ForViewCode({
    query: {
      content: [
        { type: 'image_url', image_url: { url: longBase64 } },
        { type: 'image_url', image_url: { url: remoteUrl } }
      ]
    }
  });
  assert.equal(
    sanitized.query.content[0].image_url.url,
    'data:image/png;base64,<BASE64_IMAGE_DATA>'
  );
  assert.equal(sanitized.query.content[1].image_url.url, remoteUrl);
});

test('replaceSingleImage keeps only the latest valid image with thumbnail size', () => {
  const replaced = replaceSingleImage(
    [
      { uid: 'a', dataUrl: 'https://example.com/a.png' },
      { uid: 'b', dataUrl: 'https://example.com/b.png' }
    ],
    { width: 40, height: 40 }
  );
  assert.deepEqual(replaced, [
    {
      uid: 'b',
      dataUrl: 'https://example.com/b.png',
      width: 40,
      height: 40
    }
  ]);
  assert.deepEqual(replaceSingleImage([]), []);
});

test('formatEmbeddingPointLabel distinguishes image-only and mixed points', () => {
  assert.equal(formatEmbeddingPointLabel({ content: 'hello' }, 0), 'hello');
  assert.equal(
    formatEmbeddingPointLabel(
      { content: '', imgs: [{ uid: 1, dataUrl: 'https://example.com/a.png' }] },
      0
    ),
    'Image #1'
  );
  assert.equal(
    formatEmbeddingPointLabel(
      {
        content: '',
        imgs: [
          { uid: 1, dataUrl: 'https://example.com/a.png' },
          { uid: 2, dataUrl: 'https://example.com/b.png' }
        ]
      },
      2
    ),
    'Image #3 (2)'
  );
  assert.equal(
    formatEmbeddingPointLabel(
      {
        content: 'sunset dog',
        imgs: [{ uid: 1, dataUrl: 'https://example.com/a.png' }]
      },
      1
    ),
    '[Image] sunset dog'
  );
});
