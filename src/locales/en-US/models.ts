export default {
  'models.filter.workersLoadFailed': 'Could not load workers.',
  'models.table.loadFailed': 'Could not load deployments.',
  'models.table.resourcesLoadFailed': 'Could not load clusters or workers.',
  'models.table.resourcesForbidden':
    'You do not have permission to view clusters or workers.',
  'models.table.delete.pending': 'Deleting',
  'models.form.pd.preview.startup': 'Startup configuration',
  'models.form.pd.preview.recipeConnector': 'Recipe connector',
  'models.form.pd.preview.routerCommandSource': 'Router command source',
  'models.form.pd.preview.recipeMembership': 'Recipe membership policy',
  'models.form.pd.preview.source.role': 'Role override',
  'models.form.pd.preview.source.backend_version': 'Backend version',
  'models.form.pd.preview.source.backend_default': 'Backend default',
  'models.form.pd.preview.source.recipe': 'PD recipe',
  'models.form.pd.preview.source.image_entrypoint': 'Image entrypoint',
  'models.form.pd.preview.membership.dynamic': 'Dynamic updates',
  'models.form.pd.preview.membership.restart': 'Restart on membership change',
  'models.form.pd.preview.membership.manual': 'Manual updates',
  'models.form.pd.preview.savedRevisionChanged':
    'A newer deployment revision was saved. Reopen the editor to review it before saving.',
  'models.form.pd.preview.conductorIncluded': 'Included',
  'models.form.pd.preview.conductorAbsent': 'Not included',
  'models.form.pd.preview.detailsTitle': 'PD plan details',
  'models.form.pd.preview.runtime': 'Runtime',
  'models.form.pd.preview.launchCommand': 'Launch command preview',
  'models.form.pd.preview.launchCommandNote':
    'Addresses, ports, model path, and scheduling-dependent parallelism are assigned at launch and omitted here.',
  'models.form.pd.preview.checks': 'Compatibility checks',
  'models.form.pd.preview.checking': 'Checking compatibility…',
  'models.form.pd.preview.kvEventsRecipeUnavailable':
    'The selected recipe does not provide KV Event Routing.',
  'models.form.pd.preview.kvEventsTopologyUnavailable':
    'KV Event Routing is unavailable for the selected transport and separation roles.',
  'models.form.pd.preview.kvEventsPrefillRequired':
    'The Prefill image must publish KV events and expose their address. Select an image with both capabilities on the Prefill tab.',
  'models.form.pd.preview.kvEventsHelp':
    'Preview the changes to the Router and any additional service before enabling KV events.',
  'models.form.pd.preview.kvEventsProposalRouterAndConductor':
    'The current {fromRouter} does not support KV Event Routing in this environment. Confirming will switch the Router to {toRouter} and add a KV Conductor service to track Prefill cache locations.',
  'models.form.pd.preview.kvEventsProposalRouterSwitch':
    'The current {fromRouter} does not support KV Event Routing in this environment. Confirming will switch the Router to {toRouter}.',
  'models.form.pd.preview.kvEventsProposalConductorOnly':
    'Confirming will add a KV Conductor service to track Prefill cache locations for KV Event Routing.',
  'models.form.pd.preview.kvEventsProposalRouterVersion':
    'Confirming will update the Router to a version compatible with KV Event Routing.',
  'models.form.pd.preview.hybridFallbackHelp':
    'When every Prefill or every Decode instance becomes unavailable, MindIE-Motor routes new requests to healthy surviving instances. They run both stages locally without restarting.',
  'models.form.pd.preview.hybridFallbackRecipeUnavailable':
    'The selected recipe does not support Hybrid Fallback.',
  'models.form.pd.preview.hybridFallbackRequiresAnyReady':
    'Hybrid Fallback is unavailable when all replicas must be ready.',
  'models.form.pd.preview.hybridFallbackProposalRouterSwitch':
    'Confirming will switch the Router from {fromRouter} to {toRouter} to enable Hybrid Fallback.',
  'models.form.pd.preview.hybridFallbackProposalRouterAndConductor':
    'Confirming will switch the Router from {fromRouter} to {toRouter} to enable Hybrid Fallback and add a KV Conductor for KV Event Routing.',
  'models.form.pd.preview.hybridFallbackProposalRouterVersion':
    'Confirming will update the Router to a version compatible with Hybrid Fallback.',
  'models.form.pd.bindingRequired': 'A compatible PD plan is required to save.',
  'models.form.pd.recipeDefault': 'Recipe',
  'models.form.pd.backendDefault': 'Backend default',
  'models.form.pd.userValue': 'User override',
  'models.form.pd.preview.title': 'Configuration Evaluation',
  'models.form.pd.preview.satisfied': 'Compatible',
  'models.form.pd.preview.reviewWarning': 'Risks detected, please review',
  'models.form.pd.preview.unresolvable': 'Unable to generate configuration',
  'models.form.pd.preview.mismatch': 'Configuration conflicts',
  'models.form.pd.preview.needs_confirmation': 'Needs verification',
  'models.form.pd.preview.versionUnconfirmed':
    'A custom image is used and may be incompatible. Please review the configuration.',
  'models.form.pd.preview.versionUnverifiedRange':
    'The selected version is outside the verified range and may be incompatible. Please review the configuration.',
  'models.form.pd.preview.sglangEventsEngineUnverified':
    'SGLang KV Event Routing is only verified with official SGLang Runner images. Please review the configuration.',
  'models.form.pd.preview.setting.backend': 'Backend',
  'models.form.pd.preview.setting.backend_version': 'Backend Version',
  'models.form.pd.preview.setting.image_name': 'Image',
  'models.form.pd.preview.setting.run_command': 'Run Command',
  'models.form.pd.preview.setting.backend_parameters': 'Backend Parameters',
  'models.form.pd.preview.setting.env': 'Environment Variables',
  'models.form.pd.preview.setting.features': 'Features',
  'models.form.pd.preview.reason.versionMismatch':
    'Version {version} does not satisfy {constraint}. It may not work properly; please review the configuration.',
  'models.form.pd.preview.reason.versionMismatchGeneric':
    'Selected version does not satisfy the recipe requirements. It may not work properly; please review the configuration.',
  'models.form.pd.preview.reason.versionUnverifiedRangeDetail':
    'Version {version} is outside the verified range ({constraint}) and may be incompatible. Please review the configuration.',
  'models.form.pd.preview.reason.requiredImageManifestMismatch':
    'This recipe requires a verified image manifest ({manifest}).',
  'models.form.pd.preview.reason.requiredImageManifestMismatchGeneric':
    'This recipe requires a verified image manifest.',
  'models.form.pd.preview.reason.imageInputUnconfirmed':
    'Confirm that the model accepts image input for E/P/D.',
  'models.form.pd.preview.reason.featureUnavailable':
    'Features unavailable in this recipe: {features}.',
  'models.form.pd.preview.reason.featureUnavailableGeneric':
    'Selected features are unavailable in this recipe.',
  'models.form.pd.preview.reason.backendMismatch':
    'Selected engine does not support this transport.',
  'models.form.pd.preview.reason.imageUnresolved':
    'No image was resolved for this role.',
  'models.form.pd.preview.reason.imageIdentityUnconfirmed':
    'The image reference has no confirmed manifest digest.',
  'models.form.pd.preview.reason.sglangGatewayCliUnconfirmed':
    'SGLang Model Gateway CLI options could not be verified automatically.',
  'models.form.pd.preview.reason.routerBundleUnconfirmed':
    'Router entrypoint and CLI options could not be verified automatically.',
  'models.form.pd.preview.reason.connectorDependencyMissing':
    'The image is missing the required {transport} package.',
  'models.form.pd.preview.reason.connectorDependencyMissingGeneric':
    'The image is missing the required transport package.',
  'models.form.pd.preview.reason.connectorDependencyUnconfirmed':
    'Confirm that the image provides the {transport} package.',
  'models.form.pd.preview.reason.connectorDependencyUnconfirmedGeneric':
    'Confirm that the image provides the required transport package.',
  'models.form.pd.preview.reason.routerKvEventsDiscoveryUnsupported':
    'Router version {version} does not support KV Event Routing discovery.',
  'models.form.pd.preview.reason.vllmKvEventsPrefillVersionRequired':
    'Router {router} requires a vLLM 0.31.0 or newer Prefill image for KV Event Routing.',
  'models.form.pd.preview.reason.featureCapabilityUnavailable':
    '{feature} requires missing image capabilities: {capabilities}.',
  'models.form.pd.preview.reason.featureCapabilityUnavailableGeneric':
    'The image does not provide the capabilities required for this feature.',
  'models.form.pd.preview.reason.pdRequired':
    'Select a PD transport before evaluating the deployment.',
  'models.form.pd.preview.reason.recipeUnavailable':
    'No published recipe matches the selected separation roles.',
  'models.form.pd.preview.reason.vendorMismatch':
    'The available accelerator vendors do not match the selected transport.',
  'models.form.pd.preview.reason.multipleVendors':
    'Select one accelerator vendor for the group.',
  'models.form.pd.preview.reason.conductorWorkerUnconfirmed':
    'No ready Worker in this placement has a routable IPv4 address and supports the KV Conductor runtime.',
  'models.form.pd.preview.reason.workerUnconfirmed':
    'No ready Worker in this placement supports the PD plan runtime.',
  'models.form.pd.preview.reason.motorEventsEngineRequirement':
    'Motor KV Event Routing requires an official vLLM-Ascend {requirement} Runner image.',
  'models.form.pd.preview.reason.motorEventsEnginePlatform':
    'Motor KV Event Routing requires a compatible vLLM-Ascend Runner image. Please review the configuration.',
  'models.form.pd.preview.reason.motorEventsEngineVersion':
    'Motor KV Event Routing requires vLLM-Ascend {requirement} (current: {version}). Please review the configuration.',
  'models.form.pd.preview.reason.motorEventsEngineVersionUnconfirmed':
    'Unable to confirm that the vLLM-Ascend version satisfies {requirement} for Motor KV Event Routing.',
  'models.form.pd.preview.reason.motorEventsEngineUnverified':
    'Motor KV Event Routing is only verified with official vLLM-Ascend Runner images. Please review the configuration.',
  'models.form.pd.preview.reason.conductorFeatureCustomTransport':
    'KV Conductor in custom transport requires MindIE-Motor as the Router.',
  'models.form.pd.preview.reason.conductorFeatureRequired':
    'KV Conductor requires MindIE-Motor with KV Event Routing enabled.',
  'models.form.pd.preview.reason.motorEventsEngineSettingsUnsupported':
    'Motor KV Event Routing requires prefix caching with the deployment tokenizer.',
  'models.form.pd.preview.reason.routerBundlePlatformMismatch':
    'No compatible Worker was found for the bundled Router image.',
  'models.form.pd.preview.reason.routerImagePlatformMismatch':
    'The selected Router image is incompatible with the target Worker architecture.',
  'models.form.pd.preview.reason.multipleArtifacts':
    'This role matches multiple Runner images; narrow Worker placement.',
  'models.form.pd.preview.reason.bundledRouterVersionNotFound':
    'Bundled Router version {version} is unavailable.',
  'models.form.pd.preview.reason.versionNotFound':
    'Version {version} is unavailable for this role.',
  'models.form.pd.preview.reason.versionNotFoundGeneric':
    'Selected version is unavailable for this role.',
  'models.form.pd.preview.reason.portConflict':
    'Named port {port} conflicts with another declaration.',
  'models.form.pd.preview.reason.portConflictGeneric':
    'A named port conflicts with another declaration.',
  'models.form.pd.preview.reason.unsupportedPortScope':
    'Named port {port} requires instance scope.',
  'models.form.pd.preview.reason.unsupportedPortScopeGeneric':
    'A named port requires instance scope.',
  'models.form.pd.preview.reason.invalidConnectorOverrideKey':
    'Keep {key}={value} for this transport and role.',
  'models.form.pd.preview.reason.invalidConnectorOverride':
    'Set exactly one --kv-transfer-config JSON object for this role.',
  'models.form.pd.preview.reason.imageAndVersion':
    'Cannot set a custom image and pin a backend version at the same time.',
  'models.form.pd.preview.reason.vllmEventsManagedCommandRequired':
    'vLLM KV Event Routing requires the managed Prefill command to expose cache metadata.',
  'models.form.pd.preview.reason.vllmEventsEnvUnsupported':
    'vLLM KV Event Routing requires full SHA-256 event hashes and the default hash seed.',
  'models.form.pd.preview.reason.vllmEventsConfigUnsupported':
    'Keep the KV publisher, live endpoint, replay endpoint, and topic from the recipe.',
  'models.form.pd.preview.reason.vllmEventsParamsUnsupported':
    'vLLM KV Event Routing requires Prefill scale-out, metrics, and sha256_cbor caching.',
  'models.form.pd.preview.reason.sglangEventsTokenizerMismatch':
    'SGLang KV Event Routing requires the deployment tokenizer and radix cache.',
  'models.form.pd.preview.reason.routerEntrypointUnverified':
    'The image does not have verified Router entrypoint and CLI capabilities.',
  'models.form.pd.preview.reason.routerCommandConflict':
    'Router base command conflicts with {flag}.',
  'models.form.pd.preview.reason.routerCommandConflictGeneric':
    'Router base command conflicts with a required flag.',
  'models.form.pd.preview.reason.unknownPort':
    'Router command references undeclared port {port}.',
  'models.form.pd.preview.reason.unknownPortGeneric':
    'Router command references an undeclared port.',
  'models.form.pd.preview.reason.routerIncompatible':
    'Selected Router does not declare compatibility with {router}.',
  'models.form.pd.preview.reason.routerIncompatibleGeneric':
    'Selected Router is incompatible with this transport.',
  'models.form.pd.preview.reason.motorRouterCommandExecutable':
    'Motor Router run command must begin with an executable.',
  'models.form.pd.preview.reason.motorCommandManaged':
    'Motor Coordinator uses a managed configuration and command.',
  'models.form.pd.preview.reason.managedRouterCommandOverride':
    'A full Router command requires custom transport.',
  'models.form.pd.preview.reason.routerImageRequired':
    'MindIE-Motor Router in custom transport requires an image name.',
  'models.form.pd.preview.reason.motorArtifactUnverified':
    'Motor requires the verified Coordinator image. Please review the configuration.',
  'models.form.pd.preview.reason.routerCommandRequired':
    'Custom transport requires a Router run command.',
  'models.form.pd.preview.reason.sglangRouterBundleUnverified':
    'Native SGLang Router requires a verified executable.',
  'models.form.pd.preview.reason.routerKvEventsUnverified':
    'KV Event Routing requires a verified native vLLM Router executable.',
  'models.form.pd.preview.reason.epdNativeRouterRequired':
    'E/P/D requires a verified native vLLM Router that supports --epd-config.',
  'models.form.pd.preview.reason.sglangGatewayMissing':
    'Use a released image that includes SGLang Model Gateway.',
  'models.form.pd.preview.reason.conductorImageInvalid':
    'KV Conductor with a custom backend requires an image name.',
  'models.form.pd.preview.reason.conductorBindingManagedFlag':
    'KV Conductor {flag} must use {expected}.',
  'models.form.pd.preview.reason.conductorBindingManagedPort':
    'KV Conductor port is assigned automatically by GPUStack.',
  'models.form.pd.preview.reason.conductorArgumentUnsupported':
    'The built-in KV Conductor does not support {flag}.',
  'models.form.pd.preview.reason.conductorArgumentUnsupportedGeneric':
    'The built-in KV Conductor does not support this parameter.',
  'models.form.pd.preview.reason.conductorArgumentOptionPrefix':
    'KV Conductor parameters must begin with an option flag.',
  'models.form.pd.preview.reason.conductorArgumentLiteral':
    'KV Conductor arguments must use literal values.',
  'models.form.pd.preview.reason.conductorArgumentPlaceholders':
    "KV Conductor command placeholders only support '{{worker_ip}}' and '{{port}}'.",
  'models.form.pd.preview.reason.conductorArgumentPositiveInt':
    'KV Conductor {flag} requires one positive integer.',
  'models.form.pd.preview.reason.routerCatalogImageUnavailable':
    'No compatible published image for {router}.',
  'models.form.pd.preview.reason.routerCatalogImageUnavailableGeneric':
    'No compatible published Router image is available.',
  'models.form.pd.preview.reason.routerCatalogStandaloneImageUnavailable':
    'No published standalone image for {router}.',
  'models.form.pd.preview.reason.routerCatalogStandaloneImageUnavailableGeneric':
    'No published standalone Router image is available.',
  'models.form.pd.preview.reason.routerCatalogImageMultiple':
    'Multiple compatible published images match {router}. Narrow Worker placement or select a version.',
  'models.form.pd.preview.reason.routerCatalogImageMultipleGeneric':
    'Multiple compatible published Router images match. Narrow Worker placement or select a version.',
  'models.form.pd.preview.reason.routerCommandParseError':
    'Invalid Router run command: {detail}',
  'models.form.pd.preview.reason.conductorCatalogImageUnavailable':
    'No compatible published image for KV Conductor.',
  'models.form.pd.preview.reason.conductorCatalogImageNotPublished':
    'No published image for KV Conductor.',
  'models.form.pd.preview.reason.conductorCatalogImageMultiple':
    'Multiple compatible published images match KV Conductor. Narrow Worker placement or select a version.',
  'models.form.pd.preview.reason.conductorVersionUnsupported':
    'KV Conductor inherits its version from MindIE-Motor and cannot set a backend version.',
  'models.form.pd.preview.reason.conductorBackendUnsupported':
    'KV Conductor inherits its backend from MindIE-Motor and does not accept a standalone backend.',
  'models.form.pd.preview.reason.conductorImageBlank':
    'KV Conductor image name cannot be blank.',
  'models.form.pd.preview.reason.conductorImageRouterRequired':
    'MindIE-Motor Router image is required to launch KV Conductor.',
  'models.form.pd.preview.reason.conductorImageUnavailable':
    'KV Conductor requires a resolved MindIE-Motor image or an explicit image name.',
  'models.form.pd.preview.reason.conductorCommandExecutableRequired':
    'KV Conductor requires an executable command.',
  'models.form.pd.preview.reason.conductorCommandParseError':
    'Invalid KV Conductor command: {detail}',
  'models.form.pd.preview.reason.conductorEnvInvalid':
    "KV Conductor environment values only support literal text or '{{worker_ip}}/{{port}}' and cannot override CPU isolation settings.",
  'models.form.pd.preview.reason.invalidGpuSelector':
    'Invalid GPU selector: {detail}',
  'models.form.pd.preview.reason.invalidGpuSelectorGeneric':
    'Invalid GPU selector.',
  'models.form.pd.preview.reason.epdRequiresTopology':
    'Encoder requires E/P/D separation roles.',
  'models.form.pd.preview.reason.epdRequiresEncoder':
    'E/P/D requires an Encoder role.',
  'models.form.pd.preview.reason.epdRequiresRouter':
    'E/P/D requires a Router role.',
  'models.form.pd.preview.reason.epdNoRecipe':
    'Transport "{mode}" has no published E/P/D recipe.',
  'models.form.pd.preview.reason.encoderUnsupportedFeatures':
    'Encoder does not support extended KV cache or speculative decoding.',
  'models.form.pd.preview.reason.disaggregationLoraUnsupported':
    'A disaggregated deployment cannot serve LoRA adapters.',
  'models.form.pd.preview.reason.disaggregationScheduledScalingUnsupported':
    'Scheduled scaling is not supported for a disaggregated deployment.',
  'models.form.pd.preview.reason.sglangRouterFamilyPinUnsupported':
    'Select a concrete SGLang Router program to pin its version.',
  'models.form.pd.preview.reason.routerSingleReplica':
    'The Router role must run exactly one replica.',
  'models.form.pd.preview.reason.conductorSingleReplica':
    'KV Conductor must run exactly one replica.',
  'models.form.pd.preview.reason.conductorCpuOnly':
    'KV Conductor is CPU-only and cannot use GPU or model engine settings.',
  'models.form.pd.preview.reason.customCacheUnsupported':
    'Custom PD mode cannot be used with GPUStack-managed extended KV cache.',
  'models.form.pd.preview.reason.igwGlobalPolicy':
    'vLLM Router with --enable-igw uses a global routing policy. Replace {flags} with --policy.',
  'models.form.pd.preview.reason.backendCannotDisaggregate':
    'Backend {backends} cannot be disaggregated.',
  'models.form.pd.preview.reason.roleBackendModeMismatch':
    'Role "{role}" uses backend "{backend}", which is incompatible with PD mode "{mode}".',
  'models.form.roles.encoder': 'Encoder',
  'models.form.pd.backendCommand': 'Backend command',
  'models.form.pd.platformBinding': 'Platform binding',
  'models.form.pd.restoreDefault': 'Restore default {key}',
  'models.form.pd.runnerImage': 'Bundled with Runner',
  'models.form.pd.imageSource.runner': 'Runner',
  'models.form.pd.imageSource.roleCatalog': 'Role Catalog',
  'models.form.pd.imageSource.standalone': 'Standalone',
  'models.form.pd.imageSource.backendVersion': 'Backend Version',
  'models.form.pd.imageSource.backendDefault': 'Backend Default',
  'models.form.pd.imageSource.custom': 'Custom',
  'models.form.pd.imageSource.motorCatalog': 'MindIE-Motor',
  'models.form.pd.preview.topology': 'Separation Roles',
  'models.form.pd.preview.kvEvents': 'KV Event Routing',
  'models.form.pd.preview.hybridFallback': 'Hybrid Fallback',
  'models.form.pd.preview.epdUnavailable':
    'This transport has no published E/P/D recipe.',
  'models.form.pd.preview.epdImageUnsupported':
    'Auto-detection suggests the model may not support image input needed for E/P/D.',
  'models.form.pd.preview.epdRequirements': 'Use a model that accepts images.',
  'models.form.pd.preview.legacy':
    'This server provides transport suggestions only.',
  'models.form.pd.preview.failed':
    'The compatibility check failed. Please try again.',
  'models.form.pd.preview.standaloneImage': 'Standalone image',
  'models.form.roles.kvConductor': 'KV Conductor',
  'models.form.roles.conductor.scheduletype':
    'Choose a matching worker for this CPU role. Auto can use worker labels.',
  'models.form.roles.conductor.description':
    'GPUStack runs this service on the CPU to track Prefill KV cache locations for MindIE-Motor.',
  'models.form.roles.conductor.imageSource': 'Image Source',
  'models.form.roles.conductor.imageAuto': 'Use MindIE-Motor image (Auto)',
  'models.form.roles.conductor.imageAutoHint':
    'Shares the MindIE-Motor image automatically.',
  'models.form.roles.conductor.customImage': 'Custom Image',
  'models.form.roles.conductor.runCommand.placeholder':
    "Leave empty to use default entrypoint; '{{'worker_ip'}}' and '{{'port'}}' are optional (appended automatically if omitted)",
  'models.form.roles.conductor.runCommand.tips':
    "Optional. Leave empty to use the default KV Conductor command. You may include '{{'worker_ip'}}' and '{{'port'}}' templates, or omit them to have GPUStack append them automatically.",
  'models.form.roles.router.type': 'Router Type',
  'models.form.roles.router.imageSource': 'Image Source',
  'models.form.roles.router.imageAuto': 'Auto',
  'models.form.roles.router.customImage': 'Custom Image',
  'models.form.roles.router.imageAutoHint':
    'Resolved automatically from the selected PD mode.',
  'models.form.roles.router.command.customImage.placeholder':
    'Leave empty to use the router default entrypoint, or enter a command to override it',
  'models.form.roles.router.command.customImage.tips':
    'Optional. Leave empty to use the default entrypoint for this router type, or enter a command to override it.',
  'models.form.roles.router.command.motor.placeholder':
    'Leave empty to run python3 -m motor.coordinator.main',
  'models.form.roles.router.command.motor.tips':
    'Optional. Leave empty to use the default MindIE-Motor Coordinator entrypoint; GPUStack still manages coordinator.json.',
  'models.instance.workloads.state.pending': 'Pending',
  'models.instance.workloads.state.running': 'Running',
  'models.instance.workloads.state.stopped': 'Stopped',
  'models.instance.workloads.state.failed': 'Failed',
  'models.instance.workloads.state.unknown': 'Unknown',
  'models.instance.workloads.localDPSize': 'Local DP count: {count}',
  'models.instance.workloads.logicalDPSize': 'Logical DP count: {count}',
  'models.instance.workloads.apiReady': 'API ready',
  'models.instance.workloads.apiNotReady': 'API not ready',
  'models.instance.workloads.apiUnknown': 'API readiness unknown',
  'models.instance.workloads': 'Workloads / ranks',
  'models.instance.workloads.pending': 'Waiting for workload registration',
  'models.instance.monitor.rank': 'Monitor DP {rank}',
  'models.instance.monitor.engine': 'Monitor shared Engine',
  'models.instance.monitor.smg': 'Monitor SMG (attempt {attempt})',
  'models.instance.monitor.logicalDP': 'Monitor logical DP',
  'models.instance.monitor.logicalRank': 'Logical DP {rank} · shared Engine',
  'models.instance.monitor.logicalHint':
    'Logical DP filters the shared Engine. Metrics without native dp_rank may show No data.',
  'models.instance.monitor.target': 'Monitor R{run} on Worker {worker}',
  'models.form.external.conflict':
    'Choose only one data-parallel load balancing mode.',

  'models.scaling.paused': 'Paused',
  'models.scaling.waiting': 'Waiting for scheduled scaling',
  'models.scaling.resume': 'Resume Schedule',
  'models.scaling.pause.tip':
    'This pauses the deployment and preserves its schedule. Resume it to apply the schedule at the current time.',
  'models.scaling.resume.tip':
    'Scheduled deployments resume their current schedule. Their replica target may remain zero outside active windows.',

  'models.scaling.manual.confirm':
    'This action will turn off scheduled scaling for the affected deployments. The baseline and rules will be preserved. Continue?',
  'models.button.deploy': 'Deploy Model',
  'models.button.exportYaml': 'Export YAML',
  'models.button.importYaml': 'Import YAML',
  'models.form.yamlFile': 'YAML File',
  'models.import.checking': 'Checking…',
  'models.import.hint.nothing': 'Nothing here to import',
  'models.import.pickFile': 'Choose a YAML file',
  'models.import.empty.title': 'Import a YAML file',
  'models.import.empty.description':
    'Pick a file describing one or more deployments. It is checked first, and the diff shows exactly what would be written before anything is.',
  'models.import.cluster.target': 'Target Cluster',
  'models.import.cluster.follow': 'Follow the file',
  'models.import.loaded':
    '{count} deployment(s) · identical to what {cluster} runs now',
  'models.import.loaded.hint':
    'This document matches what {cluster} runs now, so there is nothing to write.',
  'models.import.counts':
    '{count} deployment(s) · into {cluster} · {changes} change(s)',
  'models.import.parsed': '{count} deployment(s)',
  'models.import.fieldsDoc': 'Field reference',
  'models.import.nav.invalid': 'Cannot import',
  'models.import.scope.whole': 'Whole document',
  'models.import.scope.wholeShort': 'Whole',
  'models.import.pane.current': 'In the cluster · read-only',
  'models.import.pane.draft': 'To import · editable',
  'models.import.pane.absent': 'No deployment with this name',
  'models.import.pane.none': 'No matching deployments in this cluster',
  'models.import.pane.allNew': 'Every deployment here is new — none replaced',
  'models.import.pane.waiting': 'Nothing to compare yet',
  'models.import.entry': 'Deployment {index}',
  'models.import.errors.title':
    '{count} deployment(s) with configuration errors',
  'models.import.errors.position': '{current}/{total}',
  'models.import.errors.previous': 'Previous',
  'models.import.errors.next': 'Next',
  'models.import.summary':
    '{create} to create, {update} to update, {unchanged} unchanged.',
  'models.import.summary.replaces':
    'An update replaces the deployment with the file.',
  'models.import.action.create': 'Create',
  'models.import.action.update': 'Update',
  'models.import.action.unchanged': 'Unchanged',
  'models.import.yaml.revalidate': 'Re-validate',
  'models.import.changes': '{count} change(s)',
  'models.import.blocked':
    '{count} deployment(s) cannot be imported. Fix them to continue.',
  'models.import.pd.unresolved':
    'Resolve the PD deployment plans before importing.',
  'models.import.pd.title': 'Confirm PD deployment plans',
  'models.import.pd.confirm': 'Import will save the reviewed plans below.',
  'models.import.overwrite.title': 'Confirm import',
  'models.import.overwrite.confirm':
    'The following {count} existing deployment(s) will be replaced by the file. Settings the file leaves out go back to their defaults.',
  'models.import.overwrite.rest':
    'It will also create {create} and leave {unchanged} unchanged.',
  'models.import.invalid':
    'The file cannot be imported. Fix the problems below and it is checked again.',
  'models.title': 'Models',
  'models.title.edit': 'Edit Model',
  'models.title.duplicate': 'Clone Model',
  'models.table.models': 'models',
  'models.table.name': 'Model Name',
  'models.form.source': 'Source',
  'models.form.repoid': 'Repo ID',
  'models.form.repoid.desc': 'Only .gguf format is supported',
  'models.form.filename': 'File Name',
  'models.form.replicas': 'Replicas',
  'models.form.selector': 'Selector',
  'models.form.env': 'Environment Variables',
  'models.form.configurations': 'Configurations',
  'models.form.tabs.basic': 'Basic',
  'models.form.tabs.pd': 'PD Disaggregation',
  'models.form.tabs.performance': 'Performance',
  'models.form.tabs.scheduling': 'Scheduling',
  'models.form.tabs.advanced': 'Advanced',
  'models.form.s3address': 'S3 Address',
  'models.form.partialoffload.tips': `When CPU offloading is enabled, GPUStack will allocate CPU memory if GPU resources are insufficient. You must correctly configure the inference backend to use hybrid CPU+GPU or full CPU inference.`,
  'models.form.distribution.tips': `Allows for offloading part of the model's layers to single or multiple remote workers when the resources of a worker are insufficient.`,
  'models.openinplayground': 'Open in Playground',
  'models.instances': 'instances',
  'models.table.replicas.edit': 'Edit Replicas',
  'model.form.ollama.model': 'Ollama Model',
  'model.form.ollamaholder': 'Please select or input model name',
  'model.deploy.sort': 'Sort',
  'model.deploy.search.placeholder': 'Type <kbd>/</kbd> to search models',
  'model.form.ollamatips':
    'Tip: The following are the preconfigured Ollama models in GPUStack. Please select the model you want, or directly enter the model you wish to deploy in the 【{name}】 input box on the right.',
  'models.sort.name': 'Name',
  'models.sort.size': 'Size',
  'models.sort.likes': 'Likes',
  'models.sort.trending': 'Trending',
  'models.sort.downloads': 'Downloads',
  'models.sort.updated': 'Updated',
  'models.search.result': '{count} results',
  'models.data.card': 'Model Card',
  'models.available.files': 'Available Files',
  'models.viewin.hf': 'View in Hugging Face',
  'models.viewin.modelscope': 'View in ModelScope',
  'models.architecture': 'Architecture',
  'models.search.noresult': 'No related models found',
  'models.search.nofiles': 'No available files',
  'models.search.networkerror': 'Network connection exception!',
  'models.search.hfvisit': 'Please make sure you can visit',
  'models.search.unsupport':
    'This model is not supported and may be unusable after deployment.',
  'models.form.scheduletype': 'Scheduling Mode',
  'models.form.categories': 'Model Category',
  'models.form.scheduletype.auto': 'Auto',
  'models.form.scheduletype.manual': 'Manual',
  'models.form.scheduletype.gpu': 'Specify GPU',
  'models.form.scheduletype.gpuType': 'Specify GPU Type',
  'models.form.scheduletype.auto.tips':
    'Automatically deploys model instances to appropriate GPUs based on current resource conditions.',
  'models.form.scheduletype.manual.tips':
    'Allows you to manually specify the GPUs to deploy the model instances to.',
  'models.form.gpuallocation': 'GPU Allocation',
  'models.form.gpumode.full': 'Full',
  'models.form.gpumode.slicing': 'Slicing',
  'models.form.gpuType.noSlicedCapacity':
    'No sliceable capacity available on this GPU type, please choose another GPU type.',
  'models.form.gpuType.noPartitionProfile':
    'No partition profile available on this GPU type, please choose another GPU type.',
  'models.form.manual.schedule': 'Manual Schedule',
  'models.table.gpuindex': 'GPU Index',
  'models.table.vgpu': 'vGPU',
  'models.table.vgpu.slice': '{memory}% VRAM / {cores}% Compute',
  'models.table.backend': 'Backends',
  'models.table.acrossworker': 'Distributed Across Workers',
  'models.table.cpuoffload': 'CPU Offload',
  'models.table.layers': 'Layers',
  'models.form.backendSwitch.title': 'Change inference backend?',
  'models.form.backendSwitch.description':
    'Changing the inference backend resets backend parameters and custom image or command settings. Environment variables will be cleared or replaced with the new backend defaults.',
  'models.form.backend': 'Backend',
  'models.form.backend_parameters': 'Backend Parameters',
  'models.form.backend_parameters.sglang.parserReplacement':
    'SGLang 1.0 removed this tool call parser name. Use {replacement}.',
  'models.form.backend_parameters.priorityScheduling.tips':
    'Turns priority scheduling on in the engine. With Enable Request Priority on, GPUStack starts the engine on it itself; a policy written here is the one the engine is started on instead.',
  'models.instance.params.configured': 'User Configured',
  'models.instance.params.autoInjected': 'Auto-injected Parameters',
  'models.search.gguf.tips':
    'GGUF models use llama-box(supports Linux, macOS and Windows).',
  'models.search.vllm.tips':
    'Non-GGUF models use vox-box for audio and vLLM(x86 Linux only) for others.',
  'models.search.voxbox.tips':
    'To deploy an audio model, uncheck the checkbox.',
  'models.form.ollamalink':
    'Find More in  <a href="https://www.ollama.com/library" target="_blank">Ollama Library</a>.',
  'models.form.backend_parameters.llamabox.placeholder':
    'e.g., --ctx-size=8192 (use = or a space to separate name and value)',
  'models.form.backend_parameters.vllm.placeholder':
    'e.g., --max-model-len=8192 (use = or a space to separate name and value)',
  'models.form.backend_parameters.router.placeholder':
    'e.g., --prefill-policy=cache_aware (use = or a space to separate name and value)',
  'models.form.backend_parameters.sglang.placeholder':
    'e.g., --context-length=8192 (use = or a space to separate name and value)',
  'models.form.backend_parameters.vllm.tips':
    'For more details about {backend} parameters, see <a href={link} target="_blank">here</a>.',
  'models.logs.pagination.prev': 'Previous {lines} Lines',
  'models.logs.pagination.next': 'Next {lines} Lines',
  'models.logs.pagination.last': 'Last Page',
  'models.logs.pagination.first': 'First Page',
  'models.logs.pagination.jump': 'Go to Page',
  'models.form.localPath': 'Local Path',
  'models.form.filePath': 'Model Path',
  'models.form.backendVersion': 'Backend Version',
  'models.form.backendVersion.tips':
    'To use the desired version of {backend}{version}, the system will automatically create a virtual environment in the online environment to install the corresponding version. After a GPUStack upgrade, the backend version will remain fixed. {link}',
  'models.form.customImage': 'Custom Image',
  'models.form.customImage.entry': 'Use a custom image…',
  'models.form.customImage.backToVersion': 'Select a version instead',
  'models.form.customImage.tips':
    'Use your own {backend} image instead of a catalog version. GPUStack skips runner catalog compatibility checks for this image; confirm it supports your devices and distributed setup.',
  'models.form.customRunCommand.tips':
    'For built-in backends, enter startup arguments without the executable. GPUStack still appends host and port, plus distributed settings where applicable.',
  'models.form.gpuselector': 'GPU Selector',
  'models.form.backend.llamabox':
    'For GGUF format models, supports Linux, macOS, and Windows.',
  'models.form.backend.vllm':
    'Built-in support for NVIDIA, AMD, Ascend, Hygon, Moore Threads, Iluvatar, MetaX, T-Head PPU devices.',
  'models.form.backend.voxbox': 'Only supports NVIDIA GPUs and CPUs.',
  'models.form.backend.mindie': 'Only supports Ascend NPUs.',
  'models.form.backend.sglang':
    'Built-in support for NVIDIA, AMD, Ascend, Moore Threads, MetaX, T-Head PPU devices.',
  'models.form.search.gguftips':
    'If using macOS or Windows as a worker, check GGUF (uncheck for audio models).',
  'models.form.button.addlabel': 'Add Label',
  'models.filter.category': 'Filter by category',
  'models.list.more.logs': 'View More',
  'models.catalog.release.date': 'Release Date',
  'models.localpath.gguf.tips.title': 'GGUF format model',
  'models.localpat.safe.tips.title': 'Safetensors format model',
  'models.localpath.shared.tips.title': 'Sharded GGUF format model',
  'models.localpath.gguf.tips':
    ' Specify the model file, e.g., /data/models/model.gguf.',
  'models.localpath.safe.tips':
    'Specify the model directory that contains .safetensors and config.json files, e.g., /data/models/model.',
  'models.localpath.chunks.tips': `Specify the first shard file of the model, e.g., /data/models/model-00001-of-00004.gguf.`,
  'models.form.replicas.tips':
    'Multiple replicas enable load balancing for { api } inference requests.',
  'models.table.list.empty': 'No Models yet!',
  'models.table.list.getStart':
    '<span style="margin-right: 5px;font-size: 13px;">Get started with</span> <span style="font-size: 14px;font-weight: 700">DeepSeek-R1-Distill-Qwen-1.5B</span>',
  'models.table.llamaAcrossworker': 'Llama-box Across Workers',
  'models.table.vllmAcrossworker': 'vLLM Across Workers',
  'models.form.releases': 'Releases',
  'models.form.moreparameters': 'Parameter Description',
  'models.table.vram.allocated': 'Allocated VRAM',
  'models.table.vram.workers': '{n} workers',
  'models.instance.workergpu': '{n} workers / {m} GPUs',
  'models.instance.mainworker': 'Main Worker',
  'models.instance.worker': 'Worker',
  'models.instance.workerip': 'Worker IP:Port',
  'models.form.backend.warning':
    'The selected backend does not support GGUF models. Please add a backend with GGUF support in the Inference Backend.',
  'models.form.backend.warning.gguf':
    'Please ensure that the selected custom backend supports GGUF models.',
  'models.form.ollama.warning':
    'Deploy the Ollama model backend using llama-box.',
  'models.form.backend.warning.llamabox':
    'To use the llama-box backend, specify the full path to the model file (e.g.,<span style="font-weight: 700">/data/models/model.gguf</span>). For sharded models, provide the path to the first shard (e.g.,<span style="font-weight: 700">/data/models/model-00001-of-00004.gguf</span>).',
  'models.form.keyvalue.paste':
    'Paste multiple lines of text, with each line containing a key-value pair. The key and value are separated by an = sign, and different key-value pairs are separated by newline characters.',
  'models.form.files': 'files',
  'models.table.status': 'Status',
  'models.form.validationPolicyUnavailable':
    'Could not load the engine validation policy.',
  'models.form.skipEngineValidation': 'Skip engine compatibility checks',
  'models.form.skipEngineValidation.tips':
    'Engine compatibility issues appear as warnings. Resource and platform limits still apply, and the engine may fail to start.',
  'models.form.roles.inheritModel': 'Inherit model setting',
  'models.engineValidation.warning': 'Engine compatibility warning',
  'models.form.deployAnyway': 'Deploy anyway',
  'models.form.evaluationBlocked':
    'Cannot deploy this configuration. Check the model parameters and available resources.',
  'models.form.submit.anyway': 'Submit Anyway',
  'models.form.evaluating': 'Evaluating Model Compatibility',
  'models.form.incompatible': 'Incompatibility Detected',
  'models.form.nativeAnthropicApi': 'Native Anthropic API',
  'models.form.nativeAnthropicApi.tips':
    'Enable when the inference server implements the Anthropic Messages API itself (e.g. recent vLLM), so requests to /v1/messages reach it as they are. Left off, /v1/messages still works — it is converted to /v1/chat/completions first.',
  'models.form.restart.onerror': 'Auto-Restart On Error',
  'models.form.restart.onerror.tips':
    'When an error occurs, it will automatically attempt to restart.',
  'models.form.requestPriorityMode': 'Enable Request Priority',
  'models.form.requestPriorityMode.tips':
    "Start every vLLM / SGLang engine of the deployment on priority scheduling, and have the gateway schedule requests by the caller's priority class. Changing it on a running deployment restarts its instances. Needs vLLM 0.9.2+ or SGLang 0.5.3+; an older engine is started without priority scheduling and requests carry no priority.",
  'models.form.check.params': 'Checking configuration...',
  'models.form.check.pdResourceEstimate': 'Resource Estimation',
  'models.form.check.passed': 'Compatibility Check Passed',
  'models.form.check.claims':
    'The model will consume approximately {vram} VRAM and {ram} RAM.',
  'models.form.check.claims2':
    'The model will consume approximately {vram} VRAM.',
  'models.form.check.claims3':
    'The model will consume approximately {ram} RAM.',
  'models.form.check.claims.group':
    'The group will consume approximately {vram} VRAM and {ram} RAM in total.',
  'models.form.check.claims.role':
    '{role} × {replicas}: approximately {vram} VRAM each',
  'models.form.check.claims.role.total':
    '{role} × {replicas}: approximately {vram} VRAM in total',
  'models.form.check.claims.role.ram':
    '{role} × {replicas}: approximately {ram} RAM in total',
  'models.form.update.tips':
    'Changes will only apply after you delete and recreate the instance.',
  'models.table.download.progress': 'Progress',
  'models.table.button.apiAccessInfo': 'API Access Info',
  'models.table.button.apiAccessInfo.tips': `To integrate this model with third-party applications, use the following details: access URL, model name, and API key. These credentials are required to ensure proper connection and usage of the model service.`,
  'models.table.apiAccessInfo.endpoint': 'Access URL',
  'models.table.apiAccessInfo.modelName': 'Model Name',
  'models.table.apiAccessInfo.apikey': 'API Key',
  'models.table.apiAccessInfo.openaiCompatible': 'OpenAI Compatible',
  'models.table.apiAccessInfo.anthropicCompatible': 'Anthropic Compatible',
  'models.table.apiAccessInfo.jinaCompatible': 'Jina Compatible',
  'models.table.apiAccessInfo.gotoCreate': 'Go to Create',
  'models.search.parts': '{n} parts',
  'models.search.evaluate.error': 'An error occurred during evaluation: ',
  'models.ollama.deprecated.title': 'Deprecation Notice',
  'models.ollama.deprecated.current':
    '<span class="bold-text">Current Version (v0.6.1): </span>Ollama models are currently available for use.',
  'models.ollama.deprecated.upcoming':
    '<span class="bold-text">Upcoming Version (v0.7.0): </span>The Ollama model source will be removed from the UI.',
  'models.ollama.deprecated.following':
    '<span class="bold-text">Following the v0.7.0 update,</span> all previously deployed models will continue to work as expected.',
  'models.ollama.deprecated.issue':
    'See the related issue: <a href="https://github.com/gpustack/gpustack/issues/1979" target="_blank">#1979 on GitHub</a>.',
  'models.ollama.deprecated.notice': `The Ollama model source has been deprecated as of v0.6.1. For more information, see the <a href="https://github.com/gpustack/gpustack/issues/1979" target="_blank">related GitHub issue</a>.`,
  'models.backend.mindie.310p':
    'Ascend 310P only supports FP16, so you need to set --dtype=float16.',
  'models.form.gpuCount': 'GPUs per Replica',
  'models.form.gpuType': 'GPU Type',
  'models.form.optimizeLongPrompt': 'Optimize Long Prompt',
  'models.form.enableSpeculativeDecoding': 'Enable Speculative Decoding',
  'models.form.check.clusterUnavailable': 'Current cluster is unavailable',
  'models.form.check.otherClustersAvailable':
    'Available clusters: {clusters}. Please switch cluster.',
  'models.button.accessSettings': 'Access Settings',
  'models.table.accessScope': 'Access Scope',
  'models.table.accessScope.all': 'All users',
  'models.table.userSelection': 'User Selection',
  'models.button.accessSettings.tips':
    'Changes to access settings take effect after one minute.',
  'models.table.userSelection.tips':
    'Admin users can access all models by default.',
  'models.table.filterByName': 'Filter by username',
  'models.table.admin': 'Admin',
  'models.table.noselected': 'No users selected',
  'models.table.users.all': 'All Users',
  'models.table.users.selected': 'Selected Users',
  'models.table.nouserFound': 'No users found',
  'models.form.performance': 'Performance',
  'models.form.gpus.notfound': 'No GPUs found',
  'models.form.gpus.loadFailed': 'Failed to load the GPU inventory.',
  'models.form.extendedkvcache': 'Enable Extended KV Cache',
  'models.form.chunkSize': 'Size of Cache Chunks',
  'models.form.maxCPUSize': 'Maximum CPU Cache Size (GiB)',
  'models.form.remoteURL': 'Remote Storage URL',
  'models.form.remoteURL.tips':
    'Refer to the <a href="https://docs.lmcache.ai/api_reference/configurations.html" target="_blank">configuration documentation</a> for details.',
  'models.form.runCommandPlaceholder':
    'e.g., vllm serve Qwen/Qwen2.5-1.5B-Instruct',
  'models.accessSettings.public': 'Public',
  'models.accessSettings.authed': 'Authenticated',
  'models.accessSettings.allowedUsers': 'Allowed users',
  'models.accessSettings.public.tips':
    'When set to public, anyone can access this model without authentication, which may lead to data exposure risks.',
  'models.table.button.deploy': 'Deploy Now',
  'models.form.backendVersion.holder': 'Enter or select a version',
  'models.form.gpusperreplica': 'GPUs per Replica',
  'models.form.gpusAllocationType': 'GPU Allocation Type',
  'models.form.gpusAllocationType.auto': 'Auto',
  'models.form.gpusAllocationType.custom': 'Custom',
  'models.form.gpusAllocationType.auto.tips':
    'The system automatically calculates the GPU count per replica, using powers of two by default and capped by the selected GPUs.',
  'models.form.gpusAllocationType.custom.tips':
    'You can specify the exact number of GPUs per replica.',
  'models.mymodels.status.inactive': 'Stopped',
  'models.mymodels.status.degrade': 'Not Ready',
  'models.mymodels.status.active': 'Ready',
  'models.form.kvCache.tips':
    'Extended KV cache and speculative decoding require a vLLM or SGLang engine. Select a compatible backend to enable them.',
  'models.form.kvCache.tips2': 'Requires a vLLM or SGLang engine.',
  'models.form.kvCache.backend': 'Cache Backend',
  'models.form.kvCache.local': 'In-Process Cache',
  'models.form.kvCache.service.tips':
    'Only cache services in the same cluster and compatible with the selected backend are listed.',
  'models.form.kvCache.shared.compatibleBackends':
    'Cache services require a vLLM or SGLang engine.',
  'models.kvCache.degraded.tips':
    'Shared KV cache is not active for this instance',
  'models.kvCache.endpointDead.tips':
    'The shared cache this instance attached to is no longer available; restart the instance to recover',
  'models.kvCache.service': 'Cache Service',
  'models.kvCache.hitRate': 'External Cache Hit Rate ({window})',
  'models.kvCache.hitRate.window': '1h',
  'models.form.scheduling': 'Scheduling',
  'models.form.scaling': 'Scheduled Scaling',
  'models.form.scaling.enable': 'Enable scheduled scaling',
  'models.form.scaling.enable.tips':
    'Scale replicas within recurring time windows (e.g. more by day, fewer at night). Outside every window the model falls back to the configured replica count as its baseline.',
  'models.form.scaling.tz.note':
    'Schedule times use the server-wide timezone (GPUSTACK_TIMEZONE, defaults to the server timezone).',
  'models.form.scaling.rules': 'Rules',
  'models.form.scaling.cron': 'Cron Expression',
  'models.form.scaling.useCron': 'Use CRON expression',
  'models.form.scaling.repeat': 'Repeat',
  'models.form.scaling.repeat.daily': 'Every day',
  'models.form.scaling.repeat.weekdays': 'Weekdays (Mon–Fri)',
  'models.form.scaling.repeat.weekends': 'Weekends (Sat–Sun)',
  'models.form.scaling.repeat.weekly': 'Every week',
  'models.form.scaling.repeat.monthly': 'Every month',
  'models.form.scaling.repeat.cron': 'CRON',
  'models.form.scaling.weekdaysLabel': 'Day(s) of the week',
  'models.form.scaling.monthdaysLabel': 'Day(s) of the month',
  'models.form.scaling.startTime': 'Start time',
  'models.form.scaling.endTime': 'End time',
  'models.form.scaling.time.hour': 'Hour',
  'models.form.scaling.time.minute': 'Minute',
  'models.form.scaling.crossDay': 'Ends the next day',
  'models.form.scaling.nextDayBadge': '+1 day',
  'models.form.scaling.timezone': 'Timezone',
  'models.form.scaling.tz.all': 'All schedules use {tz} timezone',
  'models.form.scaling.duration': 'Duration',
  'models.form.scaling.durationUnit': 'Unit of time',
  'models.form.scaling.windowReplicas': 'Replicas in window',
  'models.form.scaling.unit.minutes': 'Minutes',
  'models.form.scaling.unit.hours': 'Hours',
  'models.form.scaling.unit.days': 'Days',
  'models.form.scaling.startCron': 'Window Start',
  'models.form.scaling.endCron': 'Window End',
  'models.form.scaling.baseline': 'Baseline Replicas',
  'models.form.scaling.baseline.tips':
    'Replica count used when the current time is outside every window.',
  'models.form.scaling.baselineNote':
    'The Replicas value set above is used as the baseline — the replica count applied whenever the current time is outside every window.',
  'models.form.scaling.preview.unavailable':
    'Preview unavailable. The expression is preserved.',
  'models.form.scaling.draft.title': 'Review unsaved schedule changes',
  'models.form.scaling.draft.discard':
    'The draft may be invalid or unsupported. Continue editing, or discard changes and disable scheduling. Discarding restores the original plan; if none existed, no plan will be saved.',
  'models.form.scaling.draft.edit': 'Continue editing',
  'models.form.scaling.cron.required': 'Enter a cron expression',
  'models.form.scaling.cron.fiveFields':
    'Use 5 fields: min hour day month weekday',
  'models.form.scaling.cron.invalid': 'Invalid cron expression',
  'models.form.scaling.meaning': 'Summary',
  'models.form.scaling.summary.monthDays': 'Day {days}',
  'models.form.scaling.freq.minute': 'Every minute',
  'models.form.scaling.freq.hour': 'Once an hour',
  'models.form.scaling.freq.day': 'Once a day',
  'models.form.scaling.freq.week': 'Once a week',
  'models.form.scaling.freq.month': 'Once a month',
  'models.form.scaling.freq.year': 'Once a year',
  'models.form.scaling.next': 'Next window:',
  'models.form.scaling.current': 'Current window:',
  'models.form.scaling.addRule': 'Add rule',
  'models.form.scaling.removeRule': 'Remove rule',
  'models.form.scaling.rules.invalid':
    'Check the cron expression, replica count and duration in each rule.',
  'models.form.scaling.rules.required':
    'Add at least one rule, or turn off scheduled scaling.',
  'models.form.scaling.hint':
    'Each rule opens a window at its start time for the set duration, running its replica count. Outside every window the model uses the baseline replica count above. When windows overlap, the most recently started window takes effect.',
  'models.form.scaling.conflict':
    'Conflict: rules with the same start time ({times}) have different replica counts. Use the same replica count or different start times.',
  'models.form.scaling.overlap':
    'Overlap: windows ({times}) overlap; where they overlap, the later-starting rule takes effect.',
  'models.form.ramRatio': 'RAM-to-VRAM Ratio',
  'models.form.ramSize': 'Maximum RAM Size (GiB)',
  'models.form.ramRatio.tips':
    'Ratio of system RAM to GPU VRAM used for KV cache. For example, 2.0 means the cache in RAM can be twice as large as the GPU VRAM.',
  'models.form.ramSize.tips': `Maximum size of the KV cache stored in system memory (GiB). If set, this value overrides "{content}".`,
  'models.form.chunkSize.tips': 'Number of tokens per KV cache chunk.',
  'models.form.mode': 'Mode',
  'models.form.algorithm': 'Algorithm',
  'models.form.draftModel': 'Draft Model',
  'models.form.numDraftTokens': 'Number of Draft Tokens',
  'models.form.ngramMinMatchLength': 'N-gram Minimum Match Length',
  'models.form.ngramMaxMatchLength': 'N-gram Maximum Match Length',
  'models.form.mode.throughput': 'Throughput',
  'models.form.mode.latency': 'Latency',
  'models.form.mode.baseline': 'Standard',
  'models.form.mode.throughput.tips':
    'Optimized for high throughput under high request concurrency.',
  'models.form.mode.latency.tips':
    'Optimized for low latency under low request concurrency.',
  'models.form.mode.baseline.tips':
    'Runs at full (original) precision and prioritizes compatibility.',
  'models.form.draftModel.placeholder': 'Please select or enter a draft model',
  'models.form.draftModel.tips':
    "You can enter a local path (e.g., /path/to/model) or select a model from Hugging Face or ModelScope (e.g., Tengyunw/qwen3_8b_eagle3). The system will automatically match based on the primary model source, or for a model from a local path, the hub the model catalog uses. Passed as vLLM's model (--spec-model) or SGLang's --speculative-draft-model-path.",
  'models.form.algorithm.tips':
    "vLLM's method (--spec-method), SGLang's --speculative-algorithm. Others are passed on as the backend names them, e.g. dflash; with a draft model, vLLM can take it from the draft model's config.",
  'models.form.numDraftTokens.tips':
    "vLLM's num_speculative_tokens (--spec-tokens), SGLang's --speculative-num-draft-tokens. Left empty, the backend decides.",
  'models.form.quantization': 'Quantization',
  'models.form.backend.custom': 'User-defined',
  'models.form.rules.nameWithRoute':
    'With Model Route enabled, the name must start with a letter. Up to 63 characters; letters, numbers, dots (.), underscores (_), and hyphens (-) only; must end with a letter or number.',
  'models.form.rules.name':
    'Up to 63 characters; letters, numbers, dots (.), underscores (_), and hyphens (-) only; must start and end with an alphanumeric character.',
  'models.catalog.button.explore': 'Explore More Models',
  'models.catalog.precision': 'Precision',
  'models.form.gpuPerReplica.tips': 'Enter a custom number',
  'models.form.generic_proxy': 'Enable Generic Proxy',
  'models.form.enableModelRoute': 'Enable Model Route',
  'models.form.enableModelRoute.tips':
    'Creates a route with the same name as this deployment. The deployment name must start with a letter.',
  'models.form.generic_proxy.tips':
    'After enabling the generic proxy, you can access URI paths that do not follow the OpenAI API standard.',
  'models.form.generic_proxy.button': 'Generic Proxy',
  'models.accessControlModal.includeusers': 'Include Users',
  'models.table.genericProxy':
    'Use the following path prefix, and set the model name in either the <span class="bold-text">X-GPUStack-Model</span> request header or the model field in the request body. All requests under this path prefix will be forwarded to the inference backend.',
  'models.form.backendVersion.deprecated': 'Deprecated',
  'models.accessSettings.public.desc':
    'Accessible to anyone without authentication.',
  'models.accessSettings.authed.tips':
    'Accessible to all authenticated platform users.',
  'models.accessSettings.allowedUsers.tips':
    'Only designated users can access the model.',
  'models.form.backendVersions.tips': `To use more versions, go to the {link} page and edit the backend to add versions.`,
  'models.catalog.nogpus.tips':
    'No compatible GPUs are available in the selected cluster for this model.',
  'models.form.modelfile.notfound': `The model file path you specified does not exist on the GPUStack server. It's recommended to place the model file at the same path on both the GPUStack server and GPUStack workers. This helps GPUStack make better decisions.`,
  'models.form.readyWorkers': 'workers ready',
  'models.form.maxContextLength': 'Maximum Context Length',
  'models.form.backend.helperText':
    'Not enabled yet. Will be enabled after deployment. ',
  'models.table.instance.benchmark': 'Run Benchmark',
  'models.table.modelView': 'Model List',
  'models.table.instanceView': 'Instance List',
  'models.table.category': 'Category',
  'models.instance.currentRun': 'Current Run',
  'models.instance.previousRun': 'Previous Run',
  'models.instance.startHistory': 'Run History',
  'models.instance.startHistory.tips':
    'Shows logs from the run before the last error-triggered restart.',
  'models.instance.logs.waiting': 'Waiting for logs…',
  'models.instance.logs.waitTimeout': 'Timed out waiting for logs. Try again.',
  'models.instance.logs.workerUnreachable': 'Cannot connect to the Worker.',
  'models.instance.logs.workerTimeout': 'The Worker request timed out.',
  'models.instance.logs.historyUnavailable':
    'Logs for the selected run are no longer available.',
  'models.instance.logs.historyChanged':
    'The instance restarted. This Worker cannot continue reading the previously selected run.',
  'models.instance.logs.emptySnapshot': 'This run produced no log output.',
  'models.instance.logs.requestFailed': 'Could not load instance logs.',
  'models.instance.logs.downloading': 'Downloading… {size}',
  'models.instance.logs.downloadingPercent': 'Downloading… {percent}%',
  'models.form.lora.label': 'LoRA Adapters',
  'models.form.lora.add': 'Add LoRA Adapter',
  'models.form.lora.select': 'Select LoRA',
  'models.form.lora.name': 'LoRA name',
  'models.form.lora.rule.empty': 'Input cannot be empty',
  'models.form.lora.rule.duplicate': 'LoRA name cannot be duplicated',
  // Model catalog source configuration
  'models.catalog.source.title': 'Catalog Source',
  'models.catalog.source.empty.hint':
    'Your own URL replaces the official catalog entirely, unless the document sets include_platform_entries: true, which adds it to the official content instead.',
  'models.catalog.source.official':
    'Follows the catalog GPUStack publishes, on top of the one packaged with this release.',

  // --- Prefill/decode disaggregation ---
  'models.form.pd.enable': 'Enable',
  // Why the server derived no transport. Keyed by `PDModeUnresolvedCode`;
  // the server also sends English prose, which is rendered only when this
  // catalog has no entry for the code it sent.
  'models.form.pd.unresolved.vendor_not_in_cluster':
    'This cluster reports no {vendor} accelerator (it has: {vendors}).',
  'models.form.pd.unresolved.vendors_unknown':
    'The cluster’s accelerators are not known yet, so the transport cannot be derived.',
  'models.form.pd.unresolved.no_built_in_recipe':
    'No built-in recipe covers {backend} on {vendors}. Pick the Custom transport to supply the connection parameters yourself.',
  'models.form.pd.unresolved.multiple_vendors':
    'This cluster has more than one accelerator vendor that could host the group ({vendors}), and a PD group cannot span vendors. Pick one.',
  'models.form.pd.unresolved.no_preferred_recipe':
    'Several recipes fit and none is marked preferred.',
  'models.form.pd.unresolved.thisEngine': 'this engine',
  'models.form.pd.enable.tips':
    'Splits prefill and decode onto separate instances, at the cost of one extra network hop and one KV transfer. Aggregated deployment is usually faster at low concurrency, with short prompts, or with a high prefix cache hit rate. Benchmark the aggregated deployment first.',
  'models.form.pd.mode': 'Transport',
  'models.form.pd.mode.tips':
    'Every connection-state parameter - connector, ports, peer addresses - is derived from the selected mode. None of them is configured by hand.',
  'models.form.pd.mode.custom.tips':
    'Custom mode does not automatically configure PD connections. Configure the KV transfer settings, interconnection ports, and peer addresses for each role yourself.',
  'models.form.pd.mode.backend.mismatch':
    'Requires {targets}; the selected engine is {backend}. Mixing engines across roles needs the Custom mode.',
  'models.form.pd.mode.runtime.mismatch':
    'Requires {runtime} accelerators; {scope, select, partition{the chosen partition has} other{this cluster reports}} {vendors}.',
  'models.form.pd.mode.only.custom':
    'No built-in recipe fits this engine and accelerator. Custom is still available: you supply the connector, ports and handshake variables yourself.',
  'models.form.pd.vendor': 'Accelerator vendor',
  'models.form.pd.vendor.tips':
    'This cluster has more than one vendor that could host the group, and a PD group cannot span vendors — the KV transport differs. Pick the partition to deploy onto.',
  'models.form.pd.replicas.moved':
    'Replica counts for a PD deployment are set per role.',
  'models.form.pd.disabled.gguf':
    'PD disaggregation supports the vLLM and SGLang engines only; this model is in GGUF format.',
  'models.form.pd.disabled.backend':
    'PD disaggregation supports the vLLM and SGLang engines only. Other engines can still use it through the Custom mode.',
  'models.form.pd.disabled.schedule':
    'Scheduled scaling is not available for a PD deployment. Scale it through the per-role replica counts.',
  'models.form.pd.igwStagePolicy':
    'IGW uses --policy for both stages. Existing --prefill-policy and --decode-policy entries are ignored.',
  'models.form.pd.lora.cleared':
    'PD disaggregation and LoRA cannot currently be used together. LoRA has been disabled in this configuration; the change takes effect when you save.',
  'models.form.pd.scheduling.cleared':
    'GPU and worker scheduling are configured per role for a PD deployment. The model-level selection has been cleared; configure it for each role if needed.',
  'models.form.pd.cache.cleared':
    'KV cache is configured per role for a PD deployment; the model-level setting has been cleared. Select it for the roles that need it.',
  'models.form.roles': 'Roles',
  'models.form.roles.prefill': 'Prefill',
  'models.form.roles.decode': 'Decode',
  'models.form.roles.router': 'Router',
  'models.form.roles.override': 'Custom',
  'models.form.roles.inherited': 'Inherited',
  'models.form.roles.backend.inherit': 'Inherit deployment',
  'models.form.roles.group.backend': 'Engine and image',
  'models.form.roles.group.parameters': 'Parameters and environment',
  'models.form.roles.group.scheduling': 'Resources and scheduling',
  'models.form.roles.group.backend.tips':
    "Left alone, the role runs the model's own engine and image.",
  'models.form.roles.group.scheduling.tips':
    'Left alone, the scheduler decides which cards this role lands on, using the affinity set above.',
  'models.form.roles.group.cache': 'Shared KV cache',
  'models.form.roles.replicas': 'Replicas',
  'models.form.roles.router.command.custom.placeholder':
    'Enter a full Router command, or reuse the backend definition',
  'models.form.roles.router.command.custom.tips':
    'Enter a full command or reuse the selected backend’s command.',
  'models.form.roles.router.command.priority':
    'Command priority: role → backend version → backend default → PD recipe. Inheriting deployment settings never inherits the parent inference command.',
  'models.form.roles.router.command.help': 'Template reference and examples',
  'models.form.roles.router.command.title': 'Router command templates',
  'models.form.roles.router.command.examples': 'Command examples',
  'models.form.roles.router.command.variables': 'Variable reference',
  'models.form.roles.router.command.copy': 'Copy example',
  'models.form.roles.router.command.example.current':
    'Command for the selected PD mode',
  'models.form.roles.router.command.example.generic':
    'Repeated endpoint arguments',
  'models.form.roles.router.command.example.join':
    'Comma-separated endpoint lists',
  'models.form.roles.router.command.example.note':
    'Copy the full example into Execution Command. P/D addresses are filled after the engines are ready.',
  'models.form.roles.router.command.example.generic.note':
    'This illustrates a custom CLI. Replace your-router and the flags with those required by your image.',
  'models.form.roles.router.command.vars.workerIp':
    'The IP address of the Worker running this Router.',
  'models.form.roles.router.command.vars.port':
    'The serving port allocated to this Router. Bind the service to this port.',
  'models.form.roles.router.command.vars.ports':
    'A named Router port. Prometheus is available only when allocated by the selected PD mode.',
  'models.form.roles.router.command.vars.peers':
    'Ready endpoints in this group, including multiple instances. Traverse the list with for; do not add output braces around the list name inside the for statement.',
  'models.form.roles.router.command.vars.peerUrl':
    'The HTTP URL of the endpoint in the current loop. Use d.url in a loop over decode.',
  'models.form.roles.router.command.vars.peerAddress':
    'The IP address and serving port of the endpoint in the current loop.',
  'models.form.roles.router.command.vars.peerPorts':
    'A named endpoint port. Bootstrap is available only when allocated by the selected PD mode.',
  'models.form.roles.router.command.vars.urls':
    'URL string lists. Apply join, then enclose the whole expression in output braces. The raw list cannot be output directly.',
  'models.form.roles.router.command.vars.modelName':
    "The deployment's served model name.",
  'models.form.roles.router.command.syntax':
    'Supports variables, single-level for loops and join. Unknown names are rejected; missing runtime values stop startup.',
  'models.form.roles.router.command.membership':
    'Commands referencing P/D endpoints are rendered again and the Router restarts when members change. Static addresses require manual updates.',
  'models.form.roles.router.routeArgs': 'Route arguments',
  'models.form.roles.router.routeArgs.tips':
    'Router startup arguments. Edit or remove prefilled values as needed. Placeholders are resolved at launch.',
  'models.form.roles.router.locality':
    'CPU only; placed automatically, as near this group’s prefill and decode as it fits',
  'models.form.roles.router.workerAllocation': 'Worker allocation',
  'models.form.roles.router.workerSelect': 'Worker',
  'models.form.roles.router.scheduletype.tips':
    'Auto: among the workers the selector allows, prefer one already running this group’s prefill or decode. Manual: name one worker outright.',
  'models.form.roles.router.workerSelector.tips':
    'Narrows the candidates by label. Among those that match, the one nearest this group’s prefill and decode is still preferred.',
  'models.form.roles.cache.tips':
    'The connection method and priority order are derived by the system; no configuration needed.',
  'models.form.pd.mode.custom.confirm.title': 'Switch to Custom?',
  'models.form.pd.mode.custom.confirm.reason':
    'Custom mode cannot be used with GPUStack-managed KV cache.',
  'models.form.pd.mode.custom.confirm.effects':
    'Switching will make these changes to this model and all roles:',
  'models.form.pd.mode.custom.confirm.disable': 'Disable KV cache',
  'models.form.pd.mode.custom.confirm.clear': 'Clear cache settings',
  'models.form.pd.mode.custom.confirm.save':
    'Changes take effect when you save the model.',
  'models.form.pd.mode.custom.confirm.ok': 'Disable Cache and Switch',
  'models.form.roles.cache.custom.conflict':
    'The Custom PD mode needs --kv-transfer-config in the engine parameters, so a cache service cannot also be selected.',
  'models.state.pending': 'Pending',
  'models.state.pending.noReadyInstances':
    'No instances are ready. Check the instance statuses for details.',
  'models.state.partial': 'Partially ready',
  'models.state.running': 'Running',
  'models.state.error': 'Error',
  'models.form.speculativeDecoding': 'Speculative Decoding',
  'models.pd.tag': 'PD',
  'models.pd.roles.detail': 'Per-role status',
  'models.pd.degraded.cache':
    'Some members are running without the shared KV cache; open an instance for the reason.',
  'models.pd.degraded.ratio':
    'Fewer members ready than requested; the deployment is serving at reduced capacity.',
  'models.pd.degraded.hybridFallback':
    'The deployment is serving in Hybrid Fallback mode. The surviving engine role runs both Prefill and Decode locally.',
  'models.form.roles.override.empty':
    'This group has no values, so it will be saved as inheriting the model-level configuration. Fill in at least one field to keep it custom.',
  'models.form.pd.mode.cleared':
    'The PD mode was cleared when disaggregation was turned off. Please select it again.',
  'models.form.pd.engineVersion.below':
    'This PD mode supports backend versions {range}; the selected built-in version is {version}. You can still deploy, but startup or operation may fail.',
  'models.form.pd.inProcessVersion.below':
    'PD with in-process cache supports backend versions {range}; the selected built-in version is {version}. You can still deploy, but startup or operation may fail.',
  'models.form.pd.cacheServiceVersion.below':
    'PD with {provider} cache service supports backend versions {range}; the selected built-in version is {version}. You can still deploy, but startup or operation may fail.',
  'models.pd.degraded.pairing':
    'No prefill member shares a host with any decode member, so every KV transfer crosses the network. On a link without RDMA that is usually slower than not disaggregating at all. Co-locate at least one pair, or pick GPUs on the same host for both roles.',
  'models.pd.degraded.gather':
    'Below its topology target: the members are further apart than asked for',
  'models.pd.degraded.scaleOut':
    'The group is pinned to a single topology domain under the strict posture, and a member it was asked to add has not been placed. The members already running keep serving normally — what stopped is the scale-out. The status message on that member says what blocked it; from there, free capacity inside the domain, switch the posture to lenient, or lower the replica count back.',
  'models.pd.degraded.engineVersion':
    'The pinned engine version is below the range the selected PD recipe declares support for. This is allowed — a self-built image may carry a private version number — but the behaviour the recipe assumes may be missing: on SGLang below 0.5.7, for example, a scaled-down member cannot be deregistered and keeps taking traffic.',
  'models.pd.degraded.pairingUnverified':
    'GPUStack could not confirm that certain Prefill and Decode settings meet the pairing requirements. This commonly occurs when one role explicitly sets a pairing parameter and the other uses the engine default (for a parameter such as --max-model-len, --block-size, or --kv-cache-layout) or lets the engine choose the value automatically (for example, --dtype=auto on one role and --dtype=float16 on the other).\n\nDeployment can proceed. In these cases, explicitly set a concrete value for the parameter on both roles so GPUStack can validate the configuration.',
  'models.pd.degraded.pairingTP':
    'The effective tensor parallelism — recomputed from the cards the members actually got — breaks the direction this PD recipe declares: NIXL needs decode at least as wide as prefill, Ascend Mooncake needs prefill at least as wide as decode. Admission could not catch this, because a role that pins no cards and writes no --tensor-parallel-size has no number to check until it is placed. Set --tensor-parallel-size on both roles, or give them GPU counts the recipe allows.',
  'models.pd.admission.infeasible':
    'The available capacity cannot hold this group (needs {required}, available {available}). Reduce the replica counts, use a sliced card type, or add nodes.',
  'models.pd.ratio.waiting':
    'Ratio {configured} (currently {current}, waiting for {role})',
  'models.instance.draining.tips':
    'Stopping this instance. It is retained until all workloads have stopped.',
  'models.pd.group.restarting.brief': 'Restarting…',
  'models.pd.group.restarting.progress':
    'Waiting for all old workloads to stop, then rebuilding the group: {ready}/{total} ready.',
  'models.pd.group.restart.confirm':
    'This change needs the whole PD group restarted: all {total} instances are stopped first and rebuilt with the new configuration, and the model is unavailable in between.',
  'models.pd.instance.stale':
    'This instance is running an older configuration; restart the group to apply the change.',
  'models.pd.stale':
    'Configuration changed; restart the deployment to apply it.',
  'models.pd.recreation.paused':
    'Configuration changed. Automatic restarts of failed instances and recreation of missing instances are paused. Stop the deployment, wait for all instances to be removed, then start it to apply the new configuration.',
  'models.pd.instance.delete.stale':
    'This PD deployment has configuration changes waiting for a restart. This instance will not be recreated automatically after deletion. Restart the entire deployment to apply the configuration and restore its replicas.',
  'models.restart.failed': 'Failed to restart the model.',
  'models.stale.tag': 'Outdated',
  'models.pd.group.id': 'Group',
  'models.pd.ratio': 'Ratio',
  'models.form.roles.managed': 'Managed by the system',
  'models.form.roles.managed.tips':
    'Arguments and environment variables used to start this role. Edit or remove prefilled values as needed.',
  'models.form.roles.managed.params.tips':
    'Engine startup arguments. Edit or remove prefilled values as needed.',
  'models.form.roles.managed.env.tips':
    'Environment variables for this role. Edit or remove prefilled values as needed.',
  'models.form.roles.env.mode': 'Role environment mode',
  'models.form.roles.env.merge': 'Inherit and override',
  'models.form.roles.env.replace': 'Use only role variables',
  'models.form.roles.resources': 'Resources',
  'models.form.roles.resources.cpu': 'CPU (cores)',
  'models.form.roles.resources.memory': 'Memory (GiB)',
  'models.form.roles.cpuonly': 'CPU only',

  'models.form.gather.title': 'Topology Affinity',
  'models.form.gather.target.auto': 'Automatic',
  'models.form.gather.target.auto.tips': 'The fastest transfer path that fits',
  'models.form.gather.target.host': 'Same worker',
  'models.form.gather.target.host.tips': 'Prefill and Decode on one worker',
  'models.form.gather.target.layer': 'Same {layer}',
  'models.form.gather.target.tips':
    'The transfer quality you want between the members of this group. Transfer inside one accelerator domain beats same-rack, so a domain spanning racks counts as met. The Router holds no accelerator and is not constrained.',
  'models.form.gather.unmet': 'If it does not fit',
  'models.form.gather.unmet.prefer': 'Deploy anyway',
  'models.form.gather.unmet.prefer.tips':
    'Fall back to the next best placement and mark the model as below its topology target',
  'models.form.gather.unmet.must': 'Refuse',
  'models.form.gather.unmet.must.tips':
    'Rather than hand back a slower deployment',
  'models.form.gather.fits': 'fits',
  'models.form.gather.fits.domain': 'fits in {domain}',
  'models.form.gather.short':
    '{domain} is the roomiest and holds {available} of {needed}',
  'models.form.gather.noRoom': 'nothing at this level has room',
  'models.form.gather.unknown':
    'capacity unknown on {count} worker(s), so this cannot be checked',
  'models.form.gather.declare':
    'Fill in racks under the cluster’s “Topology” to unlock coarser levels.',
  'models.form.gather.largeGroup':
    'At this size at least about {percent}% of requests pair on the same host, whatever the topology. That is a floor derived from the replica count — the real share depends on how many machines the group ends up spread over, and is shown in the group summary once deployed. For KV transfer locality, consider several smaller disaggregated groups instead.',

  'models.form.gather.spanning':
    '{role} needs {gpus} GPUs and the widest machine in this cluster has {widest}, so each member takes whole machines: prefill and decode never share one, and on-host pairing is 0. The KV always crosses machines — what matters is which tier above keeps it inside.',

  'models.form.gather.checking': 'Checking what fits…',
  'models.form.gather.unavailable':
    'Could not check what fits right now, so only the default is offered.',
  'models.form.gather.retry': 'Retry',

  'models.form.groupSettings': 'Group Settings',
  'models.form.groupSettings.tips':
    'These cannot differ between roles: one value is applied to Prefill and Decode alike.',

  // Topology-aware gather tiers. One chain, root to leaf: the option list is
  // flat in chain order and the retreat line says what happens when a rung
  // does not fit. The `chain.*` group headings are gone with the second chain.
  'models.form.gather.goFill': 'Fill it in',
  'models.form.gather.infeasible.warning':
    'At current capacity this group cannot be placed; once saved it will wait until room frees up. Options: switch to “as close as possible” (may span hosts, slower KV transfer) · reduce replicas or GPUs per replica',
  'models.pd.membership.dynamic':
    'Supports dynamic scaling. GPUStack updates router members through the API without rebuilding the router for membership changes.',
  'models.pd.membership.restart':
    'Dynamic member updates are unavailable. GPUStack automatically rebuilds the router after scaling or member recovery/restarts. Service may be briefly unavailable and in-flight requests may fail.',
  'models.pd.membership.manual':
    'You manage this router. After scaling or member changes, update peer addresses and bootstrap metadata and restart the router when needed.',
  'models.pd.instance.delete.restart':
    'After recreating the member, GPUStack rebuilds the router. Service may be briefly unavailable and in-flight requests may fail.',
  'models.pd.instance.delete.manual':
    'GPUStack recreates the member. Update your router peer addresses and bootstrap metadata, and restart the router when needed.',
  'models.pd.membership.updating': 'Loading router members',
  'models.form.volumeMounts': 'Volume Mounts',
  'models.form.volumeMounts.tips.k8s':
    'Kubernetes PVC mounts reference an existing PVC in the workload namespace.',
  'models.form.volumeMounts.add': 'Add Volume Mount',
  'models.form.volumeMounts.type': 'Mount Type',
  'models.form.volumeMounts.type.hostPath': 'Host Path',
  'models.form.volumeMounts.type.pvc': 'Kubernetes PVC',
  'models.form.volumeMounts.hostPath': 'Host Path',
  'models.form.volumeMounts.hostPath.rootNotAllowed':
    'Root path / is not allowed as host path',
  'models.form.volumeMounts.claimName': 'PVC Name',
  'models.form.volumeMounts.claimName.invalid':
    'PVC name must be a valid DNS-1123 subdomain',
  'models.form.volumeMounts.subPath': 'Sub Path',
  'models.form.volumeMounts.subPath.invalid':
    'Sub path must be a relative path without .. segments',
  'models.form.volumeMounts.mountPath': 'Container Mount Path',
  'models.form.volumeMounts.mountPath.duplicate':
    'Container mount path must be unique',
  'models.form.volumeMounts.mountPath.reserved':
    'Container mount path conflicts with a reserved system path',
  'models.form.volumeMounts.path.absolute':
    'Path must be an absolute path starting with /',
  'models.form.volumeMounts.path.traversal':
    'Path cannot contain parent directory traversal (..)',
  'models.form.volumeMounts.pvc.k8sOnly':
    'Kubernetes PVC mounts are only supported on Kubernetes clusters',
  'models.form.volumeMounts.readOnly': 'Read-Only',
  'models.form.volumeMounts.role.tips':
    'Inherit deployment-level volume mounts or define a role-specific mount list.',
  'models.form.volumeMounts.role.inherit': 'Inherit',
  'models.form.volumeMounts.role.override': 'Override',
  'models.form.volumeMounts.role.overrideEmpty': 'Overridden (none)',
  'models.form.volumeMounts.role.inheritingCount':
    'Inheriting {count} deployment-level volume mount(s).',
  'models.form.volumeMounts.role.inheritingNone':
    'Inheriting deployment-level volume mounts (none configured).'
};
