import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SettingsSection } from '../../../plugins/types';
import { resolveSettingsSections } from '../config/sections';

const section = (key: string, extra: Partial<SettingsSection> = {}) => ({
  key,
  labelId: `label.${key}`,
  component: () => null,
  ...extra
});

test('without a plugin the page shows the host sections alone', () => {
  const host = [section('a'), section('b')];
  assert.deepEqual(
    resolveSettingsSections(host).map((s) => s.key),
    ['a', 'b']
  );
  assert.deepEqual(
    resolveSettingsSections(host, {}).map((s) => s.key),
    ['a', 'b']
  );
});

test('a plugin that sets no order follows the host; a lower order leads, a higher one trails', () => {
  const host = [section('a', { order: 0 }), section('z', { order: 50 })];
  // Unset is 0, and on a tie the host's section keeps its place first.
  assert.deepEqual(
    resolveSettingsSections(host, { sections: [section('x')] }).map(
      (s) => s.key
    ),
    ['a', 'x', 'z']
  );
  // A negative order puts the plugin ahead without the host reserving slots.
  assert.deepEqual(
    resolveSettingsSections(host, {
      sections: [section('lead', { order: -10 }), section('x')]
    }).map((s) => s.key),
    ['lead', 'a', 'x', 'z']
  );
  // Declared order holds among sections of the same order.
  assert.deepEqual(
    resolveSettingsSections(host, {
      sections: [section('late', { order: 50 }), section('last', { order: 99 })]
    }).map((s) => s.key),
    ['a', 'z', 'late', 'last']
  );
});

test('a section that is not visible has no rail entry', () => {
  const host = [section('a'), section('hidden', { visible: () => false })];
  const plugin = {
    sections: [
      section('off', { visible: () => false }),
      section('on', { visible: () => true })
    ]
  };
  assert.deepEqual(
    resolveSettingsSections(host, plugin).map((s) => s.key),
    ['a', 'on']
  );
});

test('a plugin section takes neither a host key nor another plugin key', () => {
  const host = [section('a')];
  const plugin = { sections: [section('a'), section('x'), section('x')] };
  // The host's section is the one shown under its key, and the duplicate is
  // dropped rather than listed twice.
  const resolved = resolveSettingsSections(host, plugin);
  assert.deepEqual(
    resolved.map((s) => s.key),
    ['a', 'x']
  );
  assert.equal(resolved[0], host[0]);
});
