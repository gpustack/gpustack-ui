import type { SchedulerValidation } from '@/atoms/system';
import type {
  BackendFamily,
  BackendVersionDefinition
} from '@/pages/backends/config/types';
import type { PDDeploymentResolution } from '../apis/pd-deployments';

export type DeploymentVolumeMountType = 'host_path' | 'pvc';

export interface DeploymentVolumeMount {
  type: DeploymentVolumeMountType;
  mount_path: string;
  read_only?: boolean;
  host_path?: string | null;
  claim_name?: string | null;
  sub_path?: string | null;
}

export interface ExtendedKVCacheConfig {
  enabled: boolean;
  mode?: 'local' | 'shared' | null;
  cache_service_id?: number | null;
  chunk_size?: number | null;
  ram_ratio?: number | null;
  ram_size?: number | null;
}

export interface SpeculativeConfig {
  enabled: boolean;
  algorithm?: string | null;
  draft_model?: string | null;
  num_draft_tokens?: number | null;
  ngram_min_match_length?: number | null;
  ngram_max_match_length?: number | null;
}

export interface ListItem {
  scheduler_validation?: SchedulerValidation | null;
  pd_revision_status?: PDRevisionStatus | null;
  pd_running_plan?: PDPlanSummary | null;
  pd_membership_update?: 'dynamic' | 'restart' | 'manual' | null;
  revision_history_limit?: number;
  source: string;
  backend: string;
  backend_parameters?: string[] | null;
  placement_strategy?: string | null;
  restart_on_error?: boolean | null;
  env?: Record<string, string> | null;
  volume_mounts?: DeploymentVolumeMount[] | null;
  cpu_offloading?: boolean | null;
  distributed_inference_across_workers?: boolean | null;
  extended_kv_cache?: ExtendedKVCacheConfig | null;
  speculative_config?: SpeculativeConfig | null;
  categories?: string[];
  reranker: boolean;
  image_only?: boolean;
  huggingface_repo_id: string;
  huggingface_file_name: string;
  backend_version?: string;
  image_name?: string | null;
  run_command?: string | null;
  huggingface_filename: string;
  ollama_library_model_name: string;
  model_scope_file_path: string;
  model_scope_model_id: string;
  embedding_only?: boolean;
  ready_replicas: number;
  speech_to_text?: boolean;
  text_to_speech?: boolean;
  enable_model_route?: boolean;
  replicas: number;
  s3Address: string;
  lora_list: LoraListItem[] | null;
  owner_principal_id?: number;
  name: string;
  description: string;
  id: number;
  cluster_id: number;
  local_path?: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  // Built-in values are 'public' | 'authed' | 'allowed_users';
  // additional values (e.g. 'allowed_principals') may be contributed
  // by plugins via `accessControl.prependedPolicies` or by
  // overriding the default via `accessControl.allowedUsersOverride`.
  // The `(string & {})` tail keeps literal autocomplete for the
  // built-ins while still accepting plugin-defined values.
  access_policy: 'public' | 'authed' | 'allowed_users' | (string & {});
  native_anthropic_api?: boolean;
  request_priority_mode?: RequestPriorityMode;
  generic_proxy?: boolean;
  gpu_selector?: {
    gpu_ids?: string[] | null;
    gpus_per_replica?: number | null;
    label_selector?: Record<string, string> | null;
  } | null;
  gpu_type_selector?: GPUTypeSelector | null;
  worker_selector?: Record<string, string> | null;
  // The schedule owns the live target while enabled. Pause and resume leave
  // its configuration unchanged; paused deployments always target zero.
  scaling_schedule?: ScalingSchedule | null;

  // --- PD: user intent ---
  roles?: RoleSpec[] | null;
  disaggregation?: DisaggregationSpec | null;
  /**
   * How far apart this group's members may sit. Beside `roles` rather than
   * inside `disaggregation`, mirroring the backend: gather describes the
   * relationship between *members*, and members come from `roles`.
   *
   * A layer without a strategy is refused server-side, so the two always move
   * together.
   */
  gather?: {
    strategy?: 'MustGather' | 'PreferGather' | null;
    layer?: string | null;
  } | null;

  // --- PD: server-owned status, read-only ---
  //
  // `state` answers exactly one question: can this serve. It is NOT
  // `ready_replicas > 0` under PD — a 3P1D whose router is down is four
  // running instances and zero service. Being up but worse than asked for
  // lives beside it in `degradations`, never inside it, so `state === 'running'`
  // is the servability gate everywhere with no per-shape special case.
  state?: string | null;
  state_message?: string | null;
  // Per-role detail for the row's hover panel, and the source of the replica
  // column's denominator under PD.
  role_status?: Record<string, RoleStatus> | null;
  // A member predates the config it is shown with. Orthogonal to `state`: a
  // stale group is usually still serving.
  stale?: boolean | null;
  // `DegradationValueMap` values, and a list because they coexist.
  degradations?: string[] | null;
  // A restart the server is still carrying out, cleared once the rebuilt group
  // is running. Present so the Restart entry can be disabled for that window —
  // a second teardown deletes the replacements the first one just built.
  restarting_since?: string | null;
}

