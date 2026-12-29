import assert from 'node:assert/strict';
import test from 'node:test';
import {
  EXAMPLE_TOOL_TEMPLATES,
  buildRequestToolsParams,
  evaluateMathExpression,
  executeBuiltinTool,
  finalizeToolCalls,
  formatJsonDisplay,
  getActiveBuiltinToolNames,
  getPendingToolCalls,
  isBuiltinToolSchemaCompatible,
  mergeToolCallDelta,
  mergeUsageMetrics,
  parseCustomToolJson,
  removeMessageWithToolIntegrity
} from '../tools';
import { MessageItem, PlaygroundToolItem } from '../types';

test('evaluateMathExpression evaluates arithmetic, precedence, powers, and functions safely', () => {
  assert.equal(evaluateMathExpression('1 + 2 * 3'), 7);
  assert.equal(evaluateMathExpression('(12.5 + 7.5) * 3'), 60);
  assert.equal(evaluateMathExpression('0.1 + 0.2'), 0.3);
  assert.equal(evaluateMathExpression('2 ^ 3 ^ 2'), 512);
  assert.equal(evaluateMathExpression('-2 ^ 2'), -4);
  assert.equal(evaluateMathExpression('(-2) ^ 2'), 4);
  assert.equal(evaluateMathExpression('2 ^ -3'), 0.125);
  assert.equal(evaluateMathExpression('-2 ^ 3 ^ 2'), -512);
  assert.equal(evaluateMathExpression('2 ** 10'), 1024);
  assert.equal(evaluateMathExpression('-5 + 12 % 5'), -3);
  assert.equal(evaluateMathExpression('sqrt(144) + pow(2, 3)'), 20);
  assert.equal(evaluateMathExpression('max(3, 9, 2) + min(4, 1)'), 10);
  assert.equal(evaluateMathExpression('round(pi * 100) / 100'), 3.14);
  assert.equal(evaluateMathExpression('1e3 + 2.5e2'), 1250);
  // Preserves exact large integers & non-noise decimals without truncation
  assert.equal(evaluateMathExpression('1234567890123'), 1234567890123);
  assert.equal(evaluateMathExpression('1234567890123 + 0.5'), 1234567890123.5);
  assert.equal(evaluateMathExpression('1 / 3'), 1 / 3);
});

test('evaluateMathExpression rejects invalid expressions, division by zero, and code injection', () => {
  assert.throws(() => evaluateMathExpression('10 / 0'), /Division by zero/);
  assert.throws(() => evaluateMathExpression('10 % 0'), /Modulo by zero/);
  assert.throws(() => evaluateMathExpression(''), /cannot be empty/);
  assert.throws(() => evaluateMathExpression('(1 + 2'), /closing parenthesis/);
  assert.throws(
    () => evaluateMathExpression('process.exit(1)'),
    /Unexpected|Unknown/
  );
  assert.throws(
    () => evaluateMathExpression('constructor("return 1")()'),
    /Unsupported function|Unexpected/
  );
});

