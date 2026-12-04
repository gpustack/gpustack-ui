import { request } from '@umijs/max';
import { MODELS_API } from '../../../../apis';
import type {
  ListItem,
  PDCommitContext,
  PDPlanCommit
} from '../../../../config/types';
import { REVISION_HISTORY_LIMIT } from '../config';
import type {
  CatalogUpdatePreview,
  ModelRevisionDetail,
  RevisionPage,
  RollbackPreview
} from '../config/types';

export { restartModel } from '../../../../apis';

export const getRevisionModel = (id: number) =>
  request<ListItem>(`${MODELS_API}/${id}`, { skipErrorHandler: true });

export const getRevisions = (id: number) =>
  request<RevisionPage>(`${MODELS_API}/${id}/revisions`, {
    params: { page: 1, perPage: REVISION_HISTORY_LIMIT },
    skipErrorHandler: true
  });

export const getRevision = (id: number, revision: number) =>
  request<ModelRevisionDetail>(`${MODELS_API}/${id}/revisions/${revision}`, {
    skipErrorHandler: true
  });

export const previewRollback = (id: number, target_revision: number) =>
  request<RollbackPreview>(`${MODELS_API}/${id}/rollback-preview`, {
    method: 'POST',
    data: { target_revision },
    skipErrorHandler: true
  });

export const rollbackRevision = (
  id: number,
  target_revision: number,
  restart?: boolean,
  expectations?: Partial<PDCommitContext>
) =>
  request<ListItem>(`${MODELS_API}/${id}/rollback`, {
    method: 'POST',
    data: {
      target_revision,
      ...(restart === undefined ? {} : { restart }),
      ...expectations
    },
    skipErrorHandler: true
  });

export const deleteRevision = (id: number, revision: number) =>
  request<void>(`${MODELS_API}/${id}/revisions/${revision}`, {
    method: 'DELETE',
    skipErrorHandler: true
  });

export const previewCatalogUpdate = (id: number) =>
  request<CatalogUpdatePreview>(`${MODELS_API}/${id}/catalog-update-preview`, {
    method: 'POST',
    skipErrorHandler: true
  });

export const applyCatalogUpdate = (
  id: number,
  pd_plan_commit: PDPlanCommit,
  restart: boolean
) =>
  request<ListItem>(`${MODELS_API}/${id}/catalog-update`, {
    method: 'POST',
    data: { pd_plan_commit, restart },
    skipErrorHandler: true
  });

export const registerLegacyDeployment = (id: number) =>
  request<ListItem>(`${MODELS_API}/${id}/register-legacy`, {
    method: 'POST',
    skipErrorHandler: true
  });
