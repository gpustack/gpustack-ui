import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyScopeChange,
  arePermissionsUnchanged,
  buildPermissionSubmitFields,
  canRestrictAllowedModels,
  hasManagementScope,
  normalizeEditScopeState,
  resolveSubmitAllowedModelNames,
  willDropStoredModelRestrictions
} from '../scope-utils';

test('hasManagementScope detects management and wildcard scopes', () => {
  assert.equal(hasManagementScope(['management']), true);
  assert.equal(hasManagementScope(['management', 'inference']), true);
  assert.equal(hasManagementScope(['*']), true);
  assert.equal(hasManagementScope(['inference']), false);
  assert.equal(hasManagementScope([]), false);
  assert.equal(hasManagementScope(undefined), false);
});

test('canRestrictAllowedModels allows model restrictions only for inference-only keys', () => {
  assert.equal(canRestrictAllowedModels(['inference']), true);
  assert.equal(canRestrictAllowedModels(['management', 'inference']), false);
  assert.equal(canRestrictAllowedModels(['management']), false);
  assert.equal(canRestrictAllowedModels(['*']), false);
  assert.equal(canRestrictAllowedModels([]), false);
});

test('normalizeEditScopeState keeps stored model restrictions visible for legacy keys', () => {
  assert.deepEqual(normalizeEditScopeState(['*'], ['small']), {
    scope: ['management', 'inference'],
    allowed_type: 'custom',
    allowed_model_names: ['small']
  });

  assert.deepEqual(
    normalizeEditScopeState(['management', 'inference'], ['small']),
    {
      scope: ['management', 'inference'],
      allowed_type: 'custom',
      allowed_model_names: ['small']
    }
  );

  assert.deepEqual(normalizeEditScopeState(['management'], ['small']), {
    scope: ['management'],
    allowed_type: 'custom',
    allowed_model_names: ['small']
  });

  assert.deepEqual(normalizeEditScopeState(['inference'], ['small']), {
    scope: ['inference'],
    allowed_type: 'custom',
    allowed_model_names: ['small']
  });

  assert.deepEqual(normalizeEditScopeState(['*'], []), {
    scope: ['management', 'inference'],
    allowed_type: 'all',
    allowed_model_names: []
  });
});

test('arePermissionsUnchanged matches initial edit state regardless of array order', () => {
  assert.equal(
    arePermissionsUnchanged(['management', 'inference'], ['small', 'medium'], {
      scope: ['inference', 'management'],
      allowed_type: 'custom',
      allowed_model_names: ['medium', 'small']
    }),
    true
  );

  assert.equal(
    arePermissionsUnchanged(['*'], ['small'], {
      scope: ['management', 'inference'],
      allowed_type: 'custom',
      allowed_model_names: ['small']
    }),
    true
  );

  assert.equal(
    arePermissionsUnchanged(['management', 'inference'], ['small'], {
      scope: ['management', 'inference'],
      allowed_type: 'all',
      allowed_model_names: []
    }),
    false
  );

  assert.equal(
    arePermissionsUnchanged(['inference'], [], {
      scope: ['inference'],
      allowed_type: 'all',
      allowed_model_names: ['stale-model']
    }),
    true
  );
});

test('buildPermissionSubmitFields omits scope and allowed_model_names on description-only edits', () => {
  const legacyManagementInference = normalizeEditScopeState(
    ['management', 'inference'],
    ['small']
  );
  assert.deepEqual(
    buildPermissionSubmitFields({
      isEdit: true,
      storedScope: ['management', 'inference'],
      storedAllowedModelNames: ['small'],
      currentScope: legacyManagementInference.scope,
      currentAllowedType: legacyManagementInference.allowed_type,
      currentAllowedModelNames: legacyManagementInference.allowed_model_names
    }),
    {}
  );

  const legacyWildcard = normalizeEditScopeState(['*'], ['small']);
  assert.deepEqual(
    buildPermissionSubmitFields({
      isEdit: true,
      storedScope: ['*'],
      storedAllowedModelNames: ['small'],
      currentScope: legacyWildcard.scope,
      currentAllowedType: legacyWildcard.allowed_type,
      currentAllowedModelNames: legacyWildcard.allowed_model_names
    }),
    {}
  );

  const legacyManagementOnly = normalizeEditScopeState(
    ['management'],
    ['small']
  );
  assert.deepEqual(
    buildPermissionSubmitFields({
      isEdit: true,
      storedScope: ['management'],
      storedAllowedModelNames: ['small'],
      currentScope: legacyManagementOnly.scope,
      currentAllowedType: legacyManagementOnly.allowed_type,
      currentAllowedModelNames: legacyManagementOnly.allowed_model_names
    }),
    {}
  );
});

