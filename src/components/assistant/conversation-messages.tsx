// Render conversation history, scroll behavior and action cards.
// Each card handles its own confirmation flow.

import { userSettingsHelperAtom } from '@/atoms/settings';
import FullMarkdown from '@/components/full-markdown';
import { DownOutlined, RightOutlined } from '@ant-design/icons';
import { CopyButton, useOverlayScroller } from '@gpustack/core-ui';
import { useAccess, useIntl } from '@umijs/max';
import { Alert, Button, Card, Flex, Image, Spin, Tag, Typography } from 'antd';
import { useAtomValue } from 'jotai';
import { memo, useCallback, useLayoutEffect, useRef, useState } from 'react';
import {
  pickDefaultAssistantModel,
  type AssistantAction,
  type AssistantModel,
  type OperationReceipt
} from './api';
import AssistantIcon from './assistant-icon';
import BenchmarkActionCard from './benchmark-action-card';
import { mentionKey, useAttachmentLabels } from './composer-attachments';
import type { AssistantModelList } from './composer-picker';
import DeployModelCard from './deploy-model-card';
import type { DeploymentTarget } from './deployment-observation';
import type { CardHandoff, CardState, ChatEntry } from './handoff';
import styles from './index.module.less';
import ModelActionCard from './model-action-card';
import QuestionCard from './question-card';
import ToolActivity, { ThinkingActivity } from './tool-activity';
import type { useConversation } from './use-conversation';
import AssistantWelcome from './welcome';

function renderTimeline(entry: ChatEntry, theme: 'light' | 'dark') {
  // Draft text can disappear on completion. Keep each thinking toggle mounted.
  let thinkingIndex = 0;
  return entry.timeline?.map((part, index, parts) => {
    const last = index === parts.length - 1;
    if (part.type === 'thinking') {
      const active = !!entry.inProgress && last;
      if (!active && !part.content.trim()) return null;
      return (
        <ThinkingActivity
          key={`thinking-${thinkingIndex++}`}
          content={part.content}
          active={active}
        />
      );
    }
    if (part.type === 'tools') {
      return (
        <ToolActivity
          key={part.steps[0].id}
          steps={part.steps}
          stopped={entry.stopped && last}
          running={!!entry.inProgress}
        />
      );
    }
    return (
      <div key={index} className={styles.markdownBody}>
        <FullMarkdown content={part.content} theme={theme} />
      </div>
    );
  });
}