test('evaluateMathExpression handles large integers accurately, normalizes Unicode math symbols, and errors on unsupported precision', () => {
  // Exact large integer arithmetic (#7359)
  assert.equal(evaluateMathExpression('(2^52 + 1) - 2^52'), 1);
  assert.equal(evaluateMathExpression('(2^53 + 1) - 2^53'), 1);
  assert.equal(
    evaluateMathExpression('9007199254740991 + 2'),
    '9007199254740993'
  );
  assert.equal(
    evaluateMathExpression('9007199254740993 - 9007199254740992'),
    1
  );
  assert.equal(evaluateMathExpression('1234567890123 + 1'), 1234567890124);
  assert.equal(evaluateMathExpression('sqrt(2^60)'), 1073741824);

  // Negative decimals must return JS numbers, not strings
  assert.strictEqual(evaluateMathExpression('-0.5'), -0.5);
  assert.strictEqual(evaluateMathExpression('0.5 - 1'), -0.5);
  assert.strictEqual(evaluateMathExpression('-1 / 4'), -0.25);

  // Large exact values combined with floats or transcendental functions work smoothly
  assert.equal(evaluateMathExpression('log10(1e18)'), 18);
  assert.equal(evaluateMathExpression('6.022e23 / 7'), 6.022e23 / 7);
  assert.equal(evaluateMathExpression('sqrt(1e17)'), Math.sqrt(1e17));
  assert.equal(evaluateMathExpression('1e20 / 3'), 1e20 / 3);
  assert.equal(evaluateMathExpression('max(2^60, pi)'), 2 ** 60);

  // Tight bit-length estimation & high-power / high-scale decimal handling
  assert.equal(evaluateMathExpression('2^513'), (2n ** 513n).toString());
  assert.equal(evaluateMathExpression('2^1000'), (2n ** 1000n).toString());
  assert.equal(evaluateMathExpression('10^300'), (10n ** 300n).toString());
  assert.equal(typeof evaluateMathExpression('1.1^100'), 'number');
  assert.equal(typeof evaluateMathExpression('1 / 2^512'), 'number');
  assert.ok(String(evaluateMathExpression('1 / 2^512')).length < 30);

  // Small non-terminating rational with >1000-bit denominator preserves non-zero float
  const tinyRatio = evaluateMathExpression('1 / (3 * 1e300 * 2^20)');
  assert.equal(typeof tinyRatio, 'number');
  assert.ok(typeof tinyRatio === 'number' && tinyRatio > 0);

  // Unicode & fullwidth mathematical symbols (#7359)
  assert.equal(evaluateMathExpression('(125 + 35) × 6'), 960);
  assert.equal(evaluateMathExpression('18 ÷ 3'), 6);
  assert.equal(evaluateMathExpression('18 − 3'), 15);
  assert.equal(evaluateMathExpression('18 – 3'), 15);
  assert.equal(evaluateMathExpression('（１２５ ＋ ３５）× ６'), 960);
  assert.equal(evaluateMathExpression('１２．５ ＋ ０．５'), 13);
  assert.equal(evaluateMathExpression('round(π * 100) / 100'), 3.14);
  assert.throws(
    () => evaluateMathExpression('ππ'),
    /Unexpected trailing tokens/
  );
  // Must not use NFKC (3² must not silently become 32)
  assert.throws(() => evaluateMathExpression('3²'), /Unexpected character/);

  // Prototype-chain identifiers & deep nesting DoS must be safely rejected
  assert.throws(
    () => evaluateMathExpression('constructor'),
    /Unknown identifier/
  );
  assert.throws(() => evaluateMathExpression('toString'), /Unknown identifier/);
  assert.throws(
    () => evaluateMathExpression('__proto__'),
    /Unknown identifier/
  );
  assert.throws(
    () => evaluateMathExpression(`${'('.repeat(80)}1${')'.repeat(80)}`),
    /nesting is too deep/i
  );

  // Explicit overflow errors instead of silent wrong results
  assert.throws(() => evaluateMathExpression('9 ^ 9 ^ 9'), /precision|finite/i);

  // Built-in calculator JSON output emits unrounded RFC 8259 numbers
  const bigCalc = executeBuiltinTool(
    'calculator',
    JSON.stringify({ expression: '9007199254740991 + 2' })
  );
  assert.equal(bigCalc.ok, true);
  assert.equal(
    bigCalc.output,
    '{"expression":"9007199254740991 + 2","result":9007199254740993}'
  );

  const unicodeCalc = executeBuiltinTool(
    'calculator',
    JSON.stringify({ expression: '(125 + 35) × 6' })
  );
  assert.equal(unicodeCalc.ok, true);
  assert.deepEqual(JSON.parse(unicodeCalc.output), {
    expression: '(125 + 35) × 6',
    result: 960
  });
});

test('formatJsonDisplay preserves large integer precision without rounding (#7363)', () => {
  const rawArgs = '{"event_id":1234567890123456789}';
  assert.equal(
    formatJsonDisplay(rawArgs),
    '{\n  "event_id": 1234567890123456789\n}'
  );

  const rawResult =
    '{"ids":[9007199254740991,9007199254740992,9007199254740993],"ref":"1234567890123456789","city":"\\u5317\\u4eac","emptyObj":{},"emptyArr":[]}';
  assert.equal(
    formatJsonDisplay(rawResult),
    [
      '{',
      '  "ids": [',
      '    9007199254740991,',
      '    9007199254740992,',
      '    9007199254740993',
      '  ],',
      '  "ref": "1234567890123456789",',
      '  "city": "北京",',
      '  "emptyObj": {},',
      '  "emptyArr": []',
      '}'
    ].join('\n')
  );

  // Invalid/partial streaming JSON and over-nested JSON fall back cleanly
  assert.equal(formatJsonDisplay('{"event_id": 123'), '{"event_id": 123');
  const deepNested = `${'['.repeat(70)}1${']'.repeat(70)}`;
  assert.equal(formatJsonDisplay(deepNested), deepNested);
});

