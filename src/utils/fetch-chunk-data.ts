import { throttle } from 'lodash';
import qs from 'query-string';

const tryParseJSON = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

const parseStreamEvent = (frame: string) => {
  const data: string[] = [];
  let isError = false;
  for (const line of frame.split('\n')) {
    const colon = line.indexOf(':');
    const field = colon < 0 ? line : line.slice(0, colon);
    const value = colon < 0 ? '' : line.slice(colon + 1).replace(/^ /, '');
    if (field === 'event') {
      isError = value === 'error';
    } else if (field === 'data' || field === 'error') {
      data.push(value);
      if (field === 'error') isError = true;
    }
  }

  const payload = data.join('\n').trim();
  if (!payload || payload === '[DONE]') return;
  const parsed = tryParseJSON(payload);
  if (parsed === undefined) return isError ? { error: payload } : undefined;
  return isError ? { error: parsed } : parsed;
};

export const errorHandler = async (res: any) => {
  try {
    const data = await res.json();
    return {
      error: true,
      data: data
    };
  } catch (error) {
    return {
      error: true,
      message: res.statusText
    };
  }
};

/**
 *
 * @param params data: for post request, params: for get request
 * @returns
 */
export const fetchChunkedData = async (params: {
  data?: any;
  url: string;
  params?: any;
  signal?: AbortSignal;
  method?: string;
  headers?: any;
}) => {
  const method = params.method || 'POST';
  let url = params.url;
  if (params.params) {
    url = `${url}?${qs.stringify(params.params)}`;
  }
  const response = await fetch(url, {
    method,
    body: method === 'POST' ? JSON.stringify(params.data) : null,
    signal: params.signal,
    headers: {
      'Content-Type': 'application/json',
      ...(params.headers || {})
    }
  });

  if (!response.ok) {
    return await errorHandler(response);
  }
  const reader = response?.body?.getReader();
  const decoder = new TextDecoder('utf-8', {
    fatal: true
  });
  return {
    reader,
    decoder
  };
};

export const createFormData = (data: any): FormData => {
  const formData = new FormData();

  const appendToFormData = (key: string, value: any) => {
    if (value instanceof File) {
      formData.append(key, value);
    } else if (typeof value === 'object' && value !== null) {
      formData.append(key, JSON.stringify(value));
    } else if (value !== undefined && value !== null) {
      formData.append(key, value);
    }
  };

  for (const key in data) {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      appendToFormData(key, data[key]);
    }
  }

  return formData;
};

export const fetchChunkedDataPostFormData = async (params: {
  data?: any;
  url: string;
  params?: any;
  signal?: AbortSignal;
  method?: string;
  headers?: any;
}) => {
  const { url } = params;
  const response = await fetch(url, {
    method: 'POST',
    body: createFormData(params.data),
    signal: params.signal,
    headers: {
      ...(params.headers || {})
    }
  });
  if (!response.ok) {
    return await errorHandler(response);
  }
  const reader = response?.body?.getReader();
  const decoder = new TextDecoder('utf-8', {
    fatal: true
  });
  return {
    reader,
    decoder
  };
};

const isAbortError = (error: unknown, signal?: AbortSignal): boolean => {
  if (signal?.aborted) return true;
  if (!error || typeof error !== 'object') return false;
  return (error as { name?: unknown }).name === 'AbortError';
};

export const readStreamData = async (
  reader: ReadableStreamDefaultReader<Uint8Array>,
  decoder: TextDecoder,
  callback: (data: any) => void,
  throttleDelay = 200,
  signal?: AbortSignal
) => {
  const pending: unknown[] = [];
  let hasCallbackError = false;
  let callbackError: unknown;
  const flush = (cancelOnError = true) => {
    for (const event of pending.splice(0)) {
      if (hasCallbackError) return;
      try {
        callback(event);
      } catch (error) {
        hasCallbackError = true;
        callbackError = error;
        throttledFlush.cancel();
        if (cancelOnError) {
          void reader.cancel?.(error).catch(() => {});
        }
        return;
      }
    }
  };
  const throttledFlush = throttle(() => flush(true), throttleDelay);
  const queueFrame = (frame: string) => {
    const event = parseStreamEvent(frame);
    if (event !== undefined) pending.push(event);
  };

  let buffer = '';
  let previousCR = false;
  let jsonBody: boolean | undefined;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (hasCallbackError) throw callbackError;

      const text = decoder.decode(value, { stream: !done });
      if (jsonBody === undefined) {
        const first = text.trimStart()[0];
        if (first) jsonBody = first === '{' || first === '[' || first === '"';
      }

      if (jsonBody) {
        // A plain JSON error can itself contain blank lines.
        buffer += text;
        if (/[}\]"]\s*$/.test(text)) {
          const error = tryParseJSON(buffer);
          if (error !== undefined) {
            pending.push({ error });
            buffer = '';
            jsonBody = undefined;
          }
        }
      } else if (text) {
        const start = Math.max(0, buffer.length - 1);
        // A CR already ended its line even if the LF arrives in the next read.
        const chunk = previousCR && text[0] === '\n' ? text.slice(1) : text;
        previousCR = text.endsWith('\r');
        buffer += chunk.replace(/\r\n?/g, '\n');

        let end = buffer.indexOf('\n\n', start);
        while (end !== -1) {
          queueFrame(buffer.slice(0, end));
          buffer = buffer.slice(end + 2);
          end = buffer.indexOf('\n\n');
        }
      }

      if (done) {
        if (buffer) {
          const error = tryParseJSON(buffer);
          if (error !== undefined) pending.push({ error });
          // Some runners omit the final blank line on their last data event.
          else if (!jsonBody) queueFrame(buffer);
        }
        throttledFlush.cancel();
        flush(false);
        if (hasCallbackError) throw callbackError;
        break;
      }
      if (pending.length) {
        throttledFlush();
        if (hasCallbackError) throw callbackError;
      }
    }
  } catch (error) {
    throttledFlush.cancel();
    if (hasCallbackError) {
      throw callbackError;
    }
    if (!isAbortError(error, signal)) {
      flush(false);
    }
    throw error;
  } finally {
    throttledFlush.cancel();
  }
};

