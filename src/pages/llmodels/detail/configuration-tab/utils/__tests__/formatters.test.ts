import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  formatDurationShort,
  formatEnvEntries,
  formatGatherSummary,
  formatLocalKVCacheDetails,
  formatLoraAdapter,
  formatRecordTags,
  formatRepository,
  formatRoleResources,
  formatScalingRuleSummary,
  formatSpeculativeSummary,
  isSensitiveEnvKey,
  resolveRoleBackendInfo,
  resolveRoleEffectiveEnv
} from '../formatters';

const intl = {
  locale: 'en-US',
  formatMessage: (
    { id }: { id: string },
    values?: Record<string, any>
  ): string => {
    const dict: Record<string, string> = {
      'common.button.enabled': 'Enabled',
      'models.form.numDraftTokens': 'Number of Draft Tokens',
      'models.form.ramRatio': 'RAM-to-VRAM Ratio',
      'models.form.ramSize': 'Maximum RAM Size (GiB)',
      'models.form.chunkSize': 'Size of Cache Chunks',
      'models.form.scaling.repeat.daily': 'Every day',
      'models.form.scaling.summary.monthDays': 'Day {days}',
      'models.form.scaling.nextDayBadge': '+1 day',
      'models.form.replicas': 'Replicas',
      'models.form.gather.target.auto': 'Automatic',
      'models.form.gather.target.host': 'Same worker',
      'models.form.gather.target.layer': 'Same {layer}',
      'models.form.gather.unmet.must': 'Refuse',
      'models.form.gather.unmet.prefer': 'Deploy anyway',
      'models.form.roles.resources.cpu': 'CPU (cores)',
      'models.form.roles.resources.memory': 'Memory (GiB)'
    };
    let text = dict[id] ?? id;
    if (values) {
      for (const [k, v] of Object.entries(values)) {
        text = text.replace(`{${k}}`, String(v));
      }
    }
    return text;
  }
};

test('isSensitiveEnvKey flags credential keys without false positives on tuning vars', () => {
  for (const key of [
    'PRIVATE_KEY',
    'HF_TOKEN',
    'OPENAI_API_KEY',
    'AWS_SECRET_ACCESS_KEY',
    'DB_PASSWORD',
    'AUTH_HEADER',
    'MODELSCOPE_API_TOKEN',
    'MY_CREDENTIAL'
  ]) {
    assert.equal(
      isSensitiveEnvKey(key),
      true,
      `expected ${key} to be sensitive`
    );
  }
  for (const key of [
    'VLLM_USE_V1',
    'NCCL_DEBUG',
    'CUDA_VISIBLE_DEVICES',
    'TOKENIZERS_PARALLELISM',
    'OMP_NUM_THREADS',
    'GPUSTACK_MODEL_VRAM_CLAIM'
  ]) {
    assert.equal(
      isSensitiveEnvKey(key),
      false,
      `expected ${key} not to be sensitive`
    );
  }
});

test('formatEnvEntries sorts keys and marks sensitivity', () => {
  const entries = formatEnvEntries({
    VLLM_USE_V1: '1',
    HF_TOKEN: 'hf_secret'
  });
  assert.deepEqual(entries, [
    { key: 'HF_TOKEN', value: 'hf_secret', sensitive: true },
    { key: 'VLLM_USE_V1', value: '1', sensitive: false }
  ]);
});

test('resolveRoleEffectiveEnv follows merge, replace, legacy, and kv-conductor rules', () => {
  const modelEnv = { A: '1', B: '2' };
  assert.deepEqual(
    resolveRoleEffectiveEnv(
      {
        name: 'prefill',
        replicas: 1,
        env_mode: 'merge',
        env: { B: '9', C: '3' }
      },
      modelEnv
    ),
    { A: '1', B: '9', C: '3' }
  );
  assert.deepEqual(
    resolveRoleEffectiveEnv(
      { name: 'decode', replicas: 1, env_mode: 'replace', env: { C: '3' } },
      modelEnv
    ),
    { C: '3' }
  );
  assert.equal(
    resolveRoleEffectiveEnv(
      { name: 'decode', replicas: 1, env_mode: 'replace', env: {} },
      modelEnv
    ),
    null
  );
  assert.deepEqual(
    resolveRoleEffectiveEnv(
      { name: 'prefill', replicas: 1, env: null },
      modelEnv
    ),
    { A: '1', B: '2' }
  );
  assert.equal(
    resolveRoleEffectiveEnv(
      { name: 'kv-conductor', replicas: 1, env: null },
      modelEnv
    ),
    null
  );
});

test('formatSpeculativeSummary formats eagle3, mtp, and ngram configurations', () => {
  assert.equal(formatSpeculativeSummary(intl, { enabled: false }), null);
  assert.equal(
    formatSpeculativeSummary(intl, {
      enabled: true,
      algorithm: 'eagle3',
      draft_model: 'org/draft-eagle3',
      num_draft_tokens: 4
    }),
    'Eagle3 · org/draft-eagle3 · Number of Draft Tokens: 4'
  );
  assert.equal(
    formatSpeculativeSummary(intl, {
      enabled: true,
      algorithm: 'ngram',
      num_draft_tokens: 5,
      ngram_min_match_length: 2,
      ngram_max_match_length: 8
    }),
    'N-gram · Number of Draft Tokens: 5 · N-gram: 2–8'
  );
});

