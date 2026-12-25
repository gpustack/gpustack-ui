import {
  evaluateMathExpression,
  evaluateMathExpressionDetailed,
  normalizeMathExpression
} from './math-evaluator';
import {
  ChatToolDefinition,
  MessageItem,
  PlaygroundToolItem,
  ToolCallItem,
  ToolFunctionDefinition
} from './types';

export {
  evaluateMathExpression,
  evaluateMathExpressionDetailed,
  normalizeMathExpression
};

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

const JSON_SCHEMA_NODE_DEF = {
  type: 'object',
  properties: {
    type: {
      oneOf: [
        {
          enum: [
            'string',
            'number',
            'integer',
            'boolean',
            'object',
            'array',
            'null'
          ]
        },
        {
          type: 'array',
          minItems: 1,
          uniqueItems: true,
          items: {
            enum: [
              'string',
              'number',
              'integer',
              'boolean',
              'object',
              'array',
              'null'
            ]
          }
        }
      ]
    },
    title: { type: 'string' },
    description: { type: 'string' },
    pattern: { type: 'string' },
    format: { type: 'string' },
    $ref: { type: 'string' },
    uniqueItems: { type: 'boolean' },
    minimum: { type: 'number' },
    maximum: { type: 'number' },
    exclusiveMinimum: { oneOf: [{ type: 'number' }, { type: 'boolean' }] },
    exclusiveMaximum: { oneOf: [{ type: 'number' }, { type: 'boolean' }] },
    multipleOf: { type: 'number', exclusiveMinimum: 0 },
    minLength: { type: 'integer', minimum: 0 },
    maxLength: { type: 'integer', minimum: 0 },
    minItems: { type: 'integer', minimum: 0 },
    maxItems: { type: 'integer', minimum: 0 },
    minProperties: { type: 'integer', minimum: 0 },
    maxProperties: { type: 'integer', minimum: 0 },
    properties: {
      type: 'object',
      additionalProperties: { $ref: '#/$defs/subSchema' }
    },
    required: {
      type: 'array',
      items: { type: 'string', minLength: 1 }
    },
    enum: {
      type: 'array',
      minItems: 1
    },
    items: {
      oneOf: [
        { $ref: '#/$defs/subSchema' },
        { type: 'array', items: { $ref: '#/$defs/subSchema' } }
      ]
    },
    additionalProperties: { $ref: '#/$defs/subSchema' },
    anyOf: {
      type: 'array',
      minItems: 1,
      items: { $ref: '#/$defs/subSchema' }
    },
    oneOf: {
      type: 'array',
      minItems: 1,
      items: { $ref: '#/$defs/subSchema' }
    },
    allOf: {
      type: 'array',
      minItems: 1,
      items: { $ref: '#/$defs/subSchema' }
    },
    not: { $ref: '#/$defs/subSchema' },
    $defs: {
      type: 'object',
      additionalProperties: { $ref: '#/$defs/subSchema' }
    },
    definitions: {
      type: 'object',
      additionalProperties: { $ref: '#/$defs/subSchema' }
    }
  }
};

const ROOT_PARAMETERS_SCHEMA_DEF = {
  ...JSON_SCHEMA_NODE_DEF,
  properties: {
    ...JSON_SCHEMA_NODE_DEF.properties,
    type: {
      const: 'object'
    }
  }
};

export const CUSTOM_TOOL_JSON_SCHEMA = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  type: 'object',
  description:
    'OpenAI function tool definition ({ type: "function", function: { name, description, parameters, strict } }) or shorthand ({ name, description, parameters, strict }).',
  $defs: {
    jsonSchema: JSON_SCHEMA_NODE_DEF,
    subSchema: {
      oneOf: [{ type: 'boolean' }, { $ref: '#/$defs/jsonSchema' }]
    },
    rootParametersSchema: ROOT_PARAMETERS_SCHEMA_DEF
  },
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
          $ref: '#/$defs/rootParametersSchema',
          description: 'JSON Schema object describing function arguments.'
        },
        strict: {
          type: ['boolean', 'null'],
          description:
            'Whether to enable strict schema adherence when generating function arguments.'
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
      $ref: '#/$defs/rootParametersSchema'
    },
    strict: {
      type: ['boolean', 'null']
    }
  }
};

const TOOL_NAME_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const VALID_JSON_SCHEMA_TYPES = new Set([
  'string',
  'number',
  'integer',
  'boolean',
  'object',
  'array',
  'null'
]);
const MAX_SCHEMA_DEPTH = 32;

const isPlainObject = (value: unknown): value is Record<string, any> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value));