const ConversationEntry = memo(function ConversationEntry({
  entry,
  index,
  isLast,
  theme,
  sending,
  canDeploy,
  active,
  getCardHandoff,
  onAdjustAction,
  onReceipt,
  onCreated,
  onSend
}: {
  entry: ChatEntry;
  index: number;
  isLast: boolean;
  theme: 'light' | 'dark';
  sending: boolean;
  canDeploy: boolean;
  active: boolean;
  getCardHandoff: (action: AssistantAction, initial?: CardState) => CardHandoff;
  onAdjustAction: (entry: ChatEntry, actionIndex: number) => void;
  onReceipt: (text: string, receipt?: OperationReceipt) => void;
  onCreated: (target: DeploymentTarget) => void;
  onSend: (override: { content: string; questionEntry?: ChatEntry }) => void;
}) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id: 'assistant.' + id });
  const { mentionLabel, referenceLabel, imageLabel, logLabel } =
    useAttachmentLabels();

  return (
    <Flex
      vertical
      gap="small"
      align={entry.role === 'user' ? 'end' : 'stretch'}
      className={
        entry.role === 'user' && index > 0 ? styles.userTurn : undefined
      }
      style={{ minWidth: 0, overflowWrap: 'anywhere' }}
    >
      {entry.contextLabel && <Tag>{entry.contextLabel}</Tag>}
      {!!entry.mentions?.length && (
        <Flex wrap gap="small" justify="end">
          {entry.mentions.map((mention) => (
            <Tag key={mentionKey(mention)}>{mentionLabel(mention)}</Tag>
          ))}
        </Flex>
      )}
      {renderTimeline(entry, theme)}
      {entry.stopped && entry.timeline?.at(-1)?.type !== 'tools' && (
        <Typography.Text type="secondary">
          {t('activity.stopped')}
        </Typography.Text>
      )}
      {entry.role === 'user' && entry.content && (
        <Typography.Text className={styles.userBubble}>
          {entry.content}
        </Typography.Text>
      )}
      {entry.role === 'assistant' && entry.content.trim() && (
        <div className={styles.markdownBody}>
          <FullMarkdown content={entry.content} theme={theme} />
          <div className={styles.replyActions}>
            <CopyButton text={entry.content} size="small" type="text" />
          </div>
        </div>
      )}
      {entry.role === 'assistant' &&
        !entry.content.trim() &&
        !entry.inProgress &&
        !entry.omitted &&
        !entry.notice &&
        !entry.questions?.length &&
        !entry.choices?.length && (
          <Typography.Text type="secondary">
            {t(entry.actions?.length ? 'confirmationRequired' : 'emptyReply')}
          </Typography.Text>
        )}
      {entry.evidence && (
        <details className={styles.attachmentDetails}>
          <summary>
            {entry.logMetadata?.name || logLabel(entry.logIndex ?? 1)} · #
            {entry.evidence.instance_id} ·{' '}
            {[
              entry.evidence.container,
              entry.evidence.captured_at,
              entry.logMetadata?.note
            ]
              .filter(Boolean)
              .join(' · ')}
          </summary>
          <Typography.Text className={styles.attachmentDetailsBody}>
            {entry.evidence.excerpt}
          </Typography.Text>
        </details>
      )}
      {entry.references?.map((reference) => (
        <details key={reference.index} className={styles.attachmentDetails}>
          <summary>
            {reference.name || referenceLabel(reference.kind, reference.index)}
          </summary>
          <Typography.Text className={styles.attachmentDetailsBody}>
            {reference.kind === 'file'
              ? [reference.filename, reference.note, reference.text]
                  .filter(Boolean)
                  .join('\n')
              : [t('attachment.linkNotice'), reference.url, reference.note]
                  .filter(Boolean)
                  .join('\n')}
          </Typography.Text>
        </details>
      ))}
      {!!entry.images?.length && (
        <Flex wrap gap="small">
          {entry.imageAttachments?.map((image) => (
            <Flex
              key={image.index}
              vertical
              gap={4}
              className={styles.imageAttachment}
            >
              <Image
                src={image.dataUrl}
                width={100}
                alt={image.name || imageLabel(image.index)}
              />
              <Typography.Text
                type="secondary"
                ellipsis
                className={styles.imageCaption}
              >
                {image.name || imageLabel(image.index)}
              </Typography.Text>
              {image.note && (
                <Typography.Text
                  type="secondary"
                  className={styles.imageCaption}
                >
                  {image.note}
                </Typography.Text>
              )}
            </Flex>
          ))}
        </Flex>
      )}
      {!!entry.sources?.length && (
        <details className={styles.sourcesDetails}>
          <summary className={styles.sourcesSummary}>
            <RightOutlined className={styles.sourcesChevron} />
            <span>
              {t('sources')} ({entry.sources.length})
            </span>
          </summary>
          <div className={styles.sourcesList}>
            {entry.sources.map((source, sourceIndex) => (
              <Typography.Text
                key={sourceIndex}
                type="secondary"
                className={styles.sourceItem}
              >
                {source.name} · {source.summary}
              </Typography.Text>
            ))}
          </div>
        </details>
      )}
      {entry.notice && (
        <Alert type="warning" title={t(`notice.${entry.notice}`)} showIcon />
      )}
      {!!entry.questions?.length && (
        <QuestionCard
          questions={entry.questions}
          locked={!!entry.questionSuperseded}
          submitting={sending}
          answeredSummary={entry.answeredSummary}
          onSubmit={(content) => onSend({ content, questionEntry: entry })}
        />
      )}
      {entry.role === 'assistant' &&
        isLast &&
        entry.choices?.map((choice, choiceIndex) => (
          <Card
            key={choiceIndex}
            size="small"
            title={choice.title}
            styles={{ title: { whiteSpace: 'normal' } }}
          >
            <Flex vertical gap="small">
              {choice.options.map((option, optionIndex) => (
                <Button
                  key={optionIndex}
                  disabled={sending}
                  className={styles.questionOption}
                  onClick={() => onSend({ content: option.prompt })}
                >
                  <Flex vertical align="start">
                    <span>{option.label}</span>
                    {option.description && (
                      <Typography.Text
                        type="secondary"
                        className={styles.popoverOptionDesc}
                      >
                        {option.description}
                      </Typography.Text>
                    )}
                  </Flex>
                </Button>
              ))}
            </Flex>
          </Card>
        ))}
      {entry.actions?.map((action, actionIndex) => {
        const card = {
          handoff: getCardHandoff(action, entry.cards?.[actionIndex]),
          superseded: entry.supersededActions?.includes(actionIndex),
          onAdjust: sending
            ? undefined
            : () => onAdjustAction(entry, actionIndex),
          canDeploy,
          onReceipt
        };
        if (action.type === 'deploy_model') {
          return (
            <DeployModelCard
              key={actionIndex}
              {...card}
              action={action}
              entryMessage={entry.content}
              active={active}
              onCreated={onCreated}
            />
          );
        }
        if (action.type === 'create_benchmark') {
          return (
            <BenchmarkActionCard key={actionIndex} {...card} action={action} />
          );
        }
        if (
          ![
            'update_model',
            'scale_model',
            'restart_model',
            'delete_model',
            'rollback_model'
          ].includes(action.type)
        )
          return null;
        return (
          <ModelActionCard
            key={actionIndex}
            {...card}
            action={action}
            active={active}
          />
        );
      })}
    </Flex>
  );
});

