import type {
  BackendVersionDefinition,
  CommonParameter
} from '@/pages/backends/config/types';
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
  ports: NonNullable<BackendVersionDefinition['ports']>;
  artifact?: {
    image_name: string;
    platform?: string | null;
    manifest_digest?: string | null;
    index_digest?: string | null;
    dependencies: Record<string, string>;
  } | null;
  capabilities: string[];
  common_parameters: CommonParameter[];
}

export interface PDResolvedPlan {
  schema_version: number;
  mode: DisaggregationSpec['mode'];
  topology: PDTopology;
  recipe_revision: number;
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
};
type PDResolutionStatus = 'satisfied' | 'mismatch' | 'needs_confirmation';

export interface PDDeploymentResolution {
  status: PDResolutionStatus;
  plan?: PDResolvedPlan | null;
  candidates: {
    router: string;
    recipe_revision: number;
    status: PDResolutionStatus;
    reasons: PDResolutionReason[];
    role_versions: Record<string, string | null>;
  }[];
  reasons: PDResolutionReason[];
  related_verifications?: {
    recipe_revision?: number | null;
    platform: string;
    model: string;
    outcome?: 'passed' | 'failed';
    results: string[];
  }[];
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
    revisions: {
      revision: number;
      status: 'active' | 'deprecated' | 'archived';
      auto_select?: boolean;
      features?: Record<string, unknown>;
      note?: string | null;
      requires: Record<string, string>;
      mode_spec: PDMode;
    }[];
    matched_revisions: number[];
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
