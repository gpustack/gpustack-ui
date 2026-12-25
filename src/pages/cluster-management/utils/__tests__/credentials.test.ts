import { PageAction } from '@/config';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildCredentialPayload,
  filterCredentialsByScope,
  isCredentialCompatible,
  toCredentialOption
} from '../credentials';

const sampleCredentials = [
  {
    label: 'do-org-1',
    value: 1,
    provider: 'DigitalOcean' as const,
    owner_principal_id: 10
  },
  {
    label: 'do-org-2',
    value: 2,
    provider: 'DigitalOcean' as const,
    owner_principal_id: 20
  },
  {
    label: 'shuihua-org-1',
    value: 3,
    provider: 'Shuihua' as const,
    owner_principal_id: 10
  }
];

test('filterCredentialsByScope filters by provider and optional organization', () => {
  assert.deepEqual(
    filterCredentialsByScope(sampleCredentials, {
      provider: 'DigitalOcean'
    }).map((item) => item.value),
    [1, 2]
  );

  assert.deepEqual(
    filterCredentialsByScope(sampleCredentials, {
      provider: 'DigitalOcean',
      organizationId: 10
    }).map((item) => item.value),
    [1]
  );

  assert.deepEqual(
    filterCredentialsByScope(sampleCredentials, {
      provider: 'Shuihua',
      organizationId: 20
    }).map((item) => item.value),
    []
  );
});

test('isCredentialCompatible detects mismatches when organization or provider changes', () => {
  assert.equal(
    isCredentialCompatible(undefined, sampleCredentials, {
      provider: 'DigitalOcean',
      organizationId: 10
    }),
    true
  );
  assert.equal(
    isCredentialCompatible(1, sampleCredentials, {
      provider: 'DigitalOcean',
      organizationId: 10
    }),
    true
  );
  assert.equal(
    isCredentialCompatible(1, sampleCredentials, {
      provider: 'DigitalOcean',
      organizationId: 20
    }),
    false
  );
  assert.equal(
    isCredentialCompatible(1, sampleCredentials, {
      provider: 'Shuihua',
      organizationId: 10
    }),
    false
  );
});

test('toCredentialOption preserves provider and owner_principal_id', () => {
  assert.deepEqual(
    toCredentialOption({
      id: 42,
      name: 'prod-do',
      provider: 'DigitalOcean',
      access_key: '',
      secret_key: '',
      owner_principal_id: 7,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z'
    }),
    {
      label: 'prod-do',
      value: 42,
      provider: 'DigitalOcean',
      owner_principal_id: 7
    }
  );
});

test('buildCredentialPayload attaches provider/org and omits blank secret on edit', () => {
  assert.deepEqual(
    buildCredentialPayload(
      {
        name: 'my-cred',
        provider: '',
        secret: 's3cr3t',
        description: 'desc'
      },
      {
        action: PageAction.CREATE,
        provider: 'Shuihua',
        ownerPrincipalId: 15
      }
    ),
    {
      name: 'my-cred',
      provider: 'Shuihua',
      secret: 's3cr3t',
      description: 'desc',
      owner_principal_id: 15
    }
  );

  const editWithoutSecret = buildCredentialPayload(
    {
      name: 'my-cred',
      provider: 'DigitalOcean',
      secret: '   ',
      description: 'updated'
    },
    {
      action: PageAction.EDIT,
      provider: 'DigitalOcean'
    }
  );
  assert.equal('secret' in editWithoutSecret, false);
  assert.deepEqual(editWithoutSecret, {
    name: 'my-cred',
    provider: 'DigitalOcean',
    description: 'updated'
  });

  const editWithNewSecret = buildCredentialPayload(
    {
      name: 'my-cred',
      provider: 'DigitalOcean',
      secret: 'rotated-secret'
    },
    {
      action: PageAction.EDIT,
      provider: 'DigitalOcean'
    }
  );
  assert.equal(editWithNewSecret.secret, 'rotated-secret');
});
