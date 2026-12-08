import {
  ChatToolDefinition,
  MessageItem,
  PlaygroundToolItem,
  ToolCallItem,
  ToolFunctionDefinition
} from './types';

export const MAX_TOOL_ROUNDS = 5;

export const BUILTIN_TOOL_NAMES = new Set<string>([
  'calculator',
  'get_weather',
  'get_current_time'
]);

const CALCULATOR_FUNCTION: ToolFunctionDefinition = {
  name: 'calculator',
  description:
    'Evaluate a mathematical arithmetic expression. Supports +, -, *, /, %, ^, parentheses, constants (pi, e), and functions (sqrt, abs, round, floor, ceil, min, max, pow, sin, cos, tan, log, log10, exp).',
  parameters: {
    type: 'object',
    properties: {
      expression: {
        type: 'string',
        description:
          'The mathematical expression to evaluate, e.g. "(12.5 + 7.5) * 3" or "sqrt(144) + 2^8".'
      }
    },
    required: ['expression']
  }
};

const WEATHER_FUNCTION: ToolFunctionDefinition = {
  name: 'get_weather',
  description:
    'Get the current (mock) weather information for a given city or location.',
  parameters: {
    type: 'object',
    properties: {
      location: {
        type: 'string',
        description:
          'City name or location, e.g. "San Francisco", "Tokyo", or "Beijing".'
      },
      unit: {
        type: 'string',
        enum: ['celsius', 'fahrenheit'],
        description: 'Temperature unit. Defaults to celsius.'
      }
    },
    required: ['location']
  }
};

const CURRENT_TIME_FUNCTION: ToolFunctionDefinition = {
  name: 'get_current_time',
  description:
    'Get the current date and time, optionally formatted for a specific IANA timezone.',
  parameters: {
    type: 'object',
    properties: {
      timezone: {
        type: 'string',
        description:
          'Optional IANA timezone identifier, e.g. "UTC", "Asia/Shanghai", "America/New_York". Defaults to local timezone.'
      }
    }
  }
};

export interface ExampleToolTemplate {
  key: string;
  name: string;
  schema: ToolFunctionDefinition;
}

export const EXAMPLE_TOOL_TEMPLATES: ExampleToolTemplate[] = [
  {
    key: 'calculator',
    name: CALCULATOR_FUNCTION.name,
    schema: CALCULATOR_FUNCTION
  },
  {
    key: 'get_weather',
    name: WEATHER_FUNCTION.name,
    schema: WEATHER_FUNCTION
  },
  {
    key: 'get_current_time',
    name: CURRENT_TIME_FUNCTION.name,
    schema: CURRENT_TIME_FUNCTION
  }
];

export const NEW_TOOL_TEMPLATE: ToolFunctionDefinition = {
  name: 'new_tool',
  description: 'A new tool',
  parameters: {
    type: 'object',
    properties: {}
  }
};

export const CUSTOM_TOOL_JSON_SCHEMA = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  type: 'object',
  description:
    'OpenAI function tool definition ({ type: "function", function: { name, description, parameters } }) or shorthand ({ name, description, parameters }).',
  properties: {
    type: {
      const: 'function',
      description: 'Must be "function".'
    },
    function: {
      type: 'object',
      required: ['name'],
      properties: {
        name: {
          type: 'string',
          pattern: '^[a-zA-Z0-9_-]{1,64}$',
          description:
            'Function name (1-64 chars: letters, digits, underscores, hyphens).'
        },
        description: {
          type: 'string',
          description: 'Clear description of what the function does.'
        },
        parameters: {
          type: 'object',
          description: 'JSON Schema object describing function arguments.'
        }
      }
    },
    name: {
      type: 'string',
      pattern: '^[a-zA-Z0-9_-]{1,64}$'
    },
    description: {
      type: 'string'
    },
    parameters: {
      type: 'object'
    }
  }
};

const TOOL_NAME_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

export type ParseCustomToolResult =
  | { ok: true; definition: ChatToolDefinition }
  | {
      ok: false;
      errorKey: string;
      errorParams?: Record<string, string>;
    };

