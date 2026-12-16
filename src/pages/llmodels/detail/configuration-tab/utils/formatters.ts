import cronstrue from 'cronstrue/i18n';
import { RoleOrder } from '../../../config';
import type {
  ExtendedKVCacheConfig,
  ListItem,
  PDPlanSummary,
  RoleSpec,
  ScalingScheduleRule,
  SpeculativeConfig
} from '../../../config/types';
import { getScalingSchedulePreviewCron } from '../../../forms/scaling-schedule-preview';

export type IntlLike = {
  locale?: string;
  formatMessage: (
    descriptor: { id: string },
    values?: Record<string, any>
  ) => string;
};

export interface EnvEntry {
  key: string;
  value: string;
  sensitive: boolean;
}

const SENSITIVE_ENV_KEY_PATTERN =
  /(?:^|_)(?:key|token|secret|password|passwd|pwd|auth|credential|credentials|cookie|bearer|private|cert|signing)(?:$|_)|(?:apikey|accesstoken|authtoken|privkey|passphrase)/i;

export const isSensitiveEnvKey = (key: string): boolean =>
  SENSITIVE_ENV_KEY_PATTERN.test(key.trim());

export const formatEnvEntries = (
  env?: Record<string, any> | null
): EnvEntry[] => {
  if (!env || typeof env !== 'object') return [];
  return Object.entries(env)
    .filter(([key]) => Boolean(key))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => ({
      key,
      value: value == null ? '' : String(value),
      sensitive: isSensitiveEnvKey(key)
    }));
};

export const isEngineRole = (roleName: string): boolean =>
  roleName !== 'router' && roleName !== 'kv-conductor';

export const sortRoles = (roles?: RoleSpec[] | null): RoleSpec[] => {
  if (!roles?.length) return [];
  return [...roles].sort((a, b) => {
    const idxA = RoleOrder.indexOf(a.name.toLowerCase());
    const idxB = RoleOrder.indexOf(b.name.toLowerCase());
    if (idxA === -1 && idxB === -1) return a.name.localeCompare(b.name);
    if (idxA === -1) return 1;
    if (idxB === -1) return -1;
    return idxA - idxB;
  });
};

export const resolveRoleEffectiveEnv = (
  role: RoleSpec,
  modelEnv?: Record<string, string> | null
): Record<string, string> | null => {
  if (role.name === 'kv-conductor') {
    return role.env && Object.keys(role.env).length ? role.env : null;
  }
  if (role.env_mode === 'replace') {
    return role.env && Object.keys(role.env).length ? role.env : null;
  }
  if (role.env_mode === 'merge') {
    const merged = { ...(modelEnv || {}), ...(role.env || {}) };
    return Object.keys(merged).length ? merged : null;
  }
  const effective = role.env == null ? modelEnv : role.env;
  return effective && Object.keys(effective).length ? effective : null;
};

export const resolveRoleBackendInfo = (
  role: RoleSpec,
  model: ListItem,
  savedPlan?: PDPlanSummary | null
) => {
  const inheritsEngine = isEngineRole(role.name);
  const resolved = savedPlan?.roles?.[role.name];
  const effectiveBackend =
    resolved?.backend ||
    role.backend ||
    (inheritsEngine ? model.backend : undefined);
  const sameEngineAsParent =
    !effectiveBackend ||
    !model.backend ||
    effectiveBackend.trim().toLowerCase() ===
      model.backend.trim().toLowerCase();
  const independentBackend = Boolean(role.backend?.trim());
  const hasOwnImage = Boolean(role.image_name?.trim());
  const inheritsVersion =
    inheritsEngine && sameEngineAsParent && !independentBackend && !hasOwnImage;
  const effectiveVersion =
    resolved?.backend_version ||
    role.backend_version ||
    (inheritsVersion ? model.backend_version : undefined);
  const program = [effectiveBackend, effectiveVersion]
    .filter(Boolean)
    .join(' ');
  const effectiveImage =
    role.image_name ??
    (inheritsEngine && sameEngineAsParent && !independentBackend
      ? model.image_name
      : null) ??
    null;
  const effectiveCommand =
    role.run_command ??
    (inheritsEngine && sameEngineAsParent && !independentBackend
      ? model.run_command
      : null) ??
    null;
  const parameters =
    role.backend_parameters ??
    (inheritsEngine ? model.backend_parameters : null) ??
    [];
  return {
    inheritsEngine,
    effectiveBackend,
    effectiveVersion,
    program,
    effectiveImage,
    effectiveCommand,
    parameters
  };
};

export const formatRecordTags = (
  record?: Record<string, any> | null
): string[] => {
  if (!record || typeof record !== 'object') return [];
  return Object.entries(record)
    .filter(([key]) => Boolean(key))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) =>
      value == null || value === '' ? key : `${key}=${String(value)}`
    );
};

const ALGORITHM_LABELS: Record<string, string> = {
  eagle3: 'Eagle3',
  mtp: 'MTP',
  ngram: 'N-gram'
};

