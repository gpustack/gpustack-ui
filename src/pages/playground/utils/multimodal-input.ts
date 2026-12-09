export interface MultimodalImageItem {
  uid: number | string;
  dataUrl: string;
  width?: number;
  height?: number;
}

export interface MultimodalDocumentItem {
  uid: number | string;
  content: string;
  imgs?: MultimodalImageItem[];
  name: string;
  role: string;
}

export type MultimodalContentPart =
  | {
      type: 'text';
      text: string;
    }
  | {
      type: 'image_url';
      image_url: {
        url: string;
      };
    };

export interface EmbeddingChatMessage {
  role: string;
  content: MultimodalContentPart[];
}

export interface RerankMultiModalParam {
  content: MultimodalContentPart[];
}

export type RerankQueryPayload = string | RerankMultiModalParam;
export type RerankDocumentsPayload = string[] | RerankMultiModalParam[];
export type SGLangEmbeddingInputItem = {
  text?: string;
  image?: string;
};
export type SGLangRerankQueryPayload = string | MultimodalContentPart[];
export type SGLangRerankDocumentsPayload = Array<
  string | MultimodalContentPart[]
>;

const BASE64_IMAGE_DATA_URL_RE = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/;
const BASE64_TRUNCATE_THRESHOLD = 120;

export const MAX_IMAGE_FILE_SIZE_MB = 1;
export const MAX_IMAGE_FILE_SIZE_BYTES = MAX_IMAGE_FILE_SIZE_MB * 1024 * 1024;
export const ACCEPTED_IMAGE_MIME_TYPES = [
  'image/png',
  'image/jpg',
  'image/jpeg',
  'image/webp'
];
export const ACCEPTED_IMAGE_FORMATS_LABEL = 'PNG, JPG, JPEG, WEBP';

export const validateImageFile = (
  file: { type?: string; size: number },
  maxSizeBytes = MAX_IMAGE_FILE_SIZE_BYTES
): 'format' | 'size' | null => {
  if (!file.type || !ACCEPTED_IMAGE_MIME_TYPES.includes(file.type)) {
    return 'format';
  }
  if (file.size > maxSizeBytes) {
    return 'size';
  }
  return null;
};

export const hasMultimodalContent = (item: {
  content?: string;
  imgs?: MultimodalImageItem[];
}): boolean => {
  return Boolean(item.content?.trim() || item.imgs?.length);
};

