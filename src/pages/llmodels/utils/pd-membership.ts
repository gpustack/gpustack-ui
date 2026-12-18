import { coerce, satisfies, valid, validRange } from 'semver';
import type { PDMode, RoleSpec } from '../config/types';

export type MembershipUpdatePolicy = 'dynamic' | 'restart' | 'manual';

export interface PDRouterVersionContext {
  backend_version?: string | null;
  image_name?: string | null;
  roles?:
    | readonly Partial<
        Pick<
          RoleSpec,
          'name' | 'backend_version' | 'image_name' | 'run_command'
        >
      >[]
    | null;
}

const RUNNER_IMAGE_VERSION_RE =
  /(?:^|\/)runner:[^:/\s]+-(?:vllm|voxbox|mindie|sglang)(\d+\.\d+(?:\.\d+)?)/i;

const nonEmptyStr = (value?: string | null): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed || undefined;
};

const versionFromRunnerImage = (image?: string | null): string | undefined => {
  const value = nonEmptyStr(image);
  if (!value) return undefined;
  const imageRef = value.split('@')[0];
  const match = imageRef.match(RUNNER_IMAGE_VERSION_RE);
  return match?.[1];
};

const resolvedBackendVersion = (
  context?: PDRouterVersionContext
): string | undefined => {
  if (!context) return undefined;
  const byName = new Map(
    (context.roles || []).map((role) => [role.name, role])
  );
  const routerRole = byName.get('router');
  const routerImage = nonEmptyStr(routerRole?.image_name);
  const modelImage = nonEmptyStr(context.image_name);
  if (routerImage) {
    const parsed = versionFromRunnerImage(routerImage);
    if (parsed) return parsed;
  } else if (modelImage) {
    const parsed = versionFromRunnerImage(modelImage);
    if (parsed) return parsed;
  }

  for (const candidate of [
    routerRole?.backend_version,
    context.backend_version
  ]) {
    const version = nonEmptyStr(candidate);
    if (version) return version;
  }

  if (!routerImage && !modelImage) {
    for (const name of ['prefill', 'decode'] as const) {
      const parsed = versionFromRunnerImage(byName.get(name)?.image_name);
      if (parsed) return parsed;
    }
  }

  for (const name of ['prefill', 'decode'] as const) {
    const version = nonEmptyStr(byName.get(name)?.backend_version);
    if (version) return version;
  }
  return undefined;
};

const normalizeVersion = (version: string): string => {
  const trimmed = version.trim();
  return trimmed.toLowerCase().endsWith('-custom')
    ? trimmed.slice(0, -7)
    : trimmed;
};

const matchesVersionRange = (version: string, range: string): boolean => {
  const normalized = normalizeVersion(version);
  const parsed = valid(normalized) || coerce(normalized)?.version;
  const normalizedRange = validRange(range.replace(/,/g, ' '), {
    includePrerelease: true
  });
  if (!parsed || !normalizedRange) return false;
  return satisfies(parsed, normalizedRange, { includePrerelease: true });
};

export const resolvePDModeRouter = (
  mode?: PDMode,
  context?: PDRouterVersionContext
): PDMode['router'] => {
  if (!mode) return undefined;
  const version = resolvedBackendVersion(context);
  if (version && mode.router_variants?.length) {
    for (const variant of mode.router_variants) {
      if (
        variant.backend_versions &&
        matchesVersionRange(version, variant.backend_versions)
      ) {
        return variant.router;
      }
    }
  }
  return mode.router;
};

export const membershipUpdatePolicy = (
  mode?: PDMode,
  roles?:
    | readonly Partial<
        Pick<
          RoleSpec,
          'name' | 'backend_version' | 'image_name' | 'run_command'
        >
      >[]
    | null,
  context?: Omit<PDRouterVersionContext, 'roles'>
): MembershipUpdatePolicy | undefined => {
  if (roles?.some((role) => role.name === 'router' && role.run_command)) {
    return 'manual';
  }
  return resolvePDModeRouter(mode, { ...context, roles })?.membership_update;
};

export const membershipUpdateNotice = (
  mode?: PDMode,
  roles?:
    | readonly Partial<
        Pick<
          RoleSpec,
          'name' | 'backend_version' | 'image_name' | 'run_command'
        >
      >[]
    | null,
  context?: Omit<PDRouterVersionContext, 'roles'>
): string | undefined => {
  const policy = membershipUpdatePolicy(mode, roles, context);
  return policy ? `models.pd.membership.${policy}` : undefined;
};

export const routerMembershipUpdating = (message?: string): boolean =>
  !!message &&
  (message.includes('router membership changed; rebuilding router') ||
    message.includes('waiting for router startup after membership update'));
