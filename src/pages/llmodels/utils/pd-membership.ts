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

const versionFromRunnerImage = (image?: string | null): string | undefined => {
  if (!image) return undefined;
  const match = image.trim().match(RUNNER_IMAGE_VERSION_RE);
  return match?.[1];
};

const resolvedBackendVersion = (
  context?: PDRouterVersionContext
): string | undefined => {
  if (!context) return undefined;
  if (context.backend_version) return context.backend_version;
  const byName = new Map(
    (context.roles || []).map((role) => [role.name, role])
  );
  for (const name of ['router', 'prefill', 'decode']) {
    const version = byName.get(name)?.backend_version;
    if (version) return version;
  }
  const images = [
    context.image_name,
    ...['router', 'prefill', 'decode'].map(
      (name) => byName.get(name)?.image_name
    )
  ];
  for (const image of images) {
    const parsed = versionFromRunnerImage(image);
    if (parsed) return parsed;
  }
  return undefined;
};

const matchesVersionRange = (version: string, range: string): boolean => {
  const parsed = valid(version) || coerce(version)?.version;
  const normalizedRange = validRange(range.replace(/,/g, ' '));
  if (!parsed || !normalizedRange) return false;
  return satisfies(parsed, normalizedRange);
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
