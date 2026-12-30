// JSON Schema property shapes the tool forms care about.
export type SchemaProp = {
  type?: string | string[];
  description?: string;
  enum?: unknown[];
  default?: unknown;
};

export type ScalarKind = 'enum' | 'string' | 'number' | 'boolean';

// A tool's schema is JSON Schema, but the forms only need the common scalar
// cases to be friendly; anything structured (arrays, objects, oneOf) falls
// back to a JSON textarea so no tool is untestable. Null marks that fallback.
// One implementation shared by the playground workbench and the gateway test
// panel so the two cannot drift apart.
export const scalarType = (prop: SchemaProp): ScalarKind | null => {
  const types = Array.isArray(prop.type) ? prop.type : [prop.type];
  if (types.includes('string') && prop.enum) {
    return 'enum';
  }
  if (types.includes('string')) {
    return 'string';
  }
  if (types.includes('number') || types.includes('integer')) {
    return 'number';
  }
  if (types.includes('boolean')) {
    return 'boolean';
  }
  return null;
};

// A property's default as a form field value: a structured (object/array)
// default goes into a JSON textarea as text. Handed over as-is it would
// render `[object Object]` and fail to parse on run.
export const defaultAsFieldValue = (prop: SchemaProp): unknown => {
  if (prop.default === undefined) {
    return undefined;
  }
  if (scalarType(prop) === null && typeof prop.default !== 'string') {
    return JSON.stringify(prop.default, null, 2);
  }
  return prop.default;
};
