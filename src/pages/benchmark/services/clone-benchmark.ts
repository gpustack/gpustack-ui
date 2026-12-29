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

export function cloneErrorMessage(error: unknown): string | undefined {
  if (isAxiosError(error)) {
    const data = error.response?.data;
    const detail = Array.isArray(data?.detail)
      ? data.detail[0]?.msg
      : data?.detail;
    if (typeof detail === 'string' && detail) return detail;
    return data?.error?.message || data?.message || error.message;
  }
  return error instanceof Error ? error.message : undefined;
}

// Each drawer owns its submission history. A lost response can mean that the
// server already started the run, including under a fallback suffix.
export function createCloneSubmitter(suggestedName: string) {
  let unconfirmedName: string | undefined;

  return async (data: BenchmarkCreate) => {
    const useSuggestion = data.name === suggestedName;
    const canRetry = useSuggestion && !unconfirmedName;
    let name = useSuggestion ? (unconfirmedName ?? suggestedName) : data.name;

    for (let attempt = 0; ; attempt++) {
      try {
        return await createBenchmark(
          { data: { ...data, name } },
          { skipErrorHandler: true }
        );
      } catch (error) {
        const response = isAxiosError<{ reason: string }>(error)
          ? error.response
          : undefined;
        if (
          useSuggestion &&
          (!response?.status ||
            response.status >= 500 ||
            response.status === 408)
        ) {
          unconfirmedName = name;
        }
        if (
          !canRetry ||
          attempt >= 2 ||
          response?.status !== 409 ||
          response.data?.reason !== 'AlreadyExists'
        ) {
          throw error;
        }
        name = name.slice(0, -4) + formatSuffix(Number(name.slice(-4)) + 1);
      }
    }
  };
}
