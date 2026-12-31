import { argumentGroups } from '../../config/backend-arguments';
import {
  CONDUCTOR_ROLE,
  CUSTOM_RECIPE_SOURCE,
  CustomRecipeDocument,
  encoderParameters,
  RecipeDetail,
  RecipeHardware,
  RecipeRole,
  RecipeVariant,
  ROUTER_ROLE
} from '../../config/recipes';
import type { DisaggregationSpec, RoleSpec } from '../../config/types';

export type VersionRule = 'any' | 'atLeast' | 'exactly' | 'range' | 'image';

type PortableRole = Pick<
  RoleSpec,
  | 'backend'
  | 'backend_version'
  | 'image_name'
  | 'run_command'
  | 'resources'
  | 'default_suppressions'
  | 'extended_kv_cache'
>;

export interface RoleFormValues extends PortableRole {
  replicas?: number;
  gpu_count: number;
  worker_count: number;
  backend_parameters: string[];
  env: Record<string, string>;
}

/** One configuration as the recipe drawer edits it. */
export interface VariantFormValues {
  // For one model's checkpoint, or for any model.
  scope: 'model' | 'any';
  // The checkpoint it deploys, on its hub.
  repo_id: string;
  source: string;
  // With no hub, the directory on the server or a worker that names it.
  local_path?: string;
  // The name of the model it belongs to, and that model's recipe, or
  // ``NEW_MODEL`` for one the name makes.
  model_title?: string;
  recipe_id?: string;
  // What it is shown and chosen by, and its key in the recipe.
  name: string;
  backend: string;
  version_rule: VersionRule;
  version?: string;
  image_name?: string;
  run_command?: string;
  // Any hardware, or one card in a count, over a number of workers.
  hardware_mode: 'any' | 'card';
  vendor?: string;
  gpu_label?: string;
  gpu_count?: number;
  worker_count?: number;
  backend_parameters: string[];
  env: Record<string, string>;
  default_features: string[];
  pd_enabled: boolean;
  pd_mode?: string;
  pd_options?: Omit<DisaggregationSpec, 'mode'>;
  encoder?: RoleFormValues;
  'kv-conductor'?: RouterFormValues;
  prefill: RoleFormValues;
  decode: RoleFormValues;
  // What it adds to the router GPUStack runs for the PD mode.
  router: RouterFormValues;
}

export interface RouterFormValues extends PortableRole {
  replicas?: number;
  backend_parameters: string[];
  env: Record<string, string>;
}

const emptyRole = (): RoleFormValues => ({
  gpu_count: 1,
  worker_count: 1,
  backend_parameters: [],
  env: {}
});

export const versionSpec = (rule: VersionRule, version?: string) => {
  const value = version?.trim();
  if (rule === 'any' || rule === 'image' || !value) {
    return null;
  }
  if (rule === 'range') return value;
  return `${rule === 'exactly' ? '==' : '>='}${value}`;
};

export const parseVersionSpec = (
  spec?: string | null
): { version_rule: VersionRule; version?: string } => {
  const match = /^(==|>=)\s*([^,\s]+)$/.exec(spec?.trim() || '');
  if (!match) {
    return spec?.trim()
      ? { version_rule: 'range', version: spec }
      : { version_rule: 'any' };
  }
  return {
    version_rule: match[1] === '==' ? 'exactly' : 'atLeast',
    version: match[2]
  };
};

// A configuration's checkpoint as a model with no recipe yet.
export const NEW_MODEL = 'new';

// No hub: the checkpoint goes by the directory it is in.
const LOCAL_PATH = 'local_path';

const trimPath = (path?: string | null) =>
  (path || '').trim().replace(/(.)\/+$/, '$1');

const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

const positiveSettings = (settings: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(settings).filter(
      ([, value]) =>
        typeof value === 'number' && Number.isFinite(value) && value > 0
    )
  );

