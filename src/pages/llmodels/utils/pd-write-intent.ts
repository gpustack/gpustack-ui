import yaml from 'js-yaml';
import { mindieMotorBackend } from '../../backends/config/backend-kind';
import { sglangRouterFamily } from '../../backends/config/sglang-router';
import type {
  PDDeploymentDraft,
  PDDeploymentResolution
} from '../apis/pd-deployments';
import type {
  DeploymentPlanEntry,
  FormData,
  PDPlanCommit
} from '../config/types';

const builtInRouters = new Set([
  'vLLM Router',
  sglangRouterFamily,
  'sgl-router',
  'SGLang Model Gateway',
  mindieMotorBackend
]);

export function pdDraftFingerprint(draft: PDDeploymentDraft) {
  return JSON.stringify(draft, (_key, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((key) => [key, value[key]])
        )
      : value
  );
}

export function pdPreviewTokenExpired(commit?: PDPlanCommit) {
  // The resolver prefixes signed tokens with their expiry in Unix seconds.
  if (!commit?.preview_token) return false;
  const expires = Number(commit.preview_token.split('.', 1)[0]);
  return expires > 0 && expires * 1000 <= Date.now();
}

/** Legacy writes cannot bind or persist a versioned PD draft. */
export function requiresPDBinding(value: unknown) {
  if (value === null || typeof value !== 'object') return false;
  const { disaggregation, roles } = value as Pick<
    FormData,
    'disaggregation' | 'roles'
  >;
  return (
    disaggregation?.topology === 'epd' ||
    disaggregation?.recipe_revision != null ||
    !!disaggregation?.features?.length ||
    (Array.isArray(roles) &&
      roles.some(
        (role) =>
          role?.name === 'kv-conductor' ||
          role?.default_suppressions != null ||
          (role?.name === 'router' && builtInRouters.has(role.backend || ''))
      ))
  );
}

export class PDBindingRequiredError extends Error {
  constructor() {
    super('Saving these PD settings requires resolved-plan binding.');
    this.name = 'PDBindingRequiredError';
  }
}

export function assertLegacyPDWrite(deployment: unknown) {
  if (requiresPDBinding(deployment)) throw new PDBindingRequiredError();
}

export function commitFromPDPreview(
  resolution?: PDDeploymentResolution | null
): PDPlanCommit | undefined {
  if (
    !resolution ||
    (resolution.status !== 'satisfied' &&
      !(resolution.status === 'needs_confirmation' && resolution.can_commit)) ||
    !resolution.plan ||
    !resolution.preview_token ||
    !resolution.commit_context
  ) {
    return undefined;
  }
  return {
    ...resolution.commit_context,
    preview_token: resolution.preview_token
  };
}

export function assertPDWrite(deployment: FormData) {
  if (!deployment.pd_plan_commit?.preview_token)
    assertLegacyPDWrite(deployment);
}

export function collectPDImportCommits(
  entries: DeploymentPlanEntry[]
): Record<string, PDPlanCommit> | null {
  const commits = new Map<string, PDPlanCommit>();
  for (const entry of entries) {
    if (entry.action === 'unchanged') continue;
    if (!entry.pd_preview) {
      if (requiresPDBinding(entry.desired) || requiresPDBinding(entry.raw)) {
        return null;
      }
      continue;
    }
    const commit = commitFromPDPreview(entry.pd_preview);
    if (!entry.name || !commit) return null;
    commits.set(entry.name, commit);
  }
  return Object.fromEntries(commits);
}

export function hasVersionedPDImport(content: string) {
  try {
    return yaml.loadAll(content).flat().some(requiresPDBinding);
  } catch {
    // The import endpoint owns YAML validation and per-entry diagnostics.
    return false;
  }
}

export function assertPDImport(
  content: string,
  commits?: Record<string, PDPlanCommit>,
  unchangedNames: string[] = []
) {
  const documents: unknown[] = yaml.loadAll(content);
  for (const deployment of documents.flat()) {
    if (!requiresPDBinding(deployment)) continue;
    const { name } = deployment as { name?: string };
    if (name && unchangedNames.includes(name)) continue;
    if (
      !name ||
      !Object.prototype.hasOwnProperty.call(commits ?? {}, name) ||
      !commits?.[name]?.preview_token
    ) {
      throw new PDBindingRequiredError();
    }
  }
}