export type SchemaValidationError = {
  errorKey: string;
  errorParams?: Record<string, string>;
};

export const validateJsonSchema = (
  schema: unknown,
  path = 'parameters',
  isRoot = true,
  depth = 0
): SchemaValidationError | null => {
  if (depth > MAX_SCHEMA_DEPTH) {
    return {
      errorKey: 'playground.tools.error.schemaTooDeep',
      errorParams: { field: path }
    };
  }

  if (!isRoot && typeof schema === 'boolean') {
    return null;
  }

  if (!isPlainObject(schema)) {
    return {
      errorKey: 'playground.tools.error.schemaMustBeObject',
      errorParams: { field: path }
    };
  }

  if (schema.type !== undefined) {
    if (isRoot) {
      if (schema.type !== 'object') {
        return {
          errorKey: 'playground.tools.error.schemaMustBeObjectType',
          errorParams: { field: `${path}.type` }
        };
      }
    } else if (typeof schema.type === 'string') {
      if (!VALID_JSON_SCHEMA_TYPES.has(schema.type)) {
        return {
          errorKey: 'playground.tools.error.schemaInvalidType',
          errorParams: { field: `${path}.type` }
        };
      }
    } else if (Array.isArray(schema.type)) {
      const seen = new Set<string>();
      const valid =
        schema.type.length > 0 &&
        schema.type.every((t) => {
          if (
            typeof t !== 'string' ||
            !VALID_JSON_SCHEMA_TYPES.has(t) ||
            seen.has(t)
          ) {
            return false;
          }
          seen.add(t);
          return true;
        });
      if (!valid) {
        return {
          errorKey: 'playground.tools.error.schemaInvalidType',
          errorParams: { field: `${path}.type` }
        };
      }
    } else {
      return {
        errorKey: 'playground.tools.error.schemaInvalidType',
        errorParams: { field: `${path}.type` }
      };
    }
  }

  for (const strKey of [
    'title',
    'description',
    'pattern',
    'format',
    '$ref'
  ] as const) {
    if (schema[strKey] !== undefined && typeof schema[strKey] !== 'string') {
      return {
        errorKey: 'playground.tools.error.schemaMustBeString',
        errorParams: { field: `${path}.${strKey}` }
      };
    }
  }

  if (
    schema.uniqueItems !== undefined &&
    typeof schema.uniqueItems !== 'boolean'
  ) {
    return {
      errorKey: 'playground.tools.error.schemaMustBeBoolean',
      errorParams: { field: `${path}.uniqueItems` }
    };
  }

  for (const numKey of ['minimum', 'maximum'] as const) {
    if (
      schema[numKey] !== undefined &&
      (typeof schema[numKey] !== 'number' || !Number.isFinite(schema[numKey]))
    ) {
      return {
        errorKey: 'playground.tools.error.schemaMustBeNumber',
        errorParams: { field: `${path}.${numKey}` }
      };
    }
  }

  for (const exclKey of ['exclusiveMinimum', 'exclusiveMaximum'] as const) {
    if (
      schema[exclKey] !== undefined &&
      typeof schema[exclKey] !== 'boolean' &&
      (typeof schema[exclKey] !== 'number' || !Number.isFinite(schema[exclKey]))
    ) {
      return {
        errorKey: 'playground.tools.error.schemaMustBeNumber',
        errorParams: { field: `${path}.${exclKey}` }
      };
    }
  }

  if (
    schema.multipleOf !== undefined &&
    (typeof schema.multipleOf !== 'number' ||
      !Number.isFinite(schema.multipleOf) ||
      schema.multipleOf <= 0)
  ) {
    return {
      errorKey: 'playground.tools.error.schemaMustBePositiveNumber',
      errorParams: { field: `${path}.multipleOf` }
    };
  }

  for (const intKey of [
    'minLength',
    'maxLength',
    'minItems',
    'maxItems',
    'minProperties',
    'maxProperties'
  ] as const) {
    if (
      schema[intKey] !== undefined &&
      (typeof schema[intKey] !== 'number' ||
        !Number.isInteger(schema[intKey]) ||
        schema[intKey] < 0)
    ) {
      return {
        errorKey: 'playground.tools.error.schemaMustBeNonNegativeInteger',
        errorParams: { field: `${path}.${intKey}` }
      };
    }
  }

  if (schema.required !== undefined) {
    if (
      !Array.isArray(schema.required) ||
      !schema.required.every(
        (item) => typeof item === 'string' && item.trim().length > 0
      )
    ) {
      return {
        errorKey: 'playground.tools.error.schemaMustBeStringArray',
        errorParams: { field: `${path}.required` }
      };
    }
  }

  if (schema.enum !== undefined) {
    if (!Array.isArray(schema.enum) || schema.enum.length === 0) {
      return {
        errorKey: 'playground.tools.error.schemaMustBeNonEmptyArray',
        errorParams: { field: `${path}.enum` }
      };
    }
  }

  if (schema.properties !== undefined) {
    if (!isPlainObject(schema.properties)) {
      return {
        errorKey: 'playground.tools.error.schemaMustBeObject',
        errorParams: { field: `${path}.properties` }
      };
    }
    for (const [propName, propSchema] of Object.entries(schema.properties)) {
      const err = validateJsonSchema(
        propSchema,
        `${path}.properties.${propName}`,
        false,
        depth + 1
      );
      if (err) return err;
    }
  }

  if (schema.items !== undefined) {
    if (Array.isArray(schema.items)) {
      for (let i = 0; i < schema.items.length; i += 1) {
        const err = validateJsonSchema(
          schema.items[i],
          `${path}.items[${i}]`,
          false,
          depth + 1
        );
        if (err) return err;
      }
    } else if (
      typeof schema.items === 'boolean' ||
      isPlainObject(schema.items)
    ) {
      const err = validateJsonSchema(
        schema.items,
        `${path}.items`,
        false,
        depth + 1
      );
      if (err) return err;
    } else {
      return {
        errorKey: 'playground.tools.error.schemaInvalidItems',
        errorParams: { field: `${path}.items` }
      };
    }
  }

  if (schema.additionalProperties !== undefined) {
    if (typeof schema.additionalProperties !== 'boolean') {
      if (!isPlainObject(schema.additionalProperties)) {
        return {
          errorKey: 'playground.tools.error.schemaInvalidAdditionalProperties',
          errorParams: { field: `${path}.additionalProperties` }
        };
      }
      const err = validateJsonSchema(
        schema.additionalProperties,
        `${path}.additionalProperties`,
        false,
        depth + 1
      );
      if (err) return err;
    }
  }

  for (const combiner of ['anyOf', 'oneOf', 'allOf'] as const) {
    if (schema[combiner] !== undefined) {
      if (!Array.isArray(schema[combiner]) || schema[combiner].length === 0) {
        return {
          errorKey: 'playground.tools.error.schemaMustBeSchemaArray',
          errorParams: { field: `${path}.${combiner}` }
        };
      }
      for (let i = 0; i < schema[combiner].length; i += 1) {
        const err = validateJsonSchema(
          schema[combiner][i],
          `${path}.${combiner}[${i}]`,
          false,
          depth + 1
        );
        if (err) return err;
      }
    }
  }

  if (schema.not !== undefined) {
    const err = validateJsonSchema(schema.not, `${path}.not`, false, depth + 1);
    if (err) return err;
  }

  for (const defsKey of ['$defs', 'definitions'] as const) {
    if (schema[defsKey] !== undefined) {
      if (!isPlainObject(schema[defsKey])) {
        return {
          errorKey: 'playground.tools.error.schemaMustBeObject',
          errorParams: { field: `${path}.${defsKey}` }
        };
      }
      for (const [defName, defSchema] of Object.entries(schema[defsKey])) {
        const err = validateJsonSchema(
          defSchema,
          `${path}.${defsKey}.${defName}`,
          false,
          depth + 1
        );
        if (err) return err;
      }
    }
  }

  return null;
};

