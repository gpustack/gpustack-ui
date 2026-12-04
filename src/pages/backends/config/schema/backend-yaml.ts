const nullableString = { type: ['string', 'null'] };
const stringList = { type: ['array', 'null'], items: { type: 'string' } };
const commonParameters = {
  type: ['array', 'null'],
  items: {
    anyOf: [
      { type: 'string' },
      {
        type: 'object',
        properties: {
          flag: { type: 'string', pattern: '^--?[\\w-]+$' },
          options: stringList,
          value_type: { enum: ['string', 'int', 'float', 'bool', null] },
          min: { type: ['number', 'null'] },
          max: { type: ['number', 'null'] },
          description: nullableString
        },
        required: ['flag'],
        additionalProperties: false
      }
    ]
  }
};

const versionFields = {
  entrypoint: nullableString,
  health_check_path: nullableString,
  default_backend_param: stringList,
  common_parameters: commonParameters,
  capabilities: stringList,
  kv_conductor: {
    type: ['object', 'null'],
    properties: { platform: { enum: ['linux/arm64', 'linux/amd64'] } },
    required: ['platform'],
    additionalProperties: false
  },
  bundles: { type: ['object', 'null'] },
  ports: {
    type: ['array', 'null'],
    items: {
      anyOf: [
        { type: 'string', minLength: 1 },
        {
          type: 'object',
          properties: {
            name: { type: 'string', minLength: 1 },
            count: {
              anyOf: [
                { type: 'integer', minimum: 1 },
                { type: 'string', pattern: '^\\{\\{[^{}]+\\}\\}$' }
              ]
            },
            inject_to: { type: 'string' },
            scope: { type: 'string' }
          },
          required: ['name']
        }
      ]
    }
  },
  pd_router: {
    type: ['object', 'null'],
    properties: {
      compatible_with: nullableString,
      upstream_version: nullableString
    },
    required: ['compatible_with'],
    additionalProperties: false,
    if: { type: 'object', properties: { compatible_with: { type: 'string' } } },
    then: {
      required: ['upstream_version'],
      properties: { upstream_version: { type: 'string', minLength: 1 } }
    }
  }
};

type Versions = {
  patternProperties: Record<string, { properties: Record<string, unknown> }>;
};

function versionSchema(versions: Versions, builtIn = false) {
  return {
    ...versions,
    patternProperties: Object.fromEntries(
      Object.entries(versions.patternProperties).map(([pattern, version]) => [
        pattern,
        {
          ...version,
          required: builtIn ? [] : ['image_name'],
          properties: {
            ...version.properties,
            ...versionFields,
            ...(builtIn
              ? {
                  image_name: nullableString,
                  env: { type: ['object', 'null'] }
                }
              : {})
          }
        }
      ])
    )
  };
}

export function backendYamlSchema<
  T extends {
    properties: {
      version_configs: Versions;
      built_in_version_configs?: Versions;
    };
  }
>(schema: T) {
  const { version_configs, built_in_version_configs } = schema.properties;
  return {
    ...schema,
    properties: {
      ...schema.properties,
      default_entrypoint: nullableString,
      common_parameters: commonParameters,
      version_configs: versionSchema(version_configs),
      ...(built_in_version_configs
        ? {
            built_in_version_configs: versionSchema(
              built_in_version_configs,
              true
            )
          }
        : {})
    }
  };
}
