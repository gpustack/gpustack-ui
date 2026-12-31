import { argumentGroups, mergeBackendParameters } from './backend-arguments';
import type { CatalogItem, DisaggregationSpec, RoleSpec } from './types';

/**
 * Deployment recipes: per-model launch configurations. A recipe is one model;
 * each variant is one configuration for one checkpoint, either a catalog spec
 * (its hardware declared as GPU filters) or one imported from vLLM recipes or
 * the SGLang cookbook (rendered upstream for one card, card count and
 * strategy). A catalog model's recipe carries both.
 */

/**
 * How a variant fits the selected cluster, judged on its hardware alone:
 * - matched: deployable, and the cluster meets the hardware it declares;
 * - compatible: deployable, on hardware it does not declare;
 * - incompatible: not deployable on this cluster.
 */
export type RecipeFit = 'matched' | 'compatible' | 'incompatible';

export type RecipeVerification =
  | 'upstream-verified'
  | 'upstream-supported'
  | 'upstream-provided'
  | 'gpustack-verified'
  | 'custom-provided';

export interface RecipeHardware {
  id: string;
  label: string;
  vendor: string;
  vendor_variant?: string | null;
  gpu_names: string[];
  // Cards one replica takes on each of the workers it spans.
  gpu_count: number;
  // Workers one replica spans; more than one deploys it across workers.
  worker_count?: number;
  memory_gb?: number | null;
}

export interface RecipeGPUFilters {
  vendor?: string[];
  compute_capability?: string | null;
  vendor_variant?: string[];
}

export interface RecipeFeatureMode {
  name: string;
  label: string;
  description: string;
  args: string[];
  env: Record<string, string>;
}

export interface RecipeFeature {
  name: string;
  backend: string;
  description: string;
  default: boolean;
  args: string[];
  env: Record<string, string>;
  modes: RecipeFeatureMode[];
  default_mode?: string | null;
  requires_hf_access: boolean;
}

export interface RecipeOrigin {
  community?: boolean;
  contributor?: string | null;
  custom_recipe_id?: number | null;
  owner_principal_id?: number | null;
  revision?: number | null;
  source: string;
  url?: string | null;
  ref?: string | null;
  hardware?: string | null;
  strategy?: string | null;
  variant?: string | null;
}

export interface RecipeRole extends Pick<
  RoleSpec,
  | 'backend'
  | 'backend_version'
  | 'image_name'
  | 'run_command'
  | 'resources'
  | 'default_suppressions'
  | 'extended_kv_cache'
> {
  name: string;
  replicas?: number;
  gpu_count?: number;
  worker_count?: number;
  backend_parameters: string[];
  env: Record<string, string>;
}

export interface RecipeDisaggregation extends DisaggregationSpec {
  roles: RecipeRole[];
}

export const ROUTER_ROLE = 'router';
export const CONDUCTOR_ROLE = 'kv-conductor';

export const encoderParameters = (params: string[]) =>
  argumentGroups(params)
    .filter(([flag]) => !/^--speculative[-_]/.test(flag.trimStart()))
    .flat();

export interface RecipeVariant {
  name: string;
  backend: string;
  backend_version?: string | null;
  repo_id: string;
  source: string;
  quantization?: string | null;
  quantization_key?: string | null;
  label: string;
  description: string;
  // The memory the checkpoint needs, upstream's estimate.
  vram_gb?: number | null;
  mode?: string | null;
  strategy?: string | null;
  strategy_label?: string | null;
  // The strategy as a name shows it, e.g. "DEP".
  strategy_short?: string | null;
  // The name it is shown by, in English; ``variantTitle`` writes the same
  // parts in the viewer's language.
  title?: string;
  // The checkpoint's publisher, shown after its name, when another of the
  // recipe's configurations is otherwise named alike.
  title_publisher?: string | null;
  // What else tells it apart from another of its recipe's configurations
  // the parts alone would name alike: the title's last part.
  title_qualifier?: string | null;
  hardware?: RecipeHardware | null;
  gpu_filters?: RecipeGPUFilters | null;
  backend_parameters: string[];
  env: Record<string, string>;
  // Prefill and decode apart, each with its own parameters beside these.
  disaggregation?: RecipeDisaggregation | null;
  deployment: Record<string, any>;
  features: string[];
  default_features: string[];
  default_modes: Record<string, string>;
  requires_hf_access: boolean;
  verification: RecipeVerification;
  origin: RecipeOrigin;
}

export interface RecipeNote {
  title: string;
  body: string;
  hardware: string[];
  backend?: string | null;
}

