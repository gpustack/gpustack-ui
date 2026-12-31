import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildUpdate, supportedSettings, validateDraft } from '../config/draft';
import type { Setting } from '../config/types';

test('only advertised general fields are usable, without an enable or test action', () => {
  assert.deepEqual(
    supportedSettings([
      {
        key: 'server_external_url',
        fields: ['enabled', 'future'],
        supports_test: true
      },
      {
        key: 'server_logging',
        fields: ['enabled', 'log_level', 'debug'],
        supports_test: true
      },
      { key: 'log_export', fields: ['endpoint'], supports_test: true }
    ]),
    [{ key: 'server_logging', fields: ['log_level'], supports_test: false }]
  );
});

test('external address excludes loopback hosts and accepts HTTPS behind a proxy', () => {
  const key = 'server_external_url';
  const base: Setting = {
    key,
    value: {},
    revision: 0,
    source: 'default',
    editable: true,
    secrets_set: []
  };
  for (const url of [
    'https://localhost:9000',
    'https://127.0.0.1',
    'https://[::1]',
    'https://console.example:08443/prefix',
    'https://console.example:/prefix',
    'https://console.example/path"test',
    'https://console.example/a;b/c',
    'https://console.example/a/../b',
    'https://console.example/a%2Fb'
  ]) {
    assert.equal(
      validateDraft(base, [key], { [key]: url })[key],
      'invalidExternalUrl'
    );
  }
  for (const url of [
    'https://console.example/gpu',
    'HTTPS://GPU.EXAMPLE:8443/My-Proxy/v1/',
    'https://[2001:db8::1]:443/gpu'
  ]) {
    assert.deepEqual(validateDraft(base, [key], { [key]: url }), {});
  }
});

test('registry accepts a host with an optional port and project, or an explicit clear', () => {
  const key = 'system_default_container_registry';
  const base: Setting = {
    key,
    value: {},
    revision: 0,
    source: 'default',
    editable: true,
    secrets_set: []
  };
  for (const value of [
    null,
    'registry.example.org',
    'localhost',
    'harbor:5000/team',
    '192.168.1.100:8080/project'
  ]) {
    assert.deepEqual(validateDraft(base, [key], { [key]: value }), {});
  }
  for (const value of [
    'https://example.org',
    'user:pass@registry.example.org',
    '/team',
    'bad host',
    'harbor/project',
    'registry.example.org:65536/team',
    'host/project?query'
  ]) {
    assert.equal(
      validateDraft(base, [key], { [key]: value })[key],
      'invalidRegistry'
    );
  }
});

test('provider egress allowlist validates entries and tracks array and strict diffs', () => {
  const key = 'provider_test_egress_allowlist';
  const fields = [key, 'strict'];
  const base: Setting = {
    key,
    value: { [key]: ['10.0.1.0/24'], strict: false },
    revision: 2,
    source: 'settings',
    editable: true,
    secrets_set: []
  };

  assert.deepEqual(
    supportedSettings([{ key, fields: [key, 'strict'], supports_test: true }]),
    [{ key, fields, supports_test: false }]
  );

  // Unchanged array (different reference) produces no diff.
  assert.deepEqual(
    buildUpdate(base, fields, { [key]: ['10.0.1.0/24'], strict: false }),
    { expected_revision: 2, changes: {} }
  );

  // Adding an entry or flipping strict produces minimal diff.
  assert.deepEqual(
    buildUpdate(base, fields, {
      [key]: ['10.0.1.0/24', 'vllm.internal.corp'],
      strict: true
    }),
    {
      expected_revision: 2,
      changes: {
        [key]: ['10.0.1.0/24', 'vllm.internal.corp'],
        strict: true
      }
    }
  );

  for (const valid of [
    [],
    [
      '10.0.1.0/24',
      '192.168.10.20',
      '127.0.0.1',
      'vllm.internal.corp',
      'fc00::/7'
    ]
  ]) {
    assert.deepEqual(validateDraft(base, fields, { [key]: valid }), {});
  }

  for (const invalid of [
    '0.0.0.0/0',
    '::/0',
    '169.254.169.254',
    '169.254.0.0/16',
    'fe80::1',
    'fd00:ec2::254',
    '100.100.100.200',
    'https://api.openai.com',
    'api.openai.com:443',
    '*.example.com'
  ]) {
    assert.equal(
      validateDraft(base, fields, { [key]: [invalid] })[key],
      'invalidEgressAllowlist'
    );
  }
});
