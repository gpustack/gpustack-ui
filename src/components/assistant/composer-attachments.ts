// Manage the unsent draft, mentions, attachments and their limits.
// Build chat history and submit the turn in useConversation.

import { useIntl } from '@umijs/max';
import type { Input } from 'antd';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type ComponentRef
} from 'react';
import {
  MAX_IMAGES,
  MAX_IMAGE_URL_LENGTH,
  MAX_MESSAGE_LENGTH,
  type AssistantMention
} from './api';
import type { AttachmentMetadata } from './attachment-chip';
import { useAssistantPageContext, type PageContext } from './page-context';

export type DraftReference = AttachmentMetadata & {
  index: number;
} & (
    | { kind: 'file'; filename: string; text: string }
    | { kind: 'link'; url: string }
  );

export type ImageAttachment = AttachmentMetadata & {
  index: number;
  dataUrl: string;
};

export type ComposerDraft = {
  input: string;
  mentions: AssistantMention[];
  references: DraftReference[];
  images: ImageAttachment[];
};

const textExtensions = [
  'txt',
  'md',
  'log',
  'json',
  'jsonl',
  'yaml',
  'yml',
  'csv',
  'tsv'
];
export const textFileAccept = textExtensions
  .map((extension) => '.' + extension)
  .join(',');
export const MAX_DRAFT_REFERENCES = 4;

export async function readTextFile(file: File) {
  const extension = file.name.split('.').at(-1)?.toLowerCase();
  if (
    !extension ||
    !file.name.includes('.') ||
    !textExtensions.includes(extension) ||
    !file.size ||
    file.size > MAX_MESSAGE_LENGTH * 4
  ) {
    throw new Error('Unsupported text attachment');
  }
  const text = new TextDecoder('utf-8', { fatal: true }).decode(
    await file.arrayBuffer()
  );
  if (
    !text.trim() ||
    Array.from(text).some((character) => {
      const code = character.charCodeAt(0);
      return (
        (code < 32 && code !== 9 && code !== 10 && code !== 13) || code === 127
      );
    })
  ) {
    throw new Error('Invalid text attachment');
  }
  return { kind: 'file' as const, filename: file.name, text };
}

export function referenceUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'http:' || url.protocol === 'https:'
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}

export function exceedsMessageLimit(content: string) {
  return (
    content.length > MAX_MESSAGE_LENGTH &&
    Array.from(content).length > MAX_MESSAGE_LENGTH
  );
}

export function serializeReference(
  reference: DraftReference,
  label: string,
  linkNotice: string
) {
  const { name, note } = reference;
  if (reference.kind === 'link') {
    return [label, name, linkNotice, reference.url, note]
      .filter(Boolean)
      .join('\n');
  }
  return [label, name, reference.filename, note, reference.text]
    .filter(Boolean)
    .join('\n');
}

const imageType = /^data:image\/(png|jpeg|webp|gif);base64,/;

export const attachmentCommands = ['image', 'file', 'link'] as const;
export type AttachmentCommand = (typeof attachmentCommands)[number];
export const MAX_MENTIONS = 3;

export const mentionKey = ({
  kind,
  id
}: Pick<AssistantMention, 'kind' | 'id'>) => kind + '-' + id;

export function useAttachmentLabels() {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id: 'assistant.' + id });
  const referenceLabel = (kind: DraftReference['kind'], index: number) =>
    intl.formatMessage({ id: 'assistant.attachment.' + kind }, { index });

  const referenceText = (reference: DraftReference) =>
    serializeReference(
      reference,
      referenceLabel(reference.kind, reference.index),
      t('attachment.linkNotice')
    );
  const mentionLabel = (mention: AssistantMention) =>
    t('mention.kind.' + mention.kind) + ' · ' + mention.name;
  const imageLabel = (index: number) =>
    intl.formatMessage({ id: 'assistant.attachment.image' }, { index });
  const logLabel = (index: number) =>
    intl.formatMessage({ id: 'assistant.attachment.log' }, { index });

  return { referenceLabel, referenceText, mentionLabel, imageLabel, logLabel };
}