const roleOptions = (value?: PortableRole): PortableRole => {
  const resources = positiveSettings({
    cpu: value?.resources?.cpu,
    memory: value?.resources?.memory
  });
  const cache = value?.extended_kv_cache;
  const suppressed = value?.default_suppressions;
  const imageName = value?.image_name?.trim() || undefined;
  const runCommand = value?.run_command?.trim() || undefined;
  return {
    ...(value?.backend && { backend: value.backend }),
    ...(!imageName &&
      value?.backend_version && { backend_version: value.backend_version }),
    ...(imageName && { image_name: imageName }),
    ...(runCommand && { run_command: runCommand }),
    ...(Object.keys(resources).length > 0 && { resources }),
    ...(cache?.enabled &&
      cache.mode !== 'shared' && {
        extended_kv_cache: {
          enabled: true,
          mode: 'local',
          ...positiveSettings({
            ram_ratio: cache.ram_ratio,
            ram_size: cache.ram_size,
            chunk_size: cache.chunk_size
          })
        }
      }),
    ...((suppressed?.env?.length || suppressed?.backend_parameters?.length) && {
      default_suppressions: suppressed
    })
  };
};

const routerForm = (role?: RecipeRole): RouterFormValues => ({
  ...roleOptions(role),
  replicas: role?.replicas || 1,
  backend_parameters: [...(role?.backend_parameters || [])],
  env: { ...role?.env }
});

const roleForm = (role?: RecipeRole): RoleFormValues =>
  role
    ? {
        ...routerForm(role),
        gpu_count: role.gpu_count || 1,
        worker_count: role.worker_count || 1
      }
    : emptyRole();

// Copy only portable intent. A resolved plan and its confirmation belong to the target cluster.
const pdOptions = (pd?: Partial<DisaggregationSpec> | null) => ({
  ...(pd?.topology === 'epd' && { topology: pd.topology }),
  ...(pd?.features?.length && { features: [...pd.features] }),
  ...(pd?.vendor && { vendor: pd.vendor }),
  ...(pd?.readiness === 'all' && { readiness: pd.readiness }),
  ...(pd?.kv_load_failure_policy === 'recompute' && {
    kv_load_failure_policy: pd.kv_load_failure_policy
  })
});

export const usesConductor = (values: Partial<VariantFormValues>) =>
  values.pd_mode === 'vllm-ascend-mooncake' &&
  values.pd_options?.topology !== 'epd' &&
  values.router?.backend === 'MindIE-Motor' &&
  values.pd_options?.features?.includes('kv_event_routing');

/** A configuration as the drawer edits it. */
export const variantToForm = (variant: RecipeVariant): VariantFormValues => {
  const roles = variant.disaggregation?.roles || [];
  const local = variant.source === LOCAL_PATH;
  const imageName = variant.deployment?.image_name?.trim() || undefined;
  const runCommand = variant.deployment?.run_command?.trim() || undefined;
  const isCustomBackend = variant.backend === 'Custom';
  const versionFields = isCustomBackend
    ? { version_rule: 'any' as VersionRule, version: undefined }
    : imageName
      ? { version_rule: 'image' as VersionRule, version: undefined }
      : parseVersionSpec(variant.backend_version);
  return {
    scope: 'model',
    repo_id: local ? '' : variant.repo_id,
    source: variant.source,
    local_path: local ? variant.repo_id : undefined,
    name: variant.name,
    backend: variant.backend,
    ...versionFields,
    image_name: imageName,
    run_command: runCommand,
    hardware_mode: variant.hardware ? 'card' : 'any',
    vendor: variant.hardware?.vendor,
    gpu_label: variant.hardware?.label,
    gpu_count: variant.hardware?.gpu_count ?? 1,
    worker_count: variant.hardware?.worker_count || 1,
    backend_parameters: [...variant.backend_parameters],
    env: { ...variant.env },
    default_features: [...variant.default_features],
    pd_enabled: !!variant.disaggregation,
    pd_mode: variant.disaggregation?.mode,
    pd_options: pdOptions(variant.disaggregation),
    encoder: roleForm(roles.find((r) => r.name === 'encoder')),
    [CONDUCTOR_ROLE]: routerForm(roles.find((r) => r.name === CONDUCTOR_ROLE)),
    prefill: roleForm(roles.find((r) => r.name === 'prefill')),
    decode: roleForm(roles.find((r) => r.name === 'decode')),
    router: routerForm(roles.find((r) => r.name === ROUTER_ROLE))
  };
};

const role = (
  name: string,
  values: Partial<RoleFormValues> = {}
): RecipeRole => ({
  name,
  ...roleOptions(values),
  ...(values.replicas && values.replicas > 1
    ? { replicas: values.replicas }
    : {}),
  gpu_count: values.gpu_count || 1,
  ...(values.worker_count && values.worker_count > 1
    ? { worker_count: values.worker_count }
    : {}),
  backend_parameters: (values.backend_parameters || []).filter(Boolean),
  env: values.env || {}
});

