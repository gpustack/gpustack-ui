// Own turns, history, retries and operation receipts for one conversation.
// Delegate draft edits to useComposerDraft and event ordering to timeline.ts.

import { useIntl, useLocation, useNavigate } from '@umijs/max';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  MAX_IMAGES,
  MAX_IMAGE_URL_LENGTH,
  MAX_MESSAGE_LENGTH,
  getRequestError,
  sendAssistantChat,
  type AssistantAction,
  type AssistantMode,
  type AssistantModel,
  type AssistantReply,
  type ChatContext,
  type ChatMessage,
  type OperationReceipt,
  type ToolRounds
} from './api';
import {
  exceedsMessageLimit,
  useAttachmentLabels,
  useComposerDraft
} from './composer-attachments';
import { isTerminalObservation } from './deployment-observation';
import {
  consumeHandoff,
  newConversationId,
  openAssistantTab,
  type CardHandoff,
  type CardState,
  type ChatEntry
} from './handoff';
import { completeTimeline, updateTimeline } from './timeline';

type ChatTurn = {
  entry: ChatEntry;
  context: ChatContext;
  mode: AssistantMode;
  draftText?: string;
  questionEntry?: ChatEntry;
  clearExcerpt?: () => void;
  restoredDraftRevision?: number;
  partial?: ChatEntry;
};

function isHistoryEntry(message: ChatEntry) {
  return (
    !message.inProgress &&
    !message.omitted &&
    (!!message.content.trim() ||
      !!message.images?.length ||
      !!message.evidence ||
      !!message.references?.length)
  );
}

function toChatMessage(
  {
    role,
    content,
    images,
    imageAttachments,
    evidence,
    logMetadata,
    logIndex,
    logSource,
    references,
    receipt
  }: ChatEntry,
  {
    imageLabel,
    logLabel,
    referenceText
  }: ReturnType<typeof useAttachmentLabels>,
  historicalLog: string
): ChatMessage {
  const labels = [
    ...(imageAttachments || []).map((image) => ({
      ...image,
      fallback: imageLabel(image.index)
    })),
    ...(logMetadata
      ? [{ ...logMetadata, fallback: logLabel(logIndex ?? 1) }]
      : [])
  ].filter(({ name, note }) => name || note);
  return {
    role,
    content: [
      role === 'assistant' && exceedsMessageLimit(content)
        ? Array.from(content)
            .slice(0, MAX_MESSAGE_LENGTH - 1)
            .join('') + '…'
        : content,
      logSource || (!content && evidence ? historicalLog : undefined),
      ...labels.map(({ name, note, fallback }) =>
        [fallback, name, note].filter(Boolean).join(' · ')
      ),
      ...(references ?? []).map(referenceText)
    ]
      .filter(Boolean)
      .join('\n\n'),
    ...(images?.length && { images }),
    ...(evidence && { evidence }),
    ...(receipt && {
      receipt: {
        model_id: receipt.model_id,
        operation: receipt.operation,
        state: receipt.state
      }
    })
  };
}

function completeTurn(
  previous: ChatEntry[],
  turn: ChatTurn,
  reply: AssistantReply,
  id: number
): ChatEntry[] {
  const complete: ChatEntry = {
    id,
    role: 'assistant',
    content: reply.message || '',
    actions: reply.actions,
    choices: reply.choices,
    questions: reply.questions,
    sources: reply.sources,
    notice: reply.notice,
    timeline: completeTimeline(turn.partial?.timeline)
  };
  return previous.map((item) => {
    if (item === turn.partial) return complete;
    if (item === turn.questionEntry)
      return { ...item, answeredSummary: turn.entry.content };
    if (
      item.questions?.length &&
      !item.answeredSummary &&
      !item.questionSuperseded
    ) {
      return { ...item, questionSuperseded: true };
    }
    return item;
  });
}

