import { GPUSTACK_API_BASE_URL, OPENAI_COMPATIBLE } from '@/config/settings';
import { createFormData, errorHandler } from '@/utils/fetch-chunk-data';
import { request } from '@umijs/max';

export { GPUSTACK_API_BASE_URL, OPENAI_COMPATIBLE };

export const CHAT_API = `/${OPENAI_COMPATIBLE}/chat/completions`;
export const CREATE_VIDEO_API = `/${OPENAI_COMPATIBLE}/videos`;

export const CREAT_IMAGE_API = `/${OPENAI_COMPATIBLE}/images/generations`;
export const EDIT_IMAGE_API = `/${OPENAI_COMPATIBLE}/images/edits`;

export const EMBEDDING_API = `/${OPENAI_COMPATIBLE}/embeddings`;

export const OPENAI_MODELS = `/${OPENAI_COMPATIBLE}/models`;

export const RERANKER_API = `/${OPENAI_COMPATIBLE}/rerank`;

// System One / Jev decision inference. Unlike the OpenAI-shaped endpoints
// above, the `model` field in the body is REQUIRED (GPUStack resolves the
// target route from it, like chat/completions).
export const SYSTEMONE_API = `/${OPENAI_COMPATIBLE}/systemone`;

export const AUDIO_TEXT_TO_SPEECH_API = `/${OPENAI_COMPATIBLE}/audio/speech`;

export const AUDIO_SPEECH_TO_TEXT_API = `/${OPENAI_COMPATIBLE}/audio/transcriptions`;

export const MODEL_PROXY = '/model/proxy';

export async function execChatCompletions(params: any) {
  return request(`${CHAT_API}`, {
    method: 'POST',
    data: params
  });
}

export const queryModelsList = async (params: any) => {
  return request(`${OPENAI_MODELS}`, {
    method: 'GET',
    params
  });
};

export const rerankerQuery = async (
  params: {
    model: string;
    query: string | { content: any[] } | any[];
    top_n?: number;
    return_documents?: boolean;
    documents: any[];
  },
  options?: any
) => {
  return request(`${RERANKER_API}`, {
    method: 'POST',
    data: params,
    cancelToken: options?.cancelToken,
    skipErrorHandler: options?.skipErrorHandler ?? true
  });
};

// One decision round-trip: the systemone body with `model` resolved by the
// caller (GPUStack requires it — the target route is looked up from it).
// Responses and error bodies pass through verbatim — GPUStack does not
// validate the request shape beyond `model`, and neither does this call.
export const decisionQuery = async (
  params: {
    model: string;
    // state / questions / per-type extras: open, engine-dependent schema.
    [key: string]: any;
  },
  options?: any
) => {
  return request(`${SYSTEMONE_API}`, {
    method: 'POST',
    data: params,
    cancelToken: options?.cancelToken,
    // Extra request headers (e.g. the opt-in image header
    // `TypeSafe-Danger-Zone-Images: true`); the gateway passes them through.
    headers: options?.headers
  });
};

export const handleEmbedding = async (
  params: {
    model: string;
    encoding_format?: string;
    dimensions?: number;
    input?: any[];
    messages?:
      | {
          role: string;
          content: Array<{
            type: string;
            text?: string;
            image_url?: {
              url: string;
            };
          }>;
        }[]
      | {
          role: string;
          content: Array<{
            type: string;
            text?: string;
            image_url?: {
              url: string;
            };
          }>;
        }[][];
  },
  options?: any
) => {
  return request(`${EMBEDDING_API}`, {
    method: 'POST',
    data: params,
    cancelToken: options?.cancelToken,
    skipErrorHandler: options?.skipErrorHandler ?? true
  });
};

