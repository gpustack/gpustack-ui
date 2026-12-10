// Handle composer controls, keyboard input and slash suggestions.
// Keep draft and attachment state in useComposerDraft.

import UploadImg from '@/pages/playground/components/upload-img';
import {
  PaperClipOutlined,
  SendOutlined,
  StopOutlined
} from '@ant-design/icons';
import { OverlayScroller } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import {
  Alert,
  Button,
  Dropdown,
  Flex,
  Image,
  Input,
  Popover,
  Tag,
  Tooltip,
  Typography
} from 'antd';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEventHandler,
  type ComponentRef,
  type KeyboardEvent,
  type ReactNode,
  type RefObject
} from 'react';
import {
  getAssistantMentions,
  type AssistantMention,
  type AssistantMentions
} from './api';
import AttachmentChip, { AttachmentEditor } from './attachment-chip';
import {
  attachmentCommands,
  MAX_MENTIONS,
  mentionKey,
  textFileAccept,
  useAttachmentLabels,
  type AttachmentCommand,
  type useComposerDraft
} from './composer-attachments';

function slashToken(value: string, caret: number) {
  const match = /(?:^|\s)\/([^\s/]*)$/.exec(value.slice(0, caret));
  if (!match) return;
  return { start: caret - match[1].length - 1, end: caret, query: match[1] };
}

type MenuOption = {
  key: string;
  label: string;
  description?: string;
  badge?: string;
  action: () => void;
};

type MentionResult = {
  query: string;
  data?: AssistantMentions;
  loading?: boolean;
};