export const formatSpeculativeSummary = (
  intl: IntlLike,
  config?: Partial<SpeculativeConfig> | null
): string | null => {
  if (!config?.enabled) return null;
  const parts: string[] = [];
  if (config.algorithm) {
    parts.push(
      ALGORITHM_LABELS[config.algorithm.toLowerCase()] || config.algorithm
    );
  }
  if (config.draft_model) {
    parts.push(config.draft_model);
  }
  if (config.num_draft_tokens != null) {
    parts.push(
      `${intl.formatMessage({ id: 'models.form.numDraftTokens' })}: ${config.num_draft_tokens}`
    );
  }
  if (
    config.algorithm?.toLowerCase() === 'ngram' &&
    (config.ngram_min_match_length != null ||
      config.ngram_max_match_length != null)
  ) {
    const min = config.ngram_min_match_length ?? '—';
    const max = config.ngram_max_match_length ?? '—';
    parts.push(`N-gram: ${min}–${max}`);
  }
  return parts.length
    ? parts.join(' · ')
    : intl.formatMessage({ id: 'common.button.enabled' });
};

export const formatLocalKVCacheDetails = (
  intl: IntlLike,
  cache?: Partial<ExtendedKVCacheConfig> | null
): string | null => {
  if (!cache?.enabled || cache.mode === 'shared') return null;
  const parts: string[] = [];
  if (cache.ram_ratio != null) {
    parts.push(
      `${intl.formatMessage({ id: 'models.form.ramRatio' })}: ${cache.ram_ratio}`
    );
  }
  if (cache.ram_size != null) {
    parts.push(
      `${intl.formatMessage({ id: 'models.form.ramSize' })}: ${cache.ram_size}`
    );
  }
  if (cache.chunk_size != null) {
    parts.push(
      `${intl.formatMessage({ id: 'models.form.chunkSize' })}: ${cache.chunk_size}`
    );
  }
  return parts.length ? parts.join(' · ') : null;
};

export const formatLoraAdapter = (adapter: {
  lora_name?: string;
  lora_repo_name?: string;
  local_path?: string;
  path?: string;
  source?: string;
}): { name: string; target: string } => {
  const name = adapter.lora_name?.trim() || '—';
  const target =
    adapter.source === 'local_path'
      ? adapter.local_path || adapter.lora_repo_name || adapter.path || ''
      : adapter.lora_repo_name || adapter.local_path || adapter.path || '';
  return { name, target };
};

export const formatDurationShort = (seconds?: number | null): string => {
  if (!seconds || seconds <= 0) return '';
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const totalMinutes = Math.round(seconds / 60);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  return parts.join(' ');
};

const cronstrueLocaleMap: Record<string, string> = {
  'zh-CN': 'zh_CN',
  'en-US': 'en',
  'ja-JP': 'ja',
  'ru-RU': 'ru',
  'tr-TR': 'tr'
};

const cronstrueToString = (cron: string, options: any): string | null => {
  const lib = cronstrue as any;
  if (lib?.toString && lib.toString !== Object.prototype.toString) {
    return lib.toString(cron, options);
  }
  if (typeof lib?.default?.toString === 'function') {
    return lib.default.toString(cron, options);
  }
  return null;
};

const pad2 = (n: number) => `${n}`.padStart(2, '0');
const WEEKDAY_VALUES = [1, 2, 3, 4, 5, 6, 0];
const MINUTES_PER_DAY = 1440;

const parseStructuredCron = (cron?: string | null) => {
  const parts = cron?.trim().split(/\s+/);
  if (!parts || parts.length !== 5) return null;
  const [m, h, dom, mon, dow] = parts;
  if (!/^\d+$/.test(m) || !/^\d+$/.test(h) || mon !== '*') return null;
  const hour = Number(h);
  const minute = Number(m);
  if (hour > 23 || minute > 59) return null;
  if (dom === '*' && dow === '*') {
    return { repeat: 'daily' as const, days: [] as number[], hour, minute };
  }
  if (dom === '*' && /^\d+(,\d+)*$/.test(dow)) {
    const rawDays = dow.split(',').map(Number);
    if (rawDays.some((d) => d < 0 || d > 7)) return null;
    return {
      repeat: 'weekly' as const,
      days: rawDays.map((x) => x % 7),
      hour,
      minute
    };
  }
  if (dow === '*' && /^\d+(,\d+)*$/.test(dom)) {
    const rawDays = dom.split(',').map(Number);
    if (rawDays.some((d) => d < 1 || d > 31)) return null;
    return {
      repeat: 'monthly' as const,
      days: rawDays,
      hour,
      minute
    };
  }
  return null;
};

const weekdayLabelShort = (v: number, locale: string): string => {
  const d = new Date(Date.UTC(2024, 0, 7 + v));
  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      timeZone: 'UTC'
    }).format(d);
  } catch {
    return String(v);
  }
};

