export interface RouteTargetFormItem {
  id?: number;
  // null clears a stored value: the server patches a target by the fields
  // present in the input, so an omitted key keeps what is stored, and only
  // an explicit null removes it.
  overridden_model_name?: string | null;
  weight?: number | null;
  model_id?: number;
  provider_id?: number;
  fallback_status_codes?: string[] | null;
  parentId?: string | number;
  max_running_requests?: number | null;
  // Names of the route's LB groups this target belongs to.
  groups?: string[];
  // Form-only: identifies a row added in this form before it has a server
  // id, so the fallback pointer can name one of two unsaved rows that serve
  // the same model. Never sent: normalizeTarget whitelists the payload.
  rowKey?: number;
}

// Server-derived lb_mode has three named states. Null means pure round-robin
// (shown as Policy) or no candidate targets (no routing mode to show).
export type LbMode = 'weighted' | 'scoring' | 'invalid';

export interface LbHealthConfig {
  fail_open?: boolean;
  unhealthy_threshold?: number;
  cooldown_ms?: number;
  ramp_ms?: number;
}

export interface LbRejectConfig {
  status?: number;
  message?: string;
}

export interface LbRedisConfig {
  service_name: string;
  service_port?: number;
  username?: string;
  password?: string;
  database?: number;
  timeout?: number;
  key_prefix?: string;
}

export interface LbPluginConfig {
  enabled?: boolean;
  health?: LbHealthConfig;
  reject?: LbRejectConfig;
  max_body_bytes?: number;
  redis?: LbRedisConfig;
  // Per-tier re-selection budgets (whole numbers, 0..100). A re-selection
  // moves a failing request to a DIFFERENT target of the tier; 0 (the
  // server default) answers after the tier's first attempt. The fallback
  // tier is counted independently of the main one. Absent keeps the
  // server default.
  max_reselections?: number | null;
  fallback_max_reselections?: number | null;
  groups?: LbGroupConfig[] | null;
}

// One header condition on a group: exactly one of exact / prefix.
export interface LbGroupHeaderMatch {
  name: string;
  exact?: string;
  prefix?: string;
}

export interface LbGroupContextLength {
  min?: number | null;
  max?: number | null;
}

// A group's conditions, AND-ed together. An empty match is a catch-all.
export interface LbGroupMatch {
  headers?: LbGroupHeaderMatch[];
  context_length?: LbGroupContextLength;
  // Bounds on the ESTIMATED prompt token count (measured by the gateway's
  // proxy router). Mutually exclusive with context_length server-side.
  context_tokens?: LbGroupContextLength | null;
  // Whether the request carries image parts; false is a real condition
  // ("no vision"), null / absent is "no condition".
  has_image?: boolean | null;
}

// A named matcher in first-match order; targets join by listing its name.
export interface LbGroupConfig {
  name: string;
  match?: LbGroupMatch;
}

// `plugins.lb` on the detail endpoint: the server-derived routing mode plus
// the stored policy config. A PUT carries the config itself, without the
// wrapper (RoutePluginsPayload).
export interface LbPluginSection {
  mode?: LbMode | null;
  config?: LbPluginConfig;
}

// Form rows. A header condition is one row with a match type instead of the
// server's exact-XOR-prefix pair; the context condition is one row with a
// unit instead of the server's context_length-XOR-context_tokens pair; the
// image flag is a flat field.
export interface LbGroupHeaderFormItem {
  type: string;
  name: string;
  value: string;
}

export interface LbGroupContextFormItem {
  // bytes -> context_length, tokens -> context_tokens.
  type: string;
  min: number | null;
  max: number | null;
}

export interface LbGroupFormItem {
  name: string;
  headers: LbGroupHeaderFormItem[];
  // At most one size condition per group; null = no condition.
  context: LbGroupContextFormItem | null;
  // null = no condition; true / false are both conditions.
  hasImage: boolean | null;
}

export interface SessionKeyItem {
  header?: string;
  bodyKey?: string;
}

export interface SessionAffinityPluginConfig {
  enabled?: boolean;
  sessionKeys?: SessionKeyItem[];
  enableOnPathSuffix?: string[];
  weight?: number;
}

export interface LeastLoadPluginConfig {
  enabled?: boolean;
  weight?: number;
}

// `plugins["decision-service"]` section: route by task difficulty via a Jev
// compatible decision service ("system-1"). Exactly one of providerId /
// modelId points at the decision service (server-validated): providerId → a
// ModelProvider of type gpustack-lb-typesafe, modelId → a locally deployed
// Model whose categories contain "decision". weight maps to the wasm
// plugin's rankWeight (default 10). criteria: model name -> capability
// description, the basis of the decision.
export interface DecisionServicePluginConfig {
  enabled?: boolean;
  providerId?: number | null;
  modelId?: number | null;
  weight?: number;
  // Route-level decision engine model, required when the card is enabled.
  // External providers: read from the provider's cached engines — without a
  // valid model the server silently falls back and skips JEV-based routing
  // (gpustack/gpustack#6353). Local deployments: the UI seeds it with the
  // model name (the local engines accept any alias), still editable.
  decisionModel?: string;
  modelSelection?: {
    instructions?: string;
    criteria?: Record<string, string>;
  };
}

// Route-level plugin namespace. A plugin key set to null means "delete the
// plugin's config" on PUT; absent means "leave untouched".
export interface RoutePlugins {
  lb?: LbPluginSection | null;
  'session-affinity'?: SessionAffinityPluginConfig | null;
  'least-load'?: LeastLoadPluginConfig | null;
  'decision-service'?: DecisionServicePluginConfig | null;
}

// What the form submits under `plugins`: every key but `lb` follows
// RoutePlugins; `lb` carries the policy config itself (no mode/config
// wrapper) because the server replaces that section wholesale.
export type RoutePluginsPayload = Omit<RoutePlugins, 'lb'> & {
  lb?: LbPluginConfig | null;
};

export interface FormData {
  name: string;
  description: string;
  categories: any[];
  meta: Record<string, any>;
  generic_proxy: boolean;
  fallback_target: RouteTargetFormItem | null;
  targets: RouteTargetFormItem[];
  plugins?: RoutePluginsPayload;
  // Form-only field, stripped before submit.
  lb_policy_mode?: string;
}

export interface RouteItem {
  id: number;
  created_at: string;
  updated_at: string;
  deleted_at: string;
  name: string;
  description: string;
  categories: string[];
  meta: Record<string, any>;
  generic_proxy?: boolean;
  created_by_model?: boolean;
  created_model_id?: number | null;
  targets: number;
  ready_targets: number;
  access_policy: string;
  // Org principal that owns this route. Drives the ``{org}/{name}`` model-id
  // prefix when opening the route in the Playground.
  owner_principal_id?: number;
  // Derived by the server from the targets' weights and enabled plugins.
  lb_mode?: LbMode | null;
  // Only present on the detail endpoint (GET /model-routes/{id}).
  plugins?: RoutePlugins;
}

export interface RouteTarget extends RouteTargetFormItem {
  id: number;
  created_at: string;
  updated_at: string;
  weight: number;
  model_id: number;
  name: string;
  route_name: string;
  route_id: number;
  provider_id: number;
  overridden_model_name: string;
  fallback_status_codes: string[];
  state: string;
}
