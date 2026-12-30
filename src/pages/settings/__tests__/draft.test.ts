import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groupFields } from '../config';
import {
  availableProviders,
  buildUpdate,
  callbackUrl,
  editDraft,
  editable,
  initialDraft,
  supportedSettings,
  validateDraft
} from '../config/draft';
import type { Setting, Values } from '../config/types';

const auth: Setting = {
  key: 'authentication',
  revision: 7,
  source: 'settings',
  editable: true,
  secrets_set: ['oidc_client_secret'],
  value: {
    enabled: true,
    provider: 'oidc',
    external_auth_provider_name: 'Login',
    external_auth_name: 'name',
    external_auth_default_inactive: true,
    oidc_issuer: 'https://issuer.example',
    oidc_client_id: 'console',
    oidc_redirect_uri: 'https://ui.example/auth/oidc/callback',
    oidc_pkce: true,
    oidc_client_secret: 'redacted',
    _openid_configuration: 'hidden',
    cas_server_url: 'https://inactive.example'
  }
};
const fields = groupFields.authentication;
const origin = 'https://ui.example';
const trace: Setting = {
  ...auth,
  key: 'trace_export',
  value: { enabled: true, endpoint: 'old.example:4317', tls: true },
  secrets_set: ['authorization']
};

test('directory intersects local groups and fields and preserves test capability', () => {
  const catalog = supportedSettings([
    {
      key: 'log_query',
      fields: ['url', 'unknown', 'enabled'],
      supports_test: false
    },
    {
      key: 'authentication',
      fields: ['provider', 'enabled', 'cas_server_url', 'private'],
      supports_test: true
    },
    {
      key: 'trace_export',
      fields: ['enabled', 'unknown'],
      supports_test: true
    },
    {
      key: 'future' as Setting['key'],
      fields: ['unknown'],
      supports_test: true
    }
  ]);
  assert.deepEqual(
    catalog.map((item) => item.key),
    ['authentication', 'log_query']
  );
  assert.deepEqual(availableProviders(catalog[0].fields), ['cas']);
  assert.deepEqual(catalog[1], {
    key: 'log_query',
    fields: ['enabled', 'url'],
    supports_test: false
  });
  assert.equal(editable({ ...auth, source: 'deployment' }), false);
  assert.equal(editable({ ...trace, editable: false }), false);
});

test('same-provider changes are sparse, preserve false and exclude secrets, private and unsupported fields', () => {
  const draft = initialDraft(auth, fields);
  assert.equal('oidc_client_secret' in draft, false);
  assert.equal('_openid_configuration' in draft, false);
  assert.equal('cas_server_url' in draft, false);
  assert.deepEqual(buildUpdate(auth, fields, draft), {
    expected_revision: 7,
    changes: {}
  });
  assert.deepEqual(
    buildUpdate(auth, fields, {
      ...draft,
      oidc_pkce: false,
      external_auth_name: null,
      unknown: 'bad',
      cas_avatar_attribute: 'bad'
    }).changes,
    { oidc_pkce: false, external_auth_name: null }
  );
  assert.deepEqual(validateDraft(auth, fields, draft), {});
  const disabled = editDraft(
    auth,
    fields,
    { ...draft, oidc_issuer: 'other', oidc_client_secret: 'new' },
    'enabled',
    false,
    origin
  );
  assert.deepEqual(buildUpdate(auth, fields, disabled).changes, {
    enabled: false
  });
  assert.deepEqual(
    buildUpdate(auth, fields, { ...disabled, oidc_client_secret: null })
      .changes,
    { enabled: false, oidc_client_secret: null }
  );
});