function ComposerInput({
  value,
  drawerWidth,
  inputRef,
  sending,
  mentions,
  onChange,
  onPaste,
  onCommand,
  onSelectMention,
  onSend
}: {
  value: string;
  drawerWidth: number;
  inputRef: RefObject<ComponentRef<typeof Input.TextArea>>;
  sending: boolean;
  mentions: AssistantMention[];
  onChange: (value: string) => void;
  onPaste: ClipboardEventHandler<HTMLTextAreaElement>;
  onCommand: (command: AttachmentCommand) => void;
  onSelectMention: (mention: AssistantMention) => void;
  onSend: () => void;
}) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id: 'assistant.' + id });
  const optionsId = useId();
  const [focused, setFocused] = useState(false);
  const [caret, setCaret] = useState(value.length);
  const [dismissed, setDismissed] = useState<{
    value: string;
    caret: number;
  }>();
  const [active, setActive] = useState(0);
  const [result, setResult] = useState<MentionResult>();
  const requestRef = useRef<{
    query: string;
    controller: AbortController;
    timer?: ReturnType<typeof setTimeout>;
  }>();
  const cache = useRef(
    new Map<string, { data: AssistantMentions; expires: number }>()
  );
  const pendingCaret = useRef<number>();
  const token = slashToken(value, caret);
  const query = token?.query.toLowerCase() ?? '';
  const open =
    focused &&
    !!token &&
    (dismissed?.value !== value || dismissed.caret !== caret);
  const data = result?.query === query ? result.data : undefined;
  const loading = result?.query === query && result.loading;

  function cancelRequest() {
    const request = requestRef.current;
    if (!request) return;
    clearTimeout(request.timer);
    request.controller.abort();
    requestRef.current = undefined;
  }

  useEffect(() => {
    if (!open) cancelRequest();
  }, [open]);
  useEffect(() => cancelRequest, []);

  function loadMentions(nextQuery: string) {
    if (requestRef.current?.query === nextQuery) return;
    cancelRequest();
    const cached = cache.current.get(nextQuery);
    if (cached && cached.expires > Date.now()) {
      setResult({ query: nextQuery, data: cached.data });
      return;
    }
    if (mentions.length >= MAX_MENTIONS || nextQuery.length > 80) {
      setResult({ query: nextQuery });
      return;
    }
    setResult({ query: nextQuery, loading: true });
    const controller = new AbortController();
    const request: NonNullable<typeof requestRef.current> = {
      query: nextQuery,
      controller
    };
    requestRef.current = request;
    const fetchMentions = async () => {
      try {
        const data = await getAssistantMentions(nextQuery, controller.signal);
        if (controller.signal.aborted) return;
        if (cache.current.size >= 12) {
          const oldest = cache.current.keys().next().value;
          if (oldest !== undefined) cache.current.delete(oldest);
        }
        cache.current.set(nextQuery, { data, expires: Date.now() + 30_000 });
        setResult({ query: nextQuery, data });
      } catch {
        if (!controller.signal.aborted) setResult({ query: nextQuery });
      } finally {
        if (requestRef.current === request) requestRef.current = undefined;
      }
    };
    if (nextQuery) request.timer = setTimeout(fetchMentions, 150);
    else void fetchMentions();
  }

  function updateCaret(nextValue: string, selectionStart: number | null) {
    const nextCaret = selectionStart ?? nextValue.length;
    setCaret(nextCaret);
    const nextToken = slashToken(nextValue, nextCaret);
    if (!nextToken) cancelRequest();
    else if (dismissed?.value !== nextValue || dismissed.caret !== nextCaret)
      loadMentions(nextToken.query.toLowerCase());
  }

  useLayoutEffect(() => {
    if (pendingCaret.current === undefined) return;
    const area = inputRef.current?.resizableTextArea?.textArea;
    area?.setSelectionRange(pendingCaret.current, pendingCaret.current);
    pendingCaret.current = undefined;
  }, [inputRef, value]);

  const entity = (
    kind: AssistantMention['kind'],
    { id, name }: Pick<AssistantMention, 'id' | 'name'>,
    description?: string,
    badge?: string
  ): MenuOption[] => {
    const mention = { kind, id, name };
    const key = mentionKey(mention);
    if (
      mentions.length >= MAX_MENTIONS ||
      mentions.some((selected) => mentionKey(selected) === key)
    )
      return [];
    return [
      {
        key,
        label: name,
        description,
        badge,
        action: () => onSelectMention(mention)
      }
    ];
  };

  const hasPrefix = attachmentCommands.some((command) =>
    command.startsWith(query)
  );
  const localizedQuery = token?.query.toLocaleLowerCase(intl.locale) ?? '';
  const groups = [
    {
      title: t('mention.deployments'),
      options: (data?.deployments ?? []).flatMap((row) =>
        entity(
          'deployment',
          row,
          [
            row.state,
            row.ready_replicas != null && row.replicas != null
              ? row.ready_replicas + '/' + row.replicas
              : undefined
          ]
            .filter(Boolean)
            .join(' · ')
        )
      )
    },
    {
      title: t('mention.workers'),
      options: (data?.workers ?? []).flatMap((row) =>
        entity('worker', row, row.gpu_summary ?? row.state ?? undefined)
      )
    },
    {
      title: t('mention.catalog'),
      options: (data?.catalog ?? []).flatMap((row) =>
        entity(
          'catalog',
          row,
          [
            row.size != null ? row.size + (row.size_unit ?? 'B') : undefined,
            ...row.capabilities.slice(0, 3)
          ]
            .filter(Boolean)
            .join(' · '),
          row.fits_cluster === true ? t('mention.fits') : undefined
        )
      )
    },
    {
      title: t('command.attachments'),
      options: attachmentCommands.flatMap((command): MenuOption[] => {
        const label = t('command.' + command);
        const description = t('command.' + command + 'Hint');
        const keywords = t('command.' + command + 'Keywords');
        const searchable = [command, label, description, keywords].join(' ');
        // Technical terms like GIF and Turkish words like BAĞLANTI fold I differently.
        const matches = hasPrefix
          ? command.startsWith(query)
          : searchable.toLowerCase().includes(query) ||
            searchable.toLocaleLowerCase(intl.locale).includes(localizedQuery);
        return matches
          ? [
              {
                key: command,
                label,
                description,
                action: () => onCommand(command)
              }
            ]
          : [];
      })
    }
  ];
  const options = groups.flatMap((group) => group.options);
  const activeIndex = active < options.length ? active : 0;

  function choose(option: MenuOption) {
    if (!token) return;
    const nextValue = value.slice(0, token.start) + value.slice(token.end);
    pendingCaret.current = token.start;
    setCaret(token.start);
    setDismissed({ value: nextValue, caret: token.start });
    setActive(0);
    cancelRequest();
    onChange(nextValue);
    option.action();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (open && event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setDismissed({ value, caret });
      cancelRequest();
      return;
    }
    if (
      open &&
      options.length &&
      (event.key === 'ArrowDown' || event.key === 'ArrowUp')
    ) {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      const next = (activeIndex + options.length + direction) % options.length;
      setActive(next);
      document
        .getElementById(optionsId + '-' + options[next].key)
        ?.scrollIntoView?.({ block: 'nearest' });
      return;
    }
    if (event.key !== 'Enter' || event.shiftKey) return;
    if (open && options[activeIndex]) {
      event.preventDefault();
      choose(options[activeIndex]);
    } else if (open && loading) {
      event.preventDefault();
    } else if (!sending) {
      event.preventDefault();
      onSend();
    }
  }

  return (
    <Popover
      placement="topLeft"
      trigger={[]}
      open={open}
      arrow={false}
      destroyOnHidden
      content={
        <div onMouseDown={(event) => event.preventDefault()}>
          <OverlayScroller
            maxHeight="min(340px, 42vh)"
            style={{
              padding: 0,
              width:
                'min(380px, calc(' +
                drawerWidth +
                'px - 4 * var(--ant-padding)))'
            }}
          >
            <Flex
              id={optionsId}
              role="listbox"
              aria-label={t('command.menu')}
              vertical
              gap="small"
            >
              {loading && (
                <Typography.Text type="secondary">
                  {t('mention.loading')}
                </Typography.Text>
              )}
              {mentions.length >= MAX_MENTIONS && (
                <Typography.Text type="secondary">
                  {t('mention.limit')}
                </Typography.Text>
              )}
              {!loading &&
                !options.length &&
                mentions.length < MAX_MENTIONS && (
                  <Typography.Text type="secondary">
                    {t('command.noMatches')}
                  </Typography.Text>
                )}
              {groups.map(
                ({ title, options: group }) =>
                  !!group.length && (
                    <Flex key={title} role="group" aria-label={title} vertical>
                      <Typography.Text type="secondary">
                        {title}
                      </Typography.Text>
                      {group.map((option) => {
                        const index = options.indexOf(option);
                        return (
                          <Button
                            key={option.key}
                            id={optionsId + '-' + option.key}
                            color={
                              index === activeIndex ? 'primary' : 'default'
                            }
                            variant={index === activeIndex ? 'filled' : 'text'}
                            role="option"
                            aria-selected={index === activeIndex}
                            tabIndex={-1}
                            onMouseEnter={() => setActive(index)}
                            onClick={() => choose(option)}
                            style={{
                              height: 'auto',
                              minHeight: 'var(--ant-control-height)',
                              whiteSpace: 'normal',
                              textAlign: 'start',
                              justifyContent: 'start'
                            }}
                          >
                            <Flex vertical gap={2} align="start">
                              <span>
                                {option.label}{' '}
                                {option.badge && (
                                  <Tag color="success">{option.badge}</Tag>
                                )}
                              </span>
                              {option.description && (
                                <Typography.Text type="secondary">
                                  {option.description}
                                </Typography.Text>
                              )}
                            </Flex>
                          </Button>
                        );
                      })}
                    </Flex>
                  )
              )}
            </Flex>
          </OverlayScroller>
        </div>
      }
    >
      <Input.TextArea
        ref={inputRef}
        autoSize={{ minRows: 2, maxRows: 6 }}
        aria-label={t('prompt')}
        aria-autocomplete="list"
        aria-controls={open ? optionsId : undefined}
        aria-activedescendant={
          open && options[activeIndex]
            ? optionsId + '-' + options[activeIndex].key
            : undefined
        }
        placeholder={t('command.placeholder')}
        value={value}
        onChange={(event) => {
          setDismissed(undefined);
          setActive(0);
          updateCaret(event.target.value, event.target.selectionStart);
          onChange(event.target.value);
        }}
        onFocus={(event) => {
          setFocused(true);
          updateCaret(
            event.currentTarget.value,
            event.currentTarget.selectionStart
          );
        }}
        onBlur={() => {
          setFocused(false);
          setDismissed(undefined);
          cancelRequest();
        }}
        onSelect={(event) =>
          updateCaret(
            event.currentTarget.value,
            event.currentTarget.selectionStart
          )
        }
        onPaste={onPaste}
        onKeyDown={handleKeyDown}
      />
    </Popover>
  );
}

