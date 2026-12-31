import type { PDResolvedPlan } from '../apis/pd-deployments';
import type { PDMode, PDTopology } from '../config/types';
import {
  routerCommandSource,
  type RouterBackendDefinition,
  type RouterCommandRole
} from './pd-router-command';

export type MembershipUpdatePolicy = 'dynamic' | 'restart' | 'manual';

export interface PDRecipeMembershipCandidate {
  mode: string;
  topology: PDTopology;
  router: string;
  default?: boolean;
  mode_spec?: PDMode;
}

const VALID_POLICIES = new Set<MembershipUpdatePolicy>([
  'dynamic',
  'restart',
  'manual'
]);

const normalizeMembershipPolicy = (
  policy?: string | null
): MembershipUpdatePolicy | undefined =>
  policy && VALID_POLICIES.has(policy as MembershipUpdatePolicy)
    ? (policy as MembershipUpdatePolicy)
    : undefined;

export const selectRecipeMode = (
  mode?: PDMode,
  topology?: PDTopology | null,
  roles?: readonly RouterCommandRole[] | null,
  recipes?: readonly PDRecipeMembershipCandidate[] | null,
  previewPlan?: PDResolvedPlan | null
): PDMode | undefined => {
  const effectiveTopology: PDTopology = topology === 'epd' ? 'epd' : 'pd';
  if (
    previewPlan?.mode_spec &&
    (!mode?.name || previewPlan.mode === mode.name) &&
    previewPlan.topology === effectiveTopology
  ) {
    return previewPlan.mode_spec;
  }
  if (mode?.name && recipes?.length) {
    const matching = recipes.filter(
      (recipe) =>
        recipe.mode === mode.name && recipe.topology === effectiveTopology
    );
    if (matching.length) {
      const routerBackend = roles?.find(
        (role) => role.name === 'router'
      )?.backend;
      const chosen =
        (routerBackend &&
          matching.find((recipe) => recipe.router === routerBackend)) ||
        matching.find((recipe) => recipe.default) ||
        matching[0];
      if (chosen?.mode_spec) {
        return chosen.mode_spec;
      }
    }
  }
  return mode;
};

export const membershipUpdatePolicy = (
  mode?: PDMode,
  roles?: readonly RouterCommandRole[] | null,
  definition?: RouterBackendDefinition,
  effectivePolicy?: MembershipUpdatePolicy | null
): MembershipUpdatePolicy | undefined => {
  const normalized = normalizeMembershipPolicy(effectivePolicy);
  if (normalized) {
    return normalized;
  }
  const router = roles?.find((role) => role.name === 'router');
  const { command } = routerCommandSource(router, definition);
  // Without the selected backend definition, a client cannot infer whether
  // it uses custom flags or the recipe's dynamic registration API.
  if (
    !command &&
    router?.backend &&
    router.backend !== 'Custom' &&
    !definition
  ) {
    return undefined;
  }
  if (command?.trim()) {
    // Admission parses the restricted syntax. The UI only needs to recognize
    // peer values in expressions/loops, not mentions in literal CLI arguments.
    const expressions = command.match(/{{[\s\S]*?}}|{%[\s\S]*?%}/g) || [];
    const usesPeers = expressions.some((expression) =>
      /\b(prefill|decode|prefill_urls|decode_urls)\b/.test(
        expression.replace(/'[^']*'|"[^"]*"/g, '')
      )
    );
    return usesPeers && mode?.router ? 'restart' : 'manual';
  }
  return normalizeMembershipPolicy(mode?.router?.membership_update);
};

export const membershipUpdateNotice = (
  mode?: PDMode,
  roles?: readonly RouterCommandRole[] | null,
  definition?: RouterBackendDefinition,
  effectivePolicy?: MembershipUpdatePolicy | null
): string | undefined => {
  const policy = membershipUpdatePolicy(
    mode,
    roles,
    definition,
    effectivePolicy
  );
  return policy ? `models.pd.membership.${policy}` : undefined;
};

export interface FormMembershipOptions {
  mode?: PDMode;
  topology?: PDTopology | null;
  roles?: readonly RouterCommandRole[] | null;
  definition?: RouterBackendDefinition;
  recipes?: readonly PDRecipeMembershipCandidate[] | null;
  previewPlan?: PDResolvedPlan | null;
  previewMembershipUpdate?: MembershipUpdatePolicy | null;
}

export const formMembershipUpdatePolicy = ({
  mode,
  topology,
  roles,
  definition,
  recipes,
  previewPlan,
  previewMembershipUpdate
}: FormMembershipOptions): MembershipUpdatePolicy | undefined => {
  const effectiveTopology: PDTopology = topology === 'epd' ? 'epd' : 'pd';
  const previewMatches =
    !!previewPlan &&
    (!mode?.name || previewPlan.mode === mode.name) &&
    previewPlan.topology === effectiveTopology;
  const normalizedPreview = normalizeMembershipPolicy(previewMembershipUpdate);
  if (previewMatches && normalizedPreview) {
    return normalizedPreview;
  }
  const selectedMode = selectRecipeMode(
    mode,
    effectiveTopology,
    roles,
    recipes,
    previewPlan
  );
  const router = roles?.find((role) => role.name === 'router');
  const routerBackend = router?.backend;
  const isCatalogRecipeRouter =
    !!routerBackend &&
    ((previewMatches && previewPlan?.router === routerBackend) ||
      !!recipes?.some(
        (recipe) =>
          recipe.mode === mode?.name &&
          recipe.topology === effectiveTopology &&
          recipe.router === routerBackend
      ));
  if (isCatalogRecipeRouter && !router?.run_command?.trim() && !definition) {
    return normalizeMembershipPolicy(selectedMode?.router?.membership_update);
  }
  return membershipUpdatePolicy(selectedMode, roles, definition);
};

export const formMembershipUpdateNotice = (
  options: FormMembershipOptions
): string | undefined => {
  const policy = formMembershipUpdatePolicy(options);
  return policy ? `models.pd.membership.${policy}` : undefined;
};

export const routerMembershipUpdating = (message?: string): boolean =>
  !!message &&
  (message.includes('router membership changed; rebuilding router') ||
    message.includes('waiting for router startup after membership update'));