test('switching OIDC to SAML sends the full new branch including mappings but no old secret, mask or provider fields', () => {
  const switched = editDraft(
    auth,
    fields,
    { ...initialDraft(auth, fields), oidc_client_secret: 'replacement' },
    'provider',
    'saml',
    origin
  );
  const draft: Values = {
    ...switched,
    saml_idp_server_url: 'https://saml.example/login',
    saml_sp_entity_id: 'urn:sp',
    saml_idp_entity_id: 'urn:idp',
    saml_idp_x509_cert: '-----BEGIN CERTIFICATE-----',
    external_auth_name: 'name',
    external_auth_avatar_url: 'picture'
  };
  assert.deepEqual(validateDraft(auth, fields, draft), {});
  assert.deepEqual(buildUpdate(auth, fields, draft), {
    expected_revision: 7,
    changes: {
      provider: 'saml',
      enabled: true,
      external_auth_provider_name: 'Login',
      external_auth_default_inactive: true,
      external_auth_name: 'name',
      external_auth_full_name: null,
      external_auth_avatar_url: 'picture',
      saml_idp_server_url: 'https://saml.example/login',
      saml_idp_entity_id: 'urn:idp',
      saml_idp_logout_url: null,
      saml_idp_x509_cert: '-----BEGIN CERTIFICATE-----',
      saml_sp_entity_id: 'urn:sp',
      saml_sp_acs_url: origin + '/auth/saml/callback',
      saml_sp_slo_url: null,
      saml_sp_x509_cert: null,
      saml_sp_attribute_prefix: null
    }
  });
  const cas = editDraft(
    auth,
    fields,
    { ...draft, saml_sp_private_key: 'key' },
    'provider',
    'cas',
    origin
  );
  cas.cas_server_url = 'https://cas.example';
  cas.cas_username_attribute = 'uid';
  assert.deepEqual(buildUpdate(auth, fields, cas).changes, {
    enabled: true,
    provider: 'cas',
    external_auth_provider_name: 'Login',
    external_auth_default_inactive: true,
    cas_server_url: 'https://cas.example',
    cas_callback_url: origin + '/auth/cas/callback',
    cas_validate_endpoint: '/p3/serviceValidate',
    cas_username_attribute: 'uid',
    cas_full_name_attribute: null,
    cas_avatar_attribute: null
  });
  assert.deepEqual(validateDraft(auth, fields, cas), {});
  assert.deepEqual(
    validateDraft(auth, fields, {
      ...cas,
      cas_callback_url: 'http://unsafe.example'
    }),
    { cas_callback_url: 'requiresHttps' }
  );
  assert.equal(
    validateDraft(auth, fields, {
      ...draft,
      saml_sp_x509_cert: draft.saml_idp_x509_cert
    }).saml_sp_private_key,
    'required'
  );
});

test('changing the SAML target drops an unsaved key without requiring optional signing', () => {
  const base: Setting = {
    ...auth,
    secrets_set: [],
    value: {
      enabled: true,
      provider: 'saml',
      saml_idp_server_url: 'https://saml.example/login',
      saml_idp_entity_id: 'urn:idp',
      saml_sp_entity_id: 'urn:sp',
      saml_sp_acs_url: origin + '/auth/saml/callback',
      saml_idp_x509_cert: '-----BEGIN CERTIFICATE-----'
    }
  };
  const signed = {
    ...initialDraft(base, fields),
    saml_sp_x509_cert: '-----BEGIN CERTIFICATE-----',
    saml_sp_private_key: 'draft key'
  };
  const target = 'https://other.example/login';
  const next = editDraft(
    base,
    fields,
    signed,
    'saml_idp_server_url',
    target,
    origin
  );
  assert.equal(next.saml_sp_private_key, undefined);
  assert.equal(
    validateDraft(base, fields, next).saml_sp_private_key,
    'required'
  );
  const unsigned = editDraft(
    base,
    fields,
    next,
    'saml_sp_x509_cert',
    null,
    origin
  );
  assert.deepEqual(validateDraft(base, fields, unsigned), {});
  assert.deepEqual(buildUpdate(base, fields, unsigned).changes, {
    saml_idp_server_url: target
  });
});

