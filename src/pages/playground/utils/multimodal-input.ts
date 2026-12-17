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

  // Standard vLLM multimodal batch format; gateway normalizes per target engine.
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

  // Standard vLLM ScoreMultiModalParam array; gateway normalizes per target engine.
  const documents: RerankMultiModalParam[] = validItems.map((item) => ({
    content: buildContentParts(item)
  }));

  return {
    isMultimodal: true,
    validItems,
    documents
  };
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