// ---------------------------------------------------------------------------
// Prefill/decode disaggregation.
//
// A model with `roles` set is a *group*: one pool, one router, one generation
// at a time. `roles` alone is plain multi-role orchestration; both together is
// PD. `roles` absent is every model that exists today, and that path must stay
// byte-for-byte what it is.
// ---------------------------------------------------------------------------

// One role's overrides. Every deployment field left undefined inherits the
// Model-level field of the same name, which is what lets a homogeneous 1P1D
// be "flip a switch and type two numbers" rather than three full forms. The
// Parameters use whole-list overrides. Roles can select key-by-key inheritance
// for environment variables through env_mode.
export interface RoleSpec {
  scheduler_validation?: SchedulerValidation | null;
  name: string;
  replicas: number;
  backend?: string | null;
  backend_version?: string | null;
  image_name?: string | null;
  run_command?: string | null;
  backend_parameters?: string[] | null;
  env?: Record<string, any> | null;
  env_mode?: 'merge' | 'replace' | null;
  volume_mounts?: DeploymentVolumeMount[] | null;
  default_suppressions?: {
    backend_parameters: string[];
    env: string[];
  } | null;
  gpu_selector?: {
    gpu_ids?: string[] | null;
    gpus_per_replica?: number | null;
    label_selector?: Record<string, string> | null;
  } | null;
  worker_selector?: Record<string, any> | null;
  // The only entry point for a heterogeneous group, and the precondition for
  // gang admission.
  gpu_type_selector?: GPUTypeSelector | null;
  extended_kv_cache?: Record<string, any> | null;
  speculative_config?: Partial<FormData['speculative_config']> | null;
  dependencies?: string[] | null;
  // Router only, and role-own rather than an override: there is no
  // Model-level counterpart to inherit from, because prefill and decode get
  // their footprint from sizing. Left empty the router still gets a floor.
  resources?: {
    // Cores. Enforced on the container; not a placement dimension yet.
    cpu?: number | null;
    // Bytes on the wire, GiB in the field — and this one *is* subtracted from
    // the worker when choosing where to place the router.
    memory?: number | null;
  } | null;
}

// The form's shape for a role: `RoleSpec` plus the per-group override
// switches, which are UI-only and stripped before submit. A switch left off
// means the group's fields submit as null, so the form and the payload are the
// same shape and nothing has to guess which fields to drop.
export interface RoleFormItem extends RoleSpec {
  overrides?: Record<string, boolean>;
  // UI-only: whether this role overrides deployment-level volume_mounts.
  volume_mounts_override?: boolean;
  // The UI only edits Eagle3 drafts. An API-created MTP role can pin its own.
  savedMtpDraftModel?: string;
  // Router only: "managed by the system" versus hand-written.
  managed?: boolean;
  // The stored role had no `env_mode` (written before roles had one), so the
  // form's mode was derived from `env`. Lets an untouched role go back without
  // one instead of gaining a mode nobody chose.
  legacyEnvMode?: 'merge' | 'replace';
  // The parameters as stored, which the form shows as one line per flag, and
  // the place among the stored roles. Both let an untouched role go back as is.
  savedBackendParameters?: string[];
  savedOrder?: number;
}

export type PDTopology = 'pd' | 'epd';

export interface PDPlanSummary {
  mode: string;
  topology: PDTopology;
  router: string;
  membership_update?: 'dynamic' | 'restart' | 'manual' | null;
  features?: string[] | null;
  roles: Record<
    string,
    {
      backend?: string | null;
      backend_version?: string | null;
      image_name?: string | null;
      image_source?: string | null;
      manifest_digest?: string | null;
      platform?: string | null;
    }
  >;
}

export interface PDRevisionStatus {
  saved_revision: number | null;
  running_revision: number | null;
  target_revision: number | null;
  last_successful_revision: number | null;
}

export interface DisaggregationSpec {
  mode: string;
  vendor?: string | null;
  topology?: PDTopology;
  features?: string[];
  readiness?: 'any_per_role' | 'all';
  kv_load_failure_policy?: 'fail' | 'recompute';
}

// Per-role readiness detail, carried on the model row rather than computed per
// request: the list endpoint returns models without their instances, and the
// list needs per-role detail on a row the user has not expanded.
export interface RoleStatus {
  desired: number;
  ready: number;
  /**
   * Members of this role inside their scale-down drain window, whatever their
   * state.
   *
   * Not derivable from `ready` and `desired`: a draining member need not be
   * running. Victim selection scores a broken member zero and picks it first,
   * so "draining and also ERROR" is the ordinary case.
   *
   * Printed beside the fraction because it is the one member a reader cannot
   * account for — a role scaled from 3 to 1 reads «1 / 1» above three rows,
   * and the merely-unready ones are already the gap between `ready` and
   * `desired`.
   *
   * Optional: a server that predates the field sends nothing, and the only
   * consequence is the dot staying green through a window, exactly as before.
   */
  draining?: number;
}