test('CAS can only derive a blank callback from the configured external URL', () => {
  const cas: Values = {
    enabled: true,
    provider: 'cas',
    cas_server_url: 'https://cas.example',
    cas_validate_endpoint: '/p3/serviceValidate'
  };
  const http = 'http://console.example';
  for (const [entry, external] of [
    [http, undefined],
    [origin, undefined],
    ['https://127.0.0.1', undefined],
    [origin, http]
  ] as const) {
    assert.equal(callbackUrl('cas', cas, entry, external), undefined);
    assert.equal(
      validateDraft(auth, fields, cas, external).cas_callback_url,
      'callbackRequired'
    );
  }
  assert.deepEqual(validateDraft(auth, fields, cas, origin), {});
  cas.cas_callback_url = origin + '/auth/cas/callback';
  assert.deepEqual(validateDraft(auth, fields, cas, http), {});
});

test('a new credential is bound to its target even before saving', () => {
  const draft = initialDraft(auth, fields);
  for (const [name, value] of [
    ['oidc_client_id', 'console/'],
    ['oidc_issuer', 'https://new.example'],
    ['oidc_issuer', 'https://issuer.example/tenant'],
    ['oidc_issuer', 'https://issuer.example//']
  ]) {
    const changed = editDraft(
      auth,
      fields,
      { ...draft, oidc_client_secret: 'previous' },
      name,
      value,
      origin
    );
    assert.equal(changed.oidc_client_secret, '');
    assert.ok(validateDraft(auth, fields, changed).oidc_client_secret);
    assert.equal(
      'oidc_client_secret' in buildUpdate(auth, fields, changed).changes,
      false
    );
  }
  const available = groupFields.trace_export;
  const changed = editDraft(
    trace,
    available,
    initialDraft(trace, available),
    'endpoint',
    'new.example:4317',
    origin
  );
  assert.equal(
    validateDraft(trace, available, changed).authorization,
    'newCredential'
  );
  for (const value of [null, 'Bearer replacement']) {
    const candidate = { ...changed, authorization: value };
    assert.deepEqual(validateDraft(trace, available, candidate), {});
    assert.deepEqual(buildUpdate(trace, available, candidate).changes, {
      endpoint: 'new.example:4317',
      authorization: value
    });
  }
  assert.equal(
    validateDraft(trace, available, {
      ...changed,
      authorization: 'Bearer new',
      tls: false
    }).tls,
    'requiresTls'
  );
  assert.equal(
    validateDraft(trace, available, { ...changed, endpoint: 'host:65536' })
      .endpoint,
    'hostPort'
  );
});

test('OTLP trace endpoints accept IPv4-mapped IPv6 addresses', () => {
  const value = {
    enabled: true,
    tls: true,
    endpoint: '[::ffff:10.0.0.5]:4317'
  };
  assert.deepEqual(
    validateDraft(
      { ...trace, secrets_set: [] },
      groupFields.trace_export,
      value
    ),
    {}
  );
});

test('log and Loki enforce different URL rules and never inherit Trace fields', () => {
  const log: Setting = {
    ...trace,
    key: 'log_export',
    value: { enabled: true, endpoint: 'https://log.example/v1/logs' }
  };
  const query: Setting = {
    ...trace,
    key: 'log_query',
    value: { enabled: true, url: 'https://loki.example' },
    secrets_set: []
  };
  const valid = {
    enabled: true,
    endpoint: 'https://log.example/v1/logs',
    tls: false
  };
  assert.deepEqual(validateDraft(log, groupFields.log_export, valid), {});
  assert.equal(
    validateDraft(log, groupFields.log_export, {
      ...valid,
      endpoint: 'https://log.example'
    }).endpoint,
    'logPath'
  );
  assert.equal(
    validateDraft(log, groupFields.log_export, {
      ...valid,
      endpoint: 'http://log.example/v1/logs'
    }).endpoint,
    'requiresTls'
  );
  assert.deepEqual(
    buildUpdate(query, ['enabled', 'url'], {
      ...valid,
      url: 'https://other.example',
      authorization: 'test'
    }).changes,
    { url: 'https://other.example' }
  );
  for (const url of [
    'https://user:pass@x',
    'https://x?a=b',
    'https://x#abc',
    'file:///tmp'
  ]) {
    assert.equal(
      validateDraft(query, groupFields.log_query, { enabled: true, url }).url,
      'invalidUrl'
    );
  }
});

