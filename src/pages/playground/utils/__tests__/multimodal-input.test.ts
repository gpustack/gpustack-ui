import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_IMAGE_FILE_SIZE_BYTES,
  buildContentParts,
  buildEmbeddingRequestPayload,
  buildRerankDocumentsPayload,
  buildRerankQueryPayload,
  formatEmbeddingPointLabel,
  hasMultimodalContent,
  isValidImageUrl,
  replaceSingleImage,
  sanitizeBase64ForViewCode,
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