// `POST /v2/models/{id}/restart`. The endpoint converges the model onto its
// current spec rather than cycling processes, so "nothing to do" is a success:
// `restarted: false` means the members already run that spec (or there are
// none), which is why the caller has to read this instead of the status code.
export interface ModelRestartResult {
  spec_digest: string;
  restarted: boolean;
  // Empty while an accepted managed restart waits for old workloads to stop.
  deleted_instances?: string[];
  message?: string | null;
}

// One entry of `GET /v2/pd-modes`. Deliberately loose below the fields the UI
// reads: the catalog's whole point is that adding an engine is a YAML change,
// so the UI must not mirror its full schema.
/** One catalog entry's verdict for the current engine × accelerator pair. */
export interface PDModeEligibility {
  name: string;
  eligible: boolean;
  // The derived answer. At most one entry carries it.
  recommended: boolean;
  // Why it cannot be picked here. Rendered inline next to the disabled
  // option — an option the user cannot pick still tells them the capability
  // exists and what it would take to reach it.
  //
  // `ineligible_reason` is English prose assembled on the server; render the
  // code instead and keep the prose as the fallback for a server older than
  // the code, exactly as `unresolved_code` is handled.
  ineligible_reason?: string | null;
  // `backend_mismatch` | `vendor_mismatch`.
  ineligible_code?: string | null;
  // Pre-joined substitutions, so the client never has to decide how a list of
  // engines or vendors should read. `backend` may be an empty string when the
  // caller has not picked an engine yet — that half-sentence is the client's.
  ineligible_params?: Record<string, string> | null;
}

/**
 * The server's answer to "which recipe does this deployment get".
 *
 * `mode` null means the answer is a question, and the three shapes need
 * different handling: accelerators not known yet (wait), no built-in recipe
 * for this pair (offer Custom), or several vendor partitions could host the
 * group (ask which — `candidate_vendors`).
 */
/**
 * `PDModeUnresolvedCode` on the server. A union rather than an enum, because
 * this is the shape of a response: a server newer than this client can send a
 * code that is not listed here, and the render falls back to the prose.
 */
export type PDUnresolvedCode =
  | 'vendor_not_in_cluster'
  | 'vendors_unknown'
  | 'no_built_in_recipe'
  | 'multiple_vendors'
  | 'no_preferred_recipe';

export interface PDModeResolution {
  mode?: string | null;
  vendor?: string | null;
  /**
   * The server's English prose. Rendered only as the fallback for a server
   * that predates `unresolved_code` — on its own it put an English sentence
   * in the middle of an otherwise localized form.
   */
  unresolved_reason?: string | null;
  /** `PDModeUnresolvedCode` — the same reason, translated by this client. */
  unresolved_code?: PDUnresolvedCode | null;
  /** Interpolation values, pre-joined by the server into display strings. */
  unresolved_params?: Record<string, string> | null;
  candidate_vendors: string[];
  cluster_vendors: string[];
  options: PDModeEligibility[];
}

export interface PDTunableArg {
  flag: string;
  default?: string | null;
  // Known-good values, for a select. Advisory rather than closed: the two
  // shipped routers disagree about their own strategy sets between wheel and
  // repository at the same version number, so a value outside this list is
  // still submitted.
  options?: string[];
  value_type?: 'string' | 'int' | 'float';
  min?: number | null;
  max?: number | null;
  description?: string | null;
}

/**
 * What the platform writes into one prefill or decode member.
 *
 * The form shows the templates as defaults. Deployment renders the
 * `{{...}}` placeholders against the selected placement.
 */
export interface PDRoleInjection {
  // Port bands the scheduler allocates. Not displayed on their own: each one
  // is referenced by an `args` or `env` entry as `{{ports.<name>}}`, which is
  // where a reader meets it in the form the engine will see.
  ports?: { name: string; count?: number; inject_to?: string }[] | null;
  // The KV connector descriptor, structured because that is the shape the
  // extended-KV-cache assembler consumes. Reaches the engine as one
  // `--kv-transfer-config` JSON blob.
  connector?: Record<string, any> | null;
  env?: Record<string, string> | null;
  args?: string[] | null;
  // Host paths bind-mounted into the member. Ascend's `/etc/hccn.conf` is the
  // shipped case: without it cross-host transfers fail on every rank while
  // same-host ones succeed.
  host_mounts?: string[] | null;
  files?: Record<string, any> | null;
}