export type ParseCustomToolResult =
  | { ok: true; definition: ChatToolDefinition }
  | {
      ok: false;
      errorKey: string;
      errorParams?: Record<string, string>;
    };

const findNonFiniteNumberPath = (
  value: unknown,
  path: string,
  depth = 0
): string | null => {
  if (depth > MAX_SCHEMA_DEPTH) return null;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? null : path;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const found = findNonFiniteNumberPath(
        value[i],
        `${path}[${i}]`,
        depth + 1
      );
      if (found) return found;
    }
    return null;
  }
  if (isPlainObject(value)) {
    for (const [k, v] of Object.entries(value)) {
      const found = findNonFiniteNumberPath(v, `${path}.${k}`, depth + 1);
      if (found) return found;
    }
  }
  return null;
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
    // Allow shorthand { name, description, parameters, strict }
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
    fnObj.description !== undefined &&
    typeof fnObj.description !== 'string'
  ) {
    return {
      ok: false,
      errorKey: 'playground.tools.error.invalidDescription'
    };
  }

  if (
    fnObj.strict !== undefined &&
    fnObj.strict !== null &&
    typeof fnObj.strict !== 'boolean'
  ) {
    return {
      ok: false,
      errorKey: 'playground.tools.error.invalidStrict'
    };
  }

  if (fnObj.parameters !== undefined) {
    if (!isPlainObject(fnObj.parameters)) {
      return {
        ok: false,
        errorKey: 'playground.tools.error.invalidParameters'
      };
    }
    const schemaError = validateJsonSchema(
      fnObj.parameters,
      'parameters',
      true
    );
    if (schemaError) {
      return {
        ok: false,
        errorKey: schemaError.errorKey,
        errorParams: schemaError.errorParams
      };
    }
    const nonFinitePath = findNonFiniteNumberPath(
      fnObj.parameters,
      'parameters'
    );
    if (nonFinitePath) {
      return {
        ok: false,
        errorKey: 'playground.tools.error.schemaMustBeNumber',
        errorParams: { field: nonFinitePath }
      };
    }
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
          }),
      ...(typeof fnObj.strict === 'boolean' ? { strict: fnObj.strict } : {})
    }
  };

  return { ok: true, definition };
};

