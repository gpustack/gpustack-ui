export interface RouteTargetFormItem {
  id?: number;
  overridden_model_name?: string;
  weight?: number | null;
  model_id?: number;
  provider_id?: number;
  fallback_status_codes?: string[];
  parentId?: string | number;
  max_running_requests?: number | null;
}

// Null lb_mode means pure round-robin
// (shown as Policy) or no candidate targets (no routing mode to show).
export type LbMode = 'weighted' | 'scoring' | 'context_length' | 'invalid';

export interface ProviderTarget {
  provider_id: number;
  model_name: string;
}

export type ContextLengthTarget =
  | ProviderTarget
  | { model_id: number; overridden_model_name?: string };

export interface ContextLengthConfig {
  prompt_tokens_threshold: number;
  short_target: ContextLengthTarget;
  long_target: ContextLengthTarget;
}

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
  lb?: LbPluginConfig | null;
  'context-length'?: ContextLengthConfig | null;
  'session-affinity'?: SessionAffinityPluginConfig | null;
  'least-load'?: LeastLoadPluginConfig | null;
  'decision-service'?: DecisionServicePluginConfig | null;
}

export interface FormData {
  name: string;
  description: string;
  categories: any[];
  meta: Record<string, any>;
  generic_proxy: boolean;
  fallback_target: RouteTargetFormItem | null;
  targets: RouteTargetFormItem[];
  plugins?: RoutePlugins;
  // Form-only fields, stripped before submit.
  context_length?: ContextLengthConfig;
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
  created_by_model: boolean;
  targets: number;
  ready_targets: number;
  access_policy: string;
  // Org principal that owns this route. Drives the ``{org}/{name}`` model-id
  // prefix when opening the route in the Playground.
  owner_principal_id?: number;
  // Derived by the server from targets and routing configuration.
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