// An omitted service uses the deployment catalog defaults.
const serviceRole = (name: string, values?: RouterFormValues): RecipeRole[] => {
  const params = (values?.backend_parameters || []).filter(Boolean);
  const env = values?.env || {};
  const options = roleOptions(values);
  return params.length || Object.keys(env).length || Object.keys(options).length
    ? [{ name, ...options, backend_parameters: params, env }]
    : [];
};

const engineRoles = (values: VariantFormValues) => [
  ...(values.pd_options?.topology === 'epd'
    ? [role('encoder', values.encoder)]
    : []),
  role('prefill', values.prefill),
  role('decode', values.decode)
];

const hardware = (values: VariantFormValues): RecipeHardware | null => {
  const label = gpuModel(values.gpu_label || '');
  if (values.hardware_mode !== 'card' || !values.vendor || !label) {
    return null;
  }
  const members = values.pd_enabled ? engineRoles(values) : [];
  const gpus = members.length
    ? Math.max(...members.map((r) => r.gpu_count || 1))
    : values.gpu_count || 1;
  const workers = members.length
    ? members.reduce(
        (total, r) => total + (r.worker_count || 1) * (r.replicas || 1),
        0
      )
    : values.worker_count || 1;
  return {
    id: slug(label),
    label,
    vendor: values.vendor,
    gpu_names: gpuPatterns(label),
    gpu_count: gpus,
    ...(workers > 1 ? { worker_count: workers } : {})
  };
};

// The features of its backend the recipe has, all offered, the chosen on.
const withFeatures = (
  variant: Partial<RecipeVariant>,
  features: string[],
  chosen: string[]
): Partial<RecipeVariant> => ({
  ...variant,
  features,
  default_features: chosen.filter((f) => features.includes(f))
});

// What a configuration carries that the drawer does not edit, kept from the
// one it was copied from or is: its precision, strategy, sizing and the like.
const KEPT_FIELDS: (keyof RecipeVariant)[] = [
  'description',
  'quantization',
  'quantization_key',
  'vram_gb',
  'mode',
  'strategy',
  'strategy_label',
  'deployment',
  'strategy_short',
  'requires_hf_access'
];

/**
 * A configuration as stored: the features of its backend the recipe has are
 * all offered, the chosen ones on, and what the drawer does not edit kept
 * from ``base``. Origin and verification are the server's.
 */
export const formToVariant = (
  values: VariantFormValues,
  features: string[],
  base?: Partial<RecipeVariant>
): Partial<RecipeVariant> => {
  const generic = values.scope === 'any';
  const repo =
    values.source === LOCAL_PATH
      ? trimPath(values.local_path)
      : (values.repo_id || '').trim();
  const card = hardware(values);
  const original = base?.hardware;
  const sameCard =
    original &&
    card &&
    values.gpu_label === original.label &&
    values.vendor === original.vendor;
  const isCustomBackend = values.backend === 'Custom';
  const usesCustomImage = isCustomBackend || values.version_rule === 'image';
  const baseHadCustomImage =
    base?.backend === 'Custom' || !!base?.deployment?.image_name?.trim();
  const deployment: Record<string, any> = { ...(base?.deployment || {}) };
  delete deployment.image_name;
  if (usesCustomImage) {
    delete deployment.run_command;
    const imageName = values.image_name?.trim();
    const runCommand = values.run_command?.trim();
    if (imageName) deployment.image_name = imageName;
    if (runCommand) deployment.run_command = runCommand;
  } else if (baseHadCustomImage) {
    delete deployment.run_command;
  } else if (values.run_command?.trim()) {
    deployment.run_command = values.run_command.trim();
  }
  const hasDeployment =
    Object.keys(deployment).length > 0 || base?.deployment != null;
  return withFeatures(
    {
      ...Object.fromEntries(
        KEPT_FIELDS.filter((key) => base?.[key] != null).map((key) => [
          key,
          base?.[key]
        ])
      ),
      ...(hasDeployment ? { deployment } : {}),
      name: (values.name || '').trim(),
      // Its name is what it is shown by.
      label: '',
      backend: values.backend,
      default_modes: Object.fromEntries(
        Object.entries(base?.default_modes || {}).filter(
          ([name]) => !generic && features.includes(name)
        )
      ),
      backend_version: usesCustomImage
        ? null
        : versionSpec(values.version_rule, values.version),
      repo_id: generic ? '' : repo,
      source: values.source,
      ...(base?.gpu_filters && (sameCard || (!original && !card))
        ? { gpu_filters: base.gpu_filters }
        : {}),
      hardware: sameCard
        ? {
            ...original,
            gpu_count: card.gpu_count,
            worker_count: card.worker_count ?? 1
          }
        : card,
      backend_parameters: (values.backend_parameters || []).filter(Boolean),
      env: values.env || {},
      disaggregation:
        !isCustomBackend && values.pd_enabled && values.pd_mode
          ? {
              mode: values.pd_mode,
              ...pdOptions(values.pd_options),
              roles: [
                ...engineRoles(values),
                ...serviceRole(ROUTER_ROLE, values.router),
                ...(usesConductor(values)
                  ? serviceRole(CONDUCTOR_ROLE, values[CONDUCTOR_ROLE])
                  : [])
              ]
            }
          : null
    },
    generic ? [] : features,
    generic ? [] : values.default_features || []
  );
};

