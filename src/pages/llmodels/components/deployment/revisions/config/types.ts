import type { PDDeploymentResolution } from '../../../../apis/pd-deployments';
import type { ListItem, PDPlanSummary } from '../../../../config/types';

export interface ModelRevision {
  id: number;
  model_id: number;
  revision: number;
  created_at: string;
  created_by: number | null;
}

export interface ModelRevisionDetail extends ModelRevision {
  spec: Record<string, unknown>;
  plan?: PDPlanSummary | null;
}

export interface RevisionComparison {
  target: ModelRevisionDetail;
  previous: ModelRevisionDetail | null;
}

export interface RollbackReview {
  restartOnRollback: boolean;
  revision: number;
  preview: RollbackPreview | null;
  loading: boolean;
  error: string | null;
}

export interface RevisionPage {
  items: ModelRevision[];
  pagination: {
    page: number;
    perPage: number;
    total: number;
    totalPage: number;
  };
}

export interface RollbackPreview {
  current_revision: number;
  running_revision?: number | null;
  apply_target_revision?: number | null;
  target_revision: number;
  current: Record<string, unknown>;
  desired: Record<string, unknown>;
  changes: { field: string; current: unknown; desired: unknown }[];
  changed: boolean;
  plan_changed?: boolean;
  current_plan?: PDPlanSummary | null;
  target_plan?: PDPlanSummary | null;
}

export interface CatalogUpdatePreview {
  current_revision: number;
  target_recipe_revision: number;
  resolution: PDDeploymentResolution;
}

export interface CatalogUpdateReview {
  preview?: CatalogUpdatePreview;
  restart: boolean;
  loading?: boolean;
  unavailable?: boolean;
  error?: string;
}

export interface HistoryState {
  restartError: string | null;
  model: ListItem | null;
  items: ModelRevision[];
  latest: number | null;
  selected: number | null;
  comparison: RevisionComparison | null;
  rollback: RollbackReview | null;
  catalogUpdate: CatalogUpdateReview | null;
  loading: boolean;
  comparisonLoading: boolean;
  error: string | null;
}