export interface PDMode {
  in_process_cache_versions?: string | null;
  cache_services?:
    | {
        provider: string;
        backend_versions?: string | null;
        roles: Record<
          string,
          {
            kv_role?: string | null;
          }
        >;
      }[]
    | null;
  name: string;
  display_name: string;
  description?: string;
  backends: string[];
  // One semver RANGE for the whole recipe (`">=0.20.0"`), not a map keyed by
  // engine — `backends` above already says which engines this recipe targets,
  // and a recipe that needed a different floor per engine would be two
  // recipes. It was typed as a map here and nothing ever read it, so the wrong
  // shape cost nothing until the first consumer arrived.
  //
  // Absent means "no declared floor", which is not the same as "any version
  // works": `custom` injects nothing and has nothing to declare, so it carries
  // no range rather than an open one.
  backend_versions?: string | null;
  // Which accelerators this recipe fits. Absent only on `custom`, which
  // injects nothing and must stay selectable on every accelerator — an
  // unsupported engine × accelerator pair means "no built-in recipe", never
  // "no PD".
  gpu_filters?: {
    vendor?: string[];
    compute_capability?: string | null;
    vendor_variant?: string[];
  } | null;
  preferred?: boolean;
  // The KV transport alone ("NIXL", "Mooncake"). Used by the derived
  // one-liner, where the engine has already been named — `display_name`
  // carries the engine too, because the picker lists several engines' recipes
  // side by side and there it has to say *which* NIXL.
  transport?: string | null;
  // Keyed by role name (`prefill`, `decode`). Empty on `custom`, which injects
  // nothing.
  roles?: Record<string, PDRoleInjection>;
  router?: {
    protocol?: string;
    membership_update?: 'dynamic' | 'restart' | 'manual';
    image?: string | null;
    // The invocation, in three parts that mean three different things to the
    // form. `command` is all of them concatenated and stays the read-only
    // one-liner; the parts are what let the editor say which half is ours.
    entrypoint?: string[] | null;
    // Addresses, ports and the transport handshake, rendered at launch.
    connection_args?: string[] | null;
    env?: Record<string, string> | null;
    // Strategy and resilience defaults. Overridable, because repeated flags
    // are last-wins for all of them.
    tunable_args?: PDTunableArg[] | null;
    command?: string[] | string | null;
    health_path?: string | null;
    capabilities?: Record<string, boolean>;
    peers?: Record<string, any>;
  } | null;
  kv_lease?: {
    connector?: string;
    param?: string | null;
    inject_to?: string | null;
    settable?: boolean;
    engine_default?: number | null;
    gpustack_default?: number | null;
    expired_metric?: string | null;
    description?: string | null;
  } | null;
}

// `POST /models/import`. The plan comes back the same shape either way: on a
// dry run `items` is empty, otherwise it holds the rows as written.
export type DeploymentAction = 'create' | 'update' | 'unchanged';

export interface DeploymentChange {
  // The document's own field name, e.g. `gpu_selector`. See
  // `deployment-field-labels` for the wording.
  field: string;
  current?: any;
  desired?: any;
}

export interface DeploymentPlanEntry {
  index: number;
  pd_preview?: PDDeploymentResolution | null;
  name?: string;
  // Absent when the entry could not be parsed, leaving nothing to plan.
  action?: DeploymentAction;
  // The entry as the document describes it, which the preview row renders.
  desired: Record<string, any>;
  // The deployment this entry would replace, projected onto the same fields
  // in the same order, so the two render as a YAML diff. Empty for a create.
  current: Record<string, any>;
  // The entry as the file spells it, sent only when it failed to validate —
  // exactly when `desired` is empty. What the editor falls back to, so an
  // invalid entry can still be fixed where it is.
  raw: Record<string, any>;
  changes: DeploymentChange[];
  errors: string[];
}

export interface DeploymentImportResult {
  dry_run: boolean;
  // No entry has errors. What gates the confirm button.
  valid: boolean;
  entries: DeploymentPlanEntry[];
  items: ListItem[];
}

// vGPU scheduling (issue #5192): deploy onto a GPU provided by a
// gpustack-operator InstanceType. Mutually exclusive with `gpu_selector`.
// Percentages 1-100 request a soft slice; both 0 request a whole card from
// the type pool; `accelerator_partitioned_profile` requests a hardware
// partition (e.g. MIG) and is mutually exclusive with the percentages.
export interface GPUTypeSelector {
  type?: string | null;
  accelerator_sliced_memory_percentage?: number | null;
  accelerator_sliced_cores_percentage?: number | null;
  accelerator_partitioned_profile?: string | null;
}

export type DeployFormKey = 'deployment' | 'catalog';

/**
 * An entry of the deploy form's cluster dropdown. `provider` is what tells the
 * form which GPU sources the target supports (ProviderValueMap).
 */
export type ClusterOption = Global.BaseOption<
  number,
  {
    provider: string;
    state: string;
    is_default: boolean;
    gpu_instance_enabled?: boolean;
    owner_principal_id?: number;
    workers: number;
    ready_workers: number;
    gpus: number;
  }
>;

export type SourceType =
  | 'huggingface'
  | 'model_scope'
  | 'local_path'
  | 'ollama_library';

export interface LoraListItem {
  lora_name: string;
  lora_repo_name?: string | null;
  source?: string;
  huggingface_filename?: string | null;
  model_scope_file_path?: string | null;
  local_path?: string | null;
  path?: string | null;
  model_file_id?: number | null;
}
export type RuntimeChoice = {
  image_name: string | null;
  backend_version: string | null;
  run_command: string | null;
};

export interface PDCommitContext {
  expected_saved_revision: number | null;
  expected_running_revision: number | null;
  expected_target_revision: number | null;
}

export interface PDPlanCommit extends PDCommitContext {
  preview_token: string;
}