export interface RecipeUpstream {
  source: string;
  url: string;
}

export interface RecipeSummary {
  id: string;
  name: string;
  title: string;
  icon?: string | null;
  provider: string;
  description: string;
  categories: string[];
  backends: string[];
  vendors: string[];
  quantizations: string[];
  upstream: RecipeUpstream[];
  // Where its configurations come from, as their origin.source.
  sources?: string[];
  variant_count: number;
  model_created_at?: string | null;
}

export interface RecipeDetail extends RecipeSummary {
  revision?: string;
  modelscope_ids?: Record<string, string>;
  // Configurations for any model, naming no checkpoint.
  generic?: boolean;
  first_synced_at?: string | null;
  models: {
    repo_id: string;
    // Where an admin's copy is, read in place of the hub.
    local_path?: string | null;
    fingerprint?: string | null;
    quantization_key?: string | null;
  }[];
  features: RecipeFeature[];
  notes: RecipeNote[];
  // Strategy id -> what it does.
  strategies: Record<string, string>;
  variants: RecipeVariant[];
}

export interface RecipeMatch {
  recipe: RecipeSummary;
  matched_by: 'repo_id' | 'fingerprint';
  variants: string[];
}

export interface RecipeIdentifyResult {
  matches: RecipeMatch[];
  quantization_key?: string | null;
}

export interface RecipeVariantFit {
  name: string;
  fit: RecipeFit;
  backend_version?: string | null;
  // Why it does not fit, when the cluster has no card of its vendors.
  missing_vendors?: string[];
  // Why it does not fit, when no backend version on the cluster satisfies it.
  missing_version?: string | null;
  // Available VRAM counts only the GPUs used by this configuration.
  required_vram_gb?: number | null;
  available_vram_gb?: number | null;
  // Why it does not fit, when fewer workers than it spans have its cards,
  // as many of them as it takes on each.
  required_workers?: number | null;
  available_workers?: number | null;
  gpus_per_worker?: number | null;
  // Why it does not fit, when deploying from ModelScope: the repositories it
  // downloads that ModelScope has no copy of.
  missing_modelscope?: string[];
  messages: string[];
}

export interface RecipeBackendFit {
  backend: string;
  fit: RecipeFit;
  variant_count: number;
}

export interface RecipeEvaluateResult {
  backends: RecipeBackendFit[];
  variants: RecipeVariantFit[];
}

export interface RecipeFeatureChoice {
  enabled: boolean;
  mode?: string | null;
}

export interface RecipeRenderResult {
  // The requested checkpoint, or the variant's own for a catalog deployment.
  model_source: RecipeModelSource;
  quantization?: string | null;
  backend: string;
  backend_version?: string | null;
  backend_parameters: string[];
  env: Record<string, string>;
  categories: string[];
  // null leaves it to the backend's default.
  distributed_inference_across_workers?: boolean | null;
  // Further deployment fields a catalog spec sets, e.g. image_name.
  fields: Record<string, any>;
  // The vendors the variant is limited to, when the cluster has none of
  // their cards.
  missing_vendors?: string[];
  // The version specifier ("" for any) no backend version on the cluster
  // satisfies; the backend version is then left unset.
  missing_version?: string | null;
  // The workers it spans, and how many have its cards, as many of them as
  // it takes on each, when too few do.
  required_workers?: number | null;
  available_workers?: number | null;
  gpus_per_worker?: number | null;
  // A chosen feature downloads another model from Hugging Face at startup.
  requires_hf_access: boolean;
}

/** The model a recipe is looked up for: the deployment form's own source. */
export interface RecipeModelSource {
  source: string;
  huggingface_repo_id?: string | null;
  huggingface_filename?: string | null;
  model_scope_model_id?: string | null;
  model_scope_file_path?: string | null;
  local_path?: string | null;
}

export const RecipeFitRank: Record<RecipeFit, number> = {
  matched: 0,
  compatible: 1,
  incompatible: 2
};

const RecipeSourceLabels: Record<string, string> = {
  gpustack: 'GPUStack',
  vllm: 'vLLM Recipes',
  sglang: 'SGLang Cookbook',
  hygon: 'Hygon Cookbook',
  'vllm-recipes': 'vLLM Recipes',
  'vllm-omni': 'vLLM-Omni Recipes',
  'sgl-cookbook': 'SGLang Cookbook',
  'hygon-cookbook': 'Hygon Cookbook',
  'gpustack-recipes': 'GPUStack'
};

