// ============================================================================
// Safe Recursive-Descent Math Expression Evaluator (no eval / new Function)
// Uses exact BigInt rational arithmetic when representable within bounds and
// falls back cleanly to IEEE-754 floating-point for transcendental/large-scale
// computations while guarding against DoS and non-finite results.
// ============================================================================

type MathToken =
  | { type: 'number'; raw: string }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'paren'; value: '(' | ')' }
  | { type: 'comma' };

type ExactValue = {
  kind: 'exact';
  num: bigint;
  den: bigint; // always > 0n, gcd(|num|, den) === 1n
};

type FloatValue = {
  kind: 'float';
  value: number;
};

type MathValue = ExactValue | FloatValue;

export interface MathEvaluationResult {
  /** Number when representable accurately as a JS number, otherwise exact decimal string. */
  value: number | string;
  /** Exact RFC 8259 JSON numeric literal (unquoted). */
  jsonLiteral: string;
}

class ExactMagnitudeOverflowError extends Error {}

const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const MAX_EXACT_BITS = 1024;
const MAX_EXACT_MAGNITUDE = 1n << BigInt(MAX_EXACT_BITS);
const MAX_LITERAL_EXPONENT = 308;
const MAX_POWER_EXPONENT = 1024n;
const MAX_EXPR_DEPTH = 64;
const MAX_EXACT_DECIMAL_SCALE = 20;
const MAX_EXACT_DECIMAL_CHARS = 32;

const UNICODE_SYMBOL_MAP = new Map<string, string>([
  // Multiplication
  ['\u00d7', '*'], // ×
  ['\u2715', '*'], // ✕
  ['\u2716', '*'], // ✖
  ['\u00b7', '*'], // ·
  ['\u22c5', '*'], // ⋅
  ['\u2217', '*'], // ∗
  ['\uff0a', '*'], // ＊
  // Division
  ['\u00f7', '/'], // ÷
  ['\u2215', '/'], // ∕
  ['\u2044', '/'], // ⁄
  ['\uff0f', '/'], // ／
  // Subtraction / Minus
  ['\u2212', '-'], // −
  ['\u2013', '-'], // –
  ['\u2014', '-'], // —
  ['\ufe63', '-'], // ﹣
  ['\uff0d', '-'], // －
  // Addition & other fullwidth punctuation
  ['\uff0b', '+'], // ＋
  ['\uff05', '%'], // ％
  ['\uff3e', '^'], // ＾
  ['\uff08', '('], // （
  ['\uff09', ')'], // ）
  ['\uff0c', ','], // ，
  ['\uff0e', '.'] // ．
]);

export const normalizeMathExpression = (input: string): string => {
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const code = ch.charCodeAt(0);
    // Fullwidth digits ０-９ (U+FF10..U+FF19) -> ASCII 0-9 without using NFKC
    if (code >= 0xff10 && code <= 0xff19) {
      out += String.fromCharCode(code - 0xff10 + 48);
      continue;
    }
    if (ch === '\u03c0') {
      out += ' pi ';
      continue;
    }
    out += UNICODE_SYMBOL_MAP.get(ch) ?? ch;
  }
  return out;
};

const absBigInt = (n: bigint): bigint => (n < 0n ? -n : n);

const bitLengthBigInt = (n: bigint): number => {
  const abs = absBigInt(n);
  if (abs === 0n) return 0;
  return abs.toString(2).length;
};

const log2BigIntApprox = (n: bigint): number => {
  const abs = absBigInt(n);
  if (abs <= 1n) return 0;
  const bits = bitLengthBigInt(abs);
  if (bits <= 53) return Math.log2(Number(abs));
  return Math.log2(Number(abs >> BigInt(bits - 53))) + (bits - 53);
};

