import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_MEDIA_OPERATIONS,
  API_REQUESTS_METRIC,
  AUDIO_CHARACTERS_METRIC,
  AUDIO_SECONDS_METRIC,
  formatAudioSeconds,
  formatImagePixels,
  formatUsageMetricValue,
  formatVideoSeconds,
  getDefaultMediaMetric,
  getDefaultMediaSort,
  getMediaMetricOptions,
  getMediaOperationLabel,
  getMediaOperationsFromMeta,
  getOperationsForModality,
  hasImageUsage,
  hasMediaSupport,
  hasVideoUsage,
  IMAGE_COUNT_METRIC,
  IMAGE_PIXELS_METRIC,
  VIDEO_COUNT_METRIC,
  VIDEO_SECONDS_METRIC
} from '../media-usage';

test('maps modalities to their backend operation lists and respects meta domain', () => {
  assert.deepEqual(getOperationsForModality('all'), [...ALL_MEDIA_OPERATIONS]);
  assert.deepEqual(
    getMediaOperationsFromMeta([
      { key: 'chat_completion', label: 'Chat', domain: 'tokens' },
      { key: 'image_generation', label: 'Image', domain: 'media' },
      { key: 'future_3d', label: '3D', domain: 'media' }
    ]),
    ['image_generation', 'future_3d']
  );
  assert.deepEqual(getOperationsForModality('image'), ['image_generation']);
  assert.deepEqual(getOperationsForModality('video'), ['video_generation']);
  assert.deepEqual(getOperationsForModality('audio_speech'), ['audio_speech']);
  assert.deepEqual(getOperationsForModality('audio_transcription'), [
    'audio_transcription'
  ]);
});

test('detects backend media support from operations or metrics', () => {
  assert.equal(hasMediaSupport({}), false);
  assert.equal(
    hasMediaSupport({
      operations: [{ key: 'chat_completion', label: 'Chat' }]
    }),
    false
  );
  assert.equal(
    hasMediaSupport({
      operations: [{ key: 'video_generation', label: 'Video' }]
    }),
    true
  );
  assert.equal(
    hasMediaSupport({
      metrics: [{ key: AUDIO_CHARACTERS_METRIC, label: 'Audio Characters' }]
    }),
    true
  );
});

test('returns modality-scoped metric options, defaults, and sorts', () => {
  const allMeta = [
    { key: IMAGE_COUNT_METRIC, label: 'Images' },
    { key: IMAGE_PIXELS_METRIC, label: 'Pixels' },
    { key: VIDEO_COUNT_METRIC, label: 'Videos' },
    { key: VIDEO_SECONDS_METRIC, label: 'Video Duration' },
    { key: AUDIO_CHARACTERS_METRIC, label: 'Audio Characters' },
    { key: AUDIO_SECONDS_METRIC, label: 'Audio Duration' }
  ];

  const allOpts = getMediaMetricOptions('all', allMeta);
  assert.deepEqual(
    allOpts.map((o) => o.value),
    [API_REQUESTS_METRIC]
  );
  assert.equal(getDefaultMediaMetric('all', allOpts), API_REQUESTS_METRIC);

  const imageOpts = getMediaMetricOptions('image', allMeta);
  assert.deepEqual(
    imageOpts.map((o) => o.value),
    [IMAGE_COUNT_METRIC, IMAGE_PIXELS_METRIC, API_REQUESTS_METRIC]
  );
  assert.equal(getDefaultMediaMetric('image', imageOpts), IMAGE_COUNT_METRIC);

  const videoOpts = getMediaMetricOptions('video', allMeta);
  assert.equal(getDefaultMediaMetric('video', videoOpts), VIDEO_SECONDS_METRIC);

  const ttsOpts = getMediaMetricOptions('audio_speech', allMeta);
  assert.deepEqual(
    ttsOpts.map((o) => o.value),
    [AUDIO_CHARACTERS_METRIC, API_REQUESTS_METRIC]
  );
  assert.equal(
    getDefaultMediaMetric('audio_speech', ttsOpts),
    AUDIO_CHARACTERS_METRIC
  );

  const sttOpts = getMediaMetricOptions('audio_transcription', allMeta);
  assert.deepEqual(
    sttOpts.map((o) => o.value),
    [AUDIO_SECONDS_METRIC, API_REQUESTS_METRIC]
  );
  assert.equal(
    getDefaultMediaMetric('audio_transcription', sttOpts),
    AUDIO_SECONDS_METRIC
  );

  assert.equal(getDefaultMediaSort('all'), '-api_requests');
  assert.equal(getDefaultMediaSort('image'), '-image_count');
  assert.equal(getDefaultMediaSort('video'), '-video_seconds');
  assert.equal(getDefaultMediaSort('audio_speech'), '-audio_characters');
  assert.equal(getDefaultMediaSort('audio_transcription'), '-audio_seconds');
});

test('detects per-modality counters cleanly', () => {
  assert.equal(hasImageUsage({ image_count: 1 }), true);
  assert.equal(hasVideoUsage({ video_seconds: 5 }), true);
});

test('formats pixels and durations cleanly', () => {
  assert.equal(formatImagePixels(0), '0');
  assert.equal(formatImagePixels(1_048_576), '1.05 MP');
  assert.equal(formatImagePixels(1_680_000_000), '1,680 MP');

  assert.equal(formatVideoSeconds(0), '0s');
  assert.equal(formatVideoSeconds(4.08), '4.08s');
  assert.equal(formatVideoSeconds(3512.88), '58m 33s');
  assert.equal(formatAudioSeconds(3665.2), '1h 1m');
  assert.equal(formatAudioSeconds(17_267), '4h 48m');
  assert.equal(formatAudioSeconds(7200), '2h');
  assert.equal(formatAudioSeconds(450_000), '125h');
  assert.equal(formatAudioSeconds(4_500_000), '1.3Kh');

  assert.equal(getMediaOperationLabel('image_generation'), 'Image');
  assert.equal(getMediaOperationLabel('video_generation'), 'Video');
  assert.equal(getMediaOperationLabel('audio_speech'), 'TTS');
  assert.equal(getMediaOperationLabel('audio_transcription'), 'STT');
  assert.equal(getMediaOperationLabel('custom_op', 'Custom'), 'Custom');

  assert.equal(
    formatUsageMetricValue(IMAGE_PIXELS_METRIC, 2_500_000),
    '2.5 MP'
  );
  assert.equal(formatUsageMetricValue(VIDEO_SECONDS_METRIC, 80), '1m 20s');
  assert.equal(formatUsageMetricValue(AUDIO_SECONDS_METRIC, 90), '1m 30s');
});
