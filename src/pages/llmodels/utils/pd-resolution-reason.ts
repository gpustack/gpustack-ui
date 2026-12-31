import { backendDisplayName } from '@/pages/backends/config/backend-kind';
import type {
  PDDeploymentResolution,
  PDResolutionReason
} from '../apis/pd-deployments';

type FormatMessage = (
  descriptor: { id: string },
  values?: Record<string, string | number>
) => string;

const previewPrefix = 'models.form.pd.preview.';

export const isEngineValidationWarning = ({ code }: PDResolutionReason) =>
  code === 'engine_validation_warning';

export function getPDResolutionCandidate(resolution: PDDeploymentResolution) {
  const { plan, candidates, status } = resolution;
  if (!candidates?.length) return undefined;
  return plan
    ? candidates.find(({ router }) => router === plan.router)
    : (candidates.find((candidate) => candidate.status === status) ??
        candidates[0]);
}

export function getPDResolutionReasons(resolution?: PDDeploymentResolution) {
  if (!resolution) return [];
  if (resolution.reasons?.length) return resolution.reasons;
  return getPDResolutionCandidate(resolution)?.reasons ?? [];
}

const inlineAdvisoryCodes = new Set([
  'image_input_unconfirmed',
  'image_input_unsupported',
  'version_mismatch',
  'version_unconfirmed',
  'version_unverified_range',
  'sglang_events_engine_unverified',
  'motor_events_engine_unverified',
  'motor_artifact_unverified'
]);

const advisoryMessageKeys: Record<string, string> = {
  image_input_unsupported: 'epdImageUnsupported',
  version_unconfirmed: 'versionUnconfirmed',
  version_unverified_range: 'versionUnverifiedRange',
  sglang_events_engine_unverified: 'sglangEventsEngineUnverified'
};

const lowNoiseMetadataCodes = new Set([
  'image_identity_unconfirmed',
  'router_bundle_unconfirmed',
  'connector_dependency_unconfirmed',
  'sglang_gateway_cli_unconfirmed'
]);

const featureMessageKeys: Record<string, string> = {
  kv_event_routing: 'kvEvents',
  hybrid_fallback: 'hybridFallback'
};

export function getPDFeatureMessageKey(feature: string): string | undefined {
  return Object.hasOwn(featureMessageKeys, feature)
    ? featureMessageKeys[feature]
    : undefined;
}

export function formatPDFeatureLabel(
  feature: string,
  formatMessage: FormatMessage
): string {
  const key = getPDFeatureMessageKey(feature);
  return key ? formatMessage({ id: `${previewPrefix}${key}` }) : feature;
}

const settingMessageKeys: Record<string, string> = {
  backend: 'setting.backend',
  backend_version: 'setting.backend_version',
  image_name: 'setting.image_name',
  run_command: 'setting.run_command',
  entrypoint: 'setting.run_command',
  backend_parameters: 'setting.backend_parameters',
  env: 'setting.env',
  features: 'setting.features',
  ...featureMessageKeys
};

const suppressSettingCodes = new Set([
  'feature_unavailable',
  'version_mismatch',
  'version_unverified_range',
  'version_not_found',
  'required_image_manifest_mismatch',
  'motor_artifact_unverified',
  'motor_command_managed',
  'managed_router_command_override',
  'router_catalog_image_unavailable',
  'router_image_required',
  'router_command_required',
  'router_image_platform_mismatch',
  'vllm_events_managed_command_required',
  'conductor_catalog_image_unavailable',
  'conductor_feature_required',
  'conductor_version_unsupported',
  'conductor_backend_unsupported',
  'conductor_image_invalid',
  'conductor_image_unavailable',
  'conductor_command_invalid',
  'conductor_env_invalid'
]);

export const isLowNoisePDMetadata = ({ code }: PDResolutionReason) =>
  lowNoiseMetadataCodes.has(code);