const imageAccept = 'image/png,image/jpeg,image/webp,image/gif';

export default function Composer({
  draft,
  drawerWidth,
  sending,
  transferring,
  logIndex,
  showWelcome,
  modelRequired,
  hasSelection,
  picker,
  onSend,
  onStop
}: {
  draft: ReturnType<typeof useComposerDraft>['editor'];
  drawerWidth: number;
  sending: boolean;
  transferring: boolean;
  logIndex: number;
  showWelcome: boolean;
  modelRequired?: 'settings.unavailable' | 'composer.required';
  hasSelection: boolean;
  picker: ReactNode;
  onSend: () => void;
  onStop: () => void;
}) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id: 'assistant.' + id });
  const { mentionLabel, imageLabel, logLabel, referenceLabel } =
    useAttachmentLabels();
  const {
    snapshot: { input, mentions, references, images },
    inputRef,
    welcomeReplacement,
    fillWelcomeExample,
    context,
    contextKey,
    contextLabel,
    hasContext,
    showContextLabel,
    clearExcerpt,
    logMetadata,
    selectMention,
    removeMention,
    readingFiles,
    addFiles,
    addImages,
    fileInput,
    imageUpload,
    handleCommand
  } = draft;
  const compactComposer = drawerWidth < 440;
  const composerActionLabel = t(sending ? 'stop' : 'send');
  const pendingWelcomeExample = showWelcome ? welcomeReplacement : undefined;

  return (
    <Flex
      vertical
      gap="small"
      ref={(element) => {
        if (element) element.inert = transferring;
      }}
    >
      {(showContextLabel ||
        !!images.length ||
        !!references.length ||
        !!mentions.length ||
        (hasContext && !!context.excerpt)) && (
        <Flex wrap gap="small">
          {mentions.map((mention) => (
            <Tag
              key={mentionKey(mention)}
              color="processing"
              closable
              onClose={() => removeMention(mention)}
            >
              {mentionLabel(mention)}
            </Tag>
          ))}
          {showContextLabel && (
            <Tag closable onClose={draft.removeContext}>
              {contextLabel}
              {context.tab && ' · ' + context.tab}
              {context.selected &&
                context.selected !== context.name &&
                ' · ' + context.selected}
            </Tag>
          )}
          {context.excerpt && hasContext && (
            <AttachmentChip
              key={contextKey}
              fallback={logLabel(logIndex)}
              metadata={logMetadata}
              details={[context.selected, context.captured_at, context.restart]
                .filter(Boolean)
                .join(' · ')}
              onChange={draft.editLog}
              onRemove={clearExcerpt}
            >
              <Typography.Text style={{ whiteSpace: 'pre-wrap' }}>
                {context.excerpt}
              </Typography.Text>
            </AttachmentChip>
          )}
          {references.map((reference) => (
            <AttachmentChip
              key={reference.index}
              fallback={referenceLabel(reference.kind, reference.index)}
              metadata={reference}
              details={
                reference.kind === 'file' ? reference.filename : reference.url
              }
              onChange={(value) => draft.editReference(reference, value)}
              onRemove={() => draft.removeReference(reference)}
            >
              {reference.kind === 'file' && (
                <OverlayScroller maxHeight={180} style={{ padding: 0 }}>
                  <Typography.Text
                    style={{
                      whiteSpace: 'pre-wrap',
                      overflowWrap: 'anywhere'
                    }}
                  >
                    {reference.text}
                  </Typography.Text>
                </OverlayScroller>
              )}
            </AttachmentChip>
          ))}
          {images.map((image) => (
            <AttachmentChip
              key={image.index}
              fallback={imageLabel(image.index)}
              metadata={image}
              onChange={(metadata) => draft.editImage(image, metadata)}
              onRemove={() => draft.removeImage(image)}
            >
              <Image
                src={image.dataUrl}
                width={100}
                alt={image.name || imageLabel(image.index)}
              />
            </AttachmentChip>
          ))}
        </Flex>
      )}
      {pendingWelcomeExample && (
        <Alert
          type="info"
          title={t('welcome.draftExists')}
          showIcon
          description={
            <Flex gap="small" wrap>
              <Button
                size="small"
                onClick={() => {
                  draft.cancelReplacement();
                  inputRef.current?.focus({ preventScroll: true });
                }}
              >
                {t('welcome.keepDraft')}
              </Button>
              <Button
                type="primary"
                size="small"
                onClick={() => fillWelcomeExample(pendingWelcomeExample)}
              >
                {t('welcome.replaceDraft')}
              </Button>
            </Flex>
          }
        />
      )}
      <ComposerInput
        inputRef={inputRef}
        value={input}
        drawerWidth={drawerWidth}
        sending={sending}
        mentions={mentions}
        onChange={draft.changeInput}
        onPaste={draft.pasteImages}
        onCommand={handleCommand}
        onSelectMention={selectMention}
        onSend={onSend}
      />
      {readingFiles && (
        <Typography.Text type="secondary" role="status">
          {t('attachment.reading')}
        </Typography.Text>
      )}
      {modelRequired && (
        <Typography.Text id="assistant-model-required" type="secondary">
          {t(modelRequired)}
        </Typography.Text>
      )}
      <Flex align="center" justify="end" gap="small" wrap>
        <span style={{ marginInlineEnd: 'auto', flexShrink: 0 }}>
          <Dropdown
            trigger={['click']}
            menu={{
              items: attachmentCommands.map((command) => ({
                key: command,
                label: t('command.' + command)
              })),
              onClick: ({ key }) => {
                const command = attachmentCommands.find((item) => item === key);
                if (command) handleCommand(command);
              }
            }}
          >
            <Button
              type="text"
              icon={<PaperClipOutlined />}
              aria-label={t('command.attachments')}
              title={t('command.attachments')}
            />
          </Dropdown>
        </span>
        <div ref={imageUpload} hidden>
          <UploadImg
            accept={imageAccept}
            title={t('images.upload')}
            handleUpdateImgList={addImages}
          />
        </div>
        <input
          ref={fileInput}
          type="file"
          aria-label={t('command.file')}
          accept={textFileAccept}
          multiple
          hidden
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            event.currentTarget.value = '';
            void addFiles(files);
          }}
        />
        <Flex
          justify="end"
          style={{
            flex: '1 1 var(--ant-control-height-lg)',
            minWidth: 'var(--ant-control-height-lg)',
            maxWidth: 220
          }}
        >
          {picker}
        </Flex>
        <Tooltip title={compactComposer ? composerActionLabel : undefined}>
          <Button
            type={sending ? 'default' : 'primary'}
            aria-label={composerActionLabel}
            icon={sending ? <StopOutlined /> : <SendOutlined />}
            aria-describedby={
              !sending && modelRequired ? 'assistant-model-required' : undefined
            }
            disabled={
              !sending &&
              (readingFiles ||
                !hasSelection ||
                !!pendingWelcomeExample ||
                (!input.trim() &&
                  !mentions.length &&
                  !images.length &&
                  !references.length &&
                  (!context.excerpt || !hasContext)))
            }
            onClick={sending ? onStop : onSend}
            style={{ flexShrink: 0 }}
          >
            {!compactComposer && composerActionLabel}
          </Button>
        </Tooltip>
      </Flex>
      {draft.linkIndex !== undefined && (
        <AttachmentEditor
          adding
          fallback={referenceLabel('link', draft.linkIndex)}
          initialValue={{ url: '' }}
          onClose={draft.closeLink}
          onSave={draft.addLink}
        />
      )}
    </Flex>
  );
}