// Process the remainder of the buffer
const processBuffer = async (
  buffer: string,
  callback: (data: any, done?: boolean) => void,
  done?: boolean
) => {
  if (!buffer) return;

  const lines = buffer.split('\n');
  for (const line of lines) {
    const trimmedLine = line.trim();

    if (trimmedLine.startsWith('data: ')) {
      const jsonStr = trimmedLine.slice(6).trim();
      try {
        if (jsonStr !== '[DONE]') {
          const jsonData = JSON.parse(jsonStr);
          callback(jsonData, done);
        }
      } catch (e) {
        console.error('Failed to parse JSON from line:', jsonStr, e);
      }
    } else if (trimmedLine.startsWith('error:')) {
      const errorStr = trimmedLine.slice(7).trim();
      try {
        const jsonData = JSON.parse(errorStr);
        callback({ error: jsonData, done });
      } catch (e) {
        console.error('Failed to parse error JSON from line:', errorStr, e);
      }
    }
  }
};

export const readLargeStreamData = async (
  reader: any,
  decoder: TextDecoder,
  callback: (data: any, done?: boolean) => void,
  throttleDelay = 200
) => {
  let buffer = ''; // cache incomplete line

  class BufferManager {
    private buffer: any[] = [];
    private failed: boolean = false;
    private isFlushing: boolean = false;
    private callback: (data: any, done?: boolean) => void;

    constructor(callback: (data: any, done?: boolean) => void) {
      this.callback = callback;
    }

    public add(data: any) {
      this.buffer.push(data);
    }

    public async flush(done?: boolean) {
      if (this.buffer.length === 0 && done) {
        // If buffer is empty and done is true, we can call the callback with an empty object
        this.callback({}, done);
        return;
      }
      if (this.buffer.length === 0 || this.isFlushing) {
        return;
      }
      this.failed = false;
      this.isFlushing = true;

      while (this.buffer.length > 0) {
        const data = this.buffer.shift();

        try {
          processBuffer(data, this.callback, done);
        } catch (error) {
          console.error('Error processing buffer:', error);
          this.failed = true;
          this.buffer.unshift(data);
          break;
        }
      }
      if (done) {
        // If done is true, we should call the callback with an empty object
        this.callback({}, done);
      }
      this.isFlushing = false;
    }

    public getBuffer() {
      return this.buffer;
    }
  }

  const bufferManager = new BufferManager(callback);

  const throttledCallback = throttle(async () => {
    bufferManager.flush();
  }, throttleDelay);

  let isReading = true;

  while (true) {
    const { done, value } = await reader?.read?.();

    console.log('done:', done, 'value:', value);

    if (done) {
      isReading = false;
      // Process remaining buffered data
      if (buffer) {
        bufferManager.add(buffer);
      }
      bufferManager.flush(done);
      break;
    }

    try {
      // Decode new chunk of data and append to buffer
      buffer += decoder.decode(value, { stream: true });

      // Try to process the complete line in the buffer
      const lines = buffer.split('\n');
      buffer = lines.pop() || ''; // Keep last line (may be incomplete)

      console.log('buffer>>>>>>>>>>>>>:', buffer);

      for (const line of lines) {
        bufferManager.add(line);
      }

      throttledCallback();
    } catch (error) {
      console.log('Error reading stream data:', error);
      // do nothing
    }
  }
};