export const getPDAdvisoryMessageKey = (code: string) =>
  advisoryMessageKeys[code];

export const isInlinePDAdvisory = (reason: PDResolutionReason) =>
  isEngineValidationWarning(reason) || inlineAdvisoryCodes.has(reason.code);

const fullSettingMessageKeys: Record<string, string> = {
  volume_mounts: 'models.form.volumeMounts'
};

export function formatPDReasonSetting(
  setting: string | null | undefined,
  formatMessage: FormatMessage
): string {
  if (!setting) return '';
  const fullKey = fullSettingMessageKeys[setting];
  if (fullKey) {
    return formatMessage({ id: fullKey });
  }
  const key = settingMessageKeys[setting];
  return key ? formatMessage({ id: `${previewPrefix}${key}` }) : setting;
}

function localizeKnownRoleValidationMessage(
  detail: string,
  msg: (key: string, values?: Record<string, string | number>) => string
): string | null {
  if (detail === 'Encoder requires E/P/D topology.') {
    return msg('reason.epdRequiresTopology');
  }
  if (detail === 'E/P/D needs exactly one Encoder role.') {
    return msg('reason.epdRequiresEncoder');
  }
  if (detail === 'E/P/D requires a Router role.') {
    return msg('reason.epdRequiresRouter');
  }
  if (
    detail ===
    'Encoder does not accept extended KV cache or speculative decoding.'
  ) {
    return msg('reason.encoderUnsupportedFeatures');
  }
  if (
    detail.startsWith('A disaggregated deployment cannot serve LoRA adapters.')
  ) {
    return msg('reason.disaggregationLoraUnsupported');
  }
  if (detail === 'Scheduled scaling is not supported for a model with roles.') {
    return msg('reason.disaggregationScheduledScalingUnsupported');
  }
  if (
    detail === 'Select a concrete SGLang Router program to pin its version.'
  ) {
    return msg('reason.sglangRouterFamilyPinUnsupported');
  }
  if (detail === 'The router role runs exactly one replica.') {
    return msg('reason.routerSingleReplica');
  }
  if (detail === 'KV Conductor runs exactly one replica.') {
    return msg('reason.conductorSingleReplica');
  }
  if (
    detail ===
    'KV Conductor is CPU-only and cannot use GPU or model engine settings.'
  ) {
    return msg('reason.conductorCpuOnly');
  }
  if (
    detail.includes('the extended KV cache under pd mode') &&
    detail.includes("'custom'")
  ) {
    return msg('reason.customCacheUnsupported');
  }
  const epdNoRecipeMatch = detail.match(
    /^Transport '([^']+)' has no E\/P\/D recipe\.$/
  );
  if (epdNoRecipeMatch) {
    return msg('reason.epdNoRecipe', { mode: epdNoRecipeMatch[1] });
  }
  const igwMatch = detail.match(
    /^vLLM Router with --enable-igw uses a global routing policy\. Replace (.+) with --policy\.$/
  );
  if (igwMatch) {
    return msg('reason.igwGlobalPolicy', { flags: igwMatch[1] });
  }
  const cannotDisaggMatch = detail.match(
    /^Backend (.+) cannot be disaggregated\./
  );
  if (cannotDisaggMatch) {
    return msg('reason.backendCannotDisaggregate', {
      backends: cannotDisaggMatch[1]
    });
  }
  const roleBackendMatch = detail.match(
    /^Role '([^']+)' runs backend '([^']+)', which pd mode '([^']+)' cannot configure/
  );
  if (roleBackendMatch) {
    return msg('reason.roleBackendModeMismatch', {
      role: roleBackendMatch[1],
      backend: roleBackendMatch[2],
      mode: roleBackendMatch[3]
    });
  }
  return null;
}