const gcdBigInt = (a: bigint, b: bigint): bigint => {
  let x = absBigInt(a);
  let y = absBigInt(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
};

const makeExact = (num: bigint, den = 1n): ExactValue => {
  if (den === 0n) {
    throw new Error('Division by zero');
  }
  if (num === 0n) {
    return { kind: 'exact', num: 0n, den: 1n };
  }
  let n = num;
  let d = den;
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcdBigInt(n, d);
  n /= g;
  d /= g;
  if (absBigInt(n) >= MAX_EXACT_MAGNITUDE || d >= MAX_EXACT_MAGNITUDE) {
    throw new ExactMagnitudeOverflowError(
      'Result exceeds supported numerical precision'
    );
  }
  return { kind: 'exact', num: n, den: d };
};

const makeFloat = (value: number): FloatValue => {
  if (!Number.isFinite(value)) {
    throw new Error('Result is not a finite number');
  }
  return { kind: 'float', value };
};

const exactToFloat = (a: ExactValue): number => {
  if (a.num === 0n) return 0;
  const sign = a.num < 0n ? -1 : 1;
  const absNum = absBigInt(a.num);
  const numBits = bitLengthBigInt(absNum);
  const denBits = bitLengthBigInt(a.den);

  if (numBits < 1000 && denBits < 1000) {
    const val = (sign * Number(absNum)) / Number(a.den);
    if (!Number.isFinite(val)) {
      throw new Error('Result is not a finite number');
    }
    return val;
  }

  // Ratio-preserving scaling so small ratios (e.g. 1 / (3 * 2^1005)) never
  // silently underflow their numerator to 0 before conversion.
  const shift = denBits - numBits + 56;
  const quotient =
    shift >= 0
      ? (absNum << BigInt(shift)) / a.den
      : absNum / (a.den << BigInt(-shift));

  let val = sign * Number(quotient);
  let remaining = -shift;
  while (remaining > 1022) {
    val *= 2 ** 1022;
    remaining -= 1022;
  }
  while (remaining < -1022) {
    val *= 2 ** -1022;
    remaining += 1022;
  }
  val *= 2 ** remaining;

  if (!Number.isFinite(val)) {
    throw new Error('Result is not a finite number');
  }
  return val;
};

const toFloat = (v: MathValue): number =>
  v.kind === 'float' ? v.value : exactToFloat(v);

const parseDecimalLiteralToExact = (raw: string): ExactValue => {
  const match = raw.match(/^([0-9]*)(?:\.([0-9]*))?(?:[eE]([+-]?[0-9]+))?$/);
  if (!match) {
    throw new Error(`Invalid number "${raw}"`);
  }
  const intPart = match[1] || '';
  const fracPart = match[2] || '';
  if (!intPart && !fracPart) {
    throw new Error(`Invalid number "${raw}"`);
  }
  const expPart = match[3] ? Number.parseInt(match[3], 10) : 0;
  if (!Number.isFinite(expPart) || Math.abs(expPart) > MAX_LITERAL_EXPONENT) {
    throw new ExactMagnitudeOverflowError(
      'Number exceeds supported numerical precision'
    );
  }

  const digits = `${intPart}${fracPart}`.replace(/^0+/, '') || '0';
  if (digits === '0') {
    return { kind: 'exact', num: 0n, den: 1n };
  }

  const scale = expPart - fracPart.length;
  if (Math.abs(scale) > MAX_LITERAL_EXPONENT) {
    throw new ExactMagnitudeOverflowError(
      'Number exceeds supported numerical precision'
    );
  }

  const mantissa = BigInt(digits);
  if (scale >= 0) {
    return makeExact(mantissa * 10n ** BigInt(scale), 1n);
  }
  return makeExact(mantissa, 10n ** BigInt(-scale));
};

const parseNumericToken = (raw: string): MathValue => {
  try {
    return parseDecimalLiteralToExact(raw);
  } catch (err) {
    if (err instanceof ExactMagnitudeOverflowError) {
      return makeFloat(Number(raw));
    }
    throw err;
  }
};

const exactAdd = (a: ExactValue, b: ExactValue): ExactValue =>
  makeExact(a.num * b.den + b.num * a.den, a.den * b.den);

const exactSub = (a: ExactValue, b: ExactValue): ExactValue =>
  makeExact(a.num * b.den - b.num * a.den, a.den * b.den);

const exactMul = (a: ExactValue, b: ExactValue): ExactValue =>
  makeExact(a.num * b.num, a.den * b.den);

const exactDiv = (a: ExactValue, b: ExactValue): ExactValue => {
  if (b.num === 0n) {
    throw new Error('Division by zero');
  }
  return makeExact(a.num * b.den, a.den * b.num);
};

const exactMod = (a: ExactValue, b: ExactValue): ExactValue => {
  if (b.num === 0n) {
    throw new Error('Modulo by zero');
  }
  // Match JS remainder semantics (truncation toward zero)
  const quotient = (a.num * b.den) / (a.den * b.num);
  return exactSub(a, exactMul({ kind: 'exact', num: quotient, den: 1n }, b));
};

const exactNeg = (a: ExactValue): ExactValue => ({
  kind: 'exact',
  num: -a.num,
  den: a.den
});

const exactAbs = (a: ExactValue): ExactValue => ({
  kind: 'exact',
  num: absBigInt(a.num),
  den: a.den
});

const exactCompare = (a: ExactValue, b: ExactValue): number => {
  const diff = a.num * b.den - b.num * a.den;
  if (diff < 0n) return -1;
  if (diff > 0n) return 1;
  return 0;
};

const exactFloor = (a: ExactValue): ExactValue => {
  if (a.den === 1n) return a;
  const q = a.num / a.den;
  return { kind: 'exact', num: a.num < 0n ? q - 1n : q, den: 1n };
};

const exactCeil = (a: ExactValue): ExactValue => {
  if (a.den === 1n) return a;
  const q = a.num / a.den;
  return { kind: 'exact', num: a.num > 0n ? q + 1n : q, den: 1n };
};

const exactRound = (a: ExactValue): ExactValue => {
  // JS Math.round(x) === Math.floor(x + 0.5)
  return exactFloor(exactAdd(a, { kind: 'exact', num: 1n, den: 2n }));
};

const exactSqrtBigInt = (n: bigint): bigint | null => {
  if (n < 0n) return null;
  if (n < 2n) return n;
  let x = 1n << BigInt((bitLengthBigInt(n) + 1) >> 1);
  while (true) {
    const next = (x + n / x) >> 1n;
    if (next >= x) break;
    x = next;
  }
  return x * x === n ? x : null;
};

const tryExactOrFloat = (
  exactOp: () => ExactValue,
  floatOp: () => number
): MathValue => {
  try {
    return exactOp();
  } catch (err) {
    if (err instanceof ExactMagnitudeOverflowError) {
      return makeFloat(floatOp());
    }
    throw err;
  }
};

const exactPow = (base: ExactValue, expInt: bigint): ExactValue => {
  if (expInt === 0n) {
    return { kind: 'exact', num: 1n, den: 1n };
  }
  if (base.num === 0n) {
    if (expInt < 0n) {
      throw new Error('Division by zero');
    }
    return { kind: 'exact', num: 0n, den: 1n };
  }
  if (absBigInt(base.num) === 1n && base.den === 1n) {
    const negative = base.num < 0n && expInt % 2n !== 0n;
    return { kind: 'exact', num: negative ? -1n : 1n, den: 1n };
  }

  const absExp = absBigInt(expInt);
  if (absExp > MAX_POWER_EXPONENT) {
    throw new ExactMagnitudeOverflowError(
      'Result exceeds supported numerical precision'
    );
  }

  const maxLog2 = Math.max(
    log2BigIntApprox(base.num),
    log2BigIntApprox(base.den)
  );
  if (maxLog2 * Number(absExp) >= MAX_EXACT_BITS) {
    throw new ExactMagnitudeOverflowError(
      'Result exceeds supported numerical precision'
    );
  }

  const numPow = base.num ** absExp;
  const denPow = base.den ** absExp;
  return expInt > 0n ? makeExact(numPow, denPow) : makeExact(denPow, numPow);
};

const powValues = (base: MathValue, exp: MathValue): MathValue => {
  if (base.kind === 'exact' && exp.kind === 'exact' && exp.den === 1n) {
    return tryExactOrFloat(
      () => exactPow(base, exp.num),
      () => Math.pow(exactToFloat(base), exactToFloat(exp))
    );
  }
  return makeFloat(Math.pow(toFloat(base), toFloat(exp)));
};

const formatTerminatingDecimal = (a: ExactValue): string | null => {
  let d = a.den;
  let twos = 0;
  let fives = 0;
  while (d % 2n === 0n) {
    d /= 2n;
    twos += 1;
  }
  while (d % 5n === 0n) {
    d /= 5n;
    fives += 1;
  }
  if (d !== 1n) {
    return null;
  }

  const scale = Math.max(twos, fives);
  // Avoid emitting excessively verbose decimals (e.g. 1.1^100 or 1/2^512)
  if (scale > MAX_EXACT_DECIMAL_SCALE) {
    return null;
  }

  const sign = a.num < 0n ? '-' : '';
  let scaled = absBigInt(a.num);
  if (scale > twos) {
    scaled *= 2n ** BigInt(scale - twos);
  }
  if (scale > fives) {
    scaled *= 5n ** BigInt(scale - fives);
  }

  if (scale === 0) {
    return `${sign}${scaled.toString()}`;
  }

  const raw = scaled.toString().padStart(scale + 1, '0');
  const intStr = raw.slice(0, raw.length - scale);
  const fracStr = raw.slice(raw.length - scale).replace(/0+$/, '');
  const formatted = fracStr
    ? `${sign}${intStr}.${fracStr}`
    : `${sign}${intStr}`;
  if (formatted.length > MAX_EXACT_DECIMAL_CHARS) {
    return null;
  }
  return formatted;
};

const cleanFloatResult = (result: number): number => {
  if (!Number.isFinite(result)) {
    throw new Error('Result is not a finite number');
  }
  if (Object.is(result, -0)) {
    return 0;
  }
  if (Number.isInteger(result)) {
    return result;
  }
  // Clean up IEEE-754 floating point noise (e.g. 0.1 + 0.2 -> 0.3) without
  // truncating meaningful precision on large or repeating decimals.
  const rounded = Number(result.toPrecision(12));
  if (
    Math.abs(rounded - result) <=
    Number.EPSILON * 64 * Math.max(1, Math.abs(result))
  ) {
    return rounded;
  }
  return result;
};

const formatMathResult = (value: MathValue): MathEvaluationResult => {
  if (value.kind === 'float') {
    const cleaned = cleanFloatResult(value.value);
    return {
      value: cleaned,
      jsonLiteral: String(cleaned)
    };
  }

  if (value.den === 1n) {
    if (absBigInt(value.num) <= MAX_SAFE_BIGINT) {
      const n = Number(value.num);
      return { value: n, jsonLiteral: String(n) };
    }
    const exactStr = value.num.toString();
    return { value: exactStr, jsonLiteral: exactStr };
  }

  const terminating = formatTerminatingDecimal(value);
  if (terminating !== null) {
    const intPart = absBigInt(value.num / value.den);
    if (intPart <= MAX_SAFE_BIGINT) {
      const asNum = Number(terminating);
      if (Number.isFinite(asNum)) {
        try {
          const roundTrip = parseDecimalLiteralToExact(String(Math.abs(asNum)));
          if (
            roundTrip.num === absBigInt(value.num) &&
            roundTrip.den === value.den
          ) {
            const normalizedNum = Object.is(asNum, -0) ? 0 : asNum;
            return { value: normalizedNum, jsonLiteral: String(normalizedNum) };
          }
        } catch {
          // Fall through to exact decimal string
        }
      }
    }
    return { value: terminating, jsonLiteral: terminating };
  }

  // Non-terminating or high-scale rational (e.g. 1/3, 1.1^100, 1/2^512)
  const floatVal = exactToFloat(value);
  return {
    value: floatVal,
    jsonLiteral: String(floatVal)
  };
};

const MATH_CONSTANTS = new Map<string, MathValue>([
  ['pi', { kind: 'float', value: Math.PI }],
  ['e', { kind: 'float', value: Math.E }]
]);

const evalMathFunction = (name: string, args: MathValue[]): MathValue => {
  const requireArgCount = (count: number) => {
    if (args.length !== count) {
      throw new Error(
        `${name} requires ${count} argument${count === 1 ? '' : 's'}`
      );
    }
  };

  switch (name) {
    case 'abs': {
      requireArgCount(1);
      const x = args[0];
      return x.kind === 'exact' ? exactAbs(x) : makeFloat(Math.abs(x.value));
    }
    case 'round': {
      requireArgCount(1);
      const x = args[0];
      return x.kind === 'exact'
        ? tryExactOrFloat(
            () => exactRound(x),
            () => Math.round(exactToFloat(x))
          )
        : makeFloat(Math.round(x.value));
    }
    case 'floor': {
      requireArgCount(1);
      const x = args[0];
      return x.kind === 'exact'
        ? exactFloor(x)
        : makeFloat(Math.floor(x.value));
    }
    case 'ceil': {
      requireArgCount(1);
      const x = args[0];
      return x.kind === 'exact' ? exactCeil(x) : makeFloat(Math.ceil(x.value));
    }
    case 'min': {
      if (!args.length) throw new Error('min requires at least 1 argument');
      if (args.every((item): item is ExactValue => item.kind === 'exact')) {
        return args.reduce((acc, cur) =>
          exactCompare(cur, acc) < 0 ? cur : acc
        );
      }
      return makeFloat(Math.min(...args.map(toFloat)));
    }
    case 'max': {
      if (!args.length) throw new Error('max requires at least 1 argument');
      if (args.every((item): item is ExactValue => item.kind === 'exact')) {
        return args.reduce((acc, cur) =>
          exactCompare(cur, acc) > 0 ? cur : acc
        );
      }
      return makeFloat(Math.max(...args.map(toFloat)));
    }
    case 'pow': {
      requireArgCount(2);
      return powValues(args[0], args[1]);
    }
    case 'sqrt': {
      requireArgCount(1);
      const x = args[0];
      if (x.kind === 'exact') {
        if (x.num < 0n) {
          throw new Error('Result is not a finite number');
        }
        const rootNum = exactSqrtBigInt(x.num);
        const rootDen = exactSqrtBigInt(x.den);
        if (rootNum !== null && rootDen !== null) {
          return makeExact(rootNum, rootDen);
        }
      }
      return makeFloat(Math.sqrt(toFloat(x)));
    }
    case 'sin':
      requireArgCount(1);
      return makeFloat(Math.sin(toFloat(args[0])));
    case 'cos':
      requireArgCount(1);
      return makeFloat(Math.cos(toFloat(args[0])));
    case 'tan':
      requireArgCount(1);
      return makeFloat(Math.tan(toFloat(args[0])));
    case 'log':
    case 'ln':
      requireArgCount(1);
      return makeFloat(Math.log(toFloat(args[0])));
    case 'log10':
      requireArgCount(1);
      return makeFloat(Math.log10(toFloat(args[0])));
    case 'exp':
      requireArgCount(1);
      return makeFloat(Math.exp(toFloat(args[0])));
    default:
      throw new Error(`Unsupported function "${name}"`);
  }
};

const SUPPORTED_MATH_FUNCTIONS = new Set([
  'sqrt',
  'abs',
  'round',
  'floor',
  'ceil',
  'sin',
  'cos',
  'tan',
  'log',
  'ln',
  'log10',
  'exp',
  'pow',
  'min',
  'max'
]);

const tokenizeMath = (input: string): MathToken[] => {
  const normalized = normalizeMathExpression(input);
  const tokens: MathToken[] = [];
  let i = 0;

  while (i < normalized.length) {
    const ch = normalized[i];

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (
      /[0-9]/.test(ch) ||
      (ch === '.' && /[0-9]/.test(normalized[i + 1] || ''))
    ) {
      let numStr = '';
      let hasDot = false;
      while (i < normalized.length && /[0-9.]/.test(normalized[i])) {
        if (normalized[i] === '.') {
          if (hasDot) throw new Error(`Invalid number near "${numStr}."`);
          hasDot = true;
        }
        numStr += normalized[i];
        i += 1;
      }
      // Scientific notation e.g. 1e-3, 2.5E+4
      if (
        i < normalized.length &&
        (normalized[i] === 'e' || normalized[i] === 'E')
      ) {
        const next = normalized[i + 1];
        if (
          next !== undefined &&
          (/[0-9]/.test(next) ||
            ((next === '+' || next === '-') &&
              /[0-9]/.test(normalized[i + 2] || '')))
        ) {
          numStr += normalized[i];
          i += 1;
          if (normalized[i] === '+' || normalized[i] === '-') {
            numStr += normalized[i];
            i += 1;
          }
          while (i < normalized.length && /[0-9]/.test(normalized[i])) {
            numStr += normalized[i];
            i += 1;
          }
        }
      }
      tokens.push({ type: 'number', raw: numStr });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < normalized.length && /[a-zA-Z0-9_]/.test(normalized[i])) {
        ident += normalized[i];
        i += 1;
      }
      tokens.push({ type: 'ident', value: ident.toLowerCase() });
      continue;
    }

    if (ch === '*' && normalized[i + 1] === '*') {
      tokens.push({ type: 'op', value: '^' });
      i += 2;
      continue;
    }

    if ('+-*/%^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }

    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i += 1;
      continue;
    }

    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i += 1;
      continue;
    }

    throw new Error(`Unexpected character "${ch}"`);
  }

  return tokens;
};

