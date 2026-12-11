const GIB = 1073741824n;
const HALF_GIB = GIB / 2n;
const DECIMAL_SCALE = BigInt('1000000000000000000000000000000');
const MAX_SHORT_DECIMALS = 10;

function formatScaledDecimal(
  value: bigint,
  scale: bigint,
  digits: number
): string {
  if (digits === 0) return value.toString();
  const whole = value / scale;
  const fraction = (value % scale)
    .toString()
    .padStart(digits, '0')
    .replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : `${whole}`;
}

/** Echo the shortest decimal GiB value that round-trips to the exact byte limit. */
export function capacityGiBValue(bytes: number): string {
  const target = BigInt(bytes);
  if (target === 0n) return '0';
  let scale = 1n;
  for (let digits = 0; digits <= MAX_SHORT_DECIMALS; digits++) {
    const rounded = (target * scale + HALF_GIB) / GIB;
    if ((rounded * GIB + scale / 2n) / scale === target) {
      return formatScaledDecimal(rounded, scale, digits);
    }
    scale *= 10n;
  }
  return formatScaledDecimal((target * DECIMAL_SCALE) / GIB, DECIMAL_SCALE, 30);
}

export const MIN_CAPACITY_GIB = capacityGiBValue(1);
export const MAX_CAPACITY_GIB = capacityGiBValue(Number.MAX_SAFE_INTEGER);

/** Convert a decimal GiB input to the nearest whole byte without float drift. */
export function capacityLimitBytes(
  unlimited: boolean,
  input: string | null
): number | null {
  if (unlimited) return 0;
  const value = input?.trim() || '';
  if (value.length > 64 || !/^\d+(\.\d{0,30})?$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  const scale = BigInt('1' + '0'.repeat(fraction.length));
  const decimal = BigInt(whole + fraction);
  const bytes = (decimal * GIB + scale / 2n) / scale;
  if (bytes < 1n || bytes > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(bytes);
}

export function formatCapacityBytes(bytes: number): string {
  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'];
  const exponent =
    bytes > 0 ? Math.min(5, Math.floor(Math.log2(bytes) / 10)) : 0;
  return `${(bytes / 1024 ** exponent).toLocaleString(undefined, {
    maximumFractionDigits: 2
  })} ${units[exponent]}`;
}
