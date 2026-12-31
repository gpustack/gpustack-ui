import { request } from '@umijs/max';
import type {
  DisaggregationSpec,
  FormData,
  PDCommitContext,
  PDMode,
  PDTopology,
  RoleSpec
} from '../config/types';

export interface PDDeploymentDraft {
  deployment: Omit<Partial<FormData>, 'roles' | 'pd_plan_commit'> & {
    cluster_id: number;
    roles?: RoleSpec[] | null;
  };
  model_id?: number;
}

export interface PDResolvedRole {
  backend?: string | null;
  backend_version?: string | null;
  image_name?: string | null;
  run_command?: string | null;
  entrypoint?: string[] | null;
  backend_parameters: string[];
  env: Record<string, string>;
  command_source: string;
  image_source?: string | null;
  parameter_sources: Record<string, string>;
  env_sources: Record<string, string>;
  required_args: string[];
  peer_defaults?: string[];
  required_env: Record<string, string>;
  resources?: RoleSpec['resources'];
  ports: (
    | string
    | {
        name: string;
        count?: number | string;
        inject_to?: string;
        scope?: string;
      }
  )[];
  artifact?: {
    image_name: string;
    platform?: string | null;
    manifest_digest?: string | null;
    index_digest?: string | null;
    dependencies: Record<string, string>;
  } | null;
  capabilities: string[];
  common_parameters: string[];
  launch_preview?: string[];
}

export interface PDResolvedPlan {
  schema_version: number;
  mode: DisaggregationSpec['mode'];
  topology: PDTopology;
  router: string;
  vendor?: string | null;
  features: string[];
  catalog_digest: string;
  mode_spec: PDMode;
  roles: Record<string, PDResolvedRole>;
}

export type PDResolutionReason = {
  code: string;
  message: string;
  role?: string | null;
  setting?: string | null;
  params?: Record<string, string> | null;
};
type PDResolutionStatus = 'satisfied' | 'mismatch' | 'needs_confirmation';

export interface PDDeploymentResolution {
  status: PDResolutionStatus;
  plan?: PDResolvedPlan | null;
  membership_update?: 'dynamic' | 'restart' | 'manual' | null;
  candidates: {
    router: string;
    status: PDResolutionStatus;
    reasons?: PDResolutionReason[] | null;
    role_versions: Record<string, string | null>;
  }[];
  reasons?: PDResolutionReason[] | null;
  available_features?: string[];
  can_commit?: boolean;
  preview_token?: string | null;
  commit_context?: PDCommitContext | null;
}

type RecipeFilters = Partial<
  Record<
    | 'hardware'
    | 'engine'
    | 'transport'
    | 'router'
    | 'connector'
    | 'role'
    | 'feature'
    | 'version'
    | 'status'
    | 'q',
    string
  >
> & { topology?: PDTopology };

interface PDRecipeCatalog {
  items: {
    mode: string;
    display_name?: string | null;
    hardware: string[];
    engine: string[];
    transport?: string | null;
    topology: PDTopology;
    router: string;
    default: boolean;
    features?: Record<string, unknown>;
    requires?: Record<string, string>;
    mode_spec?: PDMode;
    revisions?: {
      revision: number;
      status: 'active' | 'deprecated' | 'archived';
      auto_select?: boolean;
      features?: Record<string, unknown>;
      note?: string | null;
      requires: Record<string, string>;
      mode_spec: PDMode;
    }[];
  }[];
  facets: Record<string, Record<string, number>>;
}

export const queryPDRecipes = (params?: RecipeFilters, signal?: AbortSignal) =>
  request<PDRecipeCatalog>('/pd-recipes', {
    method: 'GET',
    params,
    skipErrorHandler: true,
    signal
  });

export const resolvePDDeployment = (
  data: PDDeploymentDraft,
  signal?: AbortSignal
) =>
  request<PDDeploymentResolution>('/pd-deployments/resolve', {
    method: 'POST',
    data,
    skipErrorHandler: true,
    signal
  });