export function useComposerDraft(
  standalone: boolean,
  setError: (error: string) => void
) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id: 'assistant.' + id });
  const { referenceText } = useAttachmentLabels();
  const page = useAssistantPageContext();
  const { openRequest } = page;
  const [handoffContext, setHandoffContext] = useState<PageContext>();
  const context: PageContext = standalone
    ? (handoffContext ?? { path: '/assistant' })
    : page.context;
  const clearExcerpt = () => {
    if (!standalone) {
      page.clearExcerpt();
    } else if (handoffContext?.excerpt) {
      const {
        excerpt: _excerpt,
        captured_at: _captured,
        ...resource
      } = handoffContext;
      setHandoffContext((current) =>
        current === handoffContext ? resource : current
      );
    }
  };
  const contextKey = JSON.stringify(context);
  const resourceId = context.resource_id ?? (standalone && context.model_id);
  const contextLabel =
    context.name ||
    (resourceId && `#${resourceId}`) ||
    (standalone && context.resource && (context.title || context.path));
  const [excludedContext, setExcludedContext] = useState('');
  const [input, setInput] = useState('');
  const welcomeExample = useRef<string>();
  const focusWelcomeExample = useRef(false);
  const [welcomeReplacement, setWelcomeReplacement] = useState<string>();
  const draftRevision = useRef(0);
  const [mentions, setMentions] = useState<AssistantMention[]>([]);
  const [images, setImages] = useState<ImageAttachment[]>([]);
  const imagesRef = useRef(images);
  const storeImages = (next: ImageAttachment[]) => {
    imagesRef.current = next;
    setImages(next);
  };
  const nextImage = useRef(1);
  const [references, setReferences] = useState<DraftReference[]>([]);
  const referencesRef = useRef<DraftReference[]>([]);
  const nextReference = useRef(1);
  const attachmentEpoch = useRef(0);
  const pendingFileReads = useRef(0);
  const [readingFiles, setReadingFiles] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const imageUpload = useRef<HTMLDivElement>(null);
  const [addingLink, setAddingLink] = useState(false);
  const [logMeta, setLogMeta] = useState<{
    key: string;
    value: AttachmentMetadata;
  }>();
  const logMetadata = logMeta?.key === contextKey ? logMeta.value : undefined;
  const inputRef = useRef<ComponentRef<typeof Input.TextArea>>(null);
  useLayoutEffect(() => {
    if (!focusWelcomeExample.current) return;
    focusWelcomeExample.current = false;
    inputRef.current?.focus({ cursor: 'end', preventScroll: true });
  }, [input]);

  useEffect(
    () => () => {
      attachmentEpoch.current += 1;
    },
    []
  );

  const attachLogs = () => {
    if (standalone) {
      // The log viewer owns the excerpt and clears it when the modal closes.
      setHandoffContext(page.context);
      page.clearExcerpt();
    }
    setExcludedContext('');
    welcomeExample.current = undefined;
    setWelcomeReplacement(undefined);
    draftRevision.current += 1;
    setInput((draft) =>
      draft.trim()
        ? draft
        : intl.formatMessage({ id: 'assistant.analyzeLogsPrompt' })
    );
  };

  const removeContext = () => {
    if (standalone) {
      setHandoffContext(undefined);
    } else {
      const { excerpt, captured_at, ...resource } = context;
      setExcludedContext(JSON.stringify(resource));
      if (excerpt) clearExcerpt();
    }
  };

  const restore = ({ input, mentions, images, references }: ComposerDraft) => {
    setInput(input);
    setMentions(mentions);
    storeImages(images);
    nextImage.current = 1 + Math.max(0, ...images.map(({ index }) => index));
    storeReferences(references);
    nextReference.current =
      1 + Math.max(0, ...references.map(({ index }) => index));
  };

  const restoreHandoff = (
    draft: ComposerDraft,
    context?: PageContext,
    logMetadata?: AttachmentMetadata
  ) => {
    restore(draft);
    setHandoffContext(context);
    if (context && logMetadata)
      setLogMeta({ key: JSON.stringify(context), value: logMetadata });
  };

  const clear = () => {
    welcomeExample.current = undefined;
    restore({ input: '', mentions: [], images: [], references: [] });
  };

  const reset = () => {
    clear();
    setWelcomeReplacement(undefined);
    attachmentEpoch.current += 1;
    pendingFileReads.current = 0;
    setReadingFiles(false);
    setAddingLink(false);
    setLogMeta(undefined);
    setHandoffContext(undefined);
    page.clearExcerpt();
  };

  const changeInput = (value: string) => {
    welcomeExample.current = undefined;
    setWelcomeReplacement(undefined);
    draftRevision.current += 1;
    setInput(value);
  };
  const appendPrompt = (prompt: string) => {
    draftRevision.current += 1;
    setInput((draft) => [draft.trimEnd(), prompt].filter(Boolean).join('\n'));

    inputRef.current?.focus();
  };

  const addImages = (newImages: { dataUrl: string }[]) => {
    if (
      imagesRef.current.length + newImages.length > MAX_IMAGES ||
      newImages.some(
        ({ dataUrl }) =>
          !imageType.test(dataUrl) || dataUrl.length > MAX_IMAGE_URL_LENGTH
      )
    ) {
      setError(t('images.invalid'));
      return;
    }
    const additions = newImages.map(({ dataUrl }) => ({
      index: nextImage.current++,
      dataUrl
    }));
    draftRevision.current += 1;
    storeImages([...imagesRef.current, ...additions]);
    setError('');
  };

  const pasteImages = async (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(event.clipboardData.files).filter((file) =>
      file.type.startsWith('image/')
    );
    if (!files.length) return;
    event.preventDefault();
    if (
      imagesRef.current.length + files.length > MAX_IMAGES ||
      files.some(
        (file) =>
          Math.ceil(file.size / 3) * 4 + `data:${file.type};base64,`.length >
          MAX_IMAGE_URL_LENGTH
      )
    ) {
      setError(t('images.invalid'));
      return;
    }
    const epoch = attachmentEpoch.current;
    pendingFileReads.current += 1;
    setReadingFiles(true);
    try {
      const selected = await Promise.all(
        files.map(
          (file) =>
            new Promise<{ dataUrl: string }>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve({ dataUrl: String(reader.result) });
              reader.onerror = reject;
              reader.readAsDataURL(file);
            })
        )
      );
      if (epoch === attachmentEpoch.current) addImages(selected);
    } catch {
      if (epoch === attachmentEpoch.current) setError(t('images.invalid'));
    } finally {
      if (epoch === attachmentEpoch.current) {
        pendingFileReads.current -= 1;
        setReadingFiles(pendingFileReads.current > 0);
      }
    }
  };

  const storeReferences = (next: DraftReference[]) => {
    referencesRef.current = next;
    setReferences(next);
  };

  const updateReferences = (next: DraftReference[]) => {
    if (next.length > MAX_DRAFT_REFERENCES) return t('attachment.tooMany');
    if (exceedsMessageLimit(next.map(referenceText).join('\n\n')))
      return t('attachment.messageTooLong');
    draftRevision.current += 1;
    storeReferences(next);
    setError('');
    return undefined;
  };

  const editReference = (
    reference: DraftReference,
    { name, note, url }: AttachmentMetadata & { url?: string }
  ) =>
    updateReferences(
      referencesRef.current.map((item) =>
        item !== reference
          ? item
          : item.kind === 'link'
            ? { ...item, name, note, url: url ?? item.url }
            : { ...item, name, note }
      )
    );
  const removeReference = (reference: DraftReference) =>
    updateReferences(
      referencesRef.current.filter((item) => item !== reference)
    );

  const addLink = ({
    url,
    name,
    note
  }: AttachmentMetadata & { url?: string }) => {
    if (!url) return t('attachment.linkNotice');
    const error = updateReferences([
      ...referencesRef.current,
      { kind: 'link', index: nextReference.current, url, name, note }
    ]);
    if (!error) nextReference.current += 1;
    return error;
  };

  const addFiles = async (files: File[]) => {
    if (!files.length) return;
    if (files.length + referencesRef.current.length > MAX_DRAFT_REFERENCES) {
      setError(t('attachment.tooMany'));
      return;
    }
    const epoch = attachmentEpoch.current;
    pendingFileReads.current += 1;
    setReadingFiles(true);
    try {
      const selected = await Promise.all(files.map(readTextFile));
      if (epoch !== attachmentEpoch.current) return;
      const additions = selected.map((file, index) => ({
        ...file,
        index: nextReference.current + index
      }));
      const error = updateReferences([...referencesRef.current, ...additions]);
      if (error) setError(error);
      else nextReference.current += additions.length;
    } catch {
      if (epoch === attachmentEpoch.current)
        setError(t('attachment.invalidFile'));
    } finally {
      if (epoch === attachmentEpoch.current) {
        pendingFileReads.current -= 1;
        setReadingFiles(pendingFileReads.current > 0);
      }
    }
  };

  const handleCommand = (command: AttachmentCommand) => {
    if (command === 'image') {
      imageUpload.current
        ?.querySelector<HTMLInputElement>('input[type="file"]')
        ?.click();
    } else if (command === 'file') {
      fileInput.current?.click();
    } else if (referencesRef.current.length >= MAX_DRAFT_REFERENCES) {
      setError(t('attachment.tooMany'));
    } else {
      setAddingLink(true);
    }
  };

  const selectMention = (mention: AssistantMention) => {
    draftRevision.current += 1;
    setMentions((current) =>
      current.length >= MAX_MENTIONS ||
      current.some((selected) => mentionKey(selected) === mentionKey(mention))
        ? current
        : [...current, mention]
    );
  };
  const removeMention = (mention: AssistantMention) => {
    draftRevision.current += 1;
    setMentions((current) =>
      current.filter((selected) => mentionKey(selected) !== mentionKey(mention))
    );
  };
  const hasContext = excludedContext !== contextKey;
  const contextWorkerId =
    context.resource === 'worker' ? context.resource_id : undefined;
  const contextModelId =
    context.resource === 'model'
      ? (context.resource_id ?? context.model_id)
      : context.model_id;
  const matchesPage = (mention: AssistantMention) =>
    hasContext &&
    ((mention.kind === 'deployment' && mention.id === contextModelId) ||
      (mention.kind === 'worker' && mention.id === contextWorkerId));
  const showContextLabel =
    hasContext &&
    contextLabel &&
    (!mentions.some(matchesPage) || context.excerpt);

  const mentionPrompt = () => {
    const names = (kind: AssistantMention['kind']) =>
      intl.formatList(
        mentions.filter((item) => item.kind === kind).map((item) => item.name)
      );
    const catalog = names('catalog');
    const deployments = names('deployment');
    const workers = names('worker');
    const prompts = [];
    const format = (id: string, values: Record<string, string>) =>
      intl.formatMessage({ id: 'assistant.mention.prompt.' + id }, values);
    if (catalog) {
      prompts.push(
        format(workers ? 'deployOn' : 'deploy', { models: catalog, workers })
      );
    }
    if (deployments) prompts.push(format('inspect', { names: deployments }));
    if (workers && !catalog)
      prompts.push(format('inspect', { names: workers }));
    return prompts.join('\n');
  };
  const fillWelcomeExample = (prompt: string) => {
    setWelcomeReplacement(undefined);
    if (input === prompt) {
      inputRef.current?.focus({ cursor: 'end', preventScroll: true });
      return;
    }
    welcomeExample.current = prompt;
    focusWelcomeExample.current = true;
    draftRevision.current += 1;
    setInput(prompt);
  };

  const chooseWelcomeExample = (prompt: string) => {
    if (input.trim() && input !== prompt && input !== welcomeExample.current) {
      setWelcomeReplacement(prompt);
      return;
    }
    fillWelcomeExample(prompt);
  };

  const snapshot = { input, mentions, images, references };
  const cancelReplacement = () => setWelcomeReplacement(undefined);
  return {
    snapshot,
    draftRevision,
    openRequest,
    context,
    contextKey,
    contextLabel,
    hasContext,
    logMetadata,
    matchesPage,
    clearExcerpt,
    mentionPrompt,
    welcomeReplacement,
    pendingFileReads,
    clear,
    reset,
    restore,
    restoreHandoff,
    appendPrompt,
    attachLogs,
    chooseWelcomeExample,
    cancelReplacement,
    editor: {
      snapshot,
      inputRef,
      changeInput,
      welcomeReplacement,
      cancelReplacement,
      fillWelcomeExample,
      selectMention,
      removeMention,
      context,
      contextKey,
      contextLabel,
      hasContext,
      showContextLabel,
      clearExcerpt,
      removeContext,
      logMetadata,
      editLog: (value: AttachmentMetadata) => {
        draftRevision.current += 1;
        setLogMeta({ key: contextKey, value });
      },
      readingFiles,
      addFiles,
      pasteImages,
      addImages,
      editImage: (image: ImageAttachment, metadata: AttachmentMetadata) => {
        draftRevision.current += 1;
        storeImages(
          imagesRef.current.map((item) =>
            item.index === image.index ? { ...item, ...metadata } : item
          )
        );
      },
      removeImage: (image: ImageAttachment) => {
        draftRevision.current += 1;
        storeImages(
          imagesRef.current.filter((item) => item.index !== image.index)
        );
      },
      fileInput,
      imageUpload,
      handleCommand,
      editReference,
      removeReference,
      linkIndex: addingLink ? nextReference.current : undefined,
      closeLink: () => setAddingLink(false),
      addLink
    }
  };
}
