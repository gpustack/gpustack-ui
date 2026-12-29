import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

mock.module('@/config', {
  namedExports: {
    PageAction: { CREATE: 'create', EDIT: 'edit', COPY: 'copy' }
  }
});

const {
  buildProviderSubmitPayload,
  default: serializeApiTokens,
  hasProviderDestinationChanged,
  hasRetainedStoredTokens,
  isSavedTokenless,
  isStoredTokenHash,
  normalizeDestinationUrl
} = await import('../serialize-api-tokens.ts');

// Regression fixture for gpustack/gpustack#6855: a tokenless provider
// (self-hosted, no-auth endpoint) must omit api_tokens on submit — the
// backend validator rejects an explicit empty array.
const tokenlessValues: any = {
  name: 'npu-bge-120-emb',
  api_key: '',
  api_tokens: [],
  config: { type: 'openai', openaiCustomUrl: 'http://192.168.10.120:8101/v1' },
  models: [{ name: 'bge-m3-npu', category: 'embedding', accessible: null }]
};

const tokenlessProvider: any = {
  id: 1,
  name: 'npu-bge-120-emb',
  api_tokens: [],
  config: { type: 'openai' }
};

test('tokenless providers omit api_tokens instead of sending []', () => {
  for (const action of ['create', 'edit', 'copy']) {
    assert.equal(
      serializeApiTokens(tokenlessValues, tokenlessProvider, action),
      undefined
    );
  }
  // whitespace-only credentials count as tokenless too
  assert.equal(
    serializeApiTokens(
      { ...tokenlessValues, api_key: '  ', api_tokens: [' '] } as any,
      tokenlessProvider,
      'create'
    ),
    undefined
  );
});

test('real tokens still serialize (create: input, edit: hash passthrough)', () => {
  assert.deepEqual(
    serializeApiTokens(
      { ...tokenlessValues, api_key: 'sk-new' } as any,
      undefined,
      'create'
    ),
    [{ input: 'sk-new' }]
  );
  assert.deepEqual(
    serializeApiTokens(
      { ...tokenlessValues, api_key: 'hash-1', api_tokens: ['hash-2'] } as any,
      { ...tokenlessProvider, api_tokens: [{ hash: 'hash-1' }, { hash: 'x' }] },
      'edit'
    ),
    [{ hash: 'hash-1' }, { input: 'hash-2' }]
  );
});

test('the final request JSON omits api_tokens and api_key for tokenless providers (create/edit/copy)', () => {
  for (const action of ['create', 'edit', 'copy']) {
    const payload = buildProviderSubmitPayload(
      tokenlessValues,
      tokenlessProvider,
      action,
      {}
    );
    const json = JSON.parse(JSON.stringify(payload));
    assert.ok(!('api_tokens' in json), `${action}: api_tokens must be omitted`);
    assert.ok(!('api_key' in json), `${action}: raw api_key must not leak`);
    assert.equal(json.config.openaiCustomUrl, 'http://192.168.10.120:8101/v1');
    assert.deepEqual(json.models, [
      { name: 'bge-m3-npu', category: 'embedding', accessible: null }
    ]);
    if (action === 'copy') {
      assert.equal(json.clone_from_id, 1);
    } else {
      assert.ok(!('clone_from_id' in json));
    }
  }
});

test('the final request JSON carries serialized tokens when a key exists', () => {
  const json = JSON.parse(
    JSON.stringify(
      buildProviderSubmitPayload(
        { ...tokenlessValues, api_key: 'sk-new', api_tokens: [''] } as any,
        undefined,
        'create',
        {}
      )
    )
  );
  assert.deepEqual(json.api_tokens, [{ input: 'sk-new' }]);
  assert.ok(!('api_key' in json));
});

test('isSavedTokenless gates pull/test for saved tokenless providers only', () => {
  assert.equal(isSavedTokenless('edit', tokenlessProvider, ''), true);
  assert.equal(isSavedTokenless('copy', tokenlessProvider, undefined), true);
  // create flow, a typed key, or a provider with stored tokens are all fine
  assert.equal(isSavedTokenless('create', tokenlessProvider, ''), false);
  assert.equal(isSavedTokenless('edit', tokenlessProvider, 'sk-typed'), false);
  assert.equal(
    isSavedTokenless(
      'edit',
      { ...tokenlessProvider, api_tokens: [{ hash: 'h' }] },
      ''
    ),
    false
  );
});

test('clearing keys on EDIT of a previously keyed provider sends explicit empty api_tokens array', () => {
  const keyedProvider: any = {
    id: 2,
    name: 'openai-keyed',
    api_tokens: [{ hash: 'hash-1' }],
    config: { type: 'openai' }
  };

  assert.deepEqual(
    serializeApiTokens(tokenlessValues, keyedProvider, 'edit'),
    []
  );
  const editJson = JSON.parse(
    JSON.stringify(
      buildProviderSubmitPayload(tokenlessValues, keyedProvider, 'edit', {})
    )
  );
  assert.deepEqual(editJson.api_tokens, []);

  // COPY with cleared keys still omits api_tokens so a tokenless clone is created.
  assert.equal(
    serializeApiTokens(tokenlessValues, keyedProvider, 'copy'),
    undefined
  );
});