// The recipe of configurations for any model, as it is addressed and named.
export const GENERIC_RECIPE_ID = 'any-model';
export const GENERIC_RECIPE_NAME = '*';

// origin.source of a configuration managed in the UI, and of a catalog's own.
export const CUSTOM_RECIPE_SOURCE = 'custom';
export const CATALOG_RECIPE_SOURCE = 'gpustack-catalog';
export const CUSTOM_CATALOG_RECIPE_SOURCE = 'custom-catalog';

/** One configuration, with the recipe it belongs to, as listed flat. */
export interface RecipeVariantRow {
  recipe_id: string;
  recipe_name: string;
  recipe_title: string;
  icon?: string | null;
  // A configuration for any model.
  generic: boolean;
  variant: RecipeVariant;
}

export const RecipeSources = [
  'gpustack',
  'vllm',
  'sglang',
  'hygon',
  'community',
  CUSTOM_RECIPE_SOURCE
] as const;

export type RecipeSourceFilter = (typeof RecipeSources)[number];

const RecipeSourceGroups: Record<string, RecipeSourceFilter> = {
  'gpustack-recipes': 'gpustack',
  [CATALOG_RECIPE_SOURCE]: 'gpustack',
  'vllm-recipes': 'vllm',
  'vllm-omni': 'vllm',
  'sgl-cookbook': 'sglang',
  'hygon-cookbook': 'hygon',
  [CUSTOM_CATALOG_RECIPE_SOURCE]: CUSTOM_RECIPE_SOURCE
};

export function recipeSourceGroup(source: string) {
  return RecipeSourceGroups[source] ?? source;
}

export function recipeSourceLabel(
  source: string,
  formatMessage: FormatMessage
) {
  return (
    RecipeSourceLabels[source] ||
    formatMessage({
      id:
        source === 'community'
          ? 'models.recipe.manage.community'
          : `models.recipe.manage.source.${source}`,
      defaultMessage: source
    })
  );
}

/** A recipe managed in the UI: one model and the configurations added. */
export interface CustomRecipeRecord {
  revision: number;
  id: number;
  name: string;
  // The Org it belongs to; null for the platform's, which every Org sees.
  owner_principal_id?: number | null;
  recipe: CustomRecipeDocument;
  created_at?: string;
  updated_at?: string;
}

export interface CustomRecipeDocument {
  name: string;
  title: string;
  models?: RecipeDetail['models'];
  variants: Partial<RecipeVariant>[];
  [key: string]: any;
}

// Every vendor the runtime reports a device of, by the value it reports.
export const RecipeVendorLabels: Record<string, string> = {
  nvidia: 'NVIDIA',
  amd: 'AMD',
  ascend: 'Ascend',
  hygon: 'Hygon',
  mthreads: 'Moore Threads',
  iluvatar: 'Iluvatar',
  cambricon: 'Cambricon',
  metax: 'MetaX',
  thead: 'PPU'
};

// NVIDIA compute capabilities by the architecture that introduced them.
const ARCHITECTURES: [number, string][] = [
  [7.0, 'Volta'],
  [7.5, 'Turing'],
  [8.0, 'Ampere'],
  [8.9, 'Ada'],
  [9.0, 'Hopper'],
  [10.0, 'Blackwell']
];

const architectureOf = (capability: number) =>
  [...ARCHITECTURES].reverse().find(([cc]) => capability >= cc)?.[1];

/**
 * A compute capability specifier as the architectures it admits:
 * ">=9.0,<11.0" is "Hopper ~ Blackwell", ">=8.9" is "Ada+".
 */
export const capabilityLabel = (specifier?: string | null) => {
  if (!specifier) {
    return null;
  }
  // An architecture label cannot express an exclusive lower bound or
  // a lower bound older than the first architecture in the table.
  if (/(?:^|,)\s*>\s*\d/.test(specifier)) return `CC ${specifier}`;
  let low: number | undefined;
  let high: number | undefined;
  specifier.split(',').forEach((part) => {
    const match = part.trim().match(/^(>=|>|<=|<|==)\s*([\d.]+)$/);
    if (!match) {
      return;
    }
    const value = Number(match[2]);
    if (match[1].startsWith('>')) low = value;
    if (match[1] === '<') high = value - 0.01;
    if (match[1] === '<=') high = value;
    if (match[1] === '==') low = high = value;
  });
  const from = low === undefined ? undefined : architectureOf(low);
  if (low !== undefined && !from) return 'CC ' + specifier;
  const to = high === undefined ? undefined : architectureOf(high);
  if (from && to) {
    return from === to ? from : `${from} ~ ${to}`;
  }
  if (from) {
    return `${from}+`;
  }
  return to ? `≤ ${to}` : `CC ${specifier}`;
};