test('an HTTP console origin cannot seed an invalid online SSO callback', () => {
  const blank = { ...auth, value: { enabled: false }, secrets_set: [] };
  const draft = editDraft(
    blank,
    fields,
    initialDraft(blank, fields),
    'enabled',
    true,
    'http://127.0.0.1:8080'
  );
  assert.equal(draft.oidc_redirect_uri, undefined);
  assert.equal(
    validateDraft(blank, fields, draft).oidc_redirect_uri,
    'required'
  );
});

test('SSO callbacks prefer saved values, then the proxy path, then usable HTTPS origins', () => {
  const blank = { ...auth, value: { enabled: false }, secrets_set: [] };
  const proxy = 'https://gateway.example/prefix/';
  for (const local of [
    'http://console.example',
    'https://127.0.0.1:17329',
    'https://127.99.0.2',
    'https://[::1]',
    'https://[::ffff:127.0.0.1]',
    'https://LOCALHOST.',
    'https://login.localhost',
    'https://user:pass@bad.example',
    'https://bad.example?x=1'
  ]) {
    const draft = editDraft(blank, fields, {}, 'enabled', true, local);
    assert.equal(draft.oidc_redirect_uri, undefined, local);
    assert.equal(callbackUrl('oidc', draft, local), undefined);
    assert.ok(
      validateDraft(blank, fields, {
        ...draft,
        oidc_redirect_uri: local + '/auth/oidc/callback'
      }).oidc_redirect_uri,
      local
    );
    assert.equal(
      callbackUrl('saml', {}, origin, local),
      origin + '/auth/saml/callback'
    );
    const cas = editDraft(blank, fields, {}, 'provider', 'cas', origin, local);
    assert.equal(cas.cas_callback_url, origin + '/auth/cas/callback', local);
    assert.equal(
      editDraft(blank, fields, {}, 'provider', 'cas', local, local)
        .cas_callback_url,
      undefined,
      local
    );
    const saml = editDraft(
      blank,
      fields,
      draft,
      'provider',
      'saml',
      local,
      proxy
    );
    assert.equal(saml.saml_sp_acs_url, proxy + 'auth/saml/callback');
    assert.equal(callbackUrl('saml', saml, origin), saml.saml_sp_acs_url);
  }
  assert.equal(
    callbackUrl('oidc', auth.value, origin, proxy),
    auth.value.oidc_redirect_uri
  );
  const cas = editDraft(blank, fields, {}, 'provider', 'cas', origin, proxy);
  assert.equal(cas.cas_callback_url, undefined);
  assert.equal(
    callbackUrl('cas', cas, origin, proxy),
    proxy + 'auth/cas/callback'
  );
});

test('Loki authorization is bound to a single HTTPS base URL and may be explicitly cleared', () => {
  const query: Setting = {
    ...trace,
    key: 'log_query',
    value: { enabled: true, url: 'https://loki.example' }
  };
  const available = groupFields.log_query;
  const draft = initialDraft(query, available);
  const changed = editDraft(
    query,
    available,
    draft,
    'url',
    'https://new.example',
    origin
  );
  assert.equal(
    validateDraft(query, available, changed).authorization,
    'newCredential'
  );
  assert.deepEqual(buildUpdate(query, available, changed).changes, {
    url: changed.url
  });
  for (const authorization of [null, 'Bearer replacement']) {
    const next = { ...changed, authorization };
    assert.deepEqual(validateDraft(query, available, next), {});
    assert.deepEqual(buildUpdate(query, available, next).changes, {
      url: changed.url,
      authorization
    });
    assert.equal(
      validateDraft(query, available, { ...next, url: 'http://loki.example' })
        .url,
      authorization ? 'requiresTls' : undefined
    );
  }
  assert.equal(
    editDraft(
      query,
      available,
      { ...draft, authorization: 'Bearer original' },
      'url',
      changed.url,
      origin
    ).authorization,
    ''
  );
});