// How the gateway hands a caller's request priority to the deployment's
// engine. The server's own enum; see `RequestPriorityModeValueMap`.
export type RequestPriorityMode = 'OFF' | 'AUTO' | 'INCREASE' | 'DECREASE';

export interface FormData {
  scheduler_validation?: SchedulerValidation | null;
  pd_plan_commit?: PDPlanCommit;
  image_name?: string | null;
  run_command?: string | null;
  enable_model_route?: boolean;
  backend: string;
  native_anthropic_api?: boolean;
  request_priority_mode?: RequestPriorityMode;
  restart_on_error?: boolean;
  env?: Record<string, any>;
  volume_mounts?: DeploymentVolumeMount[] | null;
  size?: number;
  quantization?: number;
  categories?: string[];
  backend_parameters?: string[];
  backend_version?: string | null;
  source: SourceType;
  huggingface_repo_id: string;
  huggingface_filename: string;
  s3_address: string;
  ollama_library_model_name: string;
  distributed_inference_across_workers?: boolean;
  lora_list: LoraListItem[] | null;
  local_path?: string;
  model_scope_model_id?: string;
  model_scope_file_path?: string;
  generic_proxy?: boolean;
  gpu_selector?: {
    gpu_ids?: string[];
    gpu_type?: string;
    gpu_count?: number;
    gpus_per_replica?: number | null;
    label_selector?: Record<string, string> | null;
  } | null;
  gpu_type_selector?: GPUTypeSelector | null;
  placement_strategy?: string;
  cpu_offloading?: boolean;
  worker_selector?: object | null;
  scheduleType?: string;
  // Which GPU source the manual mode picks from (ManualGPUModeMap): whole
  // cards or an InstanceType pool. UI-only, stripped before submit.
  manualGpuMode?: string;
  name: string;
  replicas: number;
  description: string;
  optimize_long_prompt: boolean;
  enable_speculative_decoding: boolean;
  cluster_id: number;
  extended_kv_cache: {
    enabled: boolean;
    // absent mode means 'local' (legacy deployments)
    mode?: 'local' | 'shared';
    cache_service_id?: number | null;
    chunk_size: number;
    ram_ratio: number;
    ram_size: number;
  };
  speculative_config: {
    enabled: boolean;
    algorithm?: string;
    draft_model?: string;
    num_draft_tokens?: number;
    ngram_min_match_length?: number;
    ngram_max_match_length?: number;
  };
  scaling_schedule?: ScalingSchedule | null;
  max_context_len: number;

  // --- PD ---
  // UI-only: which of the Segmented's modes is selected. Stripped before
  // submit; `disaggregation` is what carries the intent.
  pdMode?: string;
  roles?: RoleFormItem[] | null;
  disaggregation?: DisaggregationSpec | null;
  /**
   * How far apart this group's members may sit. Beside `roles` rather than
   * inside `disaggregation`, mirroring the backend: gather describes the
   * relationship between *members*, and members come from `roles`.
   *
   * A layer without a strategy is refused server-side, so the two always move
   * together.
   */
  gather?: {
    strategy?: 'MustGather' | 'PreferGather' | null;
    layer?: string | null;
  } | null;
}

export interface ScalingScheduleRule {
  start_cron: string;
  duration_seconds?: number | null;
  replicas: number;
  name?: string;
}

export interface ScalingSchedule {
  enabled: boolean;
  paused?: boolean;
  baseline_replicas?: number | null;
  rules: ScalingScheduleRule[];
}

interface ComputedResourceClaim {
  offload_layers: number;
  total_layers: number;
  ram: number;
  vram: Record<string, number>;
}

export interface DistributedServerItem {
  worker_name?: string | null;
  worker_ip?: string | null;
  gpu_indexes?: number[] | null;
  pid: number;
  port: number;
  worker_id: number;
  computed_resource_claim: ComputedResourceClaim;
}

export interface DPRankPlacement {
  dp_rank: number;
  node_rank: number;
  gpu_indexes: number[];
  api_port?: number | null;
  ready?: boolean | null;
}

export interface ModelInstanceDashboardTarget {
  restart_count: number;
  worker_id: number;
  dp_rank?: number;
  component?: 'sglang_engine' | 'sglang_smg' | 'vllm_hybrid';
  attempt?: number;
}

export interface ModelInstanceComponent {
  kind: 'sglang_engine' | 'sglang_smg' | 'vllm_hybrid';
  api_port?: number | null;
  metrics_port?: number | null;
  ready?: boolean | null;
  dp_size?: number | null;
  attempt: number;
  stop_requested: boolean;
  last_restart_time?: string | null;
}

export interface ModelInstanceWorkload {
  name: string;
  worker_id: number;
  state: 'pending' | 'running' | 'stopped' | 'failed' | 'unknown';
  dp_rank_placements: DPRankPlacement[];
  component?: ModelInstanceComponent | null;
}