export const createImages = async (
  params: {
    model: string;
    prompt: string;
    n: number;
    size: string;
  },
  options?: any
) => {
  const res = await fetch(`${CREAT_IMAGE_API}`, {
    method: 'POST',
    body: JSON.stringify(params),
    signal: options.signal,
    headers: {
      'Content-Type': 'application/json'
    }
  });
  if (!res.ok) {
    return {
      error: true,
      data: await res.json()
    };
  }
  return res.json();
};

// =========== edit image ============
export const editImage = async (params: {
  data?: any;
  signal?: AbortSignal;
}) => {
  const response = await fetch(EDIT_IMAGE_API, {
    method: 'POST',
    body: createFormData(params.data),
    signal: params.signal
  });
  if (!response.ok) {
    return await errorHandler(response);
  }
  return response.json();
};

export const createImage = async (params: {
  data?: any;
  signal?: AbortSignal;
}) => {
  const response = await fetch(CREAT_IMAGE_API, {
    method: 'POST',
    body: JSON.stringify(params.data),
    signal: params.signal,
    headers: {
      'Content-Type': 'application/json'
    }
  });

  if (!response.ok) {
    return await errorHandler(response);
  }
  return response.json();
};

export interface VideoJob {
  id: string;
  status:
    | 'queued'
    | 'in_progress'
    | 'completed'
    | 'failed'
    | 'cancelled'
    | 'expired';
  progress?: number;
  seconds?: number | string;
  duration_s?: number;
  size?: string;
  seed?: number;
  model?: string;
  backend?: string | null;
  prompt?: string;
  created_at?: number;
  error?: { message?: string } | string | null;
}

export const createVideo = (params: {
  data: Record<string, unknown>;
  signal: AbortSignal;
}) => {
  return request<VideoJob>(CREATE_VIDEO_API, {
    method: 'POST',
    data: createFormData(params.data),
    signal: params.signal,
    skipErrorHandler: true
  });
};

export const getVideo = async (
  id: string,
  signal: AbortSignal,
  timeout?: number
) => {
  try {
    return await request<VideoJob>(
      `${CREATE_VIDEO_API}/${encodeURIComponent(id)}`,
      {
        method: 'GET',
        signal,
        timeout,
        skipErrorHandler: true
      }
    );
  } catch (error) {
    // A terminal job may use an HTTP error status while still returning its
    // authenticated job record. A missing job invalidates the local record.
    const response = (
      error as { response?: { status?: number; data?: VideoJob } }
    )?.response;
    const job = response?.data;
    if (
      response?.status !== 404 &&
      job?.id === id &&
      ['failed', 'cancelled', 'expired'].includes(job.status)
    ) {
      return job;
    }
    throw error;
  }
};

export const getVideoContent = (id: string, signal: AbortSignal) =>
  request<Blob>(`${CREATE_VIDEO_API}/${encodeURIComponent(id)}/content`, {
    method: 'GET',
    signal,
    responseType: 'blob',
    skipErrorHandler: true
  });

export const cancelVideo = (id: string, signal: AbortSignal) =>
  request<{ id: string; deleted?: boolean; status?: string }>(
    `${CREATE_VIDEO_API}/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      signal,
      skipErrorHandler: true
    }
  );

// ============ audio ============
export const textToSpeech = async (params: any, options?: any) => {
  const res = await fetch(AUDIO_TEXT_TO_SPEECH_API, {
    method: 'POST',
    body: JSON.stringify(params.data),
    headers: {
      'Content-Type': 'application/json'
    },
    signal: params.signal
  });
  if (!res.ok) {
    return await res.json();
  }

  const audioBlob = await res.blob();
  return {
    audioBlob
  };
};

export const speechToText = async (params: any, options?: any) => {
  return request(AUDIO_SPEECH_TO_TEXT_API, {
    method: 'POST',
    data: params.data,
    cancelToken: options?.cancelToken,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
};

export const queryModelVoices = async (params: { model: string }) => {
  return request(`/voices`, {
    method: 'GET',
    params,
    skipErrorHandler: true
  });
};
