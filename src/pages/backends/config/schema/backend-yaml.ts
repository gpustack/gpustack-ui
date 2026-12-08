const nullableString = { type: ['string', 'null'] };
const stringList = { type: ['array', 'null'], items: { type: 'string' } };

const versionFields = {
  entrypoint: nullableString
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
      common_parameters: stringList,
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

export function communityYamlSchema<
  TCustom extends { properties: Record<string, any> },
  TBuiltin extends { properties: { version_configs: Versions } }
>(customSchema: TCustom, builtinSchema: TBuiltin) {
  return {
    ...customSchema,
    required: ['version_configs'],
    properties: {
      ...customSchema.properties,
      version_configs: builtinSchema.properties.version_configs
    }
  };
}
