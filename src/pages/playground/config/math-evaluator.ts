// ============================================================================
// Safe Recursive-Descent Math Expression Evaluator (no eval / new Function)
// Uses exact BigInt rational arithmetic when possible and guards against
// silent floating-point precision loss or runaway exponentiation.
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

const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const MAX_EXACT_BITS = 1024;
const MAX_EXACT_MAGNITUDE = 1n << BigInt(MAX_EXACT_BITS);
const MAX_LITERAL_EXPONENT = 300;
const MAX_POWER_EXPONENT = 1024n;
const MAX_EXPR_DEPTH = 64;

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
  ['\uff0c', ','] // ，
]);

export const normalizeMathExpression = (input: string): string => {
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === '\u03c0') {
      out += 'pi';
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
    throw new Error('Result exceeds supported numerical precision');
  }
  return { kind: 'exact', num: n, den: d };
};

const makeFloat = (value: number): FloatValue => {
  if (!Number.isFinite(value)) {
    throw new Error('Result is not a finite number');
  }
  return { kind: 'float', value };
};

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
    throw new Error('Number exceeds supported numerical precision');
  }

  const digits = `${intPart}${fracPart}`.replace(/^0+/, '') || '0';
  if (digits === '0') {
    return { kind: 'exact', num: 0n, den: 1n };
  }

  const scale = expPart - fracPart.length;
  if (Math.abs(scale) > MAX_LITERAL_EXPONENT) {
    throw new Error('Number exceeds supported numerical precision');
  }

  const mantissa = BigInt(digits);
  if (scale >= 0) {
    return makeExact(mantissa * 10n ** BigInt(scale), 1n);
  }
  return makeExact(mantissa, 10n ** BigInt(-scale));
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
    throw new Error('Result exceeds supported numerical precision');
  }

  const maxOperandBits = Math.max(
    bitLengthBigInt(base.num),
    bitLengthBigInt(base.den)
  );
  if (maxOperandBits * Number(absExp) > MAX_EXACT_BITS) {
    throw new Error('Result exceeds supported numerical precision');
  }

  const numPow = base.num ** absExp;
  const denPow = base.den ** absExp;
  return expInt > 0n ? makeExact(numPow, denPow) : makeExact(denPow, numPow);
};

const exactToFloatUnchecked = (a: ExactValue): number => {
  const numBits = bitLengthBigInt(a.num);
  const denBits = bitLengthBigInt(a.den);
  const shift = Math.max(numBits, denBits) - 1000;
  if (shift > 0) {
    const s = BigInt(shift);
    return Number(a.num >> s) / Number(a.den >> s);
  }
  return Number(a.num) / Number(a.den);
};

const exactToSafeFloat = (a: ExactValue): number => {
  const intPart = absBigInt(a.num / a.den);
  if (intPart > MAX_SAFE_BIGINT) {
    throw new Error('Expression exceeds supported floating-point precision');
  }
  const val = exactToFloatUnchecked(a);
  if (!Number.isFinite(val)) {
    throw new Error('Result is not a finite number');
  }
  return val;
};

const toSafeFloat = (v: MathValue): number =>
  v.kind === 'float' ? v.value : exactToSafeFloat(v);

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
  return fracStr ? `${sign}${intStr}.${fracStr}` : `${sign}${intStr}`;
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
          const roundTrip = parseDecimalLiteralToExact(String(asNum));
          if (roundTrip.num === value.num && roundTrip.den === value.den) {
            return { value: asNum, jsonLiteral: String(asNum) };
          }
        } catch {
          // Fall through to exact string
        }
      }
    }
    return { value: terminating, jsonLiteral: terminating };
  }

  // Non-terminating rational (e.g., 1/3): convert to float if integer part is safe
  const floatVal = exactToSafeFloat(value);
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
        ? exactRound(x)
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
      return makeFloat(Math.min(...args.map(toSafeFloat)));
    }
    case 'max': {
      if (!args.length) throw new Error('max requires at least 1 argument');
      if (args.every((item): item is ExactValue => item.kind === 'exact')) {
        return args.reduce((acc, cur) =>
          exactCompare(cur, acc) > 0 ? cur : acc
        );
      }
      return makeFloat(Math.max(...args.map(toSafeFloat)));
    }
    case 'pow': {
      requireArgCount(2);
      const [base, exp] = args;
      if (base.kind === 'exact' && exp.kind === 'exact' && exp.den === 1n) {
        return exactPow(base, exp.num);
      }
      return makeFloat(Math.pow(toSafeFloat(base), toSafeFloat(exp)));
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
      return makeFloat(Math.sqrt(toSafeFloat(x)));
    }
    case 'sin':
      requireArgCount(1);
      return makeFloat(Math.sin(toSafeFloat(args[0])));
    case 'cos':
      requireArgCount(1);
      return makeFloat(Math.cos(toSafeFloat(args[0])));
    case 'tan':
      requireArgCount(1);
      return makeFloat(Math.tan(toSafeFloat(args[0])));
    case 'log':
    case 'ln':
      requireArgCount(1);
      return makeFloat(Math.log(toSafeFloat(args[0])));
    case 'log10':
      requireArgCount(1);
      return makeFloat(Math.log10(toSafeFloat(args[0])));
    case 'exp':
      requireArgCount(1);
      return makeFloat(Math.exp(toSafeFloat(args[0])));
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
        left =
          token.value === '+' ? exactAdd(left, right) : exactSub(left, right);
      } else {
        const l = toSafeFloat(left);
        const r = toSafeFloat(right);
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
        if (token.value === '*') {
          left = exactMul(left, right);
        } else if (token.value === '/') {
          left = exactDiv(left, right);
        } else {
          left = exactMod(left, right);
        }
      } else {
        const l = toSafeFloat(left);
        const r = toSafeFloat(right);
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
      if (
        base.kind === 'exact' &&
        exponent.kind === 'exact' &&
        exponent.den === 1n
      ) {
        return exactPow(base, exponent.num);
      }
      return makeFloat(Math.pow(toSafeFloat(base), toSafeFloat(exponent)));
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
      return parseDecimalLiteralToExact(token.raw);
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