test('buildPermissionSubmitFields submits normalized fields when permissions change or on create', () => {
  // Narrowing a legacy management+inference key to inference preserves its allowlist.
  assert.deepEqual(
    buildPermissionSubmitFields({
      isEdit: true,
      storedScope: ['management', 'inference'],
      storedAllowedModelNames: ['small'],
      currentScope: ['inference'],
      currentAllowedType: 'custom',
      currentAllowedModelNames: ['small']
    }),
    {
      scope: ['inference'],
      allowed_model_names: ['small']
    }
  );

  // Switching a legacy key to all models clears allowed_model_names.
  assert.deepEqual(
    buildPermissionSubmitFields({
      isEdit: true,
      storedScope: ['management', 'inference'],
      storedAllowedModelNames: ['small'],
      currentScope: ['management', 'inference'],
      currentAllowedType: 'all',
      currentAllowedModelNames: []
    }),
    {
      scope: ['management', 'inference'],
      allowed_model_names: []
    }
  );

  // Unchecking Platform Management on a legacy management-only key clears restrictions.
  assert.deepEqual(
    buildPermissionSubmitFields({
      isEdit: true,
      storedScope: ['management'],
      storedAllowedModelNames: ['small'],
      currentScope: [],
      currentAllowedType: 'all',
      currentAllowedModelNames: []
    }),
    {
      scope: [],
      allowed_model_names: []
    }
  );

  // Create mode always sends scope and resolved allowed_model_names.
  assert.deepEqual(
    buildPermissionSubmitFields({
      isEdit: false,
      currentScope: ['management', 'inference'],
      currentAllowedType: 'custom',
      currentAllowedModelNames: ['small']
    }),
    {
      scope: ['management', 'inference'],
      allowed_model_names: []
    }
  );
});

test('willDropStoredModelRestrictions warns only when saving changed permissions will drop stored models', () => {
  // Untouched legacy keys omit permission fields on save, so nothing is dropped.
  assert.equal(
    willDropStoredModelRestrictions(['management', 'inference'], ['small'], {
      scope: ['management', 'inference'],
      allowed_type: 'custom',
      allowed_model_names: ['small']
    }),
    false
  );
  assert.equal(
    willDropStoredModelRestrictions(['*'], ['small'], {
      scope: ['management', 'inference'],
      allowed_type: 'custom',
      allowed_model_names: ['small']
    }),
    false
  );
  assert.equal(
    willDropStoredModelRestrictions(['management'], ['small'], {
      scope: ['management'],
      allowed_type: 'custom',
      allowed_model_names: ['small']
    }),
    false
  );

  // Unchecking Platform Management on a management-only legacy key leaves scope empty;
  // saving still drops stored restrictions, so the warning must remain visible.
  assert.equal(
    willDropStoredModelRestrictions(['management'], ['small'], {
      scope: [],
      allowed_type: 'all',
      allowed_model_names: []
    }),
    true
  );

  // Enabling Platform Management or clearing Model Access on a restricted key warns.
  assert.equal(
    willDropStoredModelRestrictions(['inference'], ['small'], {
      scope: ['management', 'inference'],
      allowed_type: 'all',
      allowed_model_names: []
    }),
    true
  );
  assert.equal(
    willDropStoredModelRestrictions(['inference'], ['small'], {
      scope: [],
      allowed_type: 'all',
      allowed_model_names: []
    }),
    true
  );

  // Returning to inference-only scope clears the warning.
  assert.equal(
    willDropStoredModelRestrictions(['management'], ['small'], {
      scope: ['inference'],
      allowed_type: 'custom',
      allowed_model_names: ['small']
    }),
    false
  );

  // Unrestricted keys and uninitialized form states never warn.
  assert.equal(
    willDropStoredModelRestrictions(['inference'], [], {
      scope: ['management', 'inference'],
      allowed_type: 'all',
      allowed_model_names: []
    }),
    false
  );
  assert.equal(
    willDropStoredModelRestrictions(['inference'], ['small'], {
      scope: undefined,
      allowed_type: 'all',
      allowed_model_names: []
    }),
    false
  );
});

