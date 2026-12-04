import assert from 'node:assert/strict';
import { test } from 'node:test';
import { roleLabel } from '../role-status';

test('KV Conductor uses the shared role label translation', () => {
  const intl = {
    formatMessage: ({ id }: { id: string }) => `translated:${id}`
  };

  assert.equal(
    roleLabel(intl, 'kv-conductor'),
    'translated:models.form.roles.kvConductor'
  );
});