/**
 * The vendor a variant's hardware belongs to: its card's, or the one its GPU
 * filters name; '' when it names none or several.
 */
export const variantVendor = (variant: RecipeVariant) => {
  if (variant.hardware) {
    return variant.hardware.vendor;
  }
  const vendors = variant.gpu_filters?.vendor || [];
  return vendors.length === 1 ? vendors[0] : '';
};

/** A catalog spec's GPU filters, without the vendor its group shows. */
export const filterLabel = (variant: RecipeVariant) => {
  const filters = variant.gpu_filters;
  return (
    [
      ...(variantVendor(variant) ? [] : filters?.vendor || []).map(
        (v) => RecipeVendorLabels[v] || v
      ),
      ...(filters?.vendor_variant || []).map((v) => v.toUpperCase()),
      capabilityLabel(filters?.compute_capability)
    ]
      .filter(Boolean)
      .join(' ') || null
  );
};

/**
 * What a rendered configuration needs that the cluster does not give it, as
 * locale ids with their values; the deployment form says so.
 */
export const renderNotices = (
  rendered: Pick<
    RecipeRenderResult,
    | 'backend'
    | 'missing_vendors'
    | 'missing_version'
    | 'required_workers'
    | 'available_workers'
    | 'gpus_per_worker'
  > &
    Pick<
      RecipeVariantFit,
      'required_vram_gb' | 'available_vram_gb' | 'missing_modelscope'
    >,
  // The workers the configuration spans, which its memory is counted over.
  workers = 1
) => {
  if (rendered.missing_vendors?.length) {
    return [
      {
        id: 'models.recipe.needsVendor',
        values: {
          vendor: rendered.missing_vendors
            .map((v) => RecipeVendorLabels[v] || v)
            .join(' / ')
        }
      }
    ];
  }
  if (rendered.missing_modelscope?.length) {
    return [
      {
        id: 'models.recipe.needsModelScope',
        values: { repos: rendered.missing_modelscope.join(', ') }
      }
    ];
  }
  if (rendered.required_workers) {
    const values = {
      required: rendered.required_workers,
      available: rendered.available_workers ?? 0,
      gpus: rendered.gpus_per_worker
    };
    if (!rendered.gpus_per_worker) {
      return [{ id: 'models.recipe.needsWorkers', values }];
    }
    return [
      {
        id:
          rendered.required_workers > 1
            ? 'models.recipe.needsGpusOnWorkers'
            : 'models.recipe.needsGpusOnWorker',
        values
      }
    ];
  }
  if (rendered.required_vram_gb) {
    const values = {
      required: rendered.required_vram_gb,
      available: rendered.available_vram_gb ?? 0,
      workers
    };
    if (rendered.gpus_per_worker) {
      return [
        {
          id:
            workers > 1
              ? 'models.recipe.needsMemoryForGpusOnWorkers'
              : 'models.recipe.needsMemoryForGpus',
          values: { ...values, gpus: rendered.gpus_per_worker }
        }
      ];
    }
    return [
      {
        id:
          workers > 1
            ? 'models.recipe.needsMemoryWorkers'
            : 'models.recipe.needsMemory',
        values
      }
    ];
  }
  if (rendered.missing_version != null) {
    return [
      {
        id: rendered.missing_version
          ? 'models.recipe.needsVersion'
          : 'models.recipe.needsAnyVersion',
        values: {
          backend: rendered.backend,
          version: rendered.missing_version
        }
      }
    ];
  }
  return [];
};

/**
 * Why a deployable variant is not a match: no worker has the hardware it
 * declares, so it deploys on what the cluster has instead.
 */
export const fitNotices = (variant: RecipeVariant, fit?: RecipeFit) => {
  if (fit !== 'compatible') {
    return [];
  }
  const vendor = variantVendor(variant);
  const hardware = variant.hardware
    ? `${variant.hardware.label} × ${variant.hardware.gpu_count}`
    : [RecipeVendorLabels[vendor] || vendor, filterLabel(variant)]
        .filter(Boolean)
        .join(' ');
  const workers = variant.hardware?.worker_count || 1;
  if (!hardware) {
    return [];
  }
  return workers > 1
    ? [
        {
          id: 'models.recipe.offHardwareWorkers',
          values: { hardware, workers }
        }
      ]
    : [{ id: 'models.recipe.offHardware', values: { hardware } }];
};

