// Render conversation history, scroll behavior and action cards.
// Each card handles its own confirmation flow.

import { userSettingsHelperAtom } from '@/atoms/settings';
import FullMarkdown from '@/components/full-markdown';
import { DownOutlined } from '@ant-design/icons';
import { CopyButton, useOverlayScroller } from '@gpustack/core-ui';
import { useAccess, useIntl } from '@umijs/max';
import { Alert, Button, Card, Flex, Image, Spin, Tag, Typography } from 'antd';
import { useAtomValue } from 'jotai';
import { useLayoutEffect, useRef, useState } from 'react';
import { pickDefaultAssistantModel, type AssistantModel } from './api';
import AssistantIcon from './assistant-icon';
import BenchmarkActionCard from './benchmark-action-card';
import { mentionKey, useAttachmentLabels } from './composer-attachments';
import type { AssistantModelList } from './composer-picker';
import DeployModelCard from './deploy-model-card';
import type { ChatEntry } from './handoff';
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
      <div key={index} style={{ overflowX: 'auto' }}>
        <FullMarkdown content={part.content} theme={theme} />
      </div>
    );
  });
}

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
  const { mentionLabel, referenceLabel, imageLabel, logLabel } =
    useAttachmentLabels();
  const {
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
          overflowY: 'auto',
          overflowAnchor: 'none'
        }}
      >
        {showWelcome && (
          <AssistantWelcome
            compact={drawerWidth < 490}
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
              <Button size="large" onClick={onLoadModels}>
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
                  type="primary"
                  onClick={() => onManageModels('/models/deployments')}
                >
                  {t('onboarding.deployModel')}
                </Button>
                <Button onClick={() => onManageModels('/gateway/providers')}>
                  {t('onboarding.addProvider')}
                </Button>
              </Flex>
            )}
          </Flex>
        )}
        {entries.map((entry, index) => (
          <Flex
            key={entry.id}
            vertical
            gap="small"
            align={entry.role === 'user' ? 'end' : 'stretch'}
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
              <Typography.Text
                style={{
                  whiteSpace: 'pre-wrap',
                  padding: 8,
                  maxWidth: '90%',
                  background: 'var(--ant-color-primary-bg)',
                  borderRadius: 'var(--ant-border-radius-lg)'
                }}
              >
                {entry.content}
              </Typography.Text>
            )}
            {entry.role === 'assistant' && entry.content.trim() && (
              <div style={{ overflowX: 'auto' }}>
                <FullMarkdown content={entry.content} theme={theme} />
                <CopyButton text={entry.content} size="small" type="text" />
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
                  {t(
                    entry.actions?.length
                      ? 'confirmationRequired'
                      : 'emptyReply'
                  )}
                </Typography.Text>
              )}
            {entry.evidence && (
              <details>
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
                <Typography.Text style={{ whiteSpace: 'pre-wrap' }}>
                  {entry.evidence.excerpt}
                </Typography.Text>
              </details>
            )}
            {entry.references?.map((reference) => (
              <details
                key={reference.index}
                style={{ maxWidth: '100%', overflowWrap: 'anywhere' }}
              >
                <summary>
                  {reference.name ||
                    referenceLabel(reference.kind, reference.index)}
                </summary>
                <Typography.Text style={{ whiteSpace: 'pre-wrap' }}>
                  {reference.kind === 'file'
                    ? [reference.filename, reference.note, reference.text]
                        .filter(Boolean)
                        .join('\n')
                    : [
                        t('attachment.linkNotice'),
                        reference.url,
                        reference.note
                      ]
                        .filter(Boolean)
                        .join('\n')}
                </Typography.Text>
              </details>
            ))}
            {!!entry.images?.length && (
              <Flex wrap gap="small">
                {entry.imageAttachments?.map((image) => (
                  <Flex key={image.index} vertical gap="small">
                    <Image
                      src={image.dataUrl}
                      width={100}
                      alt={image.name || imageLabel(image.index)}
                    />
                    <Typography.Text type="secondary">
                      {image.name || imageLabel(image.index)}
                    </Typography.Text>
                    {image.note && (
                      <Typography.Text type="secondary">
                        {image.note}
                      </Typography.Text>
                    )}
                  </Flex>
                ))}
              </Flex>
            )}
            {entry.notice && (
              <Alert
                type="warning"
                title={t(`notice.${entry.notice}`)}
                showIcon
              />
            )}
            {!!entry.questions?.length && (
              <QuestionCard
                questions={entry.questions}
                locked={!!entry.questionSuperseded}
                submitting={sending}
                answeredSummary={entry.answeredSummary}
                onSubmit={(content) =>
                  void handleSend({ content, questionEntry: entry })
                }
              />
            )}
            {entry.role === 'assistant' &&
              index === entries.length - 1 &&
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
                        style={{
                          height: 'auto',
                          whiteSpace: 'normal',
                          textAlign: 'start'
                        }}
                        onClick={() =>
                          void handleSend({ content: option.prompt })
                        }
                      >
                        <Flex vertical align="start">
                          <span>{option.label}</span>
                          {option.description && (
                            <Typography.Text type="secondary">
                              {option.description}
                            </Typography.Text>
                          )}
                        </Flex>
                      </Button>
                    ))}
                  </Flex>
                </Card>
              ))}
            {!!entry.sources?.length && (
              <Flex vertical gap="small">
                <Typography.Text strong>{t('sources')}</Typography.Text>
                {entry.sources.map((source, index) => (
                  <Typography.Text key={index} type="secondary">
                    {source.name} · {source.summary}
                  </Typography.Text>
                ))}
              </Flex>
            )}
            {entry.actions?.map((action, index) => {
              const card = {
                handoff: cardHandoff(action, entry.cards?.[index]),
                superseded: entry.supersededActions?.includes(index),
                onAdjust: sending
                  ? undefined
                  : () => adjustAction(entry, index),
                canDeploy: canSeeOrgAdmin && !transferring,
                onReceipt: receipt
              };
              if (action.type === 'deploy_model') {
                return (
                  <DeployModelCard
                    key={index}
                    {...card}
                    action={action}
                    entryMessage={entry.content}
                    active={open && !transferring}
                    onCreated={onCreated}
                  />
                );
              }
              if (action.type === 'create_benchmark') {
                return (
                  <BenchmarkActionCard key={index} {...card} action={action} />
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
                  key={index}
                  {...card}
                  action={action}
                  active={open && !transferring}
                />
              );
            })}
          </Flex>
        ))}
        {sending &&
          !entries.some(
            (entry) => entry.inProgress && entry.timeline?.length
          ) && (
            <Flex align="center" gap="small" role="status">
              <Spin size="small" />
              <Typography.Text type="secondary">{t('waiting')}</Typography.Text>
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
                  size="large"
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
          size="large"
          icon={<DownOutlined />}
          onClick={scrollToBottom}
          style={{
            position: 'absolute',
            insetBlockEnd: 'var(--ant-padding-xs)',
            alignSelf: 'center'
          }}
        >
          {t('newContent')}
        </Button>
      )}
    </Flex>
  );
}
