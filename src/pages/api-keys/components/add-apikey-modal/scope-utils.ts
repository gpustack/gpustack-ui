export interface AllowedModelsState {
  allowed_type: 'all' | 'custom';
  allowed_model_names: string[];
}

export interface PermissionScopeState extends AllowedModelsState {
  scope: string[];
}

export interface PermissionFormInput {
  scope?: string[] | null;
  allowed_type?: string;
  allowed_model_names?: string[] | null;
}

const sameStringSet = (a?: string[] | null, b?: string[] | null): boolean => {
  const setA = new Set(a || []);
  const setB = new Set(b || []);
  if (setA.size !== setB.size) {
    return false;
  }
  for (const item of setA) {
    if (!setB.has(item)) {
      return false;
    }
  }
  return true;
};

export const hasManagementScope = (scope?: string[] | null): boolean =>
  Boolean(scope?.includes('management') || scope?.includes('*'));

export const canRestrictAllowedModels = (scope?: string[] | null): boolean =>
  Boolean(scope?.includes('inference')) && !hasManagementScope(scope);

export const hasStoredModelRestrictions = (
  allowedModelNames?: string[] | null
): boolean => Boolean(allowedModelNames && allowedModelNames.length > 0);

export const normalizeEditScopeState = (
  scope?: string[] | null,
  allowedModelNames?: string[] | null
): PermissionScopeState => {
  const isLegacyAllScope = Boolean(scope?.includes('*'));
  const normalizedScope = isLegacyAllScope
    ? ['management', 'inference']
    : [...(scope || [])];
  const storedModels = allowedModelNames?.length ? [...allowedModelNames] : [];

  return {
    scope: normalizedScope,
    allowed_type: storedModels.length ? 'custom' : 'all',
    allowed_model_names: storedModels
  };
};

export const arePermissionsUnchanged = (
  storedScope?: string[] | null,
  storedAllowedModelNames?: string[] | null,
  currentState?: PermissionFormInput
): boolean => {
  if (!currentState) {
    return true;
  }
  const initial = normalizeEditScopeState(storedScope, storedAllowedModelNames);
  const currentScope = currentState.scope || [];
  const currentAllowedType = currentState.allowed_type || 'all';
  const currentModels =
    currentAllowedType === 'all' ? [] : currentState.allowed_model_names || [];

  return (
    sameStringSet(initial.scope, currentScope) &&
    initial.allowed_type === currentAllowedType &&
    sameStringSet(initial.allowed_model_names, currentModels)
  );
};

export const willDropStoredModelRestrictions = (
  storedScope?: string[] | null,
  storedAllowedModelNames?: string[] | null,
  currentState?: PermissionFormInput
): boolean => {
  if (
    !hasStoredModelRestrictions(storedAllowedModelNames) ||
    !currentState ||
    currentState.scope === undefined
  ) {
    return false;
  }
  if (
    arePermissionsUnchanged(storedScope, storedAllowedModelNames, currentState)
  ) {
    return false;
  }
  return !canRestrictAllowedModels(currentState.scope);
};

export const applyScopeChange = (
  nextScope: string[],
  currentState: AllowedModelsState,
  preservedModelNames: string[]
): {
  nextState: AllowedModelsState;
  nextPreserved: string[];
} => {
  if (!canRestrictAllowedModels(nextScope)) {
    const snapshot =
      currentState.allowed_type === 'custom' &&
      currentState.allowed_model_names.length > 0
        ? [...currentState.allowed_model_names]
        : preservedModelNames;
    return {
      nextState: {
        allowed_type: 'all',
        allowed_model_names: []
      },
      nextPreserved: snapshot
    };
  }

  if (
    nextScope.includes('inference') &&
    currentState.allowed_type === 'all' &&
    preservedModelNames.length > 0
  ) {
    return {
      nextState: {
        allowed_type: 'custom',
        allowed_model_names: [...preservedModelNames]
      },
      nextPreserved: []
    };
  }

  return {
    nextState: currentState,
    nextPreserved: preservedModelNames
  };
};

export const resolveSubmitAllowedModelNames = (
  scope?: string[] | null,
  allowedType?: string,
  allowedModelNames?: string[] | null
): string[] => {
  if (allowedType === 'all' || !canRestrictAllowedModels(scope)) {
    return [];
  }
  return allowedModelNames || [];
};

export const buildPermissionSubmitFields = ({
  isEdit,
  storedScope,
  storedAllowedModelNames,
  currentScope,
  currentAllowedType,
  currentAllowedModelNames
}: {
  isEdit: boolean;
  storedScope?: string[] | null;
  storedAllowedModelNames?: string[] | null;
  currentScope?: string[] | null;
  currentAllowedType?: string;
  currentAllowedModelNames?: string[] | null;
}): {
  scope?: string[];
  allowed_model_names?: string[];
} => {
  if (
    isEdit &&
    arePermissionsUnchanged(storedScope, storedAllowedModelNames, {
      scope: currentScope,
      allowed_type: currentAllowedType,
      allowed_model_names: currentAllowedModelNames
    })
  ) {
    return {};
  }

  return {
    scope: currentScope || [],
    allowed_model_names: resolveSubmitAllowedModelNames(
      currentScope,
      currentAllowedType,
      currentAllowedModelNames
    )
  };
};
