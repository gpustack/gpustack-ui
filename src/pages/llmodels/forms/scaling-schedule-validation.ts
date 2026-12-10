import { CronExpressionParser } from 'cron-parser';
import type { ScalingSchedule } from '../config/types';
import {
  convertCroniterDowForPreview,
  hasInvalidQuestionMarkField
} from './scaling-schedule-preview';

export type ScalingScheduleCronError = 'empty' | 'fiveFields' | 'invalid';

export interface ValidateCronOptions {
  allowEmpty?: boolean;
  savedCrons?: ReadonlySet<string> | null;
}

const CRONITER_ALIASES = new Set([
  '@midnight',
  '@hourly',
  '@daily',
  '@weekly',
  '@monthly',
  '@yearly',
  '@annually'
]);

const FIELD_RANGES: ReadonlyArray<readonly [number, number]> = [
  [0, 59], // minute
  [0, 23], // hour
  [1, 31], // day-of-month
  [1, 12], // month
  [0, 7] // day-of-week
];

const RANDOM_FIELD_RE = /^r(?:\((\d+)-(\d+)\))?(?:\/(\d+))?$/i;

const DOW_ALPHA_TO_NUM: Record<string, number> = {
  sun: 0,
  mon: 1,
  tue: 2,
  wed: 3,
  thu: 4,
  fri: 5,
  sat: 6
};

const normalizeRandomField = (field: string, index: number): string | null => {
  const match = RANDOM_FIELD_RE.exec(field);
  if (!match) return field;
  const [min, max] = FIELD_RANGES[index];
  const [, rawBegin, rawEnd, rawDivisor] = match;
  if (rawDivisor !== undefined && Number(rawDivisor) <= 0) {
    return null;
  }
  if (rawBegin !== undefined && rawEnd !== undefined) {
    const begin = Number(rawBegin);
    const end = Number(rawEnd);
    if (begin >= end || begin < min || end > max) {
      return null;
    }
    return String(begin);
  }
  return String(min);
};

const normalizeDomField = (field: string): string =>
  field
    .split(',')
    .map((part) => part.replace(/^(\d+)-l(\/\d+)?$/i, '$1-31$2'))
    .join(',');

const normalizeDowForValidation = (dowField: string): string | null => {
  let converted: string;
  try {
    converted = convertCroniterDowForPreview(dowField);
  } catch {
    return null;
  }
  const parts = converted.split(',');
  // croniter allows comma-separated `#` entries and weekday ranges like
  // `mon-fri#1`, which cron-parser rejects when combined. Validate each part
  // here and pass a single representative `#` entry to cron-parser.
  if (parts.some((part) => part.includes('#'))) {
    for (const part of parts) {
      if (!part.includes('#')) {
        if (/^[0-7]L$/i.test(part) || part === '*' || part === '?') {
          continue;
        }
        return null;
      }
      const [base] = part.split('#');
      if (base.includes('-')) {
        const [start, end] = base.toLowerCase().split('-');
        const startNum = DOW_ALPHA_TO_NUM[start];
        const endNum = DOW_ALPHA_TO_NUM[end];
        if (
          startNum === undefined ||
          endNum === undefined ||
          (startNum > endNum && endNum !== 0)
        ) {
          return null;
        }
      }
    }
    const firstHashPart = parts.find((part) => part.includes('#'))!;
    const [firstBase, firstNth] = firstHashPart.split('#');
    const repDay = firstBase.includes('-')
      ? firstBase.split('-')[0]
      : firstBase;
    return `${repDay}#${firstNth}`;
  }
  // croniter treats `-0` (ending on Sunday) as `-7` in day-of-week ranges.
  return parts
    .map((part) => part.replace(/^([^-/]+)-0(\/\d+)?$/, '$1-7$2'))
    .join(',');
};

export const getSavedScalingScheduleCrons = (
  original?: ScalingSchedule | null
): Set<string> =>
  new Set(
    (original?.rules || [])
      .map((rule) => rule.start_cron)
      .filter((cron): cron is string => Boolean(cron))
  );

export const getScalingScheduleCronError = (
  cron: string,
  options?: ValidateCronOptions
): ScalingScheduleCronError | null => {
  if (typeof cron !== 'string') return 'invalid';
  if (cron === '') {
    return options?.allowEmpty ? null : 'empty';
  }
  // The server allows stored expressions to round-trip unchanged on edit.
  if (options?.savedCrons?.has(cron)) {
    return null;
  }
  if (!cron.trim()) {
    return 'invalid';
  }
  // Scheduled scaling supplies no hash_id to croniter.
  if (/\bh\b/i.test(cron)) {
    return 'invalid';
  }
  // croniter accepts these aliases without hashing; spaces around an alias
  // are rejected by croniter because alias lookup runs before splitting.
  if (CRONITER_ALIASES.has(cron.toLowerCase())) {
    return null;
  }
  const fields = cron.trim().split(/\s+/);
  if (fields.length > 5) {
    return 'fiveFields';
  }
  if (fields.length < 5) {
    return 'invalid';
  }
  if (hasInvalidQuestionMarkField(fields)) {
    return 'invalid';
  }

  const normalizedFields: string[] = [];
  for (let i = 0; i < 5; i++) {
    const normalized = normalizeRandomField(fields[i], i);
    if (normalized === null) {
      return 'invalid';
    }
    normalizedFields.push(normalized);
  }
  normalizedFields[2] = normalizeDomField(normalizedFields[2]);
  const normalizedDow = normalizeDowForValidation(normalizedFields[4]);
  if (normalizedDow === null) {
    return 'invalid';
  }
  normalizedFields[4] = normalizedDow;

  try {
    // Check field ranges and reachable dates (e.g. reject Feb 30).
    CronExpressionParser.parse(['0', ...normalizedFields].join(' ')).next();
    return null;
  } catch {
    return 'invalid';
  }
};

export const canSaveScalingScheduleCron = (cron: string): boolean =>
  getScalingScheduleCronError(cron) === null;

const isReplicaCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

const isValidDuration = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value > 0 &&
  value <= 366 * 24 * 3600;

export const canSaveDisabledScalingSchedule = (
  schedule: ScalingSchedule,
  original?: ScalingSchedule | null
): boolean => {
  if (
    schedule.baseline_replicas != null &&
    !isReplicaCount(schedule.baseline_replicas)
  ) {
    return false;
  }
  const savedCrons = getSavedScalingScheduleCrons(original);
  return (schedule.rules || []).every((rule) => {
    if (!isReplicaCount(rule.replicas)) return false;
    if (
      rule.duration_seconds != null &&
      !isValidDuration(rule.duration_seconds)
    ) {
      return false;
    }
    return (
      getScalingScheduleCronError(rule.start_cron, {
        allowEmpty: true,
        savedCrons
      }) === null
    );
  });
};

export const canSubmitEnabledScalingSchedule = (
  schedule: ScalingSchedule,
  original?: ScalingSchedule | null
): boolean => {
  const savedCrons = getSavedScalingScheduleCrons(original);
  return (
    isReplicaCount(schedule.baseline_replicas) &&
    !!schedule.rules?.length &&
    schedule.rules.every(
      (rule) =>
        isReplicaCount(rule.replicas) &&
        isValidDuration(rule.duration_seconds) &&
        getScalingScheduleCronError(rule.start_cron, {
          allowEmpty: false,
          savedCrons
        }) === null
    )
  );
};
