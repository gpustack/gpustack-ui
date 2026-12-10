import { CronExpressionParser } from 'cron-parser';

const DOW_TOKEN_RE = /^(?:[0-7]|sun|mon|tue|wed|thu|fri|sat)$/i;
const DOW_NTH_RE =
  /^(?:(?:[0-7]|sun|mon|tue|wed|thu|fri|sat)|(?:sun|mon|tue|wed|thu|fri|sat)-(?:sun|mon|tue|wed|thu|fri|sat))#[1-5]$/i;

export const hasInvalidQuestionMarkField = (fields: string[]): boolean =>
  fields.some(
    (field, index) =>
      field.includes('?') && (field !== '?' || (index !== 2 && index !== 4))
  );

export const convertCroniterDowForPreview = (dowField: string): string => {
  const parts = dowField.split(',');
  let hasSpecial = false;
  let hasLiteral = false;
  const converted = parts.map((part) => {
    if (/L/i.test(part)) {
      if (!/^L[0-7]$/i.test(part)) {
        throw new Error('Day-of-week syntax cannot be confirmed');
      }
      hasSpecial = true;
      return `${part.slice(1)}L`;
    }
    if (part.includes('#')) {
      if (!DOW_NTH_RE.test(part)) {
        throw new Error('Day-of-week nth syntax cannot be confirmed');
      }
      hasSpecial = true;
      return part;
    }
    if (part !== '*' && part !== '?') {
      hasLiteral = true;
    }
    return part;
  });

  if (hasSpecial && hasLiteral) {
    throw new Error('Day-of-week cannot mix literal and nth/L values');
  }
  return converted.join(',');
};

export const getScalingSchedulePreviewCron = (cron: string): string => {
  if (typeof cron !== 'string' || /\bh\b/i.test(cron)) {
    throw new Error('Cron syntax cannot be previewed');
  }
  const fields = cron.trim().split(/\s+/);
  if (fields.length !== 5) {
    throw new Error('Cron syntax cannot be previewed');
  }
  if (hasInvalidQuestionMarkField(fields)) {
    throw new Error('Question mark syntax cannot be previewed');
  }
  // croniter uses L5 for the last Friday; cron-parser/cronstrue expect 5L
  // and a leading seconds field. Convert only for preview.
  fields[4] = convertCroniterDowForPreview(fields[4]);
  return ['0', ...fields].join(' ');
};

export const canPreviewScalingScheduleCron = (cron: string): boolean => {
  try {
    CronExpressionParser.parse(getScalingSchedulePreviewCron(cron)).next();
    return true;
  } catch {
    return false;
  }
};

export { DOW_NTH_RE, DOW_TOKEN_RE };