export const isBuiltinToolSchemaCompatible = (
  builtinKey: string | undefined,
  definition: ChatToolDefinition
): boolean => {
  if (!builtinKey || !BUILTIN_TOOL_NAMES.has(builtinKey)) {
    return false;
  }
  const fn = definition.function;
  if (fn.name !== builtinKey) {
    return false;
  }
  const params = fn.parameters;
  if (!isPlainObject(params)) {
    return false;
  }
  const props = isPlainObject(params.properties) ? params.properties : {};
  const required: string[] = Array.isArray(params.required)
    ? params.required
    : [];

  const isStringSchema = (schema: any) =>
    Boolean(
      isPlainObject(schema) &&
      (schema.type === 'string' ||
        (Array.isArray(schema.type) && schema.type.includes('string')))
    );

  if (builtinKey === 'calculator') {
    return (
      isStringSchema(props.expression) &&
      required.includes('expression') &&
      required.every((key) => key === 'expression')
    );
  }
  if (builtinKey === 'get_weather') {
    return (
      isStringSchema(props.location) &&
      required.includes('location') &&
      required.every((key) => key === 'location' || key === 'unit')
    );
  }
  if (builtinKey === 'get_current_time') {
    return (
      (props.timezone === undefined || isStringSchema(props.timezone)) &&
      required.every((key) => key === 'timezone')
    );
  }
  return false;
};