test('applyScopeChange keeps stored allowlist when Platform Management is unchecked on a legacy key', () => {
  const initial = normalizeEditScopeState(
    ['management', 'inference'],
    ['small']
  );

  const narrowed = applyScopeChange(
    ['inference'],
    {
      allowed_type: initial.allowed_type,
      allowed_model_names: initial.allowed_model_names
    },
    []
  );
  assert.deepEqual(narrowed.nextState, {
    allowed_type: 'custom',
    allowed_model_names: ['small']
  });
  assert.deepEqual(narrowed.nextPreserved, []);
});

test('applyScopeChange preserves and restores stored allowlist when converting a management-only legacy key to inference', () => {
  const initial = normalizeEditScopeState(['management'], ['small']);

  const cleared = applyScopeChange(
    [],
    {
      allowed_type: initial.allowed_type,
      allowed_model_names: initial.allowed_model_names
    },
    []
  );
  assert.deepEqual(cleared.nextState, {
    allowed_type: 'all',
    allowed_model_names: []
  });
  assert.deepEqual(cleared.nextPreserved, ['small']);

  const restored = applyScopeChange(
    ['inference'],
    cleared.nextState,
    cleared.nextPreserved
  );
  assert.deepEqual(restored.nextState, {
    allowed_type: 'custom',
    allowed_model_names: ['small']
  });
  assert.deepEqual(restored.nextPreserved, []);
});

test('applyScopeChange preserves and restores allowlist when ticking and unticking Platform Management', () => {
  const checked = applyScopeChange(
    ['inference', 'management'],
    {
      allowed_type: 'custom',
      allowed_model_names: ['small', 'medium']
    },
    []
  );
  assert.deepEqual(checked.nextState, {
    allowed_type: 'all',
    allowed_model_names: []
  });
  assert.deepEqual(checked.nextPreserved, ['small', 'medium']);

  const unchecked = applyScopeChange(
    ['inference'],
    checked.nextState,
    checked.nextPreserved
  );
  assert.deepEqual(unchecked.nextState, {
    allowed_type: 'custom',
    allowed_model_names: ['small', 'medium']
  });
  assert.deepEqual(unchecked.nextPreserved, []);
});

test('applyScopeChange preserves and restores allowlist when unticking Model Access before toggling Platform Management', () => {
  const withoutInference = applyScopeChange(
    [],
    {
      allowed_type: 'custom',
      allowed_model_names: ['small']
    },
    []
  );
  assert.deepEqual(withoutInference.nextState, {
    allowed_type: 'all',
    allowed_model_names: []
  });
  assert.deepEqual(withoutInference.nextPreserved, ['small']);

  const withManagement = applyScopeChange(
    ['management'],
    withoutInference.nextState,
    withoutInference.nextPreserved
  );
  assert.deepEqual(withManagement.nextPreserved, ['small']);

  const managementCleared = applyScopeChange(
    [],
    withManagement.nextState,
    withManagement.nextPreserved
  );
  assert.deepEqual(managementCleared.nextPreserved, ['small']);

  const restored = applyScopeChange(
    ['inference'],
    managementCleared.nextState,
    managementCleared.nextPreserved
  );
  assert.deepEqual(restored.nextState, {
    allowed_type: 'custom',
    allowed_model_names: ['small']
  });
  assert.deepEqual(restored.nextPreserved, []);
});

test('applyScopeChange leaves unrestricted keys at all models across scope toggles', () => {
  const checked = applyScopeChange(
    ['inference', 'management'],
    {
      allowed_type: 'all',
      allowed_model_names: []
    },
    []
  );
  assert.deepEqual(checked.nextState, {
    allowed_type: 'all',
    allowed_model_names: []
  });
  assert.deepEqual(checked.nextPreserved, []);

  const unchecked = applyScopeChange(
    ['inference'],
    checked.nextState,
    checked.nextPreserved
  );
  assert.deepEqual(unchecked.nextState, {
    allowed_type: 'all',
    allowed_model_names: []
  });
  assert.deepEqual(unchecked.nextPreserved, []);
});

test('resolveSubmitAllowedModelNames returns empty list when management scope is selected', () => {
  assert.deepEqual(
    resolveSubmitAllowedModelNames(['inference'], 'custom', ['small']),
    ['small']
  );
  assert.deepEqual(
    resolveSubmitAllowedModelNames(['inference'], 'all', ['small']),
    []
  );
  assert.deepEqual(
    resolveSubmitAllowedModelNames(['management', 'inference'], 'custom', [
      'small'
    ]),
    []
  );
  assert.deepEqual(
    resolveSubmitAllowedModelNames(['management'], 'custom', ['small']),
    []
  );
  assert.deepEqual(
    resolveSubmitAllowedModelNames(['*'], 'custom', ['small']),
    []
  );
});
