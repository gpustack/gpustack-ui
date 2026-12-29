import _ from 'lodash';

export interface MemoryMetrics {
  total?: number | null;
  used?: number | null;
  allocated?: number | null;
  allocatable?: number | null;
  utilization_rate?: number | null;
}

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

export const formatUtilizationPercent = (
  rate: number | null | undefined,
  precision = 0
): number | null => {
  if (!isFiniteNumber(rate)) {
    return null;
  }
  return _.round(rate, precision);
};

export const formatRatioPercent = (
  numerator: number | null | undefined,
  denominator: number | null | undefined,
  precision = 0
): number => {
  if (
    !isFiniteNumber(numerator) ||
    !isFiniteNumber(denominator) ||
    denominator <= 0
  ) {
    return 0;
  }
  return _.round((numerator / denominator) * 100, precision);
};

/** Measured usage only; what the scheduler allocated is a separate figure. */
export const calcMemoryUtilization = (
  memory: MemoryMetrics | null | undefined
): number | null => {
  if (!memory) {
    return null;
  }
  if (isFiniteNumber(memory.utilization_rate)) {
    return _.round(memory.utilization_rate, 0);
  }
  return isFiniteNumber(memory.used)
    ? formatRatioPercent(memory.used, memory.total, 0)
    : null;
};

/** Null when the share is unknown, so that it is not mistaken for 0%. */
export const calcMemoryAllocation = (
  memory: MemoryMetrics | null | undefined
): number | null => {
  if (
    !isFiniteNumber(memory?.allocated) ||
    !isFiniteNumber(memory.total) ||
    memory.total <= 0
  ) {
    return null;
  }
  return formatRatioPercent(memory.allocated, memory.total, 0);
};
