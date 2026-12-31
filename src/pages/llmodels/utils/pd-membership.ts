import {
  sglangModelGatewayBackend,
  sglRouterBackend
} from '@/pages/backends/config/backend-kind';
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

export const SGLANG_ROUTER_ALIAS_TARGETS = [
  sglRouterBackend,
  sglangModelGatewayBackend
] as const;

const normalizeTopology = (topology?: PDTopology | null): PDTopology =>
  topology === 'epd' ? 'epd' : 'pd';

export const routerMatchesRecipe = (
  routerBackend: string | null | undefined,
  recipeRouter: string
): boolean => {
  if (!routerBackend || routerBackend === 'Custom') {
    return false;
  }
  if (routerBackend === 'SGLang Router') {
    return (SGLANG_ROUTER_ALIAS_TARGETS as readonly string[]).includes(
      recipeRouter
    );
  }
  return recipeRouter === routerBackend;
};

const previewMatchesSelection = (
  previewPlan: PDResolvedPlan | null | undefined,
  mode: PDMode | undefined,
  effectiveTopology: PDTopology,
  routerBackend?: string | null
): boolean =>
  !!previewPlan &&
  (!mode?.name || previewPlan.mode === mode.name) &&
  previewPlan.topology === effectiveTopology &&
  (!routerBackend ||
    routerBackend === previewPlan.router ||
    routerMatchesRecipe(routerBackend, previewPlan.router));

export const selectRecipeMode = (
  mode?: PDMode,
  topology?: PDTopology | null,
  roles?: readonly RouterCommandRole[] | null,
  recipes?: readonly PDRecipeMembershipCandidate[] | null,
  previewPlan?: PDResolvedPlan | null
): PDMode | undefined => {
  const effectiveTopology = normalizeTopology(topology);
  const routerBackend = roles?.find((role) => role.name === 'router')?.backend;
  if (
    previewPlan?.mode_spec &&
    previewMatchesSelection(previewPlan, mode, effectiveTopology, routerBackend)
  ) {
    return previewPlan.mode_spec;
  }
  if (mode?.name && recipes?.length) {
    const matching = recipes.filter(
      (recipe) =>
        recipe.mode === mode.name && recipe.topology === effectiveTopology
    );
    if (matching.length) {
      const routerMatched = routerBackend
        ? matching.filter((recipe) =>
            routerMatchesRecipe(routerBackend, recipe.router)
          )
        : [];
      const chosen =
        routerMatched.find((recipe) => recipe.default) ||
        routerMatched[0] ||
        matching.find((recipe) => recipe.default);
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
  const effectiveTopology = normalizeTopology(topology);
  const router = roles?.find((role) => role.name === 'router');
  const routerBackend = router?.backend;
  const previewMatches = previewMatchesSelection(
    previewPlan,
    mode,
    effectiveTopology,
    routerBackend
  );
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
  const isCatalogRecipeRouter =
    !!routerBackend &&
    routerBackend !== 'Custom' &&
    (previewMatches ||
      !!recipes?.some(
        (recipe) =>
          recipe.mode === mode?.name &&
          recipe.topology === effectiveTopology &&
          routerMatchesRecipe(routerBackend, recipe.router)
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