export default function ConversationMessages({
  messages,
  open,
  visibleOpen,
  drawerWidth,
  modelList,
  selection,
  onChooseExample,
  onManageModels,
  onLoadModels
}: {
  messages: ReturnType<typeof useConversation>['messages'];
  open: boolean;
  visibleOpen: boolean;
  drawerWidth: number;
  modelList: AssistantModelList;
  selection?: AssistantModel;
  onChooseExample: (prompt: string) => void;
  onManageModels: (path: string) => void;
  onLoadModels: () => void;
}) {
  const intl = useIntl();
  const theme = useAtomValue(userSettingsHelperAtom).isDarkTheme
    ? 'dark'
    : 'light';
  const t = (id: string) => intl.formatMessage({ id: 'assistant.' + id });
  const { canSeeAdmin, canSeeOrgAdmin } = useAccess();
  const {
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
  } = messages;
  const handlersRef = useRef({
    conversationId,
    cardHandoff,
    adjustAction,
    receipt,
    onCreated,
    handleSend
  });
  handlersRef.current = {
    conversationId,
    cardHandoff,
    adjustAction,
    receipt,
    onCreated,
    handleSend
  };
  const getCardHandoff = useCallback(
    (action: AssistantAction, initial?: CardState) =>
      handlersRef.current.cardHandoff(action, initial),
    [conversationId]
  );
  const onAdjustAction = useCallback(
    (entry: ChatEntry, actionIndex: number) => {
      if (handlersRef.current.conversationId !== conversationId) return;
      handlersRef.current.adjustAction(entry, actionIndex);
    },
    [conversationId]
  );
  const onReceipt = useCallback(
    (text: string, item?: OperationReceipt) => {
      if (handlersRef.current.conversationId !== conversationId) return;
      handlersRef.current.receipt(text, item);
    },
    [conversationId]
  );
  const onCreatedStable = useCallback(
    (target: DeploymentTarget) => {
      if (handlersRef.current.conversationId !== conversationId) return;
      handlersRef.current.onCreated(target);
    },
    [conversationId]
  );
  const onSendStable = useCallback(
    (override: { content: string; questionEntry?: ChatEntry }) => {
      if (handlersRef.current.conversationId !== conversationId) return;
      void handlersRef.current.handleSend(override);
    },
    [conversationId]
  );
  const canDeploy = canSeeOrgAdmin && !transferring;
  const entryActive = open && !transferring;
  const models = modelList.status === 'loaded' ? modelList.models : undefined;
  const showWelcome = !entries.length && !!selection;
  const showModelOnboarding =
    !entries.length && models && !pickDefaultAssistantModel(models);
  const [unseen, setUnseen] = useState(false);
  const chatBodyRef = useRef<HTMLDivElement>(null);
  const scrollTop = useRef(0);
  const previousTail = useRef<ChatEntry>();
  const wasVisible = useRef(false);
  const { initialize: initializeChatScroller } = useOverlayScroller({
    defer: false
  });
  useLayoutEffect(() => {
    const viewport = chatBodyRef.current;
    if (visibleOpen && viewport) {
      // Keep the conversation's existing scroll node as the viewport.
      initializeChatScroller({ target: viewport, elements: { viewport } });
    }
  }, [visibleOpen, initializeChatScroller]);

  const scrollToBottom = () => {
    const body = chatBodyRef.current;
    if (body) body.scrollTop = body.scrollHeight;
    followTail.current = true;
    setUnseen(false);
  };
  useLayoutEffect(() => {
    const before = previousTail.current;
    const tail = entries.at(-1);
    previousTail.current = tail;
    if (
      !followTail.current &&
      tail &&
      (tail.id !== before?.id ||
        tail.content !== before.content ||
        tail.timeline !== before.timeline ||
        tail.actions !== before.actions ||
        tail.questions !== before.questions ||
        tail.choices !== before.choices)
    )
      setUnseen(true);

    const body = chatBodyRef.current;
    if (visibleOpen && body) {
      if (followTail.current) scrollToBottom();
      else if (!wasVisible.current) body.scrollTop = scrollTop.current;
    }
    wasVisible.current = visibleOpen;
  }, [entries, error, visibleOpen, sending]);

  return (
    <Flex
      vertical
      ref={(element) => {
        if (element) element.inert = transferring;
      }}
      style={{ height: '100%', minHeight: 0, position: 'relative' }}
    >
      <Flex
        vertical
        gap="middle"
        ref={chatBodyRef}
        className={styles.chatScroller}
        data-overlayscrollbars-initialize
        onScroll={(event) => {
          const body = event.currentTarget;
          if (!visibleOpen || !body.clientHeight) return;
          scrollTop.current = body.scrollTop;
          followTail.current =
            body.scrollHeight - body.scrollTop - body.clientHeight <= 36;
          if (followTail.current) setUnseen(false);
        }}
        style={{
          height: '100%',
          overflowX: 'hidden',
          overflowY: 'auto',
          overflowAnchor: 'none'
        }}
      >
        {showWelcome && (
          <AssistantWelcome
            compact={drawerWidth < 460}
            canSeeOrgAdmin={canSeeOrgAdmin}
            canSeeAdmin={canSeeAdmin}
            onChoose={onChooseExample}
          />
        )}
        {open && modelList.status === 'loading' && (
          <Flex justify="center" style={{ margin: 'auto' }}>
            <Spin />
          </Flex>
        )}
        {modelList.status === 'error' && (
          <Alert
            type="error"
            title={t('settings.loadFailed')}
            showIcon
            action={
              <Button size="small" onClick={onLoadModels}>
                {t('composer.retry')}
              </Button>
            }
          />
        )}
        {showModelOnboarding && (
          <Flex
            vertical
            align="center"
            gap="middle"
            className={styles.onboarding}
          >
            <Flex align="center" justify="center" className={styles.badge}>
              <AssistantIcon size={28} />
            </Flex>
            <Flex vertical gap="small">
              <h2 className={styles.title}>{t('onboarding.title')}</h2>
              <Typography.Text type="secondary">
                {t(
                  canSeeOrgAdmin
                    ? 'onboarding.manage'
                    : 'onboarding.contactAdmin'
                )}
              </Typography.Text>
            </Flex>
            {canSeeOrgAdmin && (
              <Flex justify="center" gap="small" wrap>
                <Button
                  size="middle"
                  type="primary"
                  onClick={() => onManageModels('/models/deployments')}
                >
                  {t('onboarding.deployModel')}
                </Button>
                <Button
                  size="middle"
                  onClick={() => onManageModels('/gateway/providers')}
                >
                  {t('onboarding.addProvider')}
                </Button>
              </Flex>
            )}
          </Flex>
        )}
        {entries.map((entry, index) => {
          const isLast = index === entries.length - 1;
          const hasInteractive = Boolean(
            (entry.questions?.length &&
              !entry.questionSuperseded &&
              !entry.answeredSummary) ||
            (isLast && entry.choices?.length) ||
            entry.actions?.length
          );
          return (
            <ConversationEntry
              key={entry.id}
              entry={entry}
              index={index}
              isLast={isLast}
              theme={theme}
              sending={hasInteractive ? sending : false}
              canDeploy={canDeploy}
              active={entryActive}
              getCardHandoff={getCardHandoff}
              onAdjustAction={onAdjustAction}
              onReceipt={onReceipt}
              onCreated={onCreatedStable}
              onSend={onSendStable}
            />
          );
        })}
        {sending &&
          !entries.some(
            (entry) => entry.inProgress && entry.timeline?.length
          ) && (
            <Flex
              align="center"
              gap="small"
              role="status"
              className={styles.waitingStatus}
            >
              <Spin size="small" />
              <Typography.Text type="secondary" className={styles.waitingText}>
                {t('waiting')}
              </Typography.Text>
            </Flex>
          )}
        {error && (
          <Alert
            type="error"
            title={error}
            showIcon
            action={
              retryTurn && (
                <Button
                  size="small"
                  disabled={!selection || sending}
                  onClick={() => void retryTurn()}
                >
                  {t('composer.retry')}
                </Button>
              )
            }
          />
        )}
      </Flex>
      {unseen && (
        <Button
          size="small"
          shape="round"
          icon={<DownOutlined />}
          onClick={scrollToBottom}
          className={styles.scrollToBottomBtn}
        >
          {t('newContent')}
        </Button>
      )}
    </Flex>
  );
}
