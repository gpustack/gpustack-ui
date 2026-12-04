import { useSubmitLock } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useRef, useState } from 'react';
import type { ListItem } from '../../../../config/types';
import { commitFromPDPreview } from '../../../../utils/pd-write-intent';
import { REVISION_HISTORY_LIMIT } from '../config';
import type { HistoryState } from '../config/types';
import {
  applyCatalogUpdate,
  deleteRevision,
  getRevision,
  getRevisionModel,
  getRevisions,
  previewCatalogUpdate,
  previewRollback,
  restartModel,
  rollbackRevision
} from '../services';

const initialState: HistoryState = {
  restartError: null,
  model: null,
  items: [],
  latest: null,
  selected: null,
  comparison: null,
  rollback: null,
  catalogUpdate: null,
  loading: false,
  comparisonLoading: false,
  error: null
};

export default function useModelRevisions(
  onUpdated: () => void,
  onClosed?: () => void
) {
  const [state, setState] = useState<HistoryState>(initialState);
  const requestId = useRef(0);
  const { loading: saving, guard, run } = useSubmitLock();
  const intl = useIntl();
  const errorText = (error: any) =>
    error?.response?.data?.message ||
    intl.formatMessage({ id: 'models.revisions.failed' });

  async function select(model: ListItem, revision: number) {
    const ticket = ++requestId.current;
    setState((previous) => ({
      ...previous,
      selected: revision,
      comparison: null,
      rollback: null,
      comparisonLoading: true,
      catalogUpdate: previous.catalogUpdate?.loading
        ? null
        : previous.catalogUpdate,
      error: null
    }));
    try {
      // Only the immediate predecessor describes this revision's own change.
      // A missing predecessor must not fall back to an older retained revision.
      const [target, previous] = await Promise.all([
        getRevision(model.id, revision),
        revision > 1
          ? getRevision(model.id, revision - 1).catch((error) => {
              if (error?.response?.status === 404) return null;
              throw error;
            })
          : Promise.resolve(null)
      ]);
      if (ticket === requestId.current) {
        setState((current) => ({
          ...current,
          comparison: { target, previous },
          comparisonLoading: false
        }));
      }
    } catch (error) {
      if (ticket === requestId.current) {
        setState((previous) => ({
          ...previous,
          comparisonLoading: false,
          error: errorText(error)
        }));
      }
    }
  }

  async function load(model: ListItem, suggestedRevision?: number | null) {
    const ticket = ++requestId.current;
    setState((previous) => ({
      ...previous,
      model,
      items: [],
      loading: true,
      comparison: null,
      rollback: null,
      catalogUpdate: null,
      selected: null,
      comparisonLoading: false,
      error: null
    }));
    try {
      const [result, current] = await Promise.all([
        getRevisions(model.id),
        getRevisionModel(model.id)
      ]);
      if (ticket !== requestId.current) return;
      const items = result.items.slice(0, REVISION_HISTORY_LIMIT);
      setState((previous) => ({
        ...previous,
        model:
          suggestedRevision == null
            ? current
            : { ...current, pd_catalog_update_revision: suggestedRevision },
        items,
        latest: items[0]?.revision ?? null,
        loading: false
      }));
      if (items[0]) await select(current, items[0].revision);
    } catch (error) {
      if (ticket === requestId.current) {
        setState((previous) => ({
          ...previous,
          loading: false,
          error: errorText(error)
        }));
      }
    }
  }

  function open(model: ListItem) {
    setState({ ...initialState, model });
    void load(model, model.pd_catalog_update_revision);
  }

  function dismiss() {
    ++requestId.current;
    setState(initialState);
    onClosed?.();
  }

  function close() {
    if (saving) return;
    dismiss();
  }

  async function reviewRollback(revision: number) {
    const model = state.model;
    if (
      !model ||
      revision === state.latest ||
      !state.comparison ||
      saving ||
      state.loading ||
      state.comparisonLoading
    )
      return;
    const ticket = ++requestId.current;
    setState((previous) => ({
      ...previous,
      catalogUpdate: previous.catalogUpdate?.loading
        ? null
        : previous.catalogUpdate,
      rollback: {
        revision,
        preview: null,
        loading: true,
        error: null,
        restartOnRollback: true
      }
    }));
    try {
      const preview = await previewRollback(model.id, revision);
      if (ticket === requestId.current) {
        setState((previous) => ({
          ...previous,
          rollback: {
            revision,
            preview,
            loading: false,
            error: null,
            restartOnRollback: true
          }
        }));
      }
    } catch (error) {
      if (ticket === requestId.current) {
        setState((previous) => ({
          ...previous,
          rollback: {
            revision,
            restartOnRollback: true,
            preview: null,
            loading: false,
            error: errorText(error)
          }
        }));
      }
    }
  }

  function cancelRollback() {
    if (saving) return;
    ++requestId.current;
    setState((previous) => ({ ...previous, rollback: null }));
  }

  function setRestartOnRollback(restartOnRollback: boolean) {
    if (saving || state.rollback?.loading) return;
    setState((previous) => ({
      ...previous,
      rollback: previous.rollback
        ? { ...previous.rollback, restartOnRollback }
        : null
    }));
  }

  async function restart(id: number): Promise<string | null> {
    try {
      await restartModel(id);
      return null;
    } catch (error: any) {
      return (
        error?.response?.data?.message ||
        intl.formatMessage({ id: 'models.restart.failed' })
      );
    }
  }

  function retryRestart() {
    const model = state.model;
    if (!model || !state.restartError) return;
    let task: Promise<void> | undefined;
    guard(() => {
      task = run(async () => {
        const restartError = await restart(model.id);
        if (restartError)
          setState((previous) => ({ ...previous, restartError }));
        else dismiss();
        onUpdated();
      });
    });
    return task;
  }

  const rollbackRequiresPlan =
    state.rollback?.preview?.current_plan != null &&
    state.rollback.preview.target_plan === null;

  function mutate(
    action: 'rollback' | 'delete',
    revision: number,
    restartOnRollback = false
  ) {
    const model = state.model;
    if (!model || (action === 'rollback' && rollbackRequiresPlan)) return;
    let task: Promise<void> | undefined;
    guard(() => {
      task = run(async () => {
        ++requestId.current;
        setState((previous) => ({
          ...previous,
          error: null,
          comparisonLoading: false,
          rollback: previous.rollback
            ? { ...previous.rollback, error: null }
            : null
        }));
        try {
          let restartError: string | null = null;
          if (action === 'rollback') {
            if (model.pd_revision_status?.saved_revision != null) {
              const preview = state.rollback?.preview;
              const expectations =
                preview?.running_revision === undefined
                  ? {}
                  : {
                      expected_saved_revision: preview.current_revision,
                      expected_running_revision: preview.running_revision,
                      expected_target_revision: preview.apply_target_revision
                    };
              await rollbackRevision(
                model.id,
                revision,
                restartOnRollback,
                expectations
              );
            } else {
              await rollbackRevision(model.id, revision);
              // A failed legacy restart must not repeat a saved rollback.
              restartError = restartOnRollback ? await restart(model.id) : null;
            }
            setState((previous) => ({ ...previous, restartError }));
          } else await deleteRevision(model.id, revision);
          onUpdated();
          if (action === 'rollback' && !restartError) dismiss();
          else await load(model);
        } catch (error: any) {
          // A history entry may be pruned while its preview is open.
          if (
            error?.response?.status === 404 ||
            error?.response?.status === 409
          ) {
            await load(model);
          }
          setState((previous) =>
            action === 'rollback' && previous.rollback
              ? {
                  ...previous,
                  rollback: { ...previous.rollback, error: errorText(error) }
                }
              : { ...previous, error: errorText(error) }
          );
          throw error;
        }
      });
    });
    return task;
  }

  function confirmRollback() {
    const review = state.rollback;
    if (!review || review.loading || review.error || !review.preview?.changed)
      return;
    return mutate('rollback', review.revision, review.restartOnRollback);
  }

  const pdRevisionStatus = state.model?.pd_revision_status;
  const canReviewCatalogUpdate =
    pdRevisionStatus?.saved_revision != null &&
    !state.catalogUpdate?.unavailable;
  const catalogUpdateBlocked =
    !!pdRevisionStatus &&
    (pdRevisionStatus.running_revision !== pdRevisionStatus.saved_revision ||
      pdRevisionStatus.target_revision != null);

  async function reviewCatalogUpdate() {
    const model = state.model;
    if (
      !model ||
      !canReviewCatalogUpdate ||
      catalogUpdateBlocked ||
      saving ||
      state.loading ||
      state.comparisonLoading ||
      state.catalogUpdate?.loading
    )
      return;
    const ticket = ++requestId.current;
    setState((previous) => ({
      ...previous,
      catalogUpdate: { restart: true, loading: true }
    }));
    try {
      const preview = await previewCatalogUpdate(model.id);
      if (ticket === requestId.current) {
        setState((previous) => ({
          ...previous,
          catalogUpdate: { restart: true, preview }
        }));
      }
    } catch (error: any) {
      if (ticket !== requestId.current) return;
      const response = error?.response;
      const unavailable =
        response?.status === 405 ||
        (response?.status === 404 && !response?.data?.message);
      setState((previous) => ({
        ...previous,
        catalogUpdate: unavailable
          ? { restart: true, unavailable }
          : { restart: true, error: errorText(error) }
      }));
    }
  }

  function setRestartOnCatalogUpdate(restart: boolean) {
    if (saving || state.catalogUpdate?.loading) return;
    setState((previous) => ({
      ...previous,
      catalogUpdate: previous.catalogUpdate
        ? { ...previous.catalogUpdate, restart }
        : null
    }));
  }

  function confirmCatalogUpdate() {
    const model = state.model;
    const update = state.catalogUpdate;
    const commit = commitFromPDPreview(update?.preview?.resolution);
    if (!model || !update || catalogUpdateBlocked || !commit || update.error)
      return;
    let task: Promise<void> | undefined;
    guard(() => {
      task = run(async () => {
        try {
          await applyCatalogUpdate(model.id, commit, update.restart);
          onUpdated();
          await load(model);
        } catch (error: any) {
          if (error?.response?.status === 409) await load(model);
          setState((previous) => ({
            ...previous,
            catalogUpdate: { restart: update.restart, error: errorText(error) }
          }));
        }
      });
    });
    return task;
  }

  return {
    state,
    saving,
    open,
    close,
    mutate,
    reviewRollback,
    cancelRollback,
    confirmRollback,
    rollbackRequiresPlan,
    setRestartOnRollback,
    canReviewCatalogUpdate,
    catalogUpdateBlocked,
    reviewCatalogUpdate,
    setRestartOnCatalogUpdate,
    confirmCatalogUpdate,
    retryRestart,
    select: (revision: number) =>
      state.model && void select(state.model, revision)
  };
}

export type ModelRevisionsController = ReturnType<typeof useModelRevisions>;