/** What a variant was written for, in the order a label shows it. */
export const variantFacts = (variant: RecipeVariant) => {
  const filters = variant.gpu_filters;
  const vendor = variantVendor(variant);
  return {
    quantization: variant.quantization?.toUpperCase() || null,
    // A catalog spec's mode (standard, throughput, latency).
    mode: variant.hardware ? null : variant.mode || null,
    hardware: variant.hardware
      ? {
          label: variant.hardware.label,
          count: variant.hardware.gpu_count,
          workers: variant.hardware.worker_count || 1
        }
      : null,
    filters: filters
      ? [vendor && (RecipeVendorLabels[vendor] || vendor), filterLabel(variant)]
          .filter(Boolean)
          .join(' ') || null
      : null,
    strategy: variant.strategy_label || null
  };
};

/** A configuration the recipe field offers, judged against the cluster. */
export interface RecipeOptionItem {
  recipeId: string;
  variant: RecipeVariant;
  fit: RecipeVariantFit;
  // A configuration for any model rather than one of the model's own.
  generic?: boolean;
}

/** What tells options apart: a variant's name is unique in its recipe. */
export const optionKey = (recipeId: string, variant: string) =>
  `${recipeId}::${variant}`;

// What a configuration is tuned for, by its ``mode``.
export const RecipeModeLabels: Record<string, string> = {
  latency: 'models.recipe.orientation.latency',
  balanced: 'models.recipe.orientation.balanced',
  throughput: 'models.recipe.orientation.throughput',
  production: 'models.recipe.orientation.production',
  standard: 'models.form.mode.baseline'
};

export const TITLE_SEPARATOR = ' · ';

type FormatMessage = (
  descriptor: { id: string; defaultMessage?: string },
  values?: Record<string, any>
) => string;

/**
 * A backend as a list of them shows it beside the group it is in: an admin's
 * own without the suffix it is stored with, as the deployment form shows it.
 * A configuration's name keeps the suffix, which tells it from a built-in
 * backend it may be named after.
 */
export const backendTitle = (backend: string) =>
  backend.replace(/-custom$/, '');

const isOwn = (variant: RecipeVariant) =>
  variant.origin?.source === CUSTOM_RECIPE_SOURCE;

/**
 * What a configuration's name starts with, in the viewer's language: its
 * checkpoint, the hardware it was written for and its backend, any model or
 * any hardware where it names none.
 */
export const titleHead = (
  variant: Pick<
    RecipeVariant,
    'repo_id' | 'hardware' | 'gpu_filters' | 'backend' | 'title_publisher'
  >,
  format: FormatMessage
) => {
  const { hardware } = variant;
  const shape = hardware
    ? `${hardware.label}×${hardware.gpu_count}${
        (hardware.worker_count || 1) > 1
          ? format(
              { id: 'models.recipe.title.nodes' },
              { count: hardware.worker_count }
            )
          : ''
      }`
    : variantFacts(variant as RecipeVariant).filters;
  const checkpoint = variant.repo_id.replace(/\/+$/, '').split('/').pop();
  return [
    checkpoint
      ? variant.title_publisher
        ? `${checkpoint} (${variant.title_publisher})`
        : checkpoint
      : format({ id: 'models.recipe.manage.anyModel' }),
    shape || format({ id: 'models.recipe.anyHardware' }),
    variant.backend
  ];
};

const modeLabel = (variant: RecipeVariant, format: FormatMessage) =>
  variant.mode && RecipeModeLabels[variant.mode]
    ? format({ id: RecipeModeLabels[variant.mode] })
    : variant.mode;

/**
 * What it ends in: what it is tuned for, its strategy and whatever else tells
 * it apart from one named alike; for one of your own, the name it was given.
 */
export const titleTail = (variant: RecipeVariant, format: FormatMessage) => {
  if (isOwn(variant)) {
    return [variant.name];
  }
  const mode = modeLabel(variant, format);
  return [mode, variant.strategy_short, variant.title_qualifier].filter(
    Boolean
  ) as string[];
};

/**
 * The name a configuration is shown by, as the server titles it but in the
 * viewer's language, e.g. "DeepSeek-R1 · H200×8 · vLLM · 吞吐优先 · DEP", or
 * for one of your own "任意模型 · 不限硬件 · vLLM · qwen-tuned".
 */
export const variantTitle = (variant: RecipeVariant, format: FormatMessage) =>
  [...titleHead(variant, format), ...titleTail(variant, format)].join(
    TITLE_SEPARATOR
  );