export function formatPDResolutionReason(
  reason: PDResolutionReason,
  formatMessage: FormatMessage
): PDResolutionReason {
  const params = reason.params ?? {};
  const msg = (key: string, values?: Record<string, string | number>) =>
    formatMessage({ id: `${previewPrefix}${key}` }, values);
  const localized = (
    message: string,
    overrides?: Partial<Pick<PDResolutionReason, 'role' | 'setting'>>
  ): PDResolutionReason => ({
    ...reason,
    message,
    ...(suppressSettingCodes.has(reason.code) ? { setting: '' } : {}),
    ...overrides
  });

  switch (reason.code) {
    case 'version_mismatch':
      return localized(
        params.version && params.constraint
          ? msg('reason.versionMismatch', {
              version: params.version,
              constraint: params.constraint
            })
          : msg('reason.versionMismatchGeneric')
      );
    case 'version_unverified_range':
      return localized(
        params.version && params.constraint
          ? msg('reason.versionUnverifiedRangeDetail', {
              version: params.version,
              constraint: params.constraint
            })
          : msg('versionUnverifiedRange')
      );
    case 'version_unconfirmed':
      return localized(msg('versionUnconfirmed'));
    case 'required_image_manifest_mismatch':
      return localized(
        params.manifest
          ? msg('reason.requiredImageManifestMismatch', {
              manifest: params.manifest
            })
          : msg('reason.requiredImageManifestMismatchGeneric')
      );
    case 'image_input_unsupported':
      return localized(msg('epdImageUnsupported'));
    case 'image_input_unconfirmed':
      return localized(msg('reason.imageInputUnconfirmed'));
    case 'feature_unavailable': {
      const legacyList =
        reason.setting === 'features'
          ? reason.message
              .match(
                /^Features are unavailable in this recipe: \[(.*)\]\.$/
              )?.[1]
              ?.replace(/['"]/g, '')
          : undefined;
      const features = (params.features ?? legacyList ?? '')
        .split(',')
        .map((feature) => feature.trim())
        .filter(Boolean);
      if (features.length === 1 && features[0] === 'kv_event_routing') {
        return localized(msg('kvEventsRecipeUnavailable'), {
          role: null,
          setting: ''
        });
      }
      if (features.length === 1 && features[0] === 'hybrid_fallback') {
        return localized(msg('hybridFallbackRecipeUnavailable'), {
          role: null,
          setting: ''
        });
      }
      return localized(
        features.length
          ? msg('reason.featureUnavailable', {
              features: features
                .map((feature) => formatPDFeatureLabel(feature, formatMessage))
                .join(', ')
            })
          : msg('reason.featureUnavailableGeneric')
      );
    }
    case 'backend_mismatch':
      return localized(msg('reason.backendMismatch'));
    case 'image_unresolved':
      return localized(msg('reason.imageUnresolved'));
    case 'image_identity_unconfirmed':
      return localized(msg('reason.imageIdentityUnconfirmed'));
    case 'sglang_gateway_cli_unconfirmed':
      return localized(msg('reason.sglangGatewayCliUnconfirmed'));
    case 'router_bundle_unconfirmed':
      return localized(msg('reason.routerBundleUnconfirmed'));
    case 'connector_dependency_missing':
      return localized(
        params.transport
          ? msg('reason.connectorDependencyMissing', {
              transport: params.transport
            })
          : msg('reason.connectorDependencyMissingGeneric')
      );
    case 'connector_dependency_unconfirmed':
      return localized(
        params.transport
          ? msg('reason.connectorDependencyUnconfirmed', {
              transport: params.transport
            })
          : msg('reason.connectorDependencyUnconfirmedGeneric')
      );
    case 'feature_capability_unavailable':
      if (params.variant === 'router_discovery' && params.version) {
        return localized(
          msg('reason.routerKvEventsDiscoveryUnsupported', {
            version: params.version
          }),
          { setting: '' }
        );
      }
      if (params.variant === 'vllm_prefill_version') {
        return localized(
          params.router
            ? msg('reason.vllmKvEventsPrefillVersionRequired', {
                router: params.router
              })
            : msg('kvEventsPrefillRequired'),
          { setting: '' }
        );
      }
      if (reason.role === 'prefill' && reason.setting === 'kv_event_routing') {
        return localized(msg('kvEventsPrefillRequired'), { setting: '' });
      }
      return localized(
        params.feature && params.capabilities
          ? msg('reason.featureCapabilityUnavailable', {
              feature: formatPDReasonSetting(params.feature, formatMessage),
              capabilities: params.capabilities
            })
          : msg('reason.featureCapabilityUnavailableGeneric'),
        { setting: '' }
      );
    case 'pd_required':
      return localized(msg('reason.pdRequired'));
    case 'recipe_unavailable':
      return localized(msg('reason.recipeUnavailable'));
    case 'vendor_mismatch':
      return localized(msg('reason.vendorMismatch'));
    case 'multiple_vendors':
      return localized(msg('reason.multipleVendors'));
    case 'worker_unconfirmed':
      return localized(
        reason.role === 'kv-conductor' || reason.role === 'kv_conductor'
          ? msg('reason.conductorWorkerUnconfirmed')
          : msg('reason.workerUnconfirmed')
      );
    case 'motor_events_engine_unverified':
      if (params.variant === 'requirement' && params.requirement) {
        return localized(
          msg('reason.motorEventsEngineRequirement', {
            requirement: params.requirement
          })
        );
      }
      if (params.variant === 'platform') {
        return localized(msg('reason.motorEventsEnginePlatform'));
      }
      if (
        params.variant === 'version' &&
        params.requirement &&
        params.version
      ) {
        return localized(
          msg('reason.motorEventsEngineVersion', {
            requirement: params.requirement,
            version: params.version
          })
        );
      }
      if (params.variant === 'version_unconfirmed' && params.requirement) {
        return localized(
          msg('reason.motorEventsEngineVersionUnconfirmed', {
            requirement: params.requirement
          })
        );
      }
      return localized(msg('reason.motorEventsEngineUnverified'));
    case 'conductor_feature_required':
      return localized(
        params.variant === 'custom_transport'
          ? msg('reason.conductorFeatureCustomTransport')
          : msg('reason.conductorFeatureRequired')
      );
    case 'motor_events_engine_settings_unsupported':
      return localized(msg('reason.motorEventsEngineSettingsUnsupported'));
    case 'router_image_platform_mismatch':
      return localized(
        params.variant === 'bundle_platform'
          ? msg('reason.routerBundlePlatformMismatch')
          : msg('reason.routerImagePlatformMismatch')
      );
    case 'multiple_artifacts':
      return localized(msg('reason.multipleArtifacts'));
    case 'version_not_found':
      if (params.variant === 'bundled_router' && params.version) {
        return localized(
          msg('reason.bundledRouterVersionNotFound', {
            version: params.version
          })
        );
      }
      return localized(
        params.version
          ? msg('reason.versionNotFound', { version: params.version })
          : msg('reason.versionNotFoundGeneric')
      );
    case 'port_conflict':
      return localized(
        params.port
          ? msg('reason.portConflict', { port: params.port })
          : msg('reason.portConflictGeneric')
      );
    case 'unsupported_port_scope':
      return localized(
        params.port
          ? msg('reason.unsupportedPortScope', { port: params.port })
          : msg('reason.unsupportedPortScopeGeneric')
      );
    case 'invalid_connector_override':
      return localized(
        params.key && params.value
          ? msg('reason.invalidConnectorOverrideKey', {
              key: params.key,
              value: params.value
            })
          : msg('reason.invalidConnectorOverride')
      );
    case 'image_and_version':
      return localized(msg('reason.imageAndVersion'));
    case 'vllm_events_managed_command_required':
      return localized(msg('reason.vllmEventsManagedCommandRequired'));
    case 'vllm_events_engine_settings_unsupported':
      if (reason.setting === 'env') {
        return localized(msg('reason.vllmEventsEnvUnsupported'), {
          setting: ''
        });
      }
      if (reason.setting === '--kv-events-config') {
        return localized(msg('reason.vllmEventsConfigUnsupported'));
      }
      return localized(msg('reason.vllmEventsParamsUnsupported'), {
        setting: ''
      });
    case 'sglang_events_tokenizer_mismatch':
      return localized(msg('reason.sglangEventsTokenizerMismatch'));
    case 'sglang_events_engine_unverified':
      return localized(msg('sglangEventsEngineUnverified'));
    case 'router_entrypoint_unverified':
      return localized(msg('reason.routerEntrypointUnverified'));
    case 'router_command_conflict':
      return localized(
        params.flag
          ? msg('reason.routerCommandConflict', { flag: params.flag })
          : msg('reason.routerCommandConflictGeneric'),
        { setting: '' }
      );
    case 'unknown_port':
      return localized(
        params.port
          ? msg('reason.unknownPort', { port: params.port })
          : msg('reason.unknownPortGeneric'),
        { setting: '' }
      );
    case 'router_incompatible':
      return localized(
        params.router
          ? msg('reason.routerIncompatible', { router: params.router })
          : msg('reason.routerIncompatibleGeneric')
      );
    case 'router_catalog_image_unavailable': {
      let variant = params.variant;
      let router = params.router;
      if (!variant || !router) {
        const standaloneMatch = reason.message.match(
          /^No published standalone image for (.+?)\.?$/
        );
        const compatibleMatch = reason.message.match(
          /^No compatible published image for (.+?)\.?$/
        );
        const multipleMatch = reason.message.match(
          /^Multiple compatible published images for (.+?)\./
        );
        if (standaloneMatch) {
          variant = variant || 'no_standalone';
          router = router || standaloneMatch[1];
        } else if (compatibleMatch) {
          variant = variant || 'no_compatible';
          router = router || compatibleMatch[1];
        } else if (multipleMatch) {
          variant = variant || 'multiple';
          router = router || multipleMatch[1];
        }
      }
      const displayRouter = router
        ? backendDisplayName(router, 'router')
        : undefined;
      if (variant === 'no_standalone') {
        return localized(
          displayRouter
            ? msg('reason.routerCatalogStandaloneImageUnavailable', {
                router: displayRouter
              })
            : msg('reason.routerCatalogStandaloneImageUnavailableGeneric')
        );
      }
      if (variant === 'multiple') {
        return localized(
          displayRouter
            ? msg('reason.routerCatalogImageMultiple', {
                router: displayRouter
              })
            : msg('reason.routerCatalogImageMultipleGeneric')
        );
      }
      return localized(
        displayRouter
          ? msg('reason.routerCatalogImageUnavailable', {
              router: displayRouter
            })
          : msg('reason.routerCatalogImageUnavailableGeneric')
      );
    }
    case 'router_command_invalid': {
      if (params.variant === 'motor_executable') {
        return localized(msg('reason.motorRouterCommandExecutable'), {
          setting: ''
        });
      }
      const detail = params.detail || reason.message;
      return localized(
        detail
          ? msg('reason.routerCommandParseError', { detail })
          : msg('reason.motorRouterCommandExecutable'),
        { setting: '' }
      );
    }
    case 'motor_command_managed':
      return localized(msg('reason.motorCommandManaged'));
    case 'managed_router_command_override':
      return localized(msg('reason.managedRouterCommandOverride'));
    case 'router_image_required':
      return localized(msg('reason.routerImageRequired'));
    case 'motor_artifact_unverified':
      return localized(msg('reason.motorArtifactUnverified'));
    case 'router_command_required':
      return localized(msg('reason.routerCommandRequired'));
    case 'sglang_router_bundle_unverified':
      return localized(msg('reason.sglangRouterBundleUnverified'));
    case 'router_kv_events_unverified':
      return localized(msg('reason.routerKvEventsUnverified'));
    case 'epd_native_router_required':
      return localized(msg('reason.epdNativeRouterRequired'));
    case 'sglang_gateway_missing':
      return localized(msg('reason.sglangGatewayMissing'));
    case 'conductor_catalog_image_unavailable': {
      const variant =
        params.variant ||
        (reason.message.startsWith('No published image for')
          ? 'no_published'
          : reason.message.startsWith('Multiple compatible published images')
            ? 'multiple'
            : 'no_compatible');
      if (variant === 'no_published') {
        return localized(msg('reason.conductorCatalogImageNotPublished'));
      }
      if (variant === 'multiple') {
        return localized(msg('reason.conductorCatalogImageMultiple'));
      }
      return localized(msg('reason.conductorCatalogImageUnavailable'));
    }
    case 'conductor_version_unsupported':
      return localized(msg('reason.conductorVersionUnsupported'));
    case 'conductor_backend_unsupported':
      return localized(msg('reason.conductorBackendUnsupported'));
    case 'conductor_image_invalid':
      return localized(
        params.variant === 'blank' || reason.message.includes('cannot be blank')
          ? msg('reason.conductorImageBlank')
          : msg('reason.conductorImageInvalid')
      );
    case 'conductor_image_unavailable':
      return localized(
        params.variant === 'router_image_required' ||
          reason.message.includes('Router image is required')
          ? msg('reason.conductorImageRouterRequired')
          : msg('reason.conductorImageUnavailable')
      );
    case 'conductor_command_invalid': {
      if (
        params.variant === 'executable_required' ||
        reason.message === 'KV Conductor requires an executable command.'
      ) {
        return localized(msg('reason.conductorCommandExecutableRequired'));
      }
      const detail = params.detail || reason.message;
      return localized(
        detail
          ? msg('reason.conductorCommandParseError', { detail })
          : msg('reason.conductorCommandExecutableRequired')
      );
    }
    case 'conductor_env_invalid':
      return localized(msg('reason.conductorEnvInvalid'));
    case 'invalid_gpu_selector': {
      const detail = params.detail || reason.message;
      return localized(
        detail
          ? msg('reason.invalidGpuSelector', { detail })
          : msg('reason.invalidGpuSelectorGeneric')
      );
    }
    case 'invalid_roles':
    case 'invalid_configuration': {
      const detail = params.detail || reason.message;
      const mapped = detail
        ? localizeKnownRoleValidationMessage(detail, msg)
        : null;
      return mapped ? localized(mapped) : reason;
    }
    case 'conductor_binding_managed':
      return localized(
        params.flag && params.expected
          ? msg('reason.conductorBindingManagedFlag', {
              flag: params.flag,
              expected: params.expected
            })
          : msg('reason.conductorBindingManagedPort'),
        { setting: '' }
      );
    case 'conductor_argument_unsupported':
      return localized(
        params.flag
          ? msg('reason.conductorArgumentUnsupported', { flag: params.flag })
          : msg('reason.conductorArgumentUnsupportedGeneric'),
        { setting: '' }
      );
    case 'conductor_argument_invalid':
      if (params.variant === 'option_prefix') {
        return localized(msg('reason.conductorArgumentOptionPrefix'), {
          setting: ''
        });
      }
      if (params.variant === 'literal') {
        return localized(msg('reason.conductorArgumentLiteral'), {
          setting: ''
        });
      }
      if (params.variant === 'placeholders') {
        return localized(msg('reason.conductorArgumentPlaceholders'), {
          setting: ''
        });
      }
      if (params.variant === 'positive_int' && params.flag) {
        return localized(
          msg('reason.conductorArgumentPositiveInt', { flag: params.flag }),
          { setting: '' }
        );
      }
      return reason;
    default:
      return reason;
  }
}
