import assert from 'node:assert/strict';
import { test } from 'node:test';
import { supportedSettings, validateDraft } from '../config/draft';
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
