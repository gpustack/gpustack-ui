// Track draft validation and PD preview state for editable cards.
// Keep field rules and evaluation requests in action-edit.ts.

import { userSettingsHelperAtom } from '@/atoms/settings';
import type { PlacementPreview } from '@/pages/llmodels/config/types';
import PDPreviewResult from '@/pages/llmodels/forms/pd-preview-result';
import { modelTenantKey } from '@/pages/llmodels/model-changes';
import { commitFromPDPreview } from '@/pages/llmodels/utils/pd-write-intent';
import { JsonEditor } from '@gpustack/core-ui/json-editor';
import { useIntl } from '@umijs/max';
import { Button, Flex, Typography } from 'antd';
import { isAxiosError } from 'axios';
import { useAtomValue } from 'jotai';
import { useEffect, useRef, useState } from 'react';
import { ActionEditError, redactActionConfig } from './action-edit';
import { ActionCode, ActionDetails, ActionNotice } from './action-summary';
import {
  isStaleModelAction,
  PDReviewRequired,
  StaleModelAction,
  type ActionPDPreview
} from './model-action';

type Draft<T> = {
  text: string;
  preview: T;
  candidate?: T;
  placement?: PlacementPreview;
  state: 'dirty' | 'invalid' | 'checking' | 'checked' | 'failed';
  error?: ActionEditError;
};

export function useActionEditor<T>({
  initial,
  initialPlacement,
  initialText,
  config,
  parse,
  evaluate,
  enabled,
  initiallyBlocked = false
}: {
  initial: T;
  initialPlacement?: PlacementPreview | null;
  initialText?: string;
  config: Record<string, unknown>;
  parse: (text: string) => T;
  evaluate: (
    candidate: T,
    signal: AbortSignal,
    tenant: string
  ) => Promise<{
    placement?: PlacementPreview;
    pdPreview?: ActionPDPreview;
  } | void>;
  enabled: boolean;
  initiallyBlocked?: boolean;
}) {
  const [{ tenant, proposal }] = useState(() => ({
    tenant: modelTenantKey(),
    proposal: initial
  }));
  const parseDraft = (next: string, preview: T): Draft<T> => {
    try {
      const candidate = parse(next);
      return { text: next, preview: candidate, candidate, state: 'dirty' };
    } catch (error) {
      return {
        text: next,
        preview,
        state: 'invalid',
        error:
          error instanceof ActionEditError
            ? error
            : new ActionEditError('editInvalidJson')
      };
    }
  };
  // Restore only the text. A proposal must be checked in the new tab before confirmation.
  const [draft, setDraft] = useState<Draft<T> | undefined>(() =>
    initialText === undefined ? undefined : parseDraft(initialText, initial)
  );
  const [open, setOpen] = useState(initialText !== undefined && enabled);
  const [review, setReview] = useState<ActionPDPreview | 'conflict'>();
  const pdPreview = review === 'conflict' ? undefined : review;
  const latest = useRef(draft);
  const request = useRef<AbortController>();
  const currentProposal = proposal === initial && modelTenantKey() === tenant;
  const editable = enabled && currentProposal && !initiallyBlocked;
  const original = JSON.stringify(redactActionConfig(config), null, 2);
  const text = draft?.text ?? original;
  const committable = !pdPreview || !!commitFromPDPreview(pdPreview.resolution);
  const ready =
    committable &&
    currentProposal &&
    !initiallyBlocked &&
    (!draft || draft.state === 'checked');

  const publish = (next?: Draft<T>) => {
    latest.current = next;
    setDraft(next);
  };
  const invalidate = () => {
    setReview(undefined);
    request.current?.abort();
    request.current = undefined;
  };
  useEffect(() => {
    if (request.current?.signal.aborted) {
      request.current = undefined;
      const current = latest.current;
      if (current?.state === 'checking')
        publish({ ...current, state: 'dirty' });
    }
    return () => request.current?.abort();
  }, [initial, currentProposal, editable]);

  const onChange = (value?: string) => {
    if (!editable || modelTenantKey() !== tenant) return;
    const next = value ?? '';
    if (next === (latest.current?.text ?? original)) return;
    invalidate();
    if (next === original) {
      publish();
      return;
    }
    publish(parseDraft(next, latest.current?.preview ?? initial));
  };

  const check = async () => {
    if (!editable || modelTenantKey() !== tenant || request.current) return;
    const current = latest.current;
    if (!current || current.candidate == null || current.state === 'checked')
      return;
    const candidate = current.candidate;
    const value = current.text;
    const controller = new AbortController();
    request.current = controller;
    publish({ text: value, preview: candidate, candidate, state: 'checking' });
    try {
      const result = await evaluate(candidate, controller.signal, tenant);
      if (
        request.current !== controller ||
        controller.signal.aborted ||
        modelTenantKey() !== tenant
      )
        return;
      setReview(result?.pdPreview);
      publish({
        text: value,
        preview: candidate,
        candidate,
        placement: result?.placement,
        state:
          result?.pdPreview && !commitFromPDPreview(result.pdPreview.resolution)
            ? 'failed'
            : 'checked'
      });
    } catch (error) {
      if (
        request.current !== controller ||
        controller.signal.aborted ||
        modelTenantKey() !== tenant
      )
        return;
      publish({
        text: value,
        preview: candidate,
        candidate,
        state: 'failed',
        error:
          error instanceof StaleModelAction
            ? new ActionEditError('changed')
            : error instanceof ActionEditError
              ? error
              : new ActionEditError('editCheckFailed')
      });
    } finally {
      if (request.current === controller) request.current = undefined;
    }
  };

  const confirmed = () => {
    if (!ready || modelTenantKey() !== tenant) return undefined;
    const current = latest.current;
    if (!current) return initial;
    return current.state === 'checked' ? current.candidate : undefined;
  };

  const markDraftForCheck = () => {
    const current = latest.current;
    if (current?.state === 'checked') {
      publish({ ...current, state: 'failed', placement: undefined });
    }
  };

  const reviewPD = (error: unknown) => {
    if (modelTenantKey() !== tenant) return false;
    if (error instanceof PDReviewRequired) {
      setReview(error.preview);
      if (!commitFromPDPreview(error.preview.resolution)) markDraftForCheck();
      return true;
    }
    if (
      pdPreview &&
      !isStaleModelAction(error) &&
      isAxiosError<{ message?: string; detail?: string }>(error) &&
      error.response?.status === 409 &&
      [error.response.data?.message, error.response.data?.detail].some(
        (message) =>
          typeof message === 'string' &&
          /^(?:The PD preview expired|The deployment revision changed\. Refresh the PD preview|The PD execution requirements must be confirmed)\b/i.test(
            message
          )
      )
    ) {
      setReview('conflict');
      markDraftForCheck();
      return true;
    }
    return false;
  };

  return {
    tenant,
    pdPreview,
    pdConflict: review === 'conflict',
    reviewPD,
    open,
    setOpen,
    editable,
    text,
    ready,
    onChange,
    check,
    confirmed,
    noDraft: !draft,
    placement: ready ? (draft ? draft.placement : initialPlacement) : undefined,
    checking: draft?.state === 'checking',
    canCheck:
      editable && (draft?.state === 'dirty' || draft?.state === 'failed'),
    preview: currentProposal ? (draft?.preview ?? initial) : initial,
    error: draft?.error,
    reset: () => {
      invalidate();
      publish();
    }
  };
}

