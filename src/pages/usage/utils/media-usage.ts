import { MEDIA_OPERATION_COLORS } from '@/config/chart-colors';
import {
  categoryOptions,
  modelCategoriesMap
} from '@/pages/llmodels/config/categories';
import { formatLargeNumber } from '@/utils';
import type { TimeSeriesSummary, UsageOption } from '../config/types';

export { MEDIA_OPERATION_COLORS };

export const IMAGE_OPERATIONS = ['image_generation'] as const;
export const VIDEO_OPERATIONS = ['video_generation'] as const;
export const AUDIO_SPEECH_OPERATIONS = ['audio_speech'] as const;
export const AUDIO_TRANSCRIPTION_OPERATIONS = ['audio_transcription'] as const;
export const ALL_MEDIA_OPERATIONS = [
  ...IMAGE_OPERATIONS,
  ...VIDEO_OPERATIONS,
  ...AUDIO_SPEECH_OPERATIONS,
  ...AUDIO_TRANSCRIPTION_OPERATIONS
] as const;

export const MEDIA_OPERATION_ORDER = [
  'image_generation',
  'video_generation',
  'audio_speech',
  'audio_transcription'
] as const;

const CATEGORY_LABEL_BY_VALUE: Record<string, string> = Object.fromEntries(
  categoryOptions.map((opt) => [opt.value, opt.label])
);

// Single source of truth derived from `categoryOptions` in
// `src/pages/llmodels/config/categories.ts`. Actual operation keys and API
// values remain unchanged.
export const MEDIA_OPERATION_CATEGORY_LABELS: Record<string, string> = {
  image_generation: CATEGORY_LABEL_BY_VALUE[modelCategoriesMap.image],
  video_generation: CATEGORY_LABEL_BY_VALUE[modelCategoriesMap.video],
  audio_speech: CATEGORY_LABEL_BY_VALUE[modelCategoriesMap.text_to_speech],
  audio_transcription:
    CATEGORY_LABEL_BY_VALUE[modelCategoriesMap.speech_to_text]
};

export const getMediaOperationLabel = (op: string, fallback?: string): string =>
  MEDIA_OPERATION_CATEGORY_LABELS[op] || fallback || op || '-';

export const UNKNOWN_MEDIA_OP_KEY = '__unknown__';

/**
 * Order observed media operation keys deterministically: built-in modalities
 * in `MEDIA_OPERATION_ORDER` first, then any extra server-declared media
 * operations, and `UNKNOWN_MEDIA_OP_KEY` last when present.
 */
export const orderMediaOperationKeys = (keys: Iterable<string>): string[] => {
  const keySet = new Set(keys);
  const builtIn = new Set<string>(MEDIA_OPERATION_ORDER);
  return [
    ...MEDIA_OPERATION_ORDER.filter((op) => keySet.has(op)),
    ...Array.from(keySet).filter(
      (op) => op !== UNKNOWN_MEDIA_OP_KEY && !builtIn.has(op)
    ),
    ...(keySet.has(UNKNOWN_MEDIA_OP_KEY) ? [UNKNOWN_MEDIA_OP_KEY] : [])
  ];
};

export type MediaModality =
  | 'all'
  | 'image'
  | 'video'
  | 'audio_speech'
  | 'audio_transcription';

export const API_REQUESTS_METRIC = 'api_requests';
export const IMAGE_COUNT_METRIC = 'image_count';
export const IMAGE_PIXELS_METRIC = 'image_pixels';
export const VIDEO_COUNT_METRIC = 'video_count';
export const VIDEO_SECONDS_METRIC = 'video_seconds';
export const AUDIO_CHARACTERS_METRIC = 'audio_characters';
export const AUDIO_SECONDS_METRIC = 'audio_seconds';

const MEDIA_OPERATION_SET = new Set<string>(ALL_MEDIA_OPERATIONS);
const MEDIA_METRIC_SET = new Set<string>([
  IMAGE_COUNT_METRIC,
  IMAGE_PIXELS_METRIC,
  VIDEO_COUNT_METRIC,
  VIDEO_SECONDS_METRIC,
  AUDIO_CHARACTERS_METRIC,
  AUDIO_SECONDS_METRIC
]);

/**
 * Resolve media operations from `/v2/usage/meta` using the server-declared
 * `domain === 'media'` classification, falling back to the built-in list when
 * connected to an older server that omits `domain`.
 */
export const getMediaOperationsFromMeta = (
  operations?: UsageOption[]
): string[] => {
  const fromDomain = (operations || [])
    .filter((op) => op.domain === 'media')
    .map((op) => op.key);
  return fromDomain.length > 0 ? fromDomain : [...ALL_MEDIA_OPERATIONS];
};

export const getOperationsForModality = (
  modality: MediaModality,
  metaOperations?: UsageOption[]
): string[] => {
  switch (modality) {
    case 'image':
      return [...IMAGE_OPERATIONS];
    case 'video':
      return [...VIDEO_OPERATIONS];
    case 'audio_speech':
      return [...AUDIO_SPEECH_OPERATIONS];
    case 'audio_transcription':
      return [...AUDIO_TRANSCRIPTION_OPERATIONS];
    default:
      return getMediaOperationsFromMeta(metaOperations);
  }
};

export const hasMediaSupport = (meta?: {
  operations?: UsageOption[];
  metrics?: UsageOption[];
}): boolean => {
  if (!meta) return false;
  if (
    meta.operations?.some(
      (op) => op.domain === 'media' || MEDIA_OPERATION_SET.has(op.key)
    )
  ) {
    return true;
  }
  if (meta.metrics?.some((metric) => MEDIA_METRIC_SET.has(metric.key))) {
    return true;
  }
  return false;
};