export interface DistributedServers {
  // null/absent is legacy; [] is managed and awaiting registration.
  workloads?: ModelInstanceWorkload[] | null;
  subordinate_workers: DistributedServerItem[];
}
// What the attached cache service did for one deployment's instances over
// the requested window, from the inference engine's own external-cache
// counters. available=false carries why no numbers can be read (the
// deployment uses no cache service, observability is off, Prometheus is
// unreachable); an engine that exports no counters keeps an empty row.
export interface ModelCacheMetrics {
  available: boolean;
  reason?: string;
  window?: number;
  instances: {
    model_instance_name?: string;
    worker_name?: string;
    hit_tokens?: number | null;
    queried_tokens?: number | null;
    hit_rate?: number | null;
  }[];
}

export interface ModelInstanceListItem {
  scheduler_validation_result?: {
    mode: SchedulerValidation;
    warnings: string[];
  } | null;
  // Instance runtime generation, shared by all its workloads.
  restart_count?: number | null;
  // --- PD ---
  // Which role of the parent Model this instance serves; absent for a plain
  // single-role deployment.
  role?: string | null;
  // Shared by every member of one group. A group is a *generation*, not a
  // replica index — pairing binds to this rather than to peer addresses,
  // because serving ports were measured to change on every rebuild.
  group_id?: string | null;
  // The generation this instance was created from. Differing from the model's
  // current digest is what makes the model stale.
  spec_digest?: string | null;
  pd_revision_id?: number | null;
  named_ports?: Record<string, { base: number; count: number }> | null;
  backend?: string;
  cluster_id: number;
  // Inherited from the parent Model's owner_principal_id on the
  // wire so per-row tenant filtering works without joining.
  owner_principal_id?: number | null;
  backend_version?: string;
  /** Resolved launch image reported by the worker, when available. */
  image_name?: string | null;
  source: string;
  categories?: string[];
  huggingface_repo_id: string;
  huggingface_filename: string;
  ollama_library_model_name: string;
  distributed_servers?: DistributedServers;
  computed_resource_claim?: ComputedResourceClaim;
  injected_backend_parameters?: string[];
  // Present only for shared-KV-cache deployments; injected=false means the
  // instance started without the shared cache and fell back to local mode.
  // The hit rate is not part of the instance: it is read per deployment
  // from ModelCacheMetrics and passed alongside.
  cache_config?: {
    injected: boolean;
    reason?: string;
    cache_service_name?: string;
    cache_service_id?: number;
    // present-tense view of the recorded endpoint: false when the cache
    // the engine started with has since gone away or moved
    endpoint_live?: boolean | null;
  };
  s3_address: string;
  worker_id: number;
  gpu_indexes?: number[];
  worker_ip: string;
  gpu_index: number;
  // Echoed from the parent Model when it was deployed via an InstanceType
  // (vGPU); drives the slice/partition display on the instance row.
  gpu_type_selector?: GPUTypeSelector | null;
  pid: number;
  port: number;
  name: string;
  state: string;
  state_message: string;
  /**
   * When scale-down picked this member, or null.
   *
   * It is still `running` and still answering the decodes already pulling from
   * it; what it no longer does is take new work, because the router dropped it
   * from its member list the moment this was set. The state column renders
   * that rather than the bare `running` the row would otherwise show for the
   * whole window and then vanish out of without a word.
   */
  draining_since?: string | null;
  sleep_status?: {
    phase?: string;
    current_level?: string | null;
    max_level?: string | null;
  } | null;
  download_progress: number;
  model_id: number;
  model_name: string;
  worker_name: string;
  id: number;
  created_at: string;
  updated_at: string;
  draft_model_source: {
    source: string;
    huggingface_repo_id: string;
    huggingface_filename: string;
    model_scope_model_id: string;
    model_scope_file_path: string;
    local_path: string;
  };
  draft_model_download_progress: 0;
  draft_model_resolved_path: string;
}

export interface ModelInstanceFormData {
  model_id: number;
  model_name: string;
  source: string;
  huggingface_repo_id: string;
  huggingface_filename: string;
}

export interface GPUListItem {
  name: string;
  uuid: string;
  vendor: string;
  index: number;
  core?: {
    total?: number | null;
    utilization_rate?: number | null;
  } | null;
  memory?: {
    total?: number | null;
    utilization_rate?: number | null;
    is_unified_memory?: boolean | null;
    used?: number | null;
    allocated?: number | null;
  } | null;
  temperature?: number | null;
  id: string;
  worker_id: number;
  worker_name: string;
  worker_ip: string;
  labels?: Record<string, string>;
  maintenance?: {
    enabled: boolean;
    message?: string | null;
  } | null;
}

export interface CatalogItem {
  name: string;
  id: number | null;
  description: string;
  experimental?: boolean | null;
  deployment_notes?: string;
  home: string;
  icon: string;
  categories: string[];
  capabilities: string[];
  size: number;
  size_unit: string;
  activated_size: number;
  licenses: string[];
  release_date: string;
  // Which source materialized this entry.
  source_name?: string;
  source_type?: string;
  // The deployment recipe the card deploys through. A model only upstream
  // recipes cover has no id.
  recipe_id?: string | null;
}