export const parseCustomToolJson = (
  raw: string,
  existingNames?: Set<string>
): ParseCustomToolResult => {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return { ok: false, errorKey: 'playground.tools.error.empty' };
  }

  let parsed: any;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err: any) {
    return {
      ok: false,
      errorKey: 'playground.tools.error.invalidJson',
      errorParams: { message: err?.message || 'Invalid JSON' }
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, errorKey: 'playground.tools.error.mustBeObject' };
  }

  let fnObj: any;
  if ('function' in parsed || parsed.type === 'function') {
    if (parsed.type !== undefined && parsed.type !== 'function') {
      return { ok: false, errorKey: 'playground.tools.error.invalidType' };
    }
    fnObj = parsed.function;
  } else {
    // Allow shorthand { name, description, parameters }
    fnObj = parsed;
  }

  if (!fnObj || typeof fnObj !== 'object' || Array.isArray(fnObj)) {
    return { ok: false, errorKey: 'playground.tools.error.missingFunction' };
  }

  const name = typeof fnObj.name === 'string' ? fnObj.name.trim() : '';
  if (!name || !TOOL_NAME_REGEX.test(name)) {
    return { ok: false, errorKey: 'playground.tools.error.invalidName' };
  }

  if (existingNames?.has(name)) {
    return {
      ok: false,
      errorKey: 'playground.tools.error.duplicateName',
      errorParams: { name }
    };
  }

  if (
    fnObj.parameters !== undefined &&
    (typeof fnObj.parameters !== 'object' ||
      fnObj.parameters === null ||
      Array.isArray(fnObj.parameters))
  ) {
    return { ok: false, errorKey: 'playground.tools.error.invalidParameters' };
  }

  const definition: ChatToolDefinition = {
    type: 'function',
    function: {
      name,
      ...(typeof fnObj.description === 'string' && fnObj.description.trim()
        ? { description: fnObj.description.trim() }
        : {}),
      ...(fnObj.parameters !== undefined
        ? { parameters: fnObj.parameters }
        : {
            parameters: {
              type: 'object',
              properties: {}
            }
          })
    }
  };

  return { ok: true, definition };
};

export const buildRequestToolsParams = (
  tools: PlaygroundToolItem[] = [],
  toolsEnabled = true
): {
  tools?: ChatToolDefinition[];
} => {
  if (!toolsEnabled || !tools.length) {
    return {};
  }

  return {
    tools: tools.map((item) => item.definition)
  };
};

// ============================================================================
// Safe Recursive-Descent Math Expression Evaluator (no eval / new Function)
// ============================================================================

type MathToken =
  | { type: 'number'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'paren'; value: '(' | ')' }
  | { type: 'comma' };

const MATH_CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E
};

const MATH_FUNCTIONS: Record<string, (...args: number[]) => number> = {
  sqrt: (x) => Math.sqrt(x),
  abs: (x) => Math.abs(x),
  round: (x) => Math.round(x),
  floor: (x) => Math.floor(x),
  ceil: (x) => Math.ceil(x),
  sin: (x) => Math.sin(x),
  cos: (x) => Math.cos(x),
  tan: (x) => Math.tan(x),
  log: (x) => Math.log(x),
  ln: (x) => Math.log(x),
  log10: (x) => Math.log10(x),
  exp: (x) => Math.exp(x),
  pow: (x, y) => Math.pow(x, y),
  min: (...args) => {
    if (!args.length) throw new Error('min requires at least 1 argument');
    return Math.min(...args);
  },
  max: (...args) => {
    if (!args.length) throw new Error('max requires at least 1 argument');
    return Math.max(...args);
  }
};

