export interface DecisionErrorContext {
  withImages: boolean;
  sentFields?: {
    assets?: boolean;
    images?: boolean;
  };
  formatMessage: (
    descriptor: { id: string },
    values?: Record<string, string | number>
  ) => string;
}

interface ParsedErrorEnvelope {
  status?: number;
  errorType?: string;
  errorParam?: string;
  detail?: unknown;
  rawMessage: string;
}

const IMAGE_PARAM_NAMES = ['assets', 'images'] as const;
type ImageParamName = (typeof IMAGE_PARAM_NAMES)[number];

const FIELD_UNSUPPORTED_RE =
  /extra_forbidden|extra inputs are not permitted|extra fields not permitted|additional properties are not allowed|unexpected (?:keyword )?(?:argument|field|parameter|property)|unknown (?:field|parameter|property|key)|unrecognized (?:field|parameter|property|key)|(?:unsupported|disallowed|forbidden) (?:field|parameter|property|input)|not (?:a )?(?:valid|permitted|allowed|supported) (?:field|parameter|property|input)|(?:assets|images)\s+(?:is|are)\s+not\s+(?:supported|permitted|allowed)|does not (?:accept|support|allow)\b[^.\n]*\b(?:assets|images)\b/i;

const UNREFERENCED_ASSET_RE = /not referenced|unreferenced|must be referenced/i;

const VALIDATION_ERROR_HEADER_RE = /\b\d+\s+validation errors?:/i;

const stripBodyPrefix = (loc: string): string => {
  const trimmed = loc.trim();
  if (trimmed.toLowerCase().startsWith('body.') && trimmed.length > 5) {
    return trimmed.slice(5);
  }
  return trimmed;
};

const formatLocArray = (loc: unknown): string => {
  if (!Array.isArray(loc) || loc.length === 0) {
    return '';
  }
  const parts = loc
    .filter((part) => typeof part === 'string' || typeof part === 'number')
    .map(String);
  if (parts.length === 0) {
    return '';
  }
  if (parts[0] === 'body' && parts.length > 1) {
    return parts.slice(1).join('.');
  }
  return parts.join('.');
};