test('executeBuiltinTool runs calculator, deterministic mock weather, and current time', () => {
  const calc = executeBuiltinTool(
    'calculator',
    JSON.stringify({ expression: '(15 + 25) / 8' })
  );
  assert.equal(calc.ok, true);
  assert.equal(calc.isBuiltin, true);
  assert.deepEqual(JSON.parse(calc.output), {
    expression: '(15 + 25) / 8',
    result: 5
  });

  const w1 = executeBuiltinTool(
    'get_weather',
    JSON.stringify({ location: 'Tokyo', unit: 'celsius' })
  );
  const w2 = executeBuiltinTool(
    'get_weather',
    JSON.stringify({ location: 'tokyo', unit: 'celsius' })
  );
  assert.equal(w1.ok, true);
  assert.deepEqual(
    { ...JSON.parse(w1.output), location: 'tokyo' },
    JSON.parse(w2.output)
  );
  assert.equal(JSON.parse(w1.output).mock, true);

  const wf = executeBuiltinTool(
    'get_weather',
    JSON.stringify({ location: 'Tokyo', unit: 'fahrenheit' })
  );
  assert.equal(JSON.parse(wf.output).unit, 'fahrenheit');

  const timeOk = executeBuiltinTool(
    'get_current_time',
    JSON.stringify({ timezone: 'UTC' })
  );
  assert.equal(timeOk.ok, true);
  const parsedTime = JSON.parse(timeOk.output);
  assert.equal(parsedTime.timezone, 'UTC');
  assert.equal(typeof parsedTime.unix_timestamp, 'number');

  const timeErr = executeBuiltinTool(
    'get_current_time',
    JSON.stringify({ timezone: 'Invalid/Nowhere' })
  );
  assert.equal(timeErr.ok, false);
  assert.match(JSON.parse(timeErr.output).error, /Invalid timezone/);

  const custom = executeBuiltinTool('my_custom_fn', '{}');
  assert.equal(custom.isBuiltin, false);
  assert.equal(custom.ok, false);

  // Humidity and wind speed must always stay within non-negative bounds
  // regardless of the hash sign bit (bit 31).
  const cities = [
    'Beijing',
    'San Francisco',
    'New York',
    'London',
    'Paris',
    'Shanghai',
    'Sydney',
    'Berlin',
    'Seattle',
    'Singapore'
  ];
  for (const city of cities) {
    const res = JSON.parse(
      executeBuiltinTool('get_weather', JSON.stringify({ location: city }))
        .output
    );
    assert.ok(
      res.humidity_percent >= 35 && res.humidity_percent <= 84,
      `humidity out of range for ${city}: ${res.humidity_percent}`
    );
    assert.ok(
      res.wind_kph >= 5 && res.wind_kph <= 28,
      `wind out of range for ${city}: ${res.wind_kph}`
    );
  }
});

test('mergeUsageMetrics accumulates token counts across tool rounds while keeping latest rates', () => {
  const round1 = {
    prompt_tokens: 100,
    completion_tokens: 20,
    total_tokens: 120,
    tokens_per_second: 40,
    time_to_first_token_ms: 110,
    prompt_tokens_details: {
      cached_tokens: 10,
      created_cache_tokens: 5
    }
  };
  const round2 = {
    prompt_tokens: 150,
    completion_tokens: 35,
    total_tokens: 185,
    tokens_per_second: 52,
    time_to_first_token_ms: 95,
    prompt_tokens_details: {
      cached_tokens: 80,
      created_cache_tokens: 2
    }
  };

  const merged = mergeUsageMetrics(mergeUsageMetrics(null, round1), round2);
  assert.equal(merged.prompt_tokens, 250);
  assert.equal(merged.completion_tokens, 55);
  assert.equal(merged.total_tokens, 305);
  assert.equal(merged.tokens_per_second, 52);
  assert.equal(merged.time_to_first_token_ms, 95);
  assert.deepEqual(merged.prompt_tokens_details, {
    cached_tokens: 90,
    created_cache_tokens: 7
  });
});