/**
 * The custom recipe a configuration of ``recipe`` belongs in, which joins
 * the recipe of its name; with none, one of the checkpoint's own.
 */
export const customRecipeName = (
  recipe: RecipeDetail | undefined,
  repoId: string
) => recipe?.name || repoId;

/** ``doc`` with ``variant`` in it, in place of the one named ``replacing``. */
export const withVariant = (
  doc: CustomRecipeDocument,
  variant: Partial<RecipeVariant>,
  replacing?: string
): CustomRecipeDocument => {
  const others = doc.variants.filter((v) => v.name !== replacing);
  if (others.some((v) => v.name === variant.name))
    throw new Error('Duplicate configuration name');
  return { ...doc, variants: [...others, variant] };
};

export const withoutVariant = (
  doc: CustomRecipeDocument,
  name: string
): CustomRecipeDocument => ({
  ...doc,
  variants: doc.variants.filter((v) => v.name !== name)
});

/** The server binds a visible configuration to its writable row. */
export const managementId = (variant: RecipeVariant, owner: number | null) => {
  const origin = variant.origin;
  if (
    origin.source !== CUSTOM_RECIPE_SOURCE ||
    (origin.owner_principal_id ?? null) !== owner ||
    !origin.revision
  )
    return;
  return origin.custom_recipe_id ?? undefined;
};

/**
 * The name a copy of a configuration named ``name`` takes, as a deployment's
 * copy does: ``name-copy``, numbered where the recipe has it.
 */
export const copyName = (name: string, taken: string[]) => {
  const base = name ? `${name}-copy` : 'copy';
  let candidate = base;
  let n = 2;
  while (taken.includes(candidate)) {
    candidate = `${base}-${n}`;
    n += 1;
  }
  return candidate;
};

/** The name a checkpoint is shown by: its repository's or directory's. */
export const checkpointTitle = (repoId: string) =>
  repoId.replace(/\/+$/, '').split('/').pop() || repoId;

// Suggestions use device model names, without card counts or memory sizes.
// The form accepts other device names with the same matching rules.
const GPU_MODELS: Record<string, string[]> = {
  nvidia: [
    'H100',
    'H200',
    'B200',
    'B300',
    'GB200',
    'GB300',
    'A100',
    'A800',
    'H800',
    'H20',
    'H20-3e',
    'L40S',
    'L40',
    'L20',
    'L4',
    'A10',
    'T4',
    'RTX PRO 6000',
    'RTX PRO 5000',
    'RTX 5090',
    'RTX 4090',
    'RTX 3090',
    'GB10'
  ],
  amd: ['MI300X', 'MI325X', 'MI350X', 'MI355X', 'MI250X'],
  ascend: [
    '910B',
    '910B1',
    '910B2',
    '910B3',
    '910B4',
    '910C',
    '950PR',
    '950DT'
  ],
  hygon: ['K100_AI', 'K100 AI', 'Z100', 'BW100', 'BW1000', 'BW1100'],
  mthreads: ['MTT S4000', 'MTT S5000'],
  iluvatar: ['BI-V150'],
  cambricon: ['MLU590', 'MLU580', 'MLU370'],
  metax: ['C500', 'C550'],
  thead: ['810E', 'M890']
};