/** Deployment choices lead with the workload. Number only choices that
 * would look identical without the parallelism strategy. */
export const deploymentTitles = (
  variants: RecipeVariant[],
  format: FormatMessage
) => {
  const counts = new Map<string, number>();
  const titles = variants.map((variant) => {
    const [checkpoint, hardware, backend] = titleHead(variant, format);
    const custom = isOwn(variant);
    const detail = [
      hardware,
      backend,
      custom ? variant.name : variant.title_qualifier
    ]
      .filter(Boolean)
      .join(TITLE_SEPARATOR);
    const mode = custom ? '' : modeLabel(variant, format) || '';
    const label = [checkpoint, detail, mode]
      .filter(Boolean)
      .join(TITLE_SEPARATOR);
    const number = (counts.get(label) || 0) + 1;
    counts.set(label, number);
    const tips =
      !custom && variant.mode && RecipeModeLabels[variant.mode]
        ? format({ id: `models.recipe.orientation.${variant.mode}.tips` })
        : '';
    return { checkpoint, detail, mode, label, tips, number };
  });
  return titles.map(({ number, ...title }, index) => {
    if (counts.get(title.label) === 1) return title;
    const variant = variants[index];
    const suffix = ` (${number})`;
    return {
      ...title,
      mode: title.mode ? title.mode + suffix : '',
      detail: title.mode ? title.detail : title.detail + suffix,
      label: title.label + suffix,
      tips: [title.tips, variant.strategy_label || variant.strategy_short]
        .filter(Boolean)
        .join('\n')
    };
  });
};

// The project an upstream's mark is given by, per the source it came from.
const UPSTREAM_PROJECTS: Record<string, string> = {
  'vllm-recipes': 'vLLM',
  'vllm-omni': 'vLLM-Omni',
  'sgl-cookbook': 'SGLang',
  'hygon-cookbook': 'Hygon',
  'gpustack-recipes': 'GPUStack'
};

/**
 * Who has run a configuration as written, naming the upstream project, e.g.
 * "vLLM verified"; an upstream not known by name is said to be upstream.
 */
export const verificationLabel = (
  variant: Pick<RecipeVariant, 'verification' | 'origin'>,
  format: FormatMessage
) => {
  const project = UPSTREAM_PROJECTS[variant.origin?.source];
  if (project && variant.verification.startsWith('upstream-')) {
    return format(
      { id: `models.recipe.verification.${variant.verification}.by` },
      { upstream: project }
    );
  }
  return format({ id: `models.recipe.verification.${variant.verification}` });
};

/**
 * The feature switches a variant starts with: on for the features its upstream
 * command carried, in the mode it carried them in.
 */
export const defaultFeatureChoices = (
  variant: RecipeVariant | undefined,
  features: RecipeFeature[]
): Record<string, RecipeFeatureChoice> => {
  if (!variant) {
    return {};
  }
  return Object.fromEntries(
    features
      .filter((f) => f.backend === variant.backend)
      .filter((f) => variant.features.includes(f.name))
      .map((f) => [
        f.name,
        {
          enabled: variant.default_features.includes(f.name),
          mode: variant.default_modes[f.name] || f.default_mode || null
        }
      ])
  );
};

/** The picker's rows: one option per row picks exactly one configuration. */
export type RecipeDimension = 'hardware' | 'checkpoint' | 'strategy';

/** The configuration a deployment was set up with, to reopen the picker on. */
export interface RecipeSelection {
  recipeId?: string;
  backend: string;
  variant: string;
  choices: Record<string, RecipeFeatureChoice>;
  advanced?: string[];
  // A configuration for any model rather than one of the model's own.
  generic?: boolean;
}

export type RecipeSelectionKeys = Partial<Record<RecipeDimension, string>> & {
  variant?: string;
};

export interface RecipeOption {
  key: string;
  // The best fit the option's configurations reach on the cluster.
  fit?: RecipeFit;
  // A configuration that has it, to label it by.
  variant: RecipeVariant;
}

const parallelLabels: Record<string, string> = {
  tp: 'models.recipe.parallel.tensor',
  pp: 'models.recipe.parallel.pipeline',
  dp: 'models.recipe.parallel.data',
  pcp: 'models.recipe.parallel.prefillContext',
  dpa: 'models.recipe.parallel.dataAttention',
  ep: 'models.recipe.parallel.expert'
};