test('parseCustomToolJson validates OpenAI format, shorthand format, and rejects invalid schemas', () => {
  const full = parseCustomToolJson(
    JSON.stringify({
      type: 'function',
      function: {
        name: 'get_stock',
        description: 'Fetch stock quote',
        parameters: {
          type: 'object',
          properties: { symbol: { type: 'string' } },
          required: ['symbol']
        }
      }
    }),
    new Set(['calculator'])
  );
  assert.equal(full.ok, true);
  if (full.ok) {
    assert.equal(full.definition.type, 'function');
    assert.equal(full.definition.function.name, 'get_stock');
  }

  const shorthand = parseCustomToolJson(
    JSON.stringify({ name: 'ping_service', description: 'Ping' })
  );
  assert.equal(shorthand.ok, true);
  if (shorthand.ok) {
    assert.equal(shorthand.definition.type, 'function');
    assert.equal(shorthand.definition.function.name, 'ping_service');
    assert.deepEqual(shorthand.definition.function.parameters, {
      type: 'object',
      properties: {}
    });
  }

  const dup = parseCustomToolJson(
    JSON.stringify({ name: 'calculator' }),
    new Set(['calculator'])
  );
  assert.equal(dup.ok, false);
  if (!dup.ok) {
    assert.equal(dup.errorKey, 'playground.tools.error.duplicateName');
  }

  const badName = parseCustomToolJson(
    JSON.stringify({ name: 'invalid name!' })
  );
  assert.equal(badName.ok, false);
  if (!badName.ok) {
    assert.equal(badName.errorKey, 'playground.tools.error.invalidName');
  }

  const badJson = parseCustomToolJson('{broken');
  assert.equal(badJson.ok, false);
  if (!badJson.ok) {
    assert.equal(badJson.errorKey, 'playground.tools.error.invalidJson');
  }

  // #7365: reject invalid JSON Schema field types
  const badRequired = parseCustomToolJson(
    JSON.stringify({
      name: 'lookup_order',
      description: 'Query shipping status by order ID',
      parameters: {
        type: 'object',
        properties: { order_id: { type: 'string' } },
        required: 'order_id'
      }
    })
  );
  assert.equal(badRequired.ok, false);
  if (!badRequired.ok) {
    assert.equal(
      badRequired.errorKey,
      'playground.tools.error.schemaMustBeStringArray'
    );
    assert.equal(badRequired.errorParams?.field, 'parameters.required');
  }

  const badProperties = parseCustomToolJson(
    JSON.stringify({
      name: 'lookup_order',
      parameters: {
        type: 'object',
        properties: [{ name: 'order_id', type: 'string' }],
        required: ['order_id']
      }
    })
  );
  assert.equal(badProperties.ok, false);
  if (!badProperties.ok) {
    assert.equal(
      badProperties.errorKey,
      'playground.tools.error.schemaMustBeObject'
    );
    assert.equal(badProperties.errorParams?.field, 'parameters.properties');
  }

  const badNestedType = parseCustomToolJson(
    JSON.stringify({
      name: 'lookup_order',
      parameters: {
        type: 'object',
        properties: { order_id: { type: 'not_a_type' } }
      }
    })
  );
  assert.equal(badNestedType.ok, false);
  if (!badNestedType.ok) {
    assert.equal(
      badNestedType.errorKey,
      'playground.tools.error.schemaInvalidType'
    );
    assert.equal(
      badNestedType.errorParams?.field,
      'parameters.properties.order_id.type'
    );
  }

  const badRootType = parseCustomToolJson(
    JSON.stringify({
      name: 'lookup_order',
      parameters: { type: 'string' }
    })
  );
  assert.equal(badRootType.ok, false);
  if (!badRootType.ok) {
    assert.equal(
      badRootType.errorKey,
      'playground.tools.error.schemaMustBeObjectType'
    );
    assert.equal(badRootType.errorParams?.field, 'parameters.type');
  }

  // #7365 supplementary: preserve strict: boolean and reject non-boolean strict
  const withStrict = parseCustomToolJson(
    JSON.stringify({
      name: 'lookup_order',
      description: 'Lookup order',
      strict: true,
      parameters: {
        type: 'object',
        properties: {
          order_id: { type: 'string' },
          note: { type: ['string', 'null'] }
        },
        required: ['order_id', 'note'],
        additionalProperties: false
      }
    })
  );
  assert.equal(withStrict.ok, true);
  if (withStrict.ok) {
    assert.equal(withStrict.definition.function.strict, true);
  }

  const withStrictFalse = parseCustomToolJson(
    JSON.stringify({
      name: 'lookup_order',
      strict: false,
      parameters: { type: 'object', properties: {}, required: [] }
    })
  );
  assert.equal(withStrictFalse.ok, true);
  if (withStrictFalse.ok) {
    assert.equal(withStrictFalse.definition.function.strict, false);
  }

  const withStrictNull = parseCustomToolJson(
    JSON.stringify({
      name: 'lookup_order',
      strict: null,
      parameters: {
        type: 'object',
        properties: { any_payload: true },
        required: []
      }
    })
  );
  assert.equal(withStrictNull.ok, true);
  if (withStrictNull.ok) {
    assert.equal('strict' in withStrictNull.definition.function, false);
  }

  const overflowDefault = parseCustomToolJson(
    '{"name":"lookup_order","parameters":{"type":"object","properties":{"n":{"type":"number","default":1e400}}}}'
  );
  assert.equal(overflowDefault.ok, false);
  if (!overflowDefault.ok) {
    assert.equal(
      overflowDefault.errorKey,
      'playground.tools.error.schemaMustBeNumber'
    );
  }

  const badStrict = parseCustomToolJson(
    JSON.stringify({
      name: 'lookup_order',
      strict: 'yes',
      parameters: { type: 'object', properties: {} }
    })
  );
  assert.equal(badStrict.ok, false);
  if (!badStrict.ok) {
    assert.equal(badStrict.errorKey, 'playground.tools.error.invalidStrict');
  }
});