export const formatScalingRuleSummary = (
  intl: IntlLike,
  rule: ScalingScheduleRule
): string => {
  const uiLocale = intl.locale || 'en-US';
  const startCron = rule.start_cron?.trim() || '';
  const parsed = parseStructuredCron(startCron);
  let scheduleText = startCron || '—';

  if (
    parsed &&
    rule.duration_seconds &&
    rule.duration_seconds > 0 &&
    rule.duration_seconds <= 86400
  ) {
    const startText = `${pad2(parsed.hour)}:${pad2(parsed.minute)}`;
    const totalMinutes =
      parsed.hour * 60 + parsed.minute + Math.round(rule.duration_seconds / 60);
    const wrapped =
      ((totalMinutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
    const endText = `${pad2(Math.floor(wrapped / 60))}:${pad2(wrapped % 60)}`;
    const crossesDay = totalMinutes >= MINUTES_PER_DAY;
    let dayPhrase: string;
    if (parsed.repeat === 'weekly') {
      const selected = WEEKDAY_VALUES.filter((v) => parsed.days.includes(v));
      dayPhrase = (selected.length ? selected : [1])
        .map((v) => weekdayLabelShort(v, uiLocale))
        .join(', ');
    } else if (parsed.repeat === 'monthly') {
      dayPhrase = intl.formatMessage(
        { id: 'models.form.scaling.summary.monthDays' },
        { days: (parsed.days.length ? parsed.days : [1]).join(', ') }
      );
    } else {
      dayPhrase = intl.formatMessage({
        id: 'models.form.scaling.repeat.daily'
      });
    }
    const suffix = crossesDay
      ? ` (${intl.formatMessage({ id: 'models.form.scaling.nextDayBadge' })})`
      : '';
    scheduleText = `${dayPhrase}, ${startText} → ${endText}${suffix}`;
  } else if (startCron) {
    const duration = formatDurationShort(rule.duration_seconds);
    try {
      const cronLocale = cronstrueLocaleMap[uiLocale] || 'en';
      const described = cronstrueToString(
        getScalingSchedulePreviewCron(startCron),
        {
          locale: cronLocale,
          use24HourTimeFormat: true,
          throwExceptionOnParseError: true
        }
      );
      if (described) {
        scheduleText = duration ? `${described} · ${duration}` : described;
      } else if (duration) {
        scheduleText = `${startCron} · ${duration}`;
      }
    } catch {
      scheduleText = duration ? `${startCron} · ${duration}` : startCron;
    }
  }

  const replicasText = `${intl.formatMessage({ id: 'models.form.replicas' })}: ${rule.replicas}`;
  return [rule.name, scheduleText, replicasText].filter(Boolean).join(' · ');
};

export const formatGatherSummary = (
  intl: IntlLike,
  gather?: ListItem['gather']
): string => {
  if (!gather?.layer && !gather?.strategy) {
    return intl.formatMessage({ id: 'models.form.gather.target.auto' });
  }
  const layerLabel = !gather.layer
    ? intl.formatMessage({ id: 'models.form.gather.target.auto' })
    : gather.layer === 'node'
      ? intl.formatMessage({ id: 'models.form.gather.target.host' })
      : intl.formatMessage(
          { id: 'models.form.gather.target.layer' },
          { layer: gather.layer }
        );
  if (!gather.layer || !gather.strategy) {
    return layerLabel;
  }
  const strategyLabel = intl.formatMessage({
    id:
      gather.strategy === 'MustGather'
        ? 'models.form.gather.unmet.must'
        : 'models.form.gather.unmet.prefer'
  });
  return `${layerLabel} · ${strategyLabel}`;
};

const GIB = 1024 ** 3;

export const formatRoleResources = (
  intl: IntlLike,
  resources?: RoleSpec['resources']
): string | null => {
  if (!resources) return null;
  const parts: string[] = [];
  if (resources.cpu != null) {
    parts.push(
      `${intl.formatMessage({ id: 'models.form.roles.resources.cpu' })}: ${resources.cpu}`
    );
  }
  if (resources.memory != null) {
    const gib = Number((resources.memory / GIB).toFixed(2));
    parts.push(
      `${intl.formatMessage({ id: 'models.form.roles.resources.memory' })}: ${gib}`
    );
  }
  return parts.length ? parts.join(' · ') : null;
};

const joinRepoAndFile = (
  repo?: string | null,
  file?: string | null
): string | null => {
  if (!repo) return null;
  if (file && !repo.endsWith(file)) {
    return `${repo} / ${file}`;
  }
  return repo;
};

export const formatRepository = (model: ListItem): string => {
  if (model.source === 'huggingface' && model.huggingface_repo_id) {
    return (
      joinRepoAndFile(model.huggingface_repo_id, model.huggingface_filename) ||
      '—'
    );
  }
  if (model.source === 'model_scope' && model.model_scope_model_id) {
    return (
      joinRepoAndFile(
        model.model_scope_model_id,
        model.model_scope_file_path
      ) || '—'
    );
  }
  if (model.source === 'local_path' && model.local_path) {
    return model.local_path;
  }
  if (model.source === 'ollama_library' && model.ollama_library_model_name) {
    return model.ollama_library_model_name;
  }
  return (
    joinRepoAndFile(model.huggingface_repo_id, model.huggingface_filename) ||
    joinRepoAndFile(model.model_scope_model_id, model.model_scope_file_path) ||
    model.local_path ||
    model.ollama_library_model_name ||
    '—'
  );
};