const tokenizeMath = (input: string): MathToken[] => {
  const tokens: MathToken[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(input[i + 1] || ''))) {
      let numStr = '';
      let hasDot = false;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') {
          if (hasDot) throw new Error(`Invalid number near "${numStr}."`);
          hasDot = true;
        }
        numStr += input[i];
        i += 1;
      }
      // Scientific notation e.g. 1e-3, 2.5E+4
      if (i < input.length && (input[i] === 'e' || input[i] === 'E')) {
        const next = input[i + 1];
        if (
          next !== undefined &&
          (/[0-9]/.test(next) ||
            ((next === '+' || next === '-') &&
              /[0-9]/.test(input[i + 2] || '')))
        ) {
          numStr += input[i];
          i += 1;
          if (input[i] === '+' || input[i] === '-') {
            numStr += input[i];
            i += 1;
          }
          while (i < input.length && /[0-9]/.test(input[i])) {
            numStr += input[i];
            i += 1;
          }
        }
      }
      const value = Number(numStr);
      if (Number.isNaN(value)) {
        throw new Error(`Invalid number "${numStr}"`);
      }
      tokens.push({ type: 'number', value });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < input.length && /[a-zA-Z0-9_]/.test(input[i])) {
        ident += input[i];
        i += 1;
      }
      tokens.push({ type: 'ident', value: ident.toLowerCase() });
      continue;
    }

    if (ch === '*' && input[i + 1] === '*') {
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

export const evaluateMathExpression = (expression: string): number => {
  const trimmed = (expression || '').trim();
  if (!trimmed) {
    throw new Error('Expression cannot be empty');
  }
  if (trimmed.length > 500) {
    throw new Error('Expression is too long');
  }

  const tokens = tokenizeMath(trimmed);
  let pos = 0;

  const peek = (): MathToken | undefined => tokens[pos];
  const consume = (): MathToken => tokens[pos++];

  const parseAddSub = (): number => {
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
      left = token.value === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseMulDiv = (): number => {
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
      if (token.value === '*') {
        left *= right;
      } else if (token.value === '/') {
        if (right === 0) throw new Error('Division by zero');
        left /= right;
      } else {
        if (right === 0) throw new Error('Modulo by zero');
        left %= right;
      }
    }
    return left;
  };

  const parseUnary = (): number => {
    const token = peek();
    if (token?.type === 'op' && (token.value === '+' || token.value === '-')) {
      consume();
      const val = parseUnary();
      return token.value === '-' ? -val : val;
    }
    return parsePower();
  };

  const parsePower = (): number => {
    const base = parsePrimary();
    const token = peek();
    if (token?.type === 'op' && token.value === '^') {
      consume();
      const exponent = parseUnary(); // right-associative, supports negative exponents like 2^-3
      return Math.pow(base, exponent);
    }
    return base;
  };

  const parsePrimary = (): number => {
    const token = peek();
    if (!token) {
      throw new Error('Unexpected end of expression');
    }

    if (token.type === 'number') {
      consume();
      return token.value;
    }

    if (token.type === 'paren' && token.value === '(') {
      consume();
      const value = parseAddSub();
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
        const fn = MATH_FUNCTIONS[token.value];
        if (!fn) {
          throw new Error(`Unsupported function "${token.value}"`);
        }
        consume(); // '('
        const args: number[] = [];
        const firstArgToken = peek();
        if (!(firstArgToken?.type === 'paren' && firstArgToken.value === ')')) {
          args.push(parseAddSub());
          while (peek()?.type === 'comma') {
            consume();
            args.push(parseAddSub());
          }
        }
        const closing = peek();
        if (!closing || closing.type !== 'paren' || closing.value !== ')') {
          throw new Error(`Missing closing parenthesis for "${token.value}"`);
        }
        consume(); // ')'
        return fn(...args);
      }

      if (token.value in MATH_CONSTANTS) {
        return MATH_CONSTANTS[token.value];
      }
      throw new Error(`Unknown identifier "${token.value}"`);
    }

    throw new Error('Unexpected token in expression');
  };

  const result = parseAddSub();
  if (pos < tokens.length) {
    throw new Error('Unexpected trailing tokens in expression');
  }
  if (!Number.isFinite(result)) {
    throw new Error('Result is not a finite number');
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

// ============================================================================
// Built-in Tool Executors
// ============================================================================

const MOCK_WEATHER_CONDITIONS = [
  'Sunny',
  'Partly Cloudy',
  'Clear',
  'Light Rain',
  'Overcast',
  'Breezy'
];

const hashString = (str: string): number => {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
};

const runMockWeather = (args: Record<string, any>) => {
  const location =
    typeof args.location === 'string' ? args.location.trim() : '';
  if (!location) {
    return { error: 'Missing required parameter: location' };
  }
  const unit = args.unit === 'fahrenheit' ? 'fahrenheit' : 'celsius';
  const h = hashString(location.toLowerCase());
  const tempC = 8 + (h % 25); // 8°C .. 32°C
  const temperature =
    unit === 'fahrenheit' ? Math.round((tempC * 9) / 5 + 32) : tempC;
  const condition = MOCK_WEATHER_CONDITIONS[h % MOCK_WEATHER_CONDITIONS.length];
  const humidity = 35 + ((h >>> 3) % 50); // 35% .. 84%
  const windKph = 5 + ((h >>> 6) % 24); // 5 .. 28 km/h

  return {
    location,
    temperature,
    unit,
    condition,
    humidity_percent: humidity,
    wind_kph: windKph,
    mock: true
  };
};

const runCurrentTime = (args: Record<string, any>) => {
  const now = new Date();
  const requestedTz =
    typeof args.timezone === 'string' && args.timezone.trim()
      ? args.timezone.trim()
      : undefined;
  const resolvedTz =
    requestedTz || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  try {
    const formatted = new Intl.DateTimeFormat('en-US', {
      timeZone: resolvedTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      weekday: 'long',
      timeZoneName: 'short'
    }).format(now);

    return {
      timezone: resolvedTz,
      formatted,
      iso: now.toISOString(),
      unix_timestamp: Math.floor(now.getTime() / 1000)
    };
  } catch {
    return {
      error: `Invalid timezone "${resolvedTz}". Use a valid IANA timezone like "UTC", "Asia/Shanghai", or "America/New_York".`
    };
  }
};

export const isBuiltinTool = (name?: string): boolean => {
  return Boolean(name && BUILTIN_TOOL_NAMES.has(name));
};

export const executeBuiltinTool = (
  name: string,
  rawArguments: string
): { ok: boolean; output: string; isBuiltin: boolean } => {
  if (!isBuiltinTool(name)) {
    return {
      ok: false,
      isBuiltin: false,
      output: JSON.stringify({ error: `Tool "${name}" is not a built-in tool` })
    };
  }

  let parsedArgs: Record<string, any> = {};
  if (rawArguments && rawArguments.trim()) {
    try {
      const parsed = JSON.parse(rawArguments);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        parsedArgs = parsed;
      } else {
        return {
          ok: false,
          isBuiltin: true,
          output: JSON.stringify({
            error: 'Tool arguments must be a JSON object'
          })
        };
      }
    } catch (err: any) {
      return {
        ok: false,
        isBuiltin: true,
        output: JSON.stringify({
          error: `Failed to parse tool arguments JSON: ${err?.message || 'Invalid JSON'}`
        })
      };
    }
  }

  if (name === 'calculator') {
    const expression =
      typeof parsedArgs.expression === 'string' ? parsedArgs.expression : '';
    try {
      const result = evaluateMathExpression(expression);
      return {
        ok: true,
        isBuiltin: true,
        output: JSON.stringify({ expression, result })
      };
    } catch (err: any) {
      return {
        ok: false,
        isBuiltin: true,
        output: JSON.stringify({
          expression,
          error: err?.message || 'Failed to evaluate expression'
        })
      };
    }
  }

  if (name === 'get_weather') {
    const res = runMockWeather(parsedArgs);
    return {
      ok: !('error' in res),
      isBuiltin: true,
      output: JSON.stringify(res)
    };
  }

  if (name === 'get_current_time') {
    const res = runCurrentTime(parsedArgs);
    return {
      ok: !('error' in res),
      isBuiltin: true,
      output: JSON.stringify(res)
    };
  }

  return {
    ok: false,
    isBuiltin: false,
    output: JSON.stringify({ error: `Unknown built-in tool "${name}"` })
  };
};

// ============================================================================
// Streaming Tool Call Delta Accumulation & Conversation Integrity Helpers
// ============================================================================

export const mergeToolCallDelta = (
  acc: ToolCallItem[],
  deltas: any[]
): ToolCallItem[] => {
  if (!Array.isArray(deltas) || !deltas.length) {
    return acc;
  }

  const next = acc.map((item) => ({
    ...item,
    function: { ...item.function }
  }));

  for (const delta of deltas) {
    if (!delta || typeof delta !== 'object') continue;

    let idx: number;
    if (typeof delta.index === 'number' && delta.index >= 0) {
      idx = delta.index;
    } else if (delta.id) {
      const found = next.findIndex((item) => item?.id === delta.id);
      idx = found >= 0 ? found : next.length;
    } else {
      idx = next.length > 0 ? next.length - 1 : 0;
    }

    if (!next[idx]) {
      next[idx] = {
        id: '',
        type: 'function',
        function: {
          name: '',
          arguments: ''
        }
      };
    }

    const target = next[idx];
    if (delta.id) {
      target.id = delta.id;
    }
    if (delta.type) {
      target.type = delta.type;
    }
    if (delta.function?.name) {
      target.function.name += delta.function.name;
    }
    if (typeof delta.function?.arguments === 'string') {
      target.function.arguments += delta.function.arguments;
    }
  }

  return next;
};

export const finalizeToolCalls = (
  calls: ToolCallItem[],
  messageUid: number
): ToolCallItem[] => {
  return calls
    .filter((item): item is ToolCallItem =>
      Boolean(item && item.function?.name)
    )
    .map((item, idx) => ({
      id: item.id || `call_${messageUid}_${idx}`,
      type: item.type || 'function',
      function: {
        name: item.function.name,
        arguments: item.function.arguments || '{}'
      }
    }));
};

export const getPendingToolCalls = (
  messageList: MessageItem[]
): { assistantUid: number; toolCalls: ToolCallItem[] } | null => {
  if (!messageList.length) return null;

  // Walk backwards over trailing tool messages to locate the last assistant message
  let idx = messageList.length - 1;
  const answeredIds = new Set<string>();
  while (idx >= 0 && messageList[idx].role === 'tool') {
    const callId = messageList[idx].tool_call_id;
    if (callId) answeredIds.add(callId);
    idx -= 1;
  }

  if (idx < 0) return null;
  const lastNonTool = messageList[idx];
  if (lastNonTool.role !== 'assistant' || !lastNonTool.tool_calls?.length) {
    return null;
  }

  const pending = lastNonTool.tool_calls.filter(
    (call) => !answeredIds.has(call.id)
  );
  if (!pending.length) {
    return null;
  }

  return {
    assistantUid: lastNonTool.uid,
    toolCalls: pending
  };
};

/**
 * Deletes a message while preserving strict OpenAI / Higress tool_call_validation:
 * - Deleting an assistant message with tool_calls also removes all its paired role:"tool" responses.
 * - Deleting a role:"tool" message removes that tool_call_id from its parent assistant message
 *   (and removes the parent assistant message too if it has no remaining content or tool_calls).
 */
export const removeMessageWithToolIntegrity = (
  messageList: MessageItem[],
  index: number
): MessageItem[] => {
  if (index < 0 || index >= messageList.length) {
    return messageList;
  }

  const target = messageList[index];

  if (target.role === 'assistant' && target.tool_calls?.length) {
    const callIds = new Set(target.tool_calls.map((c) => c.id));
    return messageList.filter((msg, idx) => {
      if (idx === index) return false;
      if (
        msg.role === 'tool' &&
        msg.tool_call_id &&
        callIds.has(msg.tool_call_id)
      ) {
        return false;
      }
      return true;
    });
  }

  if (target.role === 'tool' && target.tool_call_id) {
    const removedCallId = target.tool_call_id;
    const result: MessageItem[] = [];
    for (let i = 0; i < messageList.length; i += 1) {
      if (i === index) continue;
      const msg = messageList[i];
      if (
        msg.role === 'assistant' &&
        msg.tool_calls?.some((c) => c.id === removedCallId)
      ) {
        const remainingCalls = msg.tool_calls.filter(
          (c) => c.id !== removedCallId
        );
        if (!remainingCalls.length && !msg.content) {
          continue;
        }
        result.push({
          ...msg,
          tool_calls: remainingCalls.length ? remainingCalls : undefined
        });
      } else {
        result.push(msg);
      }
    }
    return result;
  }

  return messageList.filter((_, idx) => idx !== index);
};

export const formatJsonDisplay = (raw?: string): string => {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    return JSON.stringify(JSON.parse(trimmed), null, 2);
  } catch {
    return raw;
  }
};

export const mergeUsageMetrics = (
  accumulated: Record<string, any> | null,
  roundUsage: Record<string, any>
): Record<string, any> => {
  if (!accumulated) {
    return { ...roundUsage };
  }

  const merged: Record<string, any> = {
    ...accumulated,
    ...roundUsage,
    prompt_tokens:
      (accumulated.prompt_tokens || 0) + (roundUsage.prompt_tokens || 0),
    completion_tokens:
      (accumulated.completion_tokens || 0) +
      (roundUsage.completion_tokens || 0),
    total_tokens:
      (accumulated.total_tokens || 0) + (roundUsage.total_tokens || 0)
  };

  if (accumulated.prompt_tokens_details || roundUsage.prompt_tokens_details) {
    merged.prompt_tokens_details = {
      ...accumulated.prompt_tokens_details,
      ...roundUsage.prompt_tokens_details,
      cached_tokens:
        (accumulated.prompt_tokens_details?.cached_tokens || 0) +
        (roundUsage.prompt_tokens_details?.cached_tokens || 0),
      created_cache_tokens:
        (accumulated.prompt_tokens_details?.created_cache_tokens || 0) +
        (roundUsage.prompt_tokens_details?.created_cache_tokens || 0)
    };
  }

  return merged;
};