export function useConversation({
  standalone,
  scope,
  selection,
  rounds,
  contextMessages
}: {
  standalone: boolean;
  scope: string;
  selection?: AssistantModel;
  rounds: ToolRounds;
  contextMessages: number;
}) {
  const intl = useIntl();
  const { search } = useLocation();
  const navigate = useNavigate();
  const t = (id: string) => intl.formatMessage({ id: 'assistant.' + id });
  const labels = useAttachmentLabels();
  const conversation = useRef<string>();
  const conversationId = (conversation.current ??= newConversationId());
  const [transferring, setTransferring] = useState(
    () => standalone && !!new URLSearchParams(search).get('handoff')
  );
  const cancelHandoff = useRef<() => void>();
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const cardStates = useRef(new WeakMap<AssistantAction, CardState>());
  const [pendingActions, setPendingActions] = useState(0);
  const cardHandoff = (
    action: AssistantAction,
    initial?: CardState
  ): CardHandoff => {
    if (standalone) return { initial };
    return {
      capture: (state) => {
        if (state) cardStates.current.set(action, state);
      },
      onBusyChange: (busy) => {
        if (conversation.current === conversationId)
          setPendingActions((count) => count + (busy ? 1 : -1));
      }
    };
  };
  const nextEntry = useRef(1);
  const [retry, setRetry] = useState<ChatTurn>();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const lastDeployment = useRef<number>();
  const activeRequest = useRef<AbortController | undefined>(undefined);
  const activeTurn = useRef<ChatTurn>();
  const followTail = useRef(true);

  const draft = useComposerDraft(standalone, setError);
  const {
    snapshot,
    draftRevision,
    openRequest,
    context,
    contextLabel,
    contextKey,
    hasContext,
    logMetadata,
    matchesPage,
    clearExcerpt,
    welcomeReplacement,
    mentionPrompt,
    pendingFileReads
  } = draft;
  const { input, mentions, references, images } = snapshot;

  useEffect(() => {
    if (!standalone) return;
    const id = new URLSearchParams(search).get('handoff');
    if (!id) return;
    return consumeHandoff(id, scope, (snapshot) => {
      navigate('/assistant', { replace: true });
      setTransferring(false);
      if (!snapshot) {
        setError(t('openInNewTabFailed'));
        return;
      }
      conversation.current = snapshot.conversationId;
      const { entries, context, logMetadata } = snapshot;
      setEntries(entries);
      nextEntry.current = 1 + Math.max(0, ...entries.map(({ id }) => id));
      lastDeployment.current = snapshot.deploymentId;

      draft.restoreHandoff(snapshot.draft, context, logMetadata);
    });
  }, []);

  useEffect(
    () => () => {
      activeRequest.current?.abort();
      cancelHandoff.current?.();
    },
    []
  );

  const stop = () => {
    activeRequest.current?.abort();
    activeRequest.current = undefined;
    const turn = activeTurn.current;
    activeTurn.current = undefined;
    if (turn) {
      setEntries((previous) =>
        previous.map((entry) =>
          entry === turn.partial
            ? { ...entry, inProgress: false, stopped: true, omitted: true }
            : entry === turn.entry
              ? { ...entry, omitted: true }
              : entry
        )
      );
    }
    setSending(false);
  };

  const reset = () => {
    stop();
    conversation.current = newConversationId();
    setPendingActions(0);
    lastDeployment.current = undefined;
    setEntries([]);
    setRetry(undefined);
    setError('');
    followTail.current = true;
    draft.reset();
  };

  // Incoming log excerpts or asynchronous attachments can change a locked
  // draft. Cancel the transfer rather than discarding these changes on ack.
  useLayoutEffect(() => {
    if (!cancelHandoff.current) return;
    cancelHandoff.current();
    cancelHandoff.current = undefined;
    setTransferring(false);
    setError(t('openInNewTabFailed'));
  }, [input, mentions, references, images, contextKey, entries]);

  const handlePopOut = (onTransferred: () => void) => {
    if (cancelHandoff.current) return;
    const includePage =
      hasContext &&
      (context.resource || context.excerpt || context.model_id || context.name);
    setTransferring(true);
    cancelHandoff.current = openAssistantTab(
      scope,
      {
        conversationId,
        // Recreating a completed action as a pending proposal could repeat a write.
        entries: entries.map(({ inProgress: _pending, ...entry }) => ({
          ...entry,
          cards: entry.actions?.map((action) => cardStates.current.get(action))
        })),
        draft: snapshot,
        context: includePage ? context : undefined,
        logMetadata: includePage ? logMetadata : undefined,
        deploymentId: lastDeployment.current
      },
      (opened) => {
        cancelHandoff.current = undefined;
        setTransferring(false);
        if (!opened) {
          setError(t('openInNewTabFailed'));
          return;
        }
        onTransferred();
        reset();
      }
    );
  };

  const logIndex =
    entries.filter(
      (entry) =>
        entry.evidence && !entry.omitted && entry !== activeTurn.current?.entry
    ).length + 1;

  const handleSend = (override?: {
    content?: string;
    mode?: AssistantMode;
    questionEntry?: ChatEntry;
  }) => {
    const { excerpt, captured_at, restart, ...pageContext } = context;
    const fromComposer = override?.content === undefined;
    if (fromComposer && welcomeReplacement) return;
    const selectedMentions = fromComposer ? mentions : [];
    const draftText = override?.content ?? input;
    const content = draftText.trim()
      ? draftText
      : selectedMentions.length
        ? mentionPrompt()
        : '';
    const pageMentions = selectedMentions.filter(matchesPage);
    const mentionsPageModel = pageMentions.some(
      ({ kind }) => kind === 'deployment'
    );
    if (
      pageMentions.some(({ kind }) => kind === 'worker') ||
      (mentionsPageModel &&
        (!pageContext.resource || pageContext.resource === 'model'))
    ) {
      delete pageContext.resource;
      delete pageContext.resource_id;
      delete pageContext.name;
    }
    if (mentionsPageModel) delete pageContext.model_id;
    const previousDeploymentId = lastDeployment.current;
    const mentionsPreviousDeployment = selectedMentions.some(
      ({ kind, id }) => kind === 'deployment' && id === previousDeploymentId
    );
    const attachments = fromComposer ? images : [];
    const logSource =
      fromComposer && hasContext && context.tab === 'logs' && restart
        ? intl.formatMessage(
            { id: 'assistant.logSource' },
            {
              source:
                restart === 'previous' || restart === 'current'
                  ? t('logRun.' + restart)
                  : restart,
              container: context.selected || t('logRun.defaultContainer')
            }
          )
        : undefined;
    const entry: ChatEntry = {
      id: nextEntry.current++,
      role: 'user',
      content,
      logSource,
      ...(hasContext &&
        contextLabel &&
        (!pageMentions.length || excerpt) && { contextLabel }),
      ...(selectedMentions.length && { mentions: selectedMentions }),
      ...(fromComposer && references.length && { references }),
      ...(attachments.length && {
        imageAttachments: attachments,
        images: attachments.map(({ dataUrl }) => dataUrl)
      }),
      ...(fromComposer &&
        hasContext &&
        excerpt &&
        context.resource_id &&
        context.resource === 'instance' && {
          logMetadata,
          logIndex,
          evidence: {
            instance_id: context.resource_id,
            excerpt,
            captured_at: captured_at ?? new Date().toISOString(),
            container: context.selected,
            restart
          }
        })
    };
    return sendTurn(
      {
        entry,
        mode: override?.mode ?? 'auto',
        draftText: fromComposer ? draftText : undefined,
        context: {
          ...(hasContext
            ? pageContext
            : { path: context.path, title: context.title }),
          ...(previousDeploymentId &&
            !mentionsPreviousDeployment && {
              deployment_id: previousDeploymentId
            })
        },
        questionEntry: override?.questionEntry,
        clearExcerpt:
          fromComposer && (excerpt || openRequest) ? clearExcerpt : undefined
      },
      fromComposer
    );
  };

  const sendTurn = async (turn: ChatTurn, fromComposer = false) => {
    const entry = turn.entry.omitted
      ? { ...turn.entry, omitted: false }
      : turn.entry;
    turn = { ...turn, entry };
    if (
      !selection ||
      transferring ||
      (fromComposer && pendingFileReads.current > 0) ||
      (!entry.content &&
        !entry.images?.length &&
        !entry.evidence &&
        !entry.references?.length) ||
      activeRequest.current
    )
      return;
    const keep = (item: ChatEntry) =>
      item !== retry?.entry && item !== retry?.partial;
    const historicalLog = t('historicalLog');
    const messages = [
      ...entries.filter((item) => keep(item) && isHistoryEntry(item)),
      entry
    ]
      .slice(-contextMessages)
      .map((message) => toChatMessage(message, labels, historicalLog));
    if (exceedsMessageLimit(messages.at(-1)?.content ?? '')) {
      setError(t('attachment.messageTooLong'));
      return;
    }
    const imageLength = messages
      .flatMap(({ images }) => images ?? [])
      .reduce((size, image) => size + image.length, 0);
    if (imageLength > MAX_IMAGES * MAX_IMAGE_URL_LENGTH) {
      setError(t('images.historyLimit'));
      return;
    }

    const controller = new AbortController();
    const submittedDraftRevision = draftRevision.current;
    activeRequest.current = controller;
    activeTurn.current = turn;
    const pending: ChatEntry = {
      id: nextEntry.current++,
      role: 'assistant',
      content: '',
      inProgress: true
    };
    turn.partial = pending;
    followTail.current = true;
    setSending(true);
    setEntries((previous) => [...previous.filter(keep), entry, pending]);
    if (fromComposer) draft.clear();
    setRetry(undefined);
    setError('');
    try {
      const reply = await sendAssistantChat(
        messages,
        turn.context,
        selection,
        rounds,
        contextMessages,
        controller.signal,
        (event) => {
          if (controller.signal.aborted) return;
          const old = turn.partial;
          const next: ChatEntry = {
            id: pending.id,
            role: 'assistant',
            content: '',
            inProgress: true,
            timeline: updateTimeline(old?.timeline, event)
          };
          turn.partial = next;
          setEntries((previous) =>
            previous.map((item) => (item === old ? next : item))
          );
        },
        turn.mode,
        intl.locale,
        entry.mentions,
        conversationId
      );
      if (controller.signal.aborted) return;
      turn.clearExcerpt?.();
      setEntries((previous) => completeTurn(previous, turn, reply, pending.id));
    } catch (error) {
      if (controller.signal.aborted) return;
      const old = turn.partial;
      const failed = old && { ...old, inProgress: false, omitted: true };
      const failedInput = { ...entry, omitted: true };
      setEntries((previous) =>
        previous.map((item) =>
          item === old ? failed! : item === entry ? failedInput : item
        )
      );
      const restoreDraft =
        fromComposer && draftRevision.current === submittedDraftRevision;
      if (restoreDraft) {
        draft.restore({
          input: turn.draftText ?? entry.content,
          mentions: entry.mentions ?? [],
          images: entry.imageAttachments ?? [],
          references: entry.references ?? []
        });
      }
      setRetry({
        ...turn,
        entry: failedInput,
        partial: failed,
        restoredDraftRevision: restoreDraft ? submittedDraftRevision : undefined
      });
      setError(getRequestError(error, t('chat.error')));
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = undefined;
        activeTurn.current = undefined;
        setSending(false);
      }
    }
  };

  const receipt = (content: string, receipt?: OperationReceipt) => {
    if (conversation.current !== conversationId) return;
    const id = nextEntry.current++;
    setEntries((previous) => {
      if (
        receipt?.operation === 'observe' &&
        previous.some(
          ({ receipt: saved, content: savedContent }) =>
            saved?.operation === receipt.operation &&
            saved.model_id === receipt.model_id &&
            saved.state === receipt.state &&
            saved.configuration_fingerprint ===
              receipt.configuration_fingerprint &&
            saved.restarting_since === receipt.restarting_since &&
            (savedContent === content ||
              isTerminalObservation({ kind: receipt.state }))
        )
      )
        return previous;
      return [...previous, { id, role: 'assistant', content, receipt }];
    });
  };

  const adjustAction = (entry: ChatEntry, index: number) => {
    const action = entry.actions?.[index];
    if (sending || !action || entry.supersededActions?.includes(index)) return;
    const name =
      action.type === 'deploy_model'
        ? action.payload.name
        : action.type === 'create_benchmark'
          ? action.payload.name
          : action.model_name;
    const prompt = intl.formatMessage(
      { id: 'assistant.adjustPrompt' },
      { name }
    );
    draft.appendPrompt(prompt);
    setEntries((entries) =>
      entries.map((item) =>
        item === entry
          ? {
              ...item,
              supersededActions: [...(item.supersededActions ?? []), index]
            }
          : item
      )
    );
  };

  const onCreated = ({ id }: { id: number }) => {
    if (conversation.current === conversationId) lastDeployment.current = id;
  };

  const retryTurn =
    retry &&
    (() =>
      sendTurn(retry, retry.restoredDraftRevision === draftRevision.current));

  return {
    draft,
    logIndex,
    sending,
    transferring,
    reset,
    handlePopOut,
    stop,
    handleSend,
    canPopOut:
      !transferring &&
      !sending &&
      !draft.editor.readingFiles &&
      !pendingActions,
    messages: {
      conversationId,
      entries,
      error,
      retryTurn,
      followTail,
      sending,
      transferring,
      cardHandoff,
      receipt,
      adjustAction,
      onCreated,
      handleSend
    }
  };
}