const gpuSearchKey = (value: string) =>
  value.toLowerCase().replace(/[\s_-]/g, '');

export const gpuModelOptions = (vendor?: string, input = '') => {
  const search = gpuSearchKey(input);
  return Object.entries(GPU_MODELS)
    .filter(([key]) => !vendor || vendor === key)
    .flatMap(([key, names]) =>
      names
        .filter((name) => gpuSearchKey(name).includes(search))
        .map((value) => ({ value, vendor: key }))
    );
};

// Words a device name starts with that the server drops before matching it
// against a card's patterns.
const NAME_PREFIXES = ['nvidia', 'geforce', 'amd', 'instinct', 'ascend'];

/** A device's model, as a card's ``gpu_names`` pattern is written. */
export const gpuModel = (deviceName: string) => {
  const words = deviceName.trim().split(/\s+/);
  while (words.length > 1 && NAME_PREFIXES.includes(words[0].toLowerCase())) {
    words.shift();
  }
  return words.join(' ');
};

/**
 * The device names a GPU model stands for, matched with the vendor dropped
 * and case ignored: the model itself, or followed by an edition after a space
 * or a dash. "H200" takes "H200 NVL" and "H200-SXM", not "H20"'s "H200".
 */
export const gpuPatterns = (model: string) => [
  model,
  `${model} *`,
  `${model}-*`
];

export interface SpeculativeShape {
  enabled?: boolean;
  algorithm?: string | null;
  draft_model?: string | null;
  num_draft_tokens?: number | null;
  ngram_min_match_length?: number | null;
  ngram_max_match_length?: number | null;
}

// GPUStack's algorithm names as SGLang's; any other is SGLang's own.
const SGLANG_ALGORITHMS: Record<string, string> = {
  eagle3: 'EAGLE3',
  mtp: 'EAGLE',
  ngram: 'NGRAM'
};

/**
 * A deployment's speculative decoding as the backend's own parameters, which
 * is how a recipe writes it: rendering the recipe takes them back out as the
 * deployment's speculative decoding. Its other options are among the
 * deployment's parameters already.
 */
export const speculativeParams = (
  backend: string,
  config?: SpeculativeShape | null
): string[] => {
  if (!config?.enabled) {
    return [];
  }
  const algorithm = config.algorithm?.toLowerCase();
  if (backend === 'vLLM') {
    const spec: Record<string, any> = {};
    if (algorithm) spec.method = algorithm;
    if (config.num_draft_tokens)
      spec.num_speculative_tokens = config.num_draft_tokens;
    if (config.ngram_min_match_length)
      spec.prompt_lookup_min = config.ngram_min_match_length;
    if (config.ngram_max_match_length)
      spec.prompt_lookup_max = config.ngram_max_match_length;
    if (config.draft_model) spec.model = config.draft_model;
    return spec.method || spec.model
      ? [`--speculative-config=${JSON.stringify(spec)}`]
      : [];
  }
  if (backend === 'SGLang' && algorithm) {
    return [
      `--speculative-algorithm=${SGLANG_ALGORITHMS[algorithm] || algorithm.toUpperCase()}`,
      ...(config.draft_model
        ? [`--speculative-draft-model-path=${config.draft_model}`]
        : []),
      ...(config.num_draft_tokens
        ? [`--speculative-num-draft-tokens=${config.num_draft_tokens}`]
        : []),
      ...(config.ngram_min_match_length
        ? [
            `--speculative-ngram-min-match-window-size=${config.ngram_min_match_length}`
          ]
        : []),
      ...(config.ngram_max_match_length
        ? [
            `--speculative-ngram-max-match-window-size=${config.ngram_max_match_length}`
          ]
        : [])
    ];
  }
  return [];
};

/** Where one member of a deployment runs: its card, and how many of them. */
export interface MemberPlacement {
  vendor: string;
  model: string;
  gpu_count: number;
  worker_count: number;
}