type MediaMetricOption = {
  value: string;
  label: string;
  always?: boolean;
};

const MODALITY_METRIC_DEFINITIONS: Record<MediaModality, MediaMetricOption[]> =
  {
    // All view is strictly a cross-modality overview: keep only API Requests
    // here; per-modality physical metrics live in their dedicated views.
    all: [
      {
        value: API_REQUESTS_METRIC,
        label: 'usage.filter.apiRequests',
        always: true
      }
    ],
    image: [
      { value: IMAGE_COUNT_METRIC, label: 'usage.media.metric.imageCount' },
      { value: IMAGE_PIXELS_METRIC, label: 'usage.media.metric.imagePixels' },
      {
        value: API_REQUESTS_METRIC,
        label: 'usage.filter.apiRequests',
        always: true
      }
    ],
    video: [
      { value: VIDEO_SECONDS_METRIC, label: 'usage.media.metric.videoSeconds' },
      { value: VIDEO_COUNT_METRIC, label: 'usage.media.metric.videoCount' },
      {
        value: API_REQUESTS_METRIC,
        label: 'usage.filter.apiRequests',
        always: true
      }
    ],
    audio_speech: [
      {
        value: AUDIO_CHARACTERS_METRIC,
        label: 'usage.media.metric.audioCharacters'
      },
      {
        value: API_REQUESTS_METRIC,
        label: 'usage.filter.apiRequests',
        always: true
      }
    ],
    audio_transcription: [
      { value: AUDIO_SECONDS_METRIC, label: 'usage.media.metric.audioSeconds' },
      {
        value: API_REQUESTS_METRIC,
        label: 'usage.filter.apiRequests',
        always: true
      }
    ]
  };

export const getMediaMetricOptions = (
  modality: MediaModality,
  metaMetrics?: UsageOption[]
): { value: string; label: string }[] => {
  const advertised = new Set((metaMetrics || []).map((item) => item.key));
  const defs = MODALITY_METRIC_DEFINITIONS[modality];
  return defs
    .filter(
      (opt) => opt.always || advertised.size === 0 || advertised.has(opt.value)
    )
    .map(({ value, label }) => ({ value, label }));
};

export const getDefaultMediaMetric = (
  modality: MediaModality,
  availableMetrics: { value: string }[]
): string => {
  const available = new Set(availableMetrics.map((m) => m.value));
  let preferred = API_REQUESTS_METRIC;
  if (modality === 'image') {
    preferred = IMAGE_COUNT_METRIC;
  } else if (modality === 'video') {
    preferred = VIDEO_SECONDS_METRIC;
  } else if (modality === 'audio_speech') {
    preferred = AUDIO_CHARACTERS_METRIC;
  } else if (modality === 'audio_transcription') {
    preferred = AUDIO_SECONDS_METRIC;
  }
  if (available.has(preferred)) {
    return preferred;
  }
  return availableMetrics[0]?.value || API_REQUESTS_METRIC;
};

export const getDefaultMediaSort = (modality: MediaModality): string => {
  switch (modality) {
    case 'image':
      return `-${IMAGE_COUNT_METRIC}`;
    case 'video':
      return `-${VIDEO_SECONDS_METRIC}`;
    case 'audio_speech':
      return `-${AUDIO_CHARACTERS_METRIC}`;
    case 'audio_transcription':
      return `-${AUDIO_SECONDS_METRIC}`;
    default:
      return `-${API_REQUESTS_METRIC}`;
  }
};

type MediaCounters = Partial<
  Pick<
    TimeSeriesSummary,
    | 'image_count'
    | 'image_pixels'
    | 'video_count'
    | 'video_seconds'
    | 'audio_characters'
    | 'audio_seconds'
  >
>;

export const hasImageUsage = (data?: MediaCounters | null): boolean =>
  (data?.image_count ?? 0) > 0 || (data?.image_pixels ?? 0) > 0;

export const hasVideoUsage = (data?: MediaCounters | null): boolean =>
  (data?.video_count ?? 0) > 0 || (data?.video_seconds ?? 0) > 0;

export const formatImagePixels = (pixels?: number): string => {
  if (!pixels || pixels <= 0) {
    return '0';
  }
  if (pixels >= 1_000_000) {
    const mp = pixels / 1_000_000;
    const formatted =
      mp >= 100
        ? Math.round(mp).toLocaleString('en-US')
        : Number(mp.toFixed(2)).toString();
    return `${formatted} MP`;
  }
  return String(formatLargeNumber(pixels));
};

export const formatDurationSeconds = (seconds?: number): string => {
  if (!seconds || seconds <= 0) {
    return '0s';
  }
  const rounded = Number(seconds.toFixed(2));
  if (rounded < 60) {
    return `${rounded}s`;
  }
  const totalSeconds = Math.round(rounded);
  if (totalSeconds < 3600) {
    const minutes = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return secs > 0 ? `${minutes}m ${secs}s` : `${minutes}m`;
  }
  const totalMinutes = Math.round(totalSeconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours >= 1000) {
    return `${formatLargeNumber(Math.round(totalMinutes / 60))}h`;
  }
  if (hours >= 100) {
    return `${Math.round(totalMinutes / 60)}h`;
  }
  return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
};

export const formatVideoSeconds = formatDurationSeconds;
export const formatAudioSeconds = formatDurationSeconds;

export const formatUsageMetricValue = (
  metric: string,
  value: number
): string => {
  if (metric === IMAGE_PIXELS_METRIC) {
    return formatImagePixels(value);
  }
  if (metric === VIDEO_SECONDS_METRIC || metric === AUDIO_SECONDS_METRIC) {
    return formatDurationSeconds(value);
  }
  return String(formatLargeNumber(value));
};
