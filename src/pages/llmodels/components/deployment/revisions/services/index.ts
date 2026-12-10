import { request } from '@umijs/max';
import { MODELS_API } from '../../../../apis';
import type { ListItem, PDCommitContext } from '../../../../config/types';
import { REVISION_HISTORY_LIMIT } from '../config';
import type {
  ModelRevisionDetail,
  RevisionPage,
  RollbackPreview
} from '../config/types';

export { restartModel } from '../../../../apis';

export const getRevisionModel = (id: number, signal?: AbortSignal) =>
  request<ListItem>(`${MODELS_API}/${id}`, {
    signal,
    skipErrorHandler: true
  });

export const getRevisions = (id: number, signal?: AbortSignal) =>
  request<RevisionPage>(`${MODELS_API}/${id}/revisions`, {
    params: { page: 1, perPage: REVISION_HISTORY_LIMIT },
    signal,
    skipErrorHandler: true
  });

export const getRevision = (
  id: number,
  revision: number,
  signal?: AbortSignal
) =>
  request<ModelRevisionDetail>(`${MODELS_API}/${id}/revisions/${revision}`, {
    signal,
    skipErrorHandler: true
  });

export const previewRollback = (
  id: number,
  target_revision: number,
  signal?: AbortSignal
) =>
  request<RollbackPreview>(`${MODELS_API}/${id}/rollback-preview`, {
    method: 'POST',
    data: { target_revision },
    signal,
    skipErrorHandler: true
  });

export const rollbackRevision = (
  id: number,
  target_revision: number,
  restart?: boolean,
  expectations?: Partial<PDCommitContext>,
  options?: { headers?: Record<string, string> }
) =>
  request<ListItem>(`${MODELS_API}/${id}/rollback`, {
    method: 'POST',
    data: {
      target_revision,
      ...(restart === undefined ? {} : { restart }),
      ...expectations
    },
    skipErrorHandler: true,
    ...options
  });

export const deleteRevision = (id: number, revision: number) =>
  request<void>(`${MODELS_API}/${id}/revisions/${revision}`, {
    method: 'DELETE',
    skipErrorHandler: true
  });