export interface DeploymentShape {
  source: string;
  huggingface_repo_id?: string | null;
  model_scope_model_id?: string | null;
  local_path?: string | null;
  name: string;
  backend: string;
  backend_version?: string | null;
  image_name?: string | null;
  run_command?: string | null;
  backend_parameters?: string[] | null;
  env?: Record<string, string> | null;
  speculative_config?: SpeculativeShape | null;
  disaggregation?: DisaggregationSpec | null;
  roles?:
    | (PortableRole & {
        name: string;
        replicas?: number;
        env_mode?: 'merge' | 'replace' | null;
        backend_parameters?: string[] | null;
        env?: Record<string, string> | null;
        speculative_config?: SpeculativeShape | null;

        image_name?: string | null;
        run_command?: string | null;
        volume_mounts?: unknown[] | null;
        gpu_selector?: unknown;
        gpu_type_selector?: unknown;
        worker_selector?: unknown;
      })[]
    | null;
}

export const hasOmittedRoleSettings = (model: DeploymentShape) =>
  model.roles?.some((role) => {
    const isService = role.name === ROUTER_ROLE || role.name === CONDUCTOR_ROLE;
    return Boolean(
      role.backend === 'Custom' ||
      (role.extended_kv_cache?.enabled &&
        role.extended_kv_cache.mode === 'shared') ||
      (isService && (role.image_name?.trim() || role.run_command?.trim())) ||
      role.volume_mounts?.length ||
      [role.gpu_selector, role.gpu_type_selector, role.worker_selector].some(
        (selector) => Object.keys(selector || {}).length > 0
      )
    );
  }) ?? false;

const sensitive =
  /(?:^|[_-])(?:token|api[_-]?key|secret|password|passwd|private[_-]?key|credentials?|authorization|access[_-]?key)(?:$|[_-])/i;
const publicEnv = (env?: Record<string, string> | null) =>
  Object.fromEntries(
    Object.entries(env || {}).filter(([key]) => !sensitive.test(key))
  );

/** Save environment values only when the operator explicitly includes them. */
export const withoutDeploymentEnv = (
  draft: VariantFormValues
): VariantFormValues => ({
  ...draft,
  env: {},
  ...(draft.encoder && { encoder: { ...draft.encoder, env: {} } }),
  ...(draft[CONDUCTOR_ROLE] && {
    [CONDUCTOR_ROLE]: { ...draft[CONDUCTOR_ROLE], env: {} }
  }),
  prefill: { ...draft.prefill, env: {} },
  decode: { ...draft.decode, env: {} },
  router: { ...draft.router, env: {} }
});

const placedRole = (
  placement: MemberPlacement | undefined,
  params: string[],
  env: Record<string, string>,
  replicas?: number
): RoleFormValues => ({
  ...(replicas && replicas > 1 ? { replicas } : {}),
  gpu_count: placement?.gpu_count || 1,
  worker_count: placement?.worker_count || 1,
  backend_parameters: params,
  env
});

// Rendering prepends shared arguments to each role. Only a common prefix
// of whole arguments can be moved there without changing order or counts.
const sharedArguments = (left: string[], right: string[]) => {
  const other = argumentGroups(right);
  const shared: string[] = [];
  for (const [i, group] of argumentGroups(left).entries()) {
    if (
      group.length !== other[i]?.length ||
      group.some((p, j) => p !== other[i][j])
    )
      break;
    shared.push(...group);
  }
  return shared;
};

/**
 * A running deployment as a configuration to save: its backend, version and
 * parameters, written for the card and count it was placed on. A
 * disaggregated one keeps what all engine roles run on the configuration and each
 * role's own on the role, as an imported one does.
 */
