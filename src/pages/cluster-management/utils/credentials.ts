import { PageAction } from '@/config';
import type { PageActionType } from '@/config/types';
import type { ProviderType } from '../config';
import type {
  CredentialFormData,
  CredentialListItem,
  CredentialOption
} from '../config/types';

export interface CredentialScopeFilter {
  provider?: ProviderType | string | null;
  organizationId?: number | null;
}

/**
 * Narrow credentials for a cluster form by provider and, when an explicit
 * target organization is active (admin "All organizations" view), by owning
 * organization.
 */
export function filterCredentialsByScope<
  T extends {
    provider?: ProviderType | string | null;
    owner_principal_id?: number | null;
  }
>(credentials: T[], scope: CredentialScopeFilter): T[] {
  return credentials.filter((item) => {
    if (scope.provider && item.provider !== scope.provider) {
      return false;
    }
    if (
      scope.organizationId != null &&
      item.owner_principal_id !== scope.organizationId
    ) {
      return false;
    }
    return true;
  });
}

export function isCredentialCompatible(
  credentialId: number | null | undefined,
  credentials: CredentialOption[],
  scope: CredentialScopeFilter
): boolean {
  if (credentialId == null) {
    return true;
  }
  return filterCredentialsByScope(credentials, scope).some(
    (item) => item.value === credentialId
  );
}

export function toCredentialOption(item: CredentialListItem): CredentialOption {
  return {
    label: item.name,
    value: item.id,
    provider: item.provider,
    owner_principal_id: item.owner_principal_id ?? null
  };
}

/**
 * Prepare the POST/PUT payload for cloud credentials:
 * - Always carry `provider` explicitly (the backend defaults omitted provider
 *   on create to DigitalOcean).
 * - On edit, omit blank `secret` so leaving the field empty preserves the
 *   stored secret instead of overwriting it.
 * - Attach `owner_principal_id` when inline creation inherits the cluster
 *   form's selected organization.
 */
export function buildCredentialPayload(
  values: CredentialFormData,
  options: {
    action: PageActionType;
    provider: ProviderType;
    ownerPrincipalId?: number | null;
  }
): CredentialFormData {
  const payload: CredentialFormData = {
    ...values,
    provider: options.provider as string
  };

  if (options.action === PageAction.EDIT && !payload.secret?.trim()) {
    delete payload.secret;
  }

  if (options.ownerPrincipalId != null) {
    payload.owner_principal_id = options.ownerPrincipalId;
  }

  return payload;
}