test('formatLocalKVCacheDetails renders local parameters and omits shared mode', () => {
  assert.equal(
    formatLocalKVCacheDetails(intl, {
      enabled: true,
      mode: 'shared',
      cache_service_id: 3
    }),
    null
  );
  assert.equal(
    formatLocalKVCacheDetails(intl, {
      enabled: true,
      mode: 'local',
      ram_ratio: 1.2,
      ram_size: 32,
      chunk_size: 256
    }),
    'RAM-to-VRAM Ratio: 1.2 · Maximum RAM Size (GiB): 32 · Size of Cache Chunks: 256'
  );
});

test('formatScalingRuleSummary formats daily, cross-day, and raw cron rules', () => {
  assert.equal(
    formatScalingRuleSummary(intl, {
      name: 'Peak',
      start_cron: '0 9 * * *',
      duration_seconds: 9 * 3600,
      replicas: 4
    }),
    'Peak · Every day, 09:00 → 18:00 · Replicas: 4'
  );
  assert.equal(
    formatScalingRuleSummary(intl, {
      start_cron: '0 22 * * *',
      duration_seconds: 4 * 3600,
      replicas: 2
    }),
    'Every day, 22:00 → 02:00 (+1 day) · Replicas: 2'
  );
  // Multi-day duration (> 24h) must not wrap into "+1 day"
  const multiDay = formatScalingRuleSummary(intl, {
    start_cron: '0 9 * * 1',
    duration_seconds: 2 * 86400,
    replicas: 3
  });
  assert.ok(multiDay.includes('2d'), `expected 2d in "${multiDay}"`);
  assert.ok(!multiDay.includes('+1 day'));
  // Rounding carry edge cases in formatDurationShort
  assert.equal(formatDurationShort(5400), '1h 30m');
  assert.equal(formatDurationShort(3570), '1h');
  assert.equal(formatDurationShort(86400 + 3570), '1d 1h');
  assert.equal(formatDurationShort(45), '45s');
  // Out-of-range cron day values fall back safely
  assert.ok(
    formatScalingRuleSummary(intl, {
      start_cron: '0 9 99 * *',
      duration_seconds: 3600,
      replicas: 1
    }).includes('0 9 99 * *')
  );
});

test('resolveRoleBackendInfo isolates explicit role backend or custom image from parent version', () => {
  const model: any = {
    backend: 'vLLM',
    backend_version: '0.8.5',
    image_name: 'parent/vllm:0.8.5',
    run_command: 'vllm serve'
  };
  // Inheriting role gets parent version/image
  const inherited = resolveRoleBackendInfo(
    { name: 'prefill', replicas: 1 },
    model
  );
  assert.equal(inherited.program, 'vLLM 0.8.5');
  assert.equal(inherited.effectiveImage, 'parent/vllm:0.8.5');

  // Role overriding backend (even same name) owns its version/image independently
  const explicitSame = resolveRoleBackendInfo(
    { name: 'prefill', replicas: 1, backend: 'vLLM', backend_version: null },
    model
  );
  assert.equal(explicitSame.program, 'vLLM');
  assert.equal(explicitSame.effectiveImage, null);

  // Role with custom image does not display parent backend_version alongside it
  const customImage = resolveRoleBackendInfo(
    {
      name: 'decode',
      replicas: 1,
      image_name: 'custom/vllm:dev'
    },
    model
  );
  assert.equal(customImage.program, 'vLLM');
  assert.equal(customImage.effectiveImage, 'custom/vllm:dev');
});

test('formatGatherSummary, formatRoleResources, formatRecordTags, formatLoraAdapter, and formatRepository', () => {
  assert.equal(formatGatherSummary(intl, null), 'Automatic');
  assert.equal(
    formatGatherSummary(intl, { strategy: 'MustGather', layer: 'node' }),
    'Same worker · Refuse'
  );
  assert.equal(
    formatGatherSummary(intl, { strategy: 'PreferGather', layer: 'rack' }),
    'Same rack · Deploy anyway'
  );
  assert.equal(
    formatRoleResources(intl, { cpu: 2, memory: 4 * 1024 ** 3 }),
    'CPU (cores): 2 · Memory (GiB): 4'
  );
  assert.deepEqual(formatRecordTags({ zone: 'b', rack: 'r1' }), [
    'rack=r1',
    'zone=b'
  ]);
  assert.deepEqual(
    formatLoraAdapter({ lora_name: 'sql', lora_repo_name: 'org/sql-lora' }),
    { name: 'sql', target: 'org/sql-lora' }
  );
  assert.deepEqual(
    formatLoraAdapter({
      lora_name: 'local-sql',
      source: 'local_path',
      local_path: '/models/lora-sql',
      lora_repo_name: 'fallback'
    }),
    { name: 'local-sql', target: '/models/lora-sql' }
  );
  assert.equal(
    formatRepository({
      source: 'huggingface',
      huggingface_repo_id: 'Qwen/Qwen3-GGUF',
      huggingface_filename: 'qwen3-q4.gguf'
    } as any),
    'Qwen/Qwen3-GGUF / qwen3-q4.gguf'
  );
  // Stale HF filename must not attach to a local_path model
  assert.equal(
    formatRepository({
      source: 'local_path',
      local_path: '/models/qwen3',
      huggingface_filename: 'stale.gguf'
    } as any),
    '/models/qwen3'
  );
});
