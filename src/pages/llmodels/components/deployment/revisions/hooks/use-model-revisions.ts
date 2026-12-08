import { useSubmitLock } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useEffect, useRef, useState } from 'react';
import type { ListItem } from '../../../../config/types';
import { REVISION_HISTORY_LIMIT } from '../config';
import type { HistoryState } from '../config/types';
import {
  deleteRevision,
  getRevision,
  getRevisionModel,
  getRevisions,
  previewRollback,
  restartModel,
  rollbackRevision
} from '../services';

type ErrorResponseData = {
  message?: unknown;
  detail?: unknown;
  error?: {
    message?: unknown;
  };
};

type HttpErrorShape = {
  message?: unknown;
  response?: {
    status?: number;
    data?: ErrorResponseData;
  };
};

function asHttpError(error: unknown): HttpErrorShape {
  return error && typeof error === 'object' ? (error as HttpErrorShape) : {};
}

function nonEmptyString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}

function extractErrorMessage(error: unknown): string | undefined {
  const httpError = asHttpError(error);
  const data = httpError.response?.data;
  return (
    nonEmptyString(data?.message) ||
    nonEmptyString(data?.detail) ||
    nonEmptyString(data?.error?.message) ||
    nonEmptyString(httpError.message)
  );
}

function isAbortError(error: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) return true;
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { name?: unknown; code?: unknown };
  return (
    candidate.name === 'AbortError' ||
    candidate.name === 'CanceledError' ||
    candidate.code === 'ERR_CANCELED'
  );
}

const initialState: HistoryState = {
  restartError: null,
  model: null,
  items: [],
  latest: null,
  selected: null,
  comparison: null,
  rollback: null,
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
  const controllerRef = useRef<AbortController | null>(null);
  const { loading: saving, guard, run } = useSubmitLock();
  const intl = useIntl();
  const errorText = (error: unknown) =>
    extractErrorMessage(error) ||
    intl.formatMessage({ id: 'models.revisions.failed' });

  function cancelInFlight(): number {
    controllerRef.current?.abort();
    controllerRef.current = null;
    return ++requestId.current;
  }

  function startRequest() {
    const ticket = cancelInFlight();
    const controller = new AbortController();
    controllerRef.current = controller;
    return { ticket, controller, signal: controller.signal };
  }

  function releaseController(controller: AbortController) {
    if (controllerRef.current === controller) {
      controllerRef.current = null;
    }
  }

  useEffect(() => {
    return () => {
      cancelInFlight();
    };
  }, []);

  async function select(model: ListItem, revision: number) {
    const { ticket, controller, signal } = startRequest();
    setState((previous) => ({
      ...previous,
      selected: revision,
      comparison: null,
      rollback: null,
      comparisonLoading: true,
      error: null
    }));
    try {
      // Only the immediate predecessor describes this revision's own change.
      // A missing predecessor must not fall back to an older retained revision.
      const [target, previous] = await Promise.all([
        getRevision(model.id, revision, signal),
        revision > 1
          ? getRevision(model.id, revision - 1, signal).catch(
              (error: unknown) => {
                if (asHttpError(error).response?.status === 404) return null;
                throw error;
              }
            )
          : Promise.resolve(null)
      ]);
      if (ticket === requestId.current && !signal.aborted) {
        setState((current) => ({
          ...current,
          comparison: { target, previous },
          comparisonLoading: false
        }));
      }
    } catch (error) {
      if (ticket === requestId.current && !isAbortError(error, signal)) {
        setState((previous) => ({
          ...previous,
          comparisonLoading: false,
          error: errorText(error)
        }));
      }
    } finally {
      releaseController(controller);
    }
  }

  async function load(model: ListItem) {
    const { ticket, controller, signal } = startRequest();
    setState((previous) => ({
      ...previous,
      model,
      items: [],
      loading: true,
      comparison: null,
      rollback: null,
      selected: null,
      comparisonLoading: false,
      error: null
    }));
    try {
      const [result, current] = await Promise.all([
        getRevisions(model.id, signal),
        getRevisionModel(model.id, signal)
      ]);
      releaseController(controller);
      if (ticket !== requestId.current || signal.aborted) return;
      const items = result.items.slice(0, REVISION_HISTORY_LIMIT);
      setState((previous) => ({
        ...previous,
        model: current,
        items,
        latest: items[0]?.revision ?? null,
        loading: false
      }));
      if (items[0]) await select(current, items[0].revision);
    } catch (error) {
      if (ticket === requestId.current && !isAbortError(error, signal)) {
        setState((previous) => ({
          ...previous,
          loading: false,
          error: errorText(error)
        }));
      }
    } finally {
      releaseController(controller);
    }
  }

  function open(model: ListItem) {
    setState({ ...initialState, model });
    void load(model);
  }

  function dismiss() {
    cancelInFlight();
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
    const { ticket, controller, signal } = startRequest();
    setState((previous) => ({
      ...previous,
      rollback: {
        revision,
        preview: null,
        loading: true,
        error: null,
        restartOnRollback: true
      }
    }));
    try {
      const preview = await previewRollback(model.id, revision, signal);
      if (ticket === requestId.current && !signal.aborted) {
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
      if (ticket === requestId.current && !isAbortError(error, signal)) {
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
    } finally {
      releaseController(controller);
    }
  }

  function cancelRollback() {
    if (saving) return;
    cancelInFlight();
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
    } catch (error: unknown) {
      return (
        extractErrorMessage(error) ||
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
    state.rollback.preview.target_plan === null &&
    state.rollback.preview.desired?.disaggregation != null;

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
        cancelInFlight();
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
        } catch (error: unknown) {
          // A history entry may be pruned while its preview is open.
          const status = asHttpError(error).response?.status;
          if (status === 404 || status === 409) {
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
    retryRestart,
    select: (revision: number) =>
      state.model && void select(state.model, revision)
  };
}

export type ModelRevisionsController = ReturnType<typeof useModelRevisions>;