export const getActiveBuiltinToolNames = (
  tools: PlaygroundToolItem[] = [],
  toolsEnabled = true
): Set<string> => {
  if (!toolsEnabled || !tools.length) {
    return new Set();
  }
  return new Set(
    tools.filter((item) => Boolean(item.isBuiltin)).map((item) => item.name)
  );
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
      const evaluated = evaluateMathExpressionDetailed(expression);
      if (
        !/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(
          evaluated.jsonLiteral
        )
      ) {
        throw new Error('Result is not a valid JSON number');
      }
      return {
        ok: true,
        isBuiltin: true,
        output: `{"expression":${JSON.stringify(expression)},"result":${evaluated.jsonLiteral}}`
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

// Lossless JSON pretty-printer: validates JSON syntax with JSON.parse first,
// then formats tokens directly so arbitrary-precision numbers (> MAX_SAFE_INTEGER)
// never lose precision via IEEE-754 double round-tripping.
type JsonToken =
  | { type: 'punct'; value: '{' | '}' | '[' | ']' | ':' | ',' }
  | { type: 'string'; value: string }
  | { type: 'number'; value: string }
  | { type: 'literal'; value: 'true' | 'false' | 'null' };

const tokenizeJson = (input: string): JsonToken[] => {
  const tokens: JsonToken[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i += 1;
      continue;
    }

    if (
      ch === '{' ||
      ch === '}' ||
      ch === '[' ||
      ch === ']' ||
      ch === ':' ||
      ch === ','
    ) {
      tokens.push({ type: 'punct', value: ch });
      i += 1;
      continue;
    }

    if (ch === '"') {
      const start = i;
      i += 1;
      while (i < input.length) {
        if (input[i] === '\\') {
          i += 2;
          continue;
        }
        if (input[i] === '"') {
          i += 1;
          break;
        }
        i += 1;
      }
      const rawStr = input.slice(start, i);
      // Decode & re-encode string losslessly so \uXXXX escapes display cleanly
      tokens.push({
        type: 'string',
        value: JSON.stringify(JSON.parse(rawStr))
      });
      continue;
    }

    if (ch === '-' || (ch >= '0' && ch <= '9')) {
      const start = i;
      if (input[i] === '-') i += 1;
      while (i < input.length && input[i] >= '0' && input[i] <= '9') i += 1;
      if (i < input.length && input[i] === '.') {
        i += 1;
        while (i < input.length && input[i] >= '0' && input[i] <= '9') i += 1;
      }
      if (i < input.length && (input[i] === 'e' || input[i] === 'E')) {
        i += 1;
        if (i < input.length && (input[i] === '+' || input[i] === '-')) i += 1;
        while (i < input.length && input[i] >= '0' && input[i] <= '9') i += 1;
      }
      tokens.push({ type: 'number', value: input.slice(start, i) });
      continue;
    }

    if (input.startsWith('true', i)) {
      tokens.push({ type: 'literal', value: 'true' });
      i += 4;
      continue;
    }
    if (input.startsWith('false', i)) {
      tokens.push({ type: 'literal', value: 'false' });
      i += 5;
      continue;
    }
    if (input.startsWith('null', i)) {
      tokens.push({ type: 'literal', value: 'null' });
      i += 4;
      continue;
    }

    throw new Error(`Unexpected token at position ${i}`);
  }

  return tokens;
};

const MAX_JSON_FORMAT_DEPTH = 64;

export const formatJsonStrict = (raw: string, indentSize = 2): string => {
  const trimmed = raw.trim();
  // Validate strict RFC 8259 JSON syntax first; throws native SyntaxError on invalid input.
  JSON.parse(trimmed);
  const tokens = tokenizeJson(trimmed);
  let pos = 0;

  const formatValue = (depth: number): string => {
    if (depth > MAX_JSON_FORMAT_DEPTH) {
      throw new Error('JSON nesting depth exceeds display limit');
    }
    const token = tokens[pos++];
    if (!token) return '';

    if (token.type === 'punct' && token.value === '{') {
      if (tokens[pos]?.type === 'punct' && tokens[pos].value === '}') {
        pos += 1;
        return '{}';
      }
      const nextDepth = depth + 1;
      const innerPad = ' '.repeat(nextDepth * indentSize);
      const outerPad = ' '.repeat(depth * indentSize);
      const entries: string[] = [];

      while (pos < tokens.length) {
        const keyToken = tokens[pos++];
        pos += 1; // ':'
        const valStr = formatValue(nextDepth);
        entries.push(`${innerPad}${keyToken.value}: ${valStr}`);
        if (tokens[pos]?.type === 'punct' && tokens[pos].value === ',') {
          pos += 1;
        } else {
          break;
        }
      }
      if (tokens[pos]?.type === 'punct' && tokens[pos].value === '}') {
        pos += 1;
      }
      return `{\n${entries.join(',\n')}\n${outerPad}}`;
    }

    if (token.type === 'punct' && token.value === '[') {
      if (tokens[pos]?.type === 'punct' && tokens[pos].value === ']') {
        pos += 1;
        return '[]';
      }
      const nextDepth = depth + 1;
      const innerPad = ' '.repeat(nextDepth * indentSize);
      const outerPad = ' '.repeat(depth * indentSize);
      const items: string[] = [];

      while (pos < tokens.length) {
        items.push(`${innerPad}${formatValue(nextDepth)}`);
        if (tokens[pos]?.type === 'punct' && tokens[pos].value === ',') {
          pos += 1;
        } else {
          break;
        }
      }
      if (tokens[pos]?.type === 'punct' && tokens[pos].value === ']') {
        pos += 1;
      }
      return `[\n${items.join(',\n')}\n${outerPad}]`;
    }

    return token.value;
  };

  return formatValue(0);
};

export const formatJsonDisplay = (raw?: string): string => {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    return formatJsonStrict(trimmed, 2);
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

  if (
    accumulated.completion_tokens_details ||
    roundUsage.completion_tokens_details
  ) {
    merged.completion_tokens_details = {
      ...accumulated.completion_tokens_details,
      ...roundUsage.completion_tokens_details,
      ...(accumulated.completion_tokens_details?.reasoning_tokens !==
        undefined ||
      roundUsage.completion_tokens_details?.reasoning_tokens !== undefined
        ? {
            reasoning_tokens:
              (accumulated.completion_tokens_details?.reasoning_tokens || 0) +
              (roundUsage.completion_tokens_details?.reasoning_tokens || 0)
          }
        : {})
    };
  }

  return merged;
};