test('isBuiltinToolSchemaCompatible and getActiveBuiltinToolNames separate built-in examples from same-name custom tools (#7357)', () => {
  const builtinCalcDef = {
    type: 'function' as const,
    function: EXAMPLE_TOOL_TEMPLATES[0].schema
  };
  assert.equal(
    isBuiltinToolSchemaCompatible('calculator', builtinCalcDef),
    true
  );
  assert.equal(isBuiltinToolSchemaCompatible(undefined, builtinCalcDef), false);

  // Custom function named "calculator" with custom { a, b } parameters is incompatible
  const customCalcDef = {
    type: 'function' as const,
    function: {
      name: 'calculator',
      description: 'Add a and b',
      parameters: {
        type: 'object',
        properties: { a: { type: 'integer' }, b: { type: 'integer' } },
        required: ['a', 'b']
      }
    }
  };
  assert.equal(
    isBuiltinToolSchemaCompatible('calculator', customCalcDef),
    false
  );

  // Optional expression/location (missing from required) must not be classified as built-in
  const optionalCalcDef = {
    type: 'function' as const,
    function: {
      name: 'calculator',
      parameters: {
        type: 'object',
        properties: { expression: { type: 'string' } },
        required: []
      }
    }
  };
  assert.equal(
    isBuiltinToolSchemaCompatible('calculator', optionalCalcDef),
    false
  );

  const optionalWeatherDef = {
    type: 'function' as const,
    function: {
      name: 'get_weather',
      parameters: {
        type: 'object',
        properties: { location: { type: 'string' } }
      }
    }
  };
  assert.equal(
    isBuiltinToolSchemaCompatible('get_weather', optionalWeatherDef),
    false
  );

  const tools: PlaygroundToolItem[] = [
    {
      id: 'tool-custom-calc',
      name: 'calculator',
      definition: customCalcDef,
      isBuiltin: false
    },
    {
      id: 'tool-builtin-time',
      name: 'get_current_time',
      definition: {
        type: 'function',
        function: EXAMPLE_TOOL_TEMPLATES[2].schema
      },
      isBuiltin: true
    }
  ];

  const activeBuiltins = getActiveBuiltinToolNames(tools, true);
  assert.equal(activeBuiltins.has('calculator'), false);
  assert.equal(activeBuiltins.has('get_current_time'), true);
  assert.equal(getActiveBuiltinToolNames(tools, false).size, 0);
});

test('buildRequestToolsParams respects toolsEnabled switch and omits tools when disabled or empty', () => {
  assert.equal(EXAMPLE_TOOL_TEMPLATES.length, 3);
  assert.deepEqual(buildRequestToolsParams([], true), {});

  const calcTool: PlaygroundToolItem = {
    id: 'tool-1',
    name: EXAMPLE_TOOL_TEMPLATES[0].name,
    description: EXAMPLE_TOOL_TEMPLATES[0].schema.description,
    definition: {
      type: 'function',
      function: EXAMPLE_TOOL_TEMPLATES[0].schema
    }
  };

  // Switch off preserves tools in UI state but omits tools from request
  assert.deepEqual(buildRequestToolsParams([calcTool], false), {});

  // Switch on includes tools
  const enabledParams = buildRequestToolsParams([calcTool], true);
  assert.equal(enabledParams.tools?.length, 1);
  assert.equal(enabledParams.tools?.[0].function.name, 'calculator');
});