const sanitizeBase64Payload = (text: string): string =>
  text
    .replace(
      /data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]{64,}/g,
      'data:image/...;base64,<omitted>'
    )
    .replace(
      /(['"]data_base64['"]\s*:\s*['"])[A-Za-z0-9+/=]{64,}(['"])/g,
      '$1<omitted>$2'
    );

const tryParseJsonObject = (
  value: unknown
): Record<string, any> | unknown[] | null => {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  if (
    !(
      (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
      (trimmed.startsWith('[') && trimmed.endsWith(']'))
    )
  ) {
    return null;
  }
  try {
    const parsed = JSON.parse(trimmed);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
};

const unwrapEnvelope = (
  data: any,
  status?: number,
  depth = 0
): ParsedErrorEnvelope => {
  if (depth < 2 && typeof data === 'string') {
    const parsed = tryParseJsonObject(data);
    if (parsed) {
      return unwrapEnvelope(parsed, status, depth + 1);
    }
  }

  const errorObj =
    data && typeof data === 'object' && !Array.isArray(data)
      ? data.error && typeof data.error === 'object'
        ? data.error
        : undefined
      : undefined;

  const errorParam =
    typeof errorObj?.param === 'string' ? errorObj.param : undefined;
  const errorType =
    typeof errorObj?.type === 'string' ? errorObj.type : undefined;
  const detail =
    data && typeof data === 'object' && !Array.isArray(data)
      ? data.detail
      : undefined;

  const directMessage =
    (typeof errorObj?.message === 'string' && errorObj.message) ||
    (typeof data?.message === 'string' && data.message) ||
    (typeof detail === 'string' && detail) ||
    (typeof data === 'string' && data) ||
    '';

  if (depth < 2 && directMessage) {
    const nested = tryParseJsonObject(directMessage);
    if (nested) {
      const inner = unwrapEnvelope(nested, status, depth + 1);
      return {
        status,
        errorType: inner.errorType || errorType,
        errorParam: inner.errorParam || errorParam,
        detail: inner.detail ?? detail,
        rawMessage: inner.rawMessage || directMessage
      };
    }
  }

  return {
    status,
    errorType,
    errorParam,
    detail,
    rawMessage: directMessage
  };
};

const extractImageParamFromLoc = (loc: unknown): ImageParamName | null => {
  if (typeof loc === 'string') {
    const match = /^(?:body\.)?(assets|images)$/i.exec(loc.trim());
    return match ? (match[1].toLowerCase() as ImageParamName) : null;
  }
  if (Array.isArray(loc)) {
    for (const part of loc) {
      if (typeof part === 'string') {
        const lower = part.toLowerCase();
        if (lower === 'assets' || lower === 'images') {
          return lower;
        }
      }
    }
  }
  return null;
};

const detectMentionedImageParams = (text: string): Set<ImageParamName> => {
  const found = new Set<ImageParamName>();
  if (
    /(?:body\.assets|\(\s*['"]body['"]\s*,\s*['"]assets['"]\s*\)|\[\s*['"]body['"]\s*,\s*['"]assets['"]\s*\]|['"`]assets['"`]|\bassets\b)/i.test(
      text
    )
  ) {
    found.add('assets');
  }
  if (
    /(?:body\.images|\(\s*['"]body['"]\s*,\s*['"]images['"]\s*\)|\[\s*['"]body['"]\s*,\s*['"]images['"]\s*\]|['"`]images['"`]|\bimages\b)/i.test(
      text
    )
  ) {
    found.add('images');
  }
  return found;
};

const detectIncompatibleImageField = (
  envelope: ParsedErrorEnvelope,
  context: DecisionErrorContext
): { matched: boolean; field: ImageParamName | null } => {
  if (!context.withImages) {
    return { matched: false, field: null };
  }
  if (
    envelope.status !== undefined &&
    envelope.status !== 400 &&
    envelope.status !== 422
  ) {
    return { matched: false, field: null };
  }

  const text = envelope.rawMessage;
  if (UNREFERENCED_ASSET_RE.test(text)) {
    return { matched: false, field: null };
  }

  // 1. Structured FastAPI / Pydantic detail array
  if (Array.isArray(envelope.detail)) {
    const rejectedFields = new Set<ImageParamName>();
    for (const item of envelope.detail) {
      if (!item || typeof item !== 'object') {
        continue;
      }
      const field = extractImageParamFromLoc((item as any).loc);
      if (!field) {
        continue;
      }
      const itemType =
        typeof (item as any).type === 'string' ? (item as any).type : '';
      const itemMsg =
        typeof (item as any).msg === 'string' ? (item as any).msg : '';
      if (
        itemType === 'extra_forbidden' ||
        FIELD_UNSUPPORTED_RE.test(itemMsg)
      ) {
        rejectedFields.add(field);
      }
    }
    if (rejectedFields.size === 1) {
      return { matched: true, field: [...rejectedFields][0] };
    }
    if (rejectedFields.size > 1) {
      return { matched: true, field: null };
    }
  }

  const paramField = extractImageParamFromLoc(envelope.errorParam);
  const isUnsupportedSignal =
    FIELD_UNSUPPORTED_RE.test(text) ||
    (envelope.errorType?.toLowerCase() === 'api_usage_error' &&
      (paramField !== null || detectMentionedImageParams(text).size > 0));

  if (!isUnsupportedSignal) {
    return { matched: false, field: null };
  }

  if (paramField) {
    return { matched: true, field: paramField };
  }

  const mentioned = detectMentionedImageParams(text);
  const sent = context.sentFields;
  if (sent) {
    for (const field of [...mentioned]) {
      if (sent[field] === false) {
        mentioned.delete(field);
      }
    }
  }

  if (mentioned.size === 1) {
    return { matched: true, field: [...mentioned][0] };
  }
  if (mentioned.size > 1) {
    return { matched: true, field: null };
  }
  return { matched: false, field: null };
};

const readQuotedString = (
  text: string,
  quoteIndex: number
): { value: string; endIndex: number } | null => {
  const quote = text[quoteIndex];
  if (quote !== "'" && quote !== '"') {
    return null;
  }
  let value = '';
  for (let i = quoteIndex + 1; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '\\' && i + 1 < text.length) {
      const next = text[i + 1];
      if (next === 'n') {
        value += '\n';
      } else if (next === 't') {
        value += '\t';
      } else {
        value += next;
      }
      i += 1;
      continue;
    }
    if (ch === quote) {
      return { value, endIndex: i };
    }
    value += ch;
  }
  return null;
};

const extractPythonFieldValue = (
  entry: string,
  key: 'msg' | 'loc'
): string | null => {
  const keyRe = new RegExp(`['"]${key}['"]\\s*:\\s*`);
  const match = keyRe.exec(entry);
  if (!match) {
    return null;
  }
  const valueStart = match.index + match[0].length;
  const firstChar = entry[valueStart];
  if (firstChar === "'" || firstChar === '"') {
    const parsed = readQuotedString(entry, valueStart);
    return parsed ? parsed.value : null;
  }
  if (key === 'loc' && (firstChar === '(' || firstChar === '[')) {
    const closeChar = firstChar === '(' ? ')' : ']';
    const closeIndex = entry.indexOf(closeChar, valueStart + 1);
    if (closeIndex === -1) {
      return null;
    }
    const inner = entry.slice(valueStart + 1, closeIndex);
    const parts: string[] = [];
    for (let i = 0; i < inner.length; i += 1) {
      const ch = inner[i];
      if (ch === "'" || ch === '"') {
        const parsed = readQuotedString(inner, i);
        if (parsed) {
          parts.push(parsed.value);
          i = parsed.endIndex;
        }
      } else if (/\d/.test(ch)) {
        let j = i;
        while (j < inner.length && /\d/.test(inner[j])) {
          j += 1;
        }
        parts.push(inner.slice(i, j));
        i = j - 1;
      }
    }
    return formatLocArray(parts) || null;
  }
  return null;
};

const formatFastApiDetailArray = (detail: unknown): string | null => {
  if (!Array.isArray(detail) || detail.length === 0) {
    return null;
  }
  if (detail.every((item) => typeof item === 'string')) {
    const lines = (detail as string[]).map((s) => s.trim()).filter(Boolean);
    return lines.length > 0 ? lines.join('; ') : null;
  }

  const formatted: string[] = [];
  for (const item of detail) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const msg =
      typeof (item as any).msg === 'string' ? (item as any).msg.trim() : '';
    if (!msg) {
      continue;
    }
    const loc = formatLocArray((item as any).loc);
    const line = loc ? `${loc}: ${msg}` : msg;
    if (!formatted.includes(line)) {
      formatted.push(line);
    }
  }
  return formatted.length > 0 ? formatted.join('; ') : null;
};

const formatPydanticValidationText = (
  text: string,
  fallbackParam?: string
): string | null => {
  const headerMatch = VALIDATION_ERROR_HEADER_RE.exec(text);
  if (!headerMatch) {
    return null;
  }

  // Pydantic/vLLM emits one dict per entry after the validation error header
  // (either on subsequent lines or inline after the colon).
  const body = text.slice(headerMatch.index + headerMatch[0].length);
  const entries = body
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith('{'));

  if (entries.length === 0) {
    return null;
  }

  const formatted: string[] = [];
  for (const entry of entries) {
    const msg = extractPythonFieldValue(entry, 'msg')?.trim();
    if (!msg) {
      continue;
    }
    const rawLoc = extractPythonFieldValue(entry, 'loc');
    const loc = rawLoc
      ? stripBodyPrefix(rawLoc)
      : entries.length === 1 && fallbackParam
        ? stripBodyPrefix(fallbackParam)
        : '';
    const line = loc ? `${loc}: ${msg}` : msg;
    if (!formatted.includes(line)) {
      formatted.push(line);
    }
  }

  return formatted.length > 0 ? formatted.join('; ') : null;
};

const extractFallbackMessage = (result: any): string => {
  if (!result) {
    return '';
  }
  const errorMsg =
    result?.data?.data?.detail ||
    result?.data?.data?.message ||
    result?.data?.error?.message ||
    result?.data?.error ||
    result?.data?.detail ||
    result?.data?.message ||
    result?.error?.message ||
    result?.detail ||
    result?.message ||
    result?.data ||
    (result?.error === true ? 'Unknown error' : result?.error);

  if (errorMsg) {
    if (typeof errorMsg === 'string') {
      return errorMsg;
    }
    try {
      return JSON.stringify(errorMsg);
    } catch {
      return 'Unknown error';
    }
  }
  try {
    if (typeof result === 'string') {
      return result;
    }
    return JSON.stringify(result) ?? 'Unknown error';
  } catch {
    return 'Unknown error';
  }
};

/**
 * Turns a Decision Playground request failure into a concise, user-friendly
 * message. Detects incompatible image parameters across inference engines,
 * cleans up FastAPI/Pydantic validation errors without relying on JSON.parse
 * for Python dict strings, and falls back to the sanitized raw message when an
 * error shape is unrecognized.
 */
export const formatDecisionError = (
  err: any,
  context: DecisionErrorContext
): string => {
  const response = err?.response;
  const status =
    typeof response?.status === 'number'
      ? response.status
      : typeof err?.status === 'number'
        ? err.status
        : undefined;
  const data = response !== undefined ? response.data : err?.data;

  const envelope = unwrapEnvelope(data, status);
  const fallbackRaw =
    envelope.rawMessage ||
    extractFallbackMessage(response) ||
    extractFallbackMessage(err) ||
    'Unknown error';
  const fullEnvelope: ParsedErrorEnvelope = {
    ...envelope,
    rawMessage: fallbackRaw
  };

  // 1. Incompatible image parameter across inference engines (assets / images)
  const imageIncompat = detectIncompatibleImageField(fullEnvelope, context);
  if (imageIncompat.matched) {
    if (imageIncompat.field) {
      return context.formatMessage(
        { id: 'playground.decision.error.incompatibleImageParam' },
        { field: imageIncompat.field }
      );
    }
    return context.formatMessage({
      id: 'playground.decision.error.incompatibleImageInput'
    });
  }

  // 2. Structured FastAPI validation detail array
  const detailMessage = formatFastApiDetailArray(fullEnvelope.detail);
  if (detailMessage) {
    return sanitizeBase64Payload(detailMessage);
  }

  // 3. Stringified vLLM / Pydantic validation errors (`N validation error(s): {...}`)
  const validationMessage = formatPydanticValidationText(
    fullEnvelope.rawMessage,
    fullEnvelope.errorParam
  );
  if (validationMessage) {
    return sanitizeBase64Payload(validationMessage);
  }

  // 4. Safe fallback
  return sanitizeBase64Payload(fallbackRaw);
};