const strategyLabel = (variant: RecipeVariant, format: FormatMessage) => {
  if (!variant.hardware) return modeLabel(variant, format);
  const { strategy, strategy_label, strategy_short } = variant;
  if (variant.origin?.source !== 'gpustack-recipes') {
    return strategy_label || strategy_short;
  }
  if (strategy === 'single_gpu') {
    return format({ id: 'models.recipe.parallel.single' });
  }
  if (strategy === 'multi_stage') {
    return format({ id: 'models.recipe.parallel.multiStage' });
  }
  // Only GPUStack's single-worker strategies encode parallel axes in the key.
  const axes = strategy?.startsWith('single_node_')
    ? strategy.slice('single_node_'.length).split('_')
    : [];
  const label =
    axes.length && axes.every((axis) => Object.hasOwn(parallelLabels, axis))
      ? axes.map((axis) => format({ id: parallelLabels[axis] })).join(' + ')
      : strategy_label;
  if (!label) return strategy_short;
  return strategy_short ? `${label} (${strategy_short})` : label;
};

// Keep opaque variant keys for selection, even when the document has no labels.
export const strategyOptions = (
  options: RecipeOption[],
  format: FormatMessage
) => {
  const labels = options.map(({ variant }) => strategyLabel(variant, format));
  if (options.length === 1 && !labels[0]) return [];
  return options.map((option, index) => ({
    ...option,
    label:
      labels[index] || `${format({ id: 'models.recipe.title' })} ${index + 1}`
  }));
};

const DIMENSIONS: RecipeDimension[] = ['hardware', 'checkpoint', 'strategy'];

/**
 * Where a variant sits in each row. A catalog spec has no card or strategy of
 * its own: its GPU filters stand for the card, its mode for the strategy.
 */
export const variantKeys = (
  variant: RecipeVariant
): Record<RecipeDimension, string> & { variant: string } => ({
  variant: variant.name,
  hardware: variant.hardware
    ? variant.hardware.id
    : `catalog:${variantFacts(variant).filters || ''}`,
  checkpoint: variant.repo_id,
  strategy: variant.hardware
    ? variant.strategy || variant.name
    : `mode:${variant.mode || ''}`
});

const fitRank = (fit?: RecipeFit) => (fit ? RecipeFitRank[fit] : 3);

const matches = (
  keys: Record<RecipeDimension, string>,
  selection: RecipeSelectionKeys,
  dimensions: RecipeDimension[]
) => dimensions.every((d) => keys[d] === selection[d]);

/**
 * The options of each row for a selection: those some variant has together
 * with the options chosen in the rows above it. Variants come in evaluation
 * order (best fit first), which options keep by their first variant; options
 * only catalog specs have come after those upstream recipes write for named
 * hardware.
 */
export const recipeRows = (
  variants: RecipeVariant[],
  fits: Record<string, RecipeFit>,
  selection: RecipeSelectionKeys
): Record<RecipeDimension, RecipeOption[]> => {
  const rows = {} as Record<RecipeDimension, RecipeOption[]>;
  DIMENSIONS.forEach((dimension, index) => {
    const above = DIMENSIONS.slice(0, index);
    const options = new Map<string, RecipeOption>();
    variants
      .filter((variant) => matches(variantKeys(variant), selection, above))
      .forEach((variant) => {
        const key = variantKeys(variant)[dimension];
        const fit = fits[variant.name];
        const option = options.get(key);
        if (!option) {
          options.set(key, { key, fit, variant });
        } else if (fitRank(fit) < fitRank(option.fit)) {
          option.fit = fit;
        }
      });
    const upstream = (option: RecipeOption) =>
      variants.some(
        (v) =>
          v.hardware &&
          variantKeys(v)[dimension] === option.key &&
          matches(variantKeys(v), selection, above)
      );
    const all = [...options.values()];
    rows[dimension] = [
      ...all.filter(upstream),
      ...all.filter((o) => !upstream(o))
    ];
  });
  return rows;
};

/**
 * Complete a selection to one variant: each row keeps its option while some
 * variant still has it with the rows above, and otherwise takes the best one
 * left.
 */
export const resolveSelection = (
  variants: RecipeVariant[],
  selection: RecipeSelectionKeys
): {
  keys: RecipeSelectionKeys;
  variant?: RecipeVariant;
  candidates: RecipeVariant[];
} => {
  let candidates = variants;
  const keys: RecipeSelectionKeys = {};
  DIMENSIONS.forEach((dimension) => {
    const wanted = candidates.filter(
      (v) => variantKeys(v)[dimension] === selection[dimension]
    );
    const chosen = wanted.length ? wanted : candidates;
    keys[dimension] = chosen[0] ? variantKeys(chosen[0])[dimension] : undefined;
    candidates = chosen.filter(
      (v) => variantKeys(v)[dimension] === keys[dimension]
    );
  });
  const variant =
    candidates.find((v) => v.name === selection.variant) ?? candidates[0];
  return { keys: { ...keys, variant: variant?.name }, variant, candidates };
};