export const deploymentToForm = (
  model: DeploymentShape,
  placements: Record<string, MemberPlacement>
): VariantFormValues => {
  const onModelScope = model.source === 'model_scope';
  const fromPath = model.source === LOCAL_PATH;
  const repo = fromPath
    ? ''
    : (onModelScope ? model.model_scope_model_id : model.huggingface_repo_id) ||
      '';
  const path = fromPath ? trimPath(model.local_path) : '';
  const roles = Object.fromEntries((model.roles || []).map((r) => [r.name, r]));
  const prefill = roles.prefill;
  const decode = roles.decode;
  const isCustomBackend = model.backend === 'Custom';
  const imageName = model.image_name?.trim() || undefined;
  const runCommand = model.run_command?.trim() || undefined;
  const pd =
    !isCustomBackend && !!(model.disaggregation?.mode && prefill && decode);
  const epd = pd && model.disaggregation?.topology === 'epd';
  const roleParams = (role: typeof prefill) =>
    role?.backend_parameters ?? model.backend_parameters ?? [];
  const encoderParams = epd ? encoderParameters(roleParams(roles.encoder)) : [];
  const prefillParams = roleParams(prefill);
  const decodeParams = roleParams(decode);
  const spec = (role: typeof prefill) =>
    speculativeParams(
      model.backend,
      role?.speculative_config ?? model.speculative_config
    );
  const prefillSpec = spec(prefill);
  const decodeSpec = spec(decode);
  const commonSpec = sharedArguments(prefillSpec, decodeSpec);
  // Explicit speculative flags override the generated configuration, so
  // keep them after any role-specific speculative defaults.
  const pdParams = sharedArguments(prefillParams, decodeParams);
  const params = epd ? sharedArguments(pdParams, encoderParams) : pdParams;
  const shared =
    (commonSpec.length !== prefillSpec.length ||
      commonSpec.length !== decodeSpec.length) &&
    params.some((p) => /^--speculative[-_]/.test(p))
      ? []
      : params;
  const effectiveEnv = (role: typeof prefill) => {
    if (role?.env_mode === 'merge') return { ...model.env, ...role.env };
    return role?.env ?? (role?.env_mode === 'replace' ? {} : (model.env ?? {}));
  };
  const prefillEnv = publicEnv(effectiveEnv(prefill));
  const decodeEnv = publicEnv(effectiveEnv(decode));
  const encoderEnv = epd ? publicEnv(effectiveEnv(roles.encoder)) : {};
  const sharedEnv = pd
    ? Object.fromEntries(
        Object.entries(prefillEnv).filter(
          ([k, v]) => decodeEnv[k] === v && (!epd || encoderEnv[k] === v)
        )
      )
    : publicEnv(model.env);
  const own = (env: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(env).filter(([k, v]) => sharedEnv[k] !== v)
    );
  const placement =
    placements.prefill ||
    placements.decode ||
    placements.encoder ||
    placements[''];
  const member = (
    name: string,
    defaults: string[],
    args: string[],
    env: Record<string, string>
  ) => ({
    ...roleOptions(roles[name]),
    ...placedRole(
      placements[name],
      [...defaults, ...args.slice(shared.length)],
      own(env),
      roles[name]?.replicas
    )
  });
  const service = (name: string): RouterFormValues => {
    const current = pd ? roles[name] : undefined;
    // Custom service flags and environment belong to its image and command.
    if (current?.backend === 'Custom') return routerForm();
    const options = roleOptions(current);
    delete options.image_name;
    delete options.run_command;
    if (current?.backend === 'SGLang Router') {
      // A family selection lets the deployment resolver pick the concrete router.
      delete options.backend;
    }
    if (name === CONDUCTOR_ROLE) {
      delete options.backend;
      delete options.backend_version;
    }
    return {
      ...options,
      backend_parameters: [...(current?.backend_parameters || [])],
      replicas: 1,
      env: publicEnv(current?.env)
    };
  };
  return {
    scope: 'model',
    repo_id: repo,
    source: model.source,
    local_path: path || undefined,
    name: model.name,
    backend: model.backend,
    version_rule: isCustomBackend
      ? 'any'
      : imageName
        ? 'image'
        : model.backend_version
          ? 'exactly'
          : 'any',
    version:
      isCustomBackend || imageName
        ? undefined
        : model.backend_version || undefined,
    image_name: imageName,
    run_command: runCommand,
    hardware_mode: placement ? 'card' : 'any',
    vendor: placement?.vendor,
    gpu_label: placement?.model,
    gpu_count: placement?.gpu_count || 1,
    worker_count: placement?.worker_count || 1,
    backend_parameters: pd
      ? [...commonSpec, ...shared]
      : [
          ...speculativeParams(model.backend, model.speculative_config),
          ...(model.backend_parameters || [])
        ],
    env: sharedEnv,
    default_features: [],
    pd_enabled: pd,
    pd_mode: pd ? model.disaggregation?.mode : undefined,
    pd_options: pdOptions(model.disaggregation),
    encoder: epd
      ? member('encoder', [], encoderParams, encoderEnv)
      : emptyRole(),
    prefill: member(
      'prefill',
      prefillSpec.slice(commonSpec.length),
      prefillParams,
      prefillEnv
    ),
    decode: member(
      'decode',
      decodeSpec.slice(commonSpec.length),
      decodeParams,
      decodeEnv
    ),
    router: service(ROUTER_ROLE),
    [CONDUCTOR_ROLE]: service(CONDUCTOR_ROLE)
  };
};