export function ActionPDReview({
  editor
}: {
  editor: ReturnType<typeof useActionEditor<unknown>>;
}) {
  const intl = useIntl();
  const [open, setOpen] = useState(false);
  const resolution = editor.pdPreview?.resolution;
  if (editor.pdConflict)
    return (
      <ActionNotice
        type="warning"
        title={intl.formatMessage({ id: 'assistant.action.pdRecheck' })}
      />
    );
  if (!resolution) return null;
  const valid = !!commitFromPDPreview(resolution);
  return (
    <>
      <ActionNotice
        type={valid ? 'info' : 'warning'}
        title={intl.formatMessage({
          id: valid
            ? 'assistant.action.pdReview'
            : 'models.form.pd.bindingRequired'
        })}
      />
      <PDPreviewResult
        resolution={redactActionConfig(resolution)}
        detailsOpen={open}
        onDetailsOpenChange={setOpen}
      />
    </>
  );
}

export function ActionConfiguration({
  config,
  editor
}: {
  config: Record<string, unknown>;
  editor?: ReturnType<typeof useActionEditor<unknown>>;
}) {
  const intl = useIntl();
  const { isDarkTheme } = useAtomValue(userSettingsHelperAtom);

  const t = (id: string, field?: string) =>
    intl.formatMessage(
      { id: 'assistant.action.' + id },
      field ? { field } : undefined
    );
  const label = t('rawConfig');
  return (
    <ActionDetails
      title={label}
      open={editor?.open}
      onOpenChange={editor?.setOpen}
    >
      {editor?.editable ? (
        <>
          <Typography.Text type="secondary">{t('editHint')}</Typography.Text>
          <div style={{ width: '100%', minWidth: 0, overflow: 'hidden' }}>
            <JsonEditor
              value={editor.text}
              onChange={editor.onChange}
              isDarkTheme={isDarkTheme}
              height="14rem"
              options={{
                ariaLabel: label,
                wordWrap: 'on',
                fixedOverflowWidgets: true
              }}
            />
          </div>
          {editor.error ? (
            <ActionNotice
              type="error"
              title={t(editor.error.key, editor.error.field)}
              description={
                editor.error.key === 'editCheckFailed'
                  ? editor.error.field
                  : undefined
              }
            />
          ) : !editor.noDraft &&
            !editor.checking &&
            !editor.pdConflict &&
            !editor.pdPreview ? (
            <Typography.Text type="secondary" role="status">
              {t(editor.ready ? 'editChecked' : 'editRequiresCheck')}
            </Typography.Text>
          ) : null}
          <Flex wrap gap="small" justify="end">
            {!editor.noDraft && (
              <Button size="middle" onClick={editor.reset}>
                {t('resetEdited')}
              </Button>
            )}
            <Button
              size="middle"
              type="primary"
              loading={editor.checking}
              disabled={!editor.canCheck && !editor.checking}
              onClick={editor.check}
            >
              {t('checkEdited')}
            </Button>
          </Flex>
        </>
      ) : (
        <ActionCode label={label}>
          {JSON.stringify(redactActionConfig(config), null, 2)}
        </ActionCode>
      )}
    </ActionDetails>
  );
}