test('mergeToolCallDelta and finalizeToolCalls reassemble streamed parallel tool calls', () => {
  let acc = mergeToolCallDelta(
    [],
    [
      {
        index: 0,
        id: 'call_1',
        type: 'function',
        function: { name: 'calculator', arguments: '{"expre' }
      },
      {
        index: 1,
        id: 'call_2',
        type: 'function',
        function: { name: 'get_weather', arguments: '{"loc' }
      }
    ]
  );

  acc = mergeToolCallDelta(acc, [
    { index: 0, function: { arguments: 'ssion": "2+2"}' } },
    { index: 1, function: { arguments: 'ation": "Tokyo"}' } }
  ]);

  const finalized = finalizeToolCalls(acc, 42);
  assert.equal(finalized.length, 2);
  assert.deepEqual(finalized[0], {
    id: 'call_1',
    type: 'function',
    function: { name: 'calculator', arguments: '{"expression": "2+2"}' }
  });
  assert.deepEqual(finalized[1], {
    id: 'call_2',
    type: 'function',
    function: { name: 'get_weather', arguments: '{"location": "Tokyo"}' }
  });

  // Fallback id when serving engine omits tool call id
  const missingId = finalizeToolCalls(
    mergeToolCallDelta(
      [],
      [{ index: 0, function: { name: 'get_current_time', arguments: '' } }]
    ),
    99
  );
  assert.equal(missingId[0].id, 'call_99_0');
  assert.equal(missingId[0].function.arguments, '{}');
});

test('getPendingToolCalls detects unanswered custom calls and ignores answered ones', () => {
  const mixedMessages: MessageItem[] = [
    { uid: 1, role: 'user', content: 'Calc and stock' },
    {
      uid: 2,
      role: 'assistant',
      content: '',
      tool_calls: [
        {
          id: 'call_calc',
          type: 'function',
          function: { name: 'calculator', arguments: '{"expression":"1+1"}' }
        },
        {
          id: 'call_stock',
          type: 'function',
          function: { name: 'get_stock', arguments: '{"symbol":"NVDA"}' }
        }
      ]
    },
    {
      uid: 3,
      role: 'tool',
      tool_call_id: 'call_calc',
      name: 'calculator',
      content: '{"result":2}'
    }
  ];

  const pending = getPendingToolCalls(mixedMessages);
  assert.equal(pending?.assistantUid, 2);
  assert.deepEqual(
    pending?.toolCalls.map((c) => c.id),
    ['call_stock']
  );

  const completedMessages: MessageItem[] = [
    ...mixedMessages,
    {
      uid: 4,
      role: 'tool',
      tool_call_id: 'call_stock',
      name: 'get_stock',
      content: '{"price":120}'
    }
  ];
  assert.equal(getPendingToolCalls(completedMessages), null);
});

test('removeMessageWithToolIntegrity prevents orphaned role:tool messages', () => {
  const messages: MessageItem[] = [
    { uid: 1, role: 'user', content: 'Weather in Tokyo?' },
    {
      uid: 2,
      role: 'assistant',
      content: '',
      tool_calls: [
        {
          id: 'call_1',
          type: 'function',
          function: { name: 'get_weather', arguments: '{"location":"Tokyo"}' }
        }
      ]
    },
    {
      uid: 3,
      role: 'tool',
      tool_call_id: 'call_1',
      name: 'get_weather',
      content: '{"temperature":20}'
    },
    { uid: 4, role: 'assistant', content: 'It is 20°C in Tokyo.' }
  ];

  // Deleting assistant tool_calls message removes its paired tool message too
  const afterDeleteAssistant = removeMessageWithToolIntegrity(messages, 1);
  assert.deepEqual(
    afterDeleteAssistant.map((m) => m.uid),
    [1, 4]
  );

  // Deleting the sole tool message removes the empty parent assistant too
  const afterDeleteTool = removeMessageWithToolIntegrity(messages, 2);
  assert.deepEqual(
    afterDeleteTool.map((m) => m.uid),
    [1, 4]
  );
});