test('normalizeDestinationUrl canonicalizes formatting while preserving security-sensitive differences', () => {
  assert.equal(
    normalizeDestinationUrl('https://API.OPENAI.COM:443/v1/'),
    normalizeDestinationUrl('https://api.openai.com/v1')
  );
  assert.equal(
    normalizeDestinationUrl('http://proxy.internal:80/'),
    normalizeDestinationUrl('http://proxy.internal')
  );
  assert.notEqual(
    normalizeDestinationUrl('https://api.openai.com/v1;evil'),
    normalizeDestinationUrl('https://api.openai.com/v1')
  );
  assert.notEqual(
    normalizeDestinationUrl('https://api.open\tai.com/v1'),
    normalizeDestinationUrl('https://api.openai.com/v1')
  );
  assert.notEqual(
    normalizeDestinationUrl('https://:@api.openai.com/v1'),
    normalizeDestinationUrl('https://api.openai.com/v1')
  );
  assert.notEqual(
    normalizeDestinationUrl('https://@api.openai.com/v1'),
    normalizeDestinationUrl('https://api.openai.com/v1')
  );
});

test('hasProviderDestinationChanged detects endpoint, provider type, proxy, and extra-config changes', () => {
  const storedOpenAI: any = {
    id: 1,
    api_tokens: [{ hash: 'hash-1' }],
    config: { type: 'openai' },
    proxy_url: null
  };

  // Default OpenAI and explicit official URL match; non-destination fields match.
  assert.equal(
    hasProviderDestinationChanged(
      storedOpenAI,
      { type: 'openai', openaiCustomUrl: 'https://API.OPENAI.COM:443/v1/' },
      null
    ),
    false
  );
  assert.equal(
    hasProviderDestinationChanged(
      storedOpenAI,
      { type: 'openai', responseJsonSchema: { type: 'object' } },
      null
    ),
    false
  );

  // Endpoint URL, proxy URL, type, or unknown extra keys trigger destination change.
  assert.equal(
    hasProviderDestinationChanged(
      storedOpenAI,
      { type: 'openai', openaiCustomUrl: 'http://attacker.invalid/v1' },
      null
    ),
    true
  );
  assert.equal(
    hasProviderDestinationChanged(
      storedOpenAI,
      { type: 'openai' },
      'http://attacker-proxy.invalid:8080'
    ),
    true
  );
  assert.equal(
    hasProviderDestinationChanged(storedOpenAI, { type: 'deepseek' }, null),
    true
  );
  assert.equal(
    hasProviderDestinationChanged(
      storedOpenAI,
      { type: 'openai', providerDomain: 'attacker.invalid' },
      null
    ),
    true
  );

  // Claude non-endpoint change vs endpoint change.
  const storedClaude: any = {
    id: 2,
    api_tokens: [{ hash: 'hash-1' }],
    config: { type: 'claude', claudeVersion: '2023-06-01' },
    proxy_url: 'http://corp-proxy.internal:8080'
  };
  assert.equal(
    hasProviderDestinationChanged(
      storedClaude,
      { type: 'claude', claudeVersion: '2024-01-01' },
      'http://CORP-PROXY.INTERNAL:8080/'
    ),
    false
  );
  assert.equal(
    hasProviderDestinationChanged(
      storedClaude,
      { type: 'claude', claudeCustomUrl: 'https://api.anthropic.com/;evil' },
      'http://corp-proxy.internal:8080'
    ),
    true
  );
  assert.equal(
    hasProviderDestinationChanged(storedClaude, { type: 'claude' }, null),
    true
  );

  // Cloudflare account ID change.
  const storedCloudflare: any = {
    id: 3,
    api_tokens: [{ hash: 'hash-1' }],
    config: { type: 'cloudflare', cloudflareAccountId: 'acct-1' },
    proxy_url: null
  };
  assert.equal(
    hasProviderDestinationChanged(
      storedCloudflare,
      { type: 'cloudflare', cloudflareAccountId: 'acct-2' },
      null
    ),
    true
  );
});

test('hasRetainedStoredTokens and isStoredTokenHash track primary and fallback hashes', () => {
  const provider: any = {
    id: 1,
    api_tokens: [{ hash: 'hash-primary' }, { hash: 'hash-fallback' }],
    config: { type: 'openai' }
  };

  assert.equal(isStoredTokenHash('hash-primary', provider), true);
  assert.equal(isStoredTokenHash('sk-new', provider), false);

  assert.equal(
    hasRetainedStoredTokens(
      { api_key: 'hash-primary', api_tokens: [] },
      provider,
      'edit'
    ),
    true
  );
  assert.equal(
    hasRetainedStoredTokens(
      { api_key: 'sk-new', api_tokens: ['hash-fallback'] },
      provider,
      'copy'
    ),
    true
  );
  assert.equal(
    hasRetainedStoredTokens(
      { api_key: 'sk-new', api_tokens: ['sk-backup'] },
      provider,
      'edit'
    ),
    false
  );
  assert.equal(
    hasRetainedStoredTokens({ api_key: '', api_tokens: [] }, provider, 'edit'),
    false
  );
});