export interface CatalogSpec {
  source: string;
  huggingface_repo_id: string;
  huggingface_filename: string;
  ollama_library_model_name: string;
  model_scope_model_id: string;
  model_scope_file_path: string;
  local_path: string;
  name: string;
  description: string;
  meta: Record<string, any>;
  replicas: number;
  ready_replicas: number;
  categories: any[];
  placement_strategy: string;
  cpu_offloading: boolean;
  mode: string;
  distributed_inference_across_workers: boolean;
  worker_selector: Record<string, any>;
  gpu_selector: {
    gpu_ids?: string[];
    gpus_per_replica?: number | null;
    label_selector?: Record<string, string> | null;
  };
  extended_kv_cache: {
    enabled: boolean;
    // absent mode means 'local' (legacy deployments)
    mode?: 'local' | 'shared';
    cache_service_id?: number | null;
    chunk_size: number;
    max_local_cpu_size: number;
    remote_url: string;
  };
  speculative_config: {
    enabled: boolean;
    algorithm?: string;
    draft_model?: string;
    num_draft_tokens?: number;
    ngram_min_match_length?: number;
    ngram_max_match_length?: number;
  };
  backend: string;
  backend_version?: string | null;
  // A spec pins either a backend version or an image, never both.
  image_name?: string | null;
  run_command?: string | null;
  backend_parameters: any[];
  quantization: string;
  size: number;
}

export interface EvaluateSpec {
  roles?: RoleSpec[] | null;
  scheduler_validation?: SchedulerValidation | null;
  source?: string;
  cluster_id?: number;
  huggingface_repo_id?: string;
  huggingface_filename?: string;
  ollama_library_model_name?: string;
  model_scope_model_id?: string;
  model_scope_file_path?: string;
  local_path?: string;
  name?: string;
  description?: string;
  meta?: Record<string, any>;
  replicas?: number;
  ready_replicas?: number;
  categories?: any[];
  placement_strategy?: string;
  cpu_offloading?: boolean;
  distributed_inference_across_workers?: boolean;
  worker_selector?: Record<string, any>;
  gpu_selector?: {
    gpu_ids?: string[];
    gpus_per_replica?: number | null;
    label_selector?: Record<string, string> | null;
  };
  backend?: string;
  backend_version?: string | null;
  image_name?: string | null;
  backend_parameters?: any[];
  env?: Record<string, any>;
  distributable?: boolean;
  quantization?: string;
  size?: number;
}

export interface PlacementPreview {
  requested_replicas: number;
  placeable_replicas: number;
  instances: {
    role?: string | null;
    workers: {
      worker_name: string;
      gpu_indexes: number[];
      gpu_type?: string | null;
    }[];
    parallelism?: Record<string, number> | null;
    vram: number;
  }[];
}

export interface EvaluateResult {
  validation_warnings?: string[] | null;
  placement_preview?: PlacementPreview | null;
  compatible: boolean;
  compatibility_messages: string[];
  scheduling_messages: string[];
  default_spec: Record<string, any>;
  error?: boolean | null;
  error_message?: string | null;
  resource_claim?: {
    ram: number;
    vram: number;
  };
  cluster_id?: number;
  resource_claim_by_cluster_id?: {
    [key: number]: {
      ram: number;
      vram: number;
    };
  };
  // Only a PD (role-bearing) deployment gets these, and then the claim above
  // is the WHOLE group's — every replica of every role plus the router —
  // rather than one instance's. A plain deployment leaves them undefined and
  // its claim keeps meaning exactly what it always did.
  role_resource_claims?: RoleResourceClaim[];
  role_resource_claims_by_cluster_id?: {
    [key: number]: RoleResourceClaim[];
  };
  // The mirror image of the two above, sent when a PD deployment does NOT fit.
  // There is no placement to read a claim off then, so these are what each
  // role asked for — and how many of it the cluster was measured to hold.
  role_resource_demands_by_cluster_id?: {
    [key: number]: RoleResourceDemand[];
  };
}

export interface RoleResourceClaim {
  role: string;
  replicas: number;
  // This role's whole demand, every replica summed.
  ram: number;
  vram: number;
  // What ONE member costs, absent when the members disagree (a role spread
  // over two accelerator types sizes differently on each).
  per_replica?: {
    ram: number;
    vram: number;
  } | null;
}

export interface RoleResourceDemand {
  role: string;
  replicas: number;
  // How many of this role's replicas the cluster was measured to hold, with
  // nothing else of the group standing in. Every role is measured that same
  // way, so the counts compare with each other — and a breakdown where every
  // role is individually satisfied is itself the answer: the members do not
  // fit TOGETHER.
  placeable: number;
  // This role's whole ask, every replica summed.
  ram: number;
  vram: number;
  // What ONE member costs, absent when no selector ever priced the role (no
  // worker was eligible for it, so none ever ran). Not the claims' meaning of
  // absent: a demand is one price per role, so members cannot disagree.
  per_replica?: {
    ram: number;
    vram: number;
  } | null;
}

export interface BackendGroupOption {
  value: string;
  label: string;
  title?: string;
  default_backend_param: string[];
  default_version: string;
  isBuiltIn: boolean;
  versions: { label: string; value: string; title?: string }[];
}

