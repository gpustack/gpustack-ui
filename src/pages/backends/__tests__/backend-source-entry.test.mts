import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

const empty = () => null;

mock.module('@/pages/_components/source-config', {
  defaultExport: empty
});

mock.module('@/pages/_components/source-config/probe', {
  namedExports: {
    querySourceProbe: async () => ({
      ota_server_url: '',
      refreshing_on_this_server: false,
      kinds: {}
    })
  }
});

const { backendSourceScope } =
  await import('../components/backend-source-entry.tsx');

test('backendSourceScope exposes built-in-backend, community-backend, and router slots', () => {
  assert.equal(backendSourceScope.titleKey, 'backend.source.title');
  assert.deepEqual(
    backendSourceScope.slots.map((slot) => slot.kind),
    ['built-in-backend', 'community-backend', 'router']
  );

  const routerSlot = backendSourceScope.slots[2];
  assert.equal(routerSlot.titleKey, 'backend.source.router.title');
  assert.equal(routerSlot.iconType, 'icon-alt-route');
  assert.equal(routerSlot.allowFile, false);
  assert.equal(
    routerSlot.officialDescriptionKey,
    'backend.source.router.official'
  );
  assert.equal(routerSlot.emptyHintKey, 'backend.source.router.empty.hint');
});