export const evaluateMathExpressionDetailed = (
  expression: string
): MathEvaluationResult => {
  const trimmed = (expression || '').trim();
  if (!trimmed) {
    throw new Error('Expression cannot be empty');
  }
  if (trimmed.length > 500) {
    throw new Error('Expression is too long');
  }

  const tokens = tokenizeMath(trimmed);
  let pos = 0;
  let depth = 0;

  const peek = (): MathToken | undefined => tokens[pos];
  const consume = (): MathToken => tokens[pos++];

  const withDepth = <T>(fn: () => T): T => {
    depth += 1;
    if (depth > MAX_EXPR_DEPTH) {
      throw new Error('Expression nesting is too deep');
    }
    try {
      return fn();
    } finally {
      depth -= 1;
    }
  };

  const parseAddSub = (): MathValue => {
    let left = parseMulDiv();
    while (true) {
      const token = peek();
      if (
        token?.type !== 'op' ||
        (token.value !== '+' && token.value !== '-')
      ) {
        break;
      }
      consume();
      const right = parseMulDiv();
      if (left.kind === 'exact' && right.kind === 'exact') {
        const lExact = left;
        const rExact = right;
        left = tryExactOrFloat(
          () =>
            token.value === '+'
              ? exactAdd(lExact, rExact)
              : exactSub(lExact, rExact),
          () => {
            const l = exactToFloat(lExact);
            const r = exactToFloat(rExact);
            return token.value === '+' ? l + r : l - r;
          }
        );
      } else {
        const l = toFloat(left);
        const r = toFloat(right);
        left = makeFloat(token.value === '+' ? l + r : l - r);
      }
    }
    return left;
  };

  const parseMulDiv = (): MathValue => {
    let left = parseUnary();
    while (true) {
      const token = peek();
      if (
        token?.type !== 'op' ||
        (token.value !== '*' && token.value !== '/' && token.value !== '%')
      ) {
        break;
      }
      consume();
      const right = parseUnary();
      if (left.kind === 'exact' && right.kind === 'exact') {
        const lExact = left;
        const rExact = right;
        left = tryExactOrFloat(
          () => {
            if (token.value === '*') return exactMul(lExact, rExact);
            if (token.value === '/') return exactDiv(lExact, rExact);
            return exactMod(lExact, rExact);
          },
          () => {
            const l = exactToFloat(lExact);
            const r = exactToFloat(rExact);
            if (token.value === '*') return l * r;
            if (token.value === '/') {
              if (r === 0) throw new Error('Division by zero');
              return l / r;
            }
            if (r === 0) throw new Error('Modulo by zero');
            return l % r;
          }
        );
      } else {
        const l = toFloat(left);
        const r = toFloat(right);
        if (token.value === '*') {
          left = makeFloat(l * r);
        } else if (token.value === '/') {
          if (r === 0) throw new Error('Division by zero');
          left = makeFloat(l / r);
        } else {
          if (r === 0) throw new Error('Modulo by zero');
          left = makeFloat(l % r);
        }
      }
    }
    return left;
  };

  const parseUnary = (): MathValue => {
    const token = peek();
    if (token?.type === 'op' && (token.value === '+' || token.value === '-')) {
      consume();
      const val = withDepth(() => parseUnary());
      if (token.value === '+') return val;
      return val.kind === 'exact' ? exactNeg(val) : makeFloat(-val.value);
    }
    return parsePower();
  };

  const parsePower = (): MathValue => {
    const base = parsePrimary();
    const token = peek();
    if (token?.type === 'op' && token.value === '^') {
      consume();
      const exponent = withDepth(() => parseUnary()); // right-associative, supports negative exponents like 2^-3
      return powValues(base, exponent);
    }
    return base;
  };

  const parsePrimary = (): MathValue => {
    const token = peek();
    if (!token) {
      throw new Error('Unexpected end of expression');
    }

    if (token.type === 'number') {
      consume();
      return parseNumericToken(token.raw);
    }

    if (token.type === 'paren' && token.value === '(') {
      consume();
      const value = withDepth(() => parseAddSub());
      const closing = peek();
      if (!closing || closing.type !== 'paren' || closing.value !== ')') {
        throw new Error('Missing closing parenthesis');
      }
      consume();
      return value;
    }

    if (token.type === 'ident') {
      consume();
      const nextToken = peek();
      if (nextToken?.type === 'paren' && nextToken.value === '(') {
        if (!SUPPORTED_MATH_FUNCTIONS.has(token.value)) {
          throw new Error(`Unsupported function "${token.value}"`);
        }
        consume(); // '('
        const args: MathValue[] = [];
        const firstArgToken = peek();
        if (!(firstArgToken?.type === 'paren' && firstArgToken.value === ')')) {
          args.push(withDepth(() => parseAddSub()));
          while (peek()?.type === 'comma') {
            consume();
            args.push(withDepth(() => parseAddSub()));
          }
        }
        const closing = peek();
        if (!closing || closing.type !== 'paren' || closing.value !== ')') {
          throw new Error(`Missing closing parenthesis for "${token.value}"`);
        }
        consume(); // ')'
        return evalMathFunction(token.value, args);
      }

      const constantValue = MATH_CONSTANTS.get(token.value);
      if (constantValue !== undefined) {
        return constantValue;
      }
      throw new Error(`Unknown identifier "${token.value}"`);
    }

    throw new Error('Unexpected token in expression');
  };

  const result = parseAddSub();
  if (pos < tokens.length) {
    throw new Error('Unexpected trailing tokens in expression');
  }
  return formatMathResult(result);
};

export const evaluateMathExpression = (expression: string): number | string => {
  return evaluateMathExpressionDetailed(expression).value;
};
