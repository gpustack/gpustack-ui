import yaml from 'js-yaml';
import isPlainObject from 'lodash/isPlainObject';
import { mindieMotorBackend } from '../../backends/config/backend-kind';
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
  'SGLang Router',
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

// `null`, `undefined`, `''`, `[]` and `{}` all say "nothing set" on the wire.
const withoutEmpty = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    const items = value.map(withoutEmpty);
    return items.length ? items : undefined;
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value)
      .map(([key, entry]) => [key, withoutEmpty(entry)] as const)
      .filter(([, entry]) => entry !== undefined);
    return entries.length ? Object.fromEntries(entries) : undefined;
  }
  return value === null || value === '' ? undefined : value;
};

const canonical = (value: unknown) =>
  JSON.stringify(withoutEmpty(value) ?? null, (_key, entry) =>
    entry && typeof entry === 'object' && !Array.isArray(entry)
      ? Object.fromEntries(
          Object.keys(entry)
            .sort()
            .map((key) => [key, entry[key]])
        )
      : entry
  );

// Empty role overrides explicitly opt out of deployment mounts or variables.
// Preserve this distinction before normalizing the other empty fields.
const preserveRoleOverrides = (roles: unknown) =>
  Array.isArray(roles)
    ? roles.map((role) => ({
        ...role,
        ...(role?.volume_mounts?.length === 0 && { volume_mounts: 'none' }),
        ...(isPlainObject(role?.env) &&
          !Object.keys(role.env).length && {
            env: 'none'
          })
      }))
    : roles;

/**
 * Whether saving `payload` would leave the stored deployment as it is: every
 * field it writes already holds that value, however an empty one is spelled.
 * The plan commit a save attaches is not a setting.
 */
export function writesNothingNew(
  payload: Record<string, any>,
  saved: Record<string, any>
) {
  const valueOf = (values: Record<string, any>, key: string) =>
    canonical(
      key === 'roles' ? preserveRoleOverrides(values.roles) : values[key]
    );
  return Object.keys(payload).every(
    (key) =>
      key === 'pd_plan_commit' || valueOf(payload, key) === valueOf(saved, key)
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
  const committable =
    resolution?.can_commit === true ||
    (resolution?.status === 'satisfied' && resolution.can_commit !== false);
  if (
    !resolution ||
    !committable ||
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
