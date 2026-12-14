import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

// The utils read constants from the page config, which imports the app shell
// and core-ui icons; hand them the real constants instead.
mock.module(new URL('../../config/index.ts', import.meta.url).href, {
  namedExports: {
    SESSION_KEY_SOURCE: { header: 'header', bodyKey: 'bodyKey' },
    LB_GROUP_NAME_PATTERN: /^[a-z][a-z0-9-]{0,62}$/,
    LB_HEADER_MATCH_TYPE: { exact: 'exact', prefix: 'prefix' },
    LB_GROUP_CONTEXT_TYPE: { bytes: 'bytes', tokens: 'tokens' },
    LB_GROUP_AUTO_NAME: 'group-',
    LB_DEFAULT_GROUP_NAME: 'default'
  }
});

const { buildPluginsPayload, toFormPlugins } = await import('../lb-plugins.ts');

test('toFormPlugins writes an omitted enabled as on, an explicit false as off', () => {
  const form = toFormPlugins({
    lb: { mode: 'weighted', config: { enabled: true } },
    // The API's PUT examples omit `enabled`: enabled server-side.
    'least-load': { weight: 1 },
    'session-affinity': { sessionKeys: [{ header: 'session-id' }] },
    'decision-service': { enabled: false, providerId: 3 }
  });
  assert.equal(form['least-load'].enabled, true);
  assert.equal(form['session-affinity'].enabled, true);
  // Only an explicit false stays off.
  assert.equal(form['decision-service'].enabled, false);
  // The lb section is not a plugin switch; untouched.
  assert.equal(form.lb.enabled, true);
  assert.equal(toFormPlugins(undefined), undefined);
});

test('an untouched route keeps a stored plugin whose enabled was omitted', () => {
  const stored = { 'least-load': { weight: 1 } };
  // Without the normalization the form read the card as off, the diff took
  // its disabled branch, and the plugin was deleted on an unrelated save.
  const untouched = buildPluginsPayload(toFormPlugins(stored), stored);
  assert.equal(untouched, undefined);
  // Disabling it in the form still deletes it.
  assert.deepEqual(
    buildPluginsPayload(
      { 'least-load': { enabled: false, weight: 1 } },
      stored
    ),
    { 'least-load': null }
  );
  // A stored config that is explicitly off is left alone when untouched...
  const off = { 'session-affinity': { enabled: false, sessionKeys: [] } };
  assert.equal(buildPluginsPayload(toFormPlugins(off), off), undefined);
  // ...and turning it on sends it.
  const turnedOn = buildPluginsPayload(
    {
      'session-affinity': {
        enabled: true,
        sessionKeys: [{ type: 'header', key: 'x' }]
      }
    },
    off
  );
  assert.deepEqual(turnedOn, {
    'session-affinity': { enabled: true, sessionKeys: [{ header: 'x' }] }
  });
});