export interface BackendOption {
  backend_family?: BackendFamily | null;
  value: string;
  label: string;
  title?: string;
  default_backend_param: string[];
  default_version: string;
  default_command_version?: string | null;
  default_run_command?: string | null;
  default_entrypoint?: string | null;
  health_check_path?: string | null;
  isBuiltIn: boolean;
  backend_source: string;
  default_env?: Record<string, any>;
  enabled: boolean;
  common_parameters?: string[] | null;
  parameter_format?: 'space' | 'equal' | null;
  // Which managed source produced the entry — null for the packaged content and
  // for anything a user added by hand, neither of which carries a badge.
  source_name?: string;
  source_type?: string;
  versions: (BackendVersionDefinition & {
    label: string;
    value: string;
    title?: string;
    env?: Record<string, any>;
    run_command?: string | null;
    is_deprecated: boolean;
  })[];
}

export interface AccessControlFormData {
  // See `RouteItem.access_policy` for why plugin-defined values are
  // accepted alongside the built-ins. The OSS "specific users" entry
  // now writes `allowed_principals` (with a user-only grant list);
  // `allowed_users` remains accepted as the deprecated released value.
  access_policy: 'public' | 'authed' | 'allowed_users' | (string & {});
  // Omitted when the caller isn't managing the user list (the
  // principal-based override, or authed/public) so the server leaves
  // existing grants untouched; an explicit (possibly empty) list
  // replaces the route's USER-kind grants.
  users?: { id: number }[];
  // Full grant set (any kind) submitted by the principal-based override
  // on save — replaces the route's entire grant set. OSS leaves it unset
  // (it manages users via `users`).
  principals?: {
    principal_type: string;
    principal_id: number;
    principal_name?: string;
    principal_display_name?: string;
  }[];
}

export interface BackendItem {
  backend_family?: BackendFamily | null;
  backend_name: string;
  from_config: boolean;
  default_version: string;
  default_command_version?: string | null;
  default_run_command?: string | null;
  default_entrypoint?: string | null;
  health_check_path?: string | null;
  default_env?: Record<string, any>;
  default_backend_param: string[];
  is_built_in: boolean;
  backend_source: string;
  enabled: boolean;
  common_parameters?: string[] | null;
  parameter_format?: 'space' | 'equal' | null;
  source_name?: string;
  source_type?: string;
  versions: (BackendVersionDefinition & {
    version: string;
    env?: Record<string, any>;
    run_command?: string | null;
    is_deprecated: boolean;
  })[];
}

export interface DraftModelItem {
  source: string;
  huggingface_repo_id: string;
  huggingface_filename: string;
  ollama_library_model_name: string;
  model_scope_model_id: string;
  model_scope_file_path: string;
  local_path: string;
  name: string;
  algorithm: string;
}

export interface ModelInstanceLogSource {
  id: string;
  worker_id: number;
  restart_count: number;
  previous: boolean;
  kind: 'preparation' | 'workload' | 'rank' | 'public';
  label: string;
  component_kind: 'sglang_engine' | 'sglang_smg' | 'vllm_hybrid' | null;
  workload_name: string | null;
  container_name: string | null;
  dp_rank: number | null;
  node_rank: number | null;
  main: boolean | null;
  attribution:
    | 'all'
    | 'supervisor_rank'
    | 'multi_port_external_api_rank'
    | 'unattributed';
  available: boolean;
  active_workload_name: string | null;
  active_attempt: number | null;
}

// Source IDs already bind the run and view; legacy selectors cannot accompany one.
export interface ModelInstanceLogSourceQuery {
  worker_id: number;
  source: string;
  previous?: never;
  container_name?: never;
}

export type ModelInstanceLogQuery =
  | ModelInstanceLogSourceQuery
  | {
      worker_id: number;
      source?: never;
      previous: boolean;
      container_name?: string;
    };

export interface InstanceRestartCount {
  main_worker_id: number | null;
  workers: {
    worker_id: number;
    name: string;
    current_restart_count?: number | null;
    restarts: {
      restart_count?: number | null;
      previous: boolean;
      started_at: string | null;
      containers: string[];
      // Empty can also accompany legacy Worker responses.
      sources?: ModelInstanceLogSource[];
    }[];
    error?: string | null;
  }[];
}

export interface ModelLoraAdapterResult {
  lora_list: Array<{
    is_local: boolean;
    lora_repo_name: string;
    source: 'huggingface' | 'model_scope' | 'local_path';
  }>;
}

/**
 * Which roles of a draft cannot fit on one machine, and how wide the widest
 * machine in the chosen cluster is.
 *
 * 🔴 `roles` empty means «no, OR not knowable», and the two must render
 * identically. The server answers empty for a width the engine was never told,
 * a fleet it cannot read, and a backend whose width it cannot ask for — so an
 * empty answer is the cue to show whatever the form showed before this could be
 * asked at all, never a third «unknown» state. That distinction is what the
 * removed `gather-feasibility` probe got wrong.
 */
export interface SpanningPreview {
  roles: { name: string; gpus: number }[];
  widest_worker_gpus: number;
}