/**
 * The parameters and env a variant deploys with under the chosen features,
 * as the server renders them; for the picker's preview.
 */
export const previewVariant = (
  variant: RecipeVariant,
  features: RecipeFeature[],
  choices: Record<string, RecipeFeatureChoice>
) => {
  const args = [...variant.backend_parameters];
  const env = { ...variant.env };
  for (const name of variant.features) {
    const feature = features.find(
      (f) => f.name === name && f.backend === variant.backend
    );
    const choice = choices[name];
    if (!feature || !choice?.enabled) continue;
    const mode = feature.modes.find(
      (m) => m.name === (choice.mode || feature.default_mode)
    );
    args.push(...feature.args, ...(mode?.args || []));
    Object.assign(env, feature.env, mode?.env || {});
  }
  return { args, env };
};

/** vLLM's performance tuning flags, offered under Advanced. */
export const RecipeAdvancedOptions: Record<
  string,
  { flag: string; value: string; tips: string }[]
> = {
  vLLM: [
    {
      flag: '--max-num-batched-tokens',
      value: '8192',
      tips: 'models.recipe.advanced.batchedTokens'
    },
    {
      flag: '--max-num-seqs',
      value: '256',
      tips: 'models.recipe.advanced.numSeqs'
    },
    {
      flag: '--gpu-memory-utilization',
      value: '0.95',
      tips: 'models.recipe.advanced.memoryUtilization'
    },
    {
      flag: '--max-model-len',
      value: 'auto',
      tips: 'models.recipe.advanced.modelLen'
    }
  ]
};

/**
 * A rendered configuration with the chosen Advanced flags set, on the model
 * and on each prefill/decode role: a role's parameters replace the model's.
 */
export const applyAdvanced = (
  rendered: RecipeRenderResult,
  chosen: string[]
): RecipeRenderResult => {
  const tune = (params: string[]) =>
    withAdvanced(params, rendered.backend, chosen);
  const roles = rendered.fields?.roles as
    | { name: string; backend_parameters?: string[] }[]
    | undefined;
  return {
    ...rendered,
    backend_parameters: tune(rendered.backend_parameters),
    fields: roles?.length
      ? {
          ...rendered.fields,
          roles: roles.map((role) =>
            ['prefill', 'decode'].includes(role.name) && role.backend_parameters
              ? { ...role, backend_parameters: tune(role.backend_parameters) }
              : role
          )
        }
      : rendered.fields
  };
};

/**
 * What each role of a disaggregated variant runs, written out whole as the
 * render writes it: the variant's parameters and env with the chosen
 * features, the role's own beside them, then the Advanced flags.
 */
export const rolePreviews = (
  variant: RecipeVariant,
  preview: { args: string[]; env: Record<string, string> },
  chosen: string[]
) =>
  (variant.disaggregation?.roles || []).map((role) => {
    const { name, backend_parameters: params, env } = role;
    if (name === ROUTER_ROLE || name === CONDUCTOR_ROLE) {
      return { name, env: { ...env }, args: params };
    }
    return {
      name,
      env: { ...preview.env, ...env },
      args:
        name === 'encoder'
          ? [...encoderParameters(preview.args), ...params]
          : withAdvanced([...preview.args, ...params], variant.backend, chosen)
    };
  });

/** Parameters with the chosen Advanced flags set, replacing their own value. */
export const withAdvanced = (
  params: string[],
  backend: string,
  chosen: string[]
) => {
  const options = (RecipeAdvancedOptions[backend] || []).filter((o) =>
    chosen.includes(o.flag)
  );
  return mergeBackendParameters(
    params,
    options.map((o) => `${o.flag}=${o.value}`)
  );
};

/**
 * A model only in recipes as the card the catalog shows for one: no catalog
 * id, deployed through its recipe.
 */
export const recipeCard = (recipe: RecipeDetail, id: string): CatalogItem => ({
  id: null,
  name: recipe.title || recipe.name.split('/').pop() || recipe.name,
  description: recipe.description,
  home: '',
  icon: recipe.icon || '',
  categories: recipe.categories,
  capabilities: [],
  size: 0,
  size_unit: '',
  activated_size: 0,
  licenses: [],
  release_date: '',
  recipe_id: id
});
