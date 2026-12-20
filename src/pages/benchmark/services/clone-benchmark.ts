import { isAxiosError } from 'axios';
import { createBenchmark, type BenchmarkCreate } from '../apis';

const suffixRange = 10000;
const formatSuffix = (value: number) =>
  String(value % suffixRange).padStart(4, '0');

export function genBenchmarkCloneName(source: string): string {
  // Reserve five of the form's 63 characters for the separator and four digits.
  const prefix =
    source
      .replace(/[^A-Za-z0-9._-]+/g, '-')
      .replace(/^[._-]+/, '')
      .slice(0, 58) || 'benchmark';
  const suffix = Math.floor(Math.random() * suffixRange);
  const name = `${prefix}-${formatSuffix(suffix)}`;
  return name === source ? `${prefix}-${formatSuffix(suffix + 1)}` : name;
}

export async function createBenchmarkClone(
  data: BenchmarkCreate,
  suggestedName: string
) {
  if (data.name !== suggestedName) {
    return createBenchmark({ data });
  }

  // Only a rejected name is safe to retry. A timeout may already have started a run.
  const prefix = suggestedName.slice(0, -4);
  const suffix = Number(suggestedName.slice(-4));
  for (let attempt = 0; ; attempt++) {
    const name = prefix + formatSuffix(suffix + attempt);
    try {
      return await createBenchmark(
        { data: { ...data, name } },
        { skipErrorHandler: true }
      );
    } catch (error) {
      if (
        attempt >= 2 ||
        !isAxiosError<{ reason: string }>(error) ||
        error.response?.status !== 409 ||
        error.response.data?.reason !== 'AlreadyExists'
      ) {
        throw error;
      }
    }
  }
}