export const isValidImageUrl = (rawUrl: string): boolean => {
  const url = rawUrl.trim();
  if (!url) {
    return false;
  }
  if (/^data:image\/[a-zA-Z0-9.+-]+;base64,/i.test(url)) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const buildContentParts = (item: {
  content?: string;
  imgs?: MultimodalImageItem[];
}): MultimodalContentPart[] => {
  const parts: MultimodalContentPart[] = [];
  if (item.imgs?.length) {
    for (const img of item.imgs) {
      if (img?.dataUrl) {
        parts.push({
          type: 'image_url',
          image_url: {
            url: img.dataUrl
          }
        });
      }
    }
  }
  if (item.content?.trim()) {
    parts.push({
      type: 'text',
      text: item.content
    });
  }
  return parts;
};

export const buildSingleEmbeddingMessagesPayload = (
  item: MultimodalDocumentItem
): { messages: EmbeddingChatMessage[] } => {
  return {
    messages: [
      {
        role: item.role || 'user',
        content: buildContentParts(item)
      }
    ]
  };
};

export const buildEmbeddingRequestPayload = <T extends MultimodalDocumentItem>(
  items: T[]
): {
  isMultimodal: boolean;
  validItems: T[];
  payload: { input: string[] } | { messages: EmbeddingChatMessage[][] };
} => {
  const validItems = items.filter(hasMultimodalContent);
  const isMultimodal = validItems.some((item) => Boolean(item.imgs?.length));

  if (!isMultimodal) {
    return {
      isMultimodal: false,
      validItems,
      payload: {
        input: validItems.map((item) => item.content || '')
      }
    };
  }

  // vLLM >= v0.24.0 EmbeddingBatchChatRequest: one conversation per item.
  const messages: EmbeddingChatMessage[][] = validItems.map((item) => [
    {
      role: item.role || 'user',
      content: buildContentParts(item)
    }
  ]);

  return {
    isMultimodal: true,
    validItems,
    payload: { messages }
  };
};

const extractErrorBodyText = (error: any): string => {
  const data = error?.response?.data ?? error?.data ?? error?.message;
  if (!data) {
    return '';
  }
  if (typeof data === 'string') {
    return data;
  }
  try {
    return JSON.stringify(data);
  } catch {
    return '';
  }
};

export const shouldFallbackEmbeddingBatch = (error: any): boolean => {
  if (!error) {
    return false;
  }
  if (
    error.code === 'ERR_CANCELED' ||
    error.name === 'CanceledError' ||
    error.__CANCEL__
  ) {
    return false;
  }
  const status = error?.response?.status ?? error?.status;
  if (status !== 400 && status !== 422) {
    return false;
  }

  // Only fall back when the error specifically indicates vLLM (< v0.24.0)
  // rejected the 2D `messages` schema (expecting `list[dict]`, got `list[list]`),
  // so business errors (text-only model, bad image URL, token limit, or
  // external providers) do not trigger redundant per-item retries.
  const detail = error?.response?.data?.detail ?? error?.data?.detail;
  if (Array.isArray(detail)) {
    const hasMessagesDictError = detail.some((entry: any) => {
      const loc = Array.isArray(entry?.loc) ? entry.loc.map(String) : [];
      const msg = String(entry?.msg || '');
      const type = String(entry?.type || '');
      return (
        loc.includes('messages') &&
        (type === 'dict_type' ||
          type === 'model_type' ||
          /valid dict|valid mapping/i.test(msg))
      );
    });
    if (hasMessagesDictError) {
      return true;
    }
  }

  const bodyText = extractErrorBodyText(error);
  return (
    /messages/i.test(bodyText) &&
    /valid dict|dict_type|valid mapping|not a valid dict/i.test(bodyText)
  );
};

export const buildSGLangEmbeddingPayload = <T extends MultimodalDocumentItem>(
  items: T[]
): { input: SGLangEmbeddingInputItem[] } => {
  const validItems = items.filter(hasMultimodalContent);
  return {
    input: validItems.map((item) => {
      const entry: SGLangEmbeddingInputItem = {};
      if (item.content?.trim()) {
        entry.text = item.content;
      }
      if (item.imgs?.[0]?.dataUrl) {
        entry.image = item.imgs[0].dataUrl;
      }
      return entry;
    })
  };
};

export const shouldFallbackEmbeddingToSGLang = (error: any): boolean => {
  if (!error) {
    return false;
  }
  if (
    error.code === 'ERR_CANCELED' ||
    error.name === 'CanceledError' ||
    error.__CANCEL__
  ) {
    return false;
  }
  const status = error?.response?.status ?? error?.status;
  if (status !== 400 && status !== 422) {
    return false;
  }

  // SGLang's EmbeddingRequest requires `input` and rejects `messages`-only
  // requests with a Pydantic missing-field validation error on `('body', 'input')`.
  const detail = error?.response?.data?.detail ?? error?.data?.detail;
  if (Array.isArray(detail)) {
    const hasMissingInput = detail.some((entry: any) => {
      const loc = Array.isArray(entry?.loc) ? entry.loc.map(String) : [];
      const type = String(entry?.type || '');
      const msg = String(entry?.msg || '');
      return (
        loc.includes('input') &&
        (type === 'missing' || /field required/i.test(msg))
      );
    });
    if (hasMissingInput) {
      return true;
    }
  }

  const bodyText = extractErrorBodyText(error);
  return (
    /\binput\b/i.test(bodyText) &&
    /['"]?type['"]?\s*:\s*['"]missing['"]|field required/i.test(bodyText)
  );
};

export const mergeEmbeddingResponses = (
  responses: Array<{
    data?: Array<{
      embedding: number[] | string;
      index?: number;
      object?: string;
    }>;
    usage?: { prompt_tokens?: number; total_tokens?: number };
  }>
) => {
  const data = responses.flatMap((res, itemIndex) => {
    const first = res?.data?.[0];
    if (!first) {
      return [];
    }
    return [
      {
        ...first,
        index: itemIndex
      }
    ];
  });

  let promptTokens = 0;
  let totalTokens = 0;
  let hasUsage = false;

  for (const res of responses) {
    if (res?.usage) {
      hasUsage = true;
      promptTokens += res.usage.prompt_tokens || 0;
      totalTokens += res.usage.total_tokens || 0;
    }
  }

  return {
    data,
    usage: hasUsage
      ? {
          prompt_tokens: promptTokens,
          total_tokens: totalTokens
        }
      : null
  };
};

export const buildRerankQueryPayload = (
  queryText: string,
  queryImgs?: MultimodalImageItem[]
): RerankQueryPayload => {
  if (queryImgs?.length) {
    return {
      content: buildContentParts({
        content: queryText,
        imgs: queryImgs
      })
    };
  }
  return queryText;
};

export const buildRerankDocumentsPayload = <T extends MultimodalDocumentItem>(
  items: T[]
): {
  isMultimodal: boolean;
  validItems: T[];
  documents: RerankDocumentsPayload;
} => {
  const validItems = items.filter(hasMultimodalContent);
  const isMultimodal = validItems.some((item) => Boolean(item.imgs?.length));

  if (!isMultimodal) {
    return {
      isMultimodal: false,
      validItems,
      documents: validItems.map((item) => item.content || '')
    };
  }

  // vLLM >= v0.16.0 ScoreInputs: array of ScoreMultiModalParam objects.
  const documents: RerankMultiModalParam[] = validItems.map((item) => ({
    content: buildContentParts(item)
  }));

  return {
    isMultimodal: true,
    validItems,
    documents
  };
};

export const buildSGLangRerankQueryPayload = (
  queryText: string,
  queryImgs?: MultimodalImageItem[]
): SGLangRerankQueryPayload => {
  if (queryImgs?.length) {
    return buildContentParts({
      content: queryText,
      imgs: queryImgs
    });
  }
  return queryText;
};

export const buildSGLangRerankDocumentsPayload = <
  T extends MultimodalDocumentItem
>(
  items: T[]
): SGLangRerankDocumentsPayload => {
  const validItems = items.filter(hasMultimodalContent);
  return validItems.map((item) =>
    item.imgs?.length ? buildContentParts(item) : item.content || ''
  );
};

export const shouldFallbackRerankToSGLang = (error: any): boolean => {
  if (!error) {
    return false;
  }
  if (
    error.code === 'ERR_CANCELED' ||
    error.name === 'CanceledError' ||
    error.__CANCEL__
  ) {
    return false;
  }
  const status = error?.response?.status ?? error?.status;
  if (status !== 400 && status !== 422) {
    return false;
  }

  // SGLang's V1RerankReqInput expects `query` and each item of `documents` to be
  // `str | list[ContentPart]` (without vLLM's `{ content: [...] }` wrapper).
  const bodyText = extractErrorBodyText(error);
  return (
    /\b(query|documents)\b/i.test(bodyText) &&
    /list_type|string_type|valid list|valid string/i.test(bodyText)
  );
};

export const sanitizeBase64ForViewCode = <T>(value: T): T => {
  if (typeof value === 'string') {
    if (value.length > BASE64_TRUNCATE_THRESHOLD) {
      const match = BASE64_IMAGE_DATA_URL_RE.exec(value);
      if (match) {
        return `data:${match[1]};base64,<BASE64_IMAGE_DATA>` as unknown as T;
      }
    }
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((entry) =>
      sanitizeBase64ForViewCode(entry)
    ) as unknown as T;
  }

  if (value && typeof value === 'object') {
    const result: Record<string, any> = {};
    for (const [key, entry] of Object.entries(value)) {
      result[key] = sanitizeBase64ForViewCode(entry);
    }
    return result as T;
  }

  return value;
};

export const replaceSingleImage = (
  incoming: MultimodalImageItem[],
  thumbSize?: { width: number; height: number }
): MultimodalImageItem[] => {
  const valid = incoming.filter((item) => item?.dataUrl);
  const latest = valid.at(-1);
  if (!latest) {
    return [];
  }
  return [
    thumbSize
      ? {
          ...latest,
          width: thumbSize.width,
          height: thumbSize.height
        }
      : latest
  ];
};

export const extractClipboardImageFiles = (
  clipboardData?: DataTransfer | null
): File[] => {
  const items = clipboardData?.items;
  if (!items) {
    return [];
  }
  const files: File[] = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.kind === 'file' && item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) {
        files.push(file);
      }
    }
  }
  return files;
};

export const readImageFilesAsDataUrls = async (
  files: File[],
  createUid: (index: number) => string | number
): Promise<MultimodalImageItem[]> => {
  const results = await Promise.all(
    files.map(
      (file, index) =>
        new Promise<MultimodalImageItem | null>((resolve) => {
          const reader = new FileReader();
          reader.onload = (event) => {
            const dataUrl = event.target?.result;
            if (typeof dataUrl === 'string' && dataUrl) {
              resolve({
                uid: createUid(index),
                dataUrl
              });
            } else {
              resolve(null);
            }
          };
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(file);
        })
    )
  );
  return results.filter((item): item is MultimodalImageItem => Boolean(item));
};

export const formatEmbeddingPointLabel = (
  item: { content?: string; imgs?: MultimodalImageItem[] },
  index: number
): string => {
  const text = item.content?.trim();
  const imgCount = item.imgs?.length || 0;
  if (imgCount && text) {
    const prefix = imgCount > 1 ? `[${imgCount} Images]` : '[Image]';
    return `${prefix} ${text}`;
  }
  if (imgCount) {
    return imgCount > 1
      ? `Image #${index + 1} (${imgCount})`
      : `Image #${index + 1}`;
  }
  return text || '';
};
