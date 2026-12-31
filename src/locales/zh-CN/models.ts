export default {
  'models.filter.workersLoadFailed': 'Worker 加载失败。',
  'models.table.loadFailed': '无法加载部署列表。',
  'models.table.resourcesLoadFailed': '无法加载部分集群或 Worker 信息。',
  'models.table.resourcesForbidden': '你无权查看部分集群或 Worker 信息。',
  'models.table.delete.pending': '正在删除',
  'models.form.pd.preview.startup': '启动配置',
  'models.form.pd.preview.recipeConnector': '配方连接器',
  'models.form.pd.preview.routerCommandSource': '路由命令来源',
  'models.form.pd.preview.recipeMembership': '配方成员管理策略',
  'models.form.pd.preview.source.role': '角色覆盖',
  'models.form.pd.preview.source.backend_version': '后端版本',
  'models.form.pd.preview.source.backend_default': '后端默认值',
  'models.form.pd.preview.source.recipe': 'PD 配方',
  'models.form.pd.preview.source.image_entrypoint': '镜像入口',
  'models.form.pd.preview.membership.dynamic': '动态更新',
  'models.form.pd.preview.membership.restart': '成员变更时重启',
  'models.form.pd.preview.membership.manual': '手动更新',
  'models.form.pd.preview.savedRevisionChanged':
    '部署已有更新的已保存修订。请重新打开编辑页，查看新修订后再保存。',
  'models.form.pd.preview.conductorIncluded': '包含',
  'models.form.pd.preview.conductorAbsent': '不包含',
  'models.form.pd.preview.detailsTitle': 'PD 计划详情',
  'models.form.pd.preview.runtime': '运行组件',
  'models.form.pd.preview.launchCommand': '启动命令预览',
  'models.form.pd.preview.launchCommandNote':
    'IP、端口、模型路径和调度确定的并行度将在启动时自动补充，预览中不展示。',
  'models.form.pd.preview.checks': '兼容性检查',
  'models.form.pd.preview.checking': '正在检查兼容性…',
  'models.form.pd.preview.kvEventsRecipeUnavailable':
    '所选配方未提供 KV 事件选路。',
  'models.form.pd.preview.kvEventsTopologyUnavailable':
    '当前传输方案和分离角色的组合未提供 KV 事件选路。',
  'models.form.pd.preview.kvEventsPrefillRequired':
    'Prefill 镜像必须能发布 KV 事件，并提供订阅地址。请在 Prefill 页签选择支持这两项能力的镜像。',
  'models.form.pd.preview.kvEventsHelp':
    '启用前可预览 Router 的变化，以及是否增加辅助服务。',
  'models.form.pd.preview.kvEventsProposalRouterAndConductor':
    '当前默认的 {fromRouter} 在此环境下不支持 KV 事件选路。确认开启后，Router 将自动切换为 {toRouter}，并新增 KV Conductor 服务用于记录 Prefill 缓存位置。',
  'models.form.pd.preview.kvEventsProposalRouterSwitch':
    '当前默认的 {fromRouter} 在此环境下不支持 KV 事件选路。确认开启后，Router 将自动切换为 {toRouter}。',
  'models.form.pd.preview.kvEventsProposalConductorOnly':
    '确认开启 KV 事件选路后，将新增 KV Conductor 服务用于记录 Prefill 缓存位置。',
  'models.form.pd.preview.kvEventsProposalRouterVersion':
    '确认开启 KV 事件选路后，Router 将自动调整为兼容版本。',
  'models.form.pd.preview.hybridFallbackHelp':
    '当 Prefill 或 Decode 实例全部不可用时，MindIE-Motor 会将新请求路由到仍健康的实例。这些实例无需重启，即可在本地完成两个阶段。',
  'models.form.pd.preview.hybridFallbackRecipeUnavailable':
    '所选配方不支持混部回退。',
  'models.form.pd.preview.hybridFallbackRequiresAnyReady':
    '要求所有副本就绪时，无法启用混部回退。',
  'models.form.pd.preview.hybridFallbackProposalRouterSwitch':
    '确认后，Router 将从 {fromRouter} 切换为 {toRouter}，以启用混部回退。',
  'models.form.pd.preview.hybridFallbackProposalRouterAndConductor':
    '确认后，Router 将从 {fromRouter} 切换为 {toRouter}，以启用混部回退，并为 KV 事件选路添加 KV Conductor 服务。',
  'models.form.pd.preview.hybridFallbackProposalRouterVersion':
    '确认后，Router 将更新至支持混部回退的版本。',
  'models.form.pd.bindingRequired': '保存需要兼容的 PD 计划。',
  'models.form.pd.recipeDefault': '配方',
  'models.form.pd.backendDefault': '后端默认',
  'models.form.pd.userValue': '用户覆盖',
  'models.form.pd.preview.title': '配置评估',
  'models.form.pd.preview.satisfied': '兼容',
  'models.form.pd.preview.reviewWarning': '存在风险，请核对配置',
  'models.form.pd.preview.unresolvable': '无法生成配置',
  'models.form.pd.preview.mismatch': '配置有冲突',
  'models.form.pd.preview.needs_confirmation': '待核实',
  'models.form.pd.preview.versionUnconfirmed':
    '使用了自定义镜像，可能存在兼容性风险，请核对配置。',
  'models.form.pd.preview.versionUnverifiedRange':
    '所选版本超出已验证范围，可能存在兼容性风险，请核对配置。',
  'models.form.pd.preview.sglangEventsEngineUnverified':
    'SGLang KV 事件选路仅在官方 Runner 镜像上验证过，请核对配置。',
  'models.form.pd.preview.setting.backend': '后端',
  'models.form.pd.preview.setting.backend_version': '后端版本',
  'models.form.pd.preview.setting.image_name': '镜像',
  'models.form.pd.preview.setting.run_command': '启动命令',
  'models.form.pd.preview.setting.backend_parameters': '后端参数',
  'models.form.pd.preview.setting.env': '环境变量',
  'models.form.pd.preview.setting.features': '功能',
  'models.form.pd.preview.reason.versionMismatch':
    '版本 {version} 不满足要求（{constraint}），可能存在兼容性问题，请核对配置。',
  'models.form.pd.preview.reason.versionMismatchGeneric':
    '所选版本不满足配方要求，可能存在兼容性问题，请核对配置。',
  'models.form.pd.preview.reason.versionUnverifiedRangeDetail':
    '所选版本 {version} 超出已验证范围（{constraint}），可能存在兼容性风险，请核对配置。',
  'models.form.pd.preview.reason.requiredImageManifestMismatch':
    '当前配方需要经过验证的镜像摘要（{manifest}）。',
  'models.form.pd.preview.reason.requiredImageManifestMismatchGeneric':
    '当前配方需要经过验证的镜像摘要。',
  'models.form.pd.preview.reason.imageInputUnconfirmed':
    '请确认该模型支持 E/P/D 所需的图像输入。',
  'models.form.pd.preview.reason.featureUnavailable':
    '当前配方不支持以下功能：{features}。',
  'models.form.pd.preview.reason.featureUnavailableGeneric':
    '当前配方不支持所选功能。',
  'models.form.pd.preview.reason.backendMismatch':
    '所选推理引擎不支持当前传输方案。',
  'models.form.pd.preview.reason.imageUnresolved':
    '未能为此角色解析出可用镜像。',
  'models.form.pd.preview.reason.imageIdentityUnconfirmed':
    '镜像引用缺少已确认的摘要信息。',
  'models.form.pd.preview.reason.sglangGatewayCliUnconfirmed':
    '无法自动确认 SGLang Model Gateway 命令行参数。',
  'models.form.pd.preview.reason.routerBundleUnconfirmed':
    '无法自动确认 Router 入口命令与参数能力。',
  'models.form.pd.preview.reason.connectorDependencyMissing':
    '镜像缺少所需的 {transport} 依赖包。',
  'models.form.pd.preview.reason.connectorDependencyMissingGeneric':
    '镜像缺少所需的传输依赖包。',
  'models.form.pd.preview.reason.connectorDependencyUnconfirmed':
    '请确认镜像已包含 {transport} 依赖包。',
  'models.form.pd.preview.reason.connectorDependencyUnconfirmedGeneric':
    '请确认镜像已包含所需的传输依赖包。',
  'models.form.pd.preview.reason.routerKvEventsDiscoveryUnsupported':
    'Router 版本 {version} 不支持 KV 事件选路发现协议。',
  'models.form.pd.preview.reason.vllmKvEventsPrefillVersionRequired':
    'Router {router} 启用 KV 事件选路需要 vLLM 0.31.0 及以上的 Prefill 镜像。',
  'models.form.pd.preview.reason.featureCapabilityUnavailable':
    '功能「{feature}」缺少必需的镜像能力：{capabilities}。',
  'models.form.pd.preview.reason.featureCapabilityUnavailableGeneric':
    '当前镜像缺少此功能所需的能力。',
  'models.form.pd.preview.reason.pdRequired':
    '请先选择 PD 传输方案后再评估配置。',
  'models.form.pd.preview.reason.recipeUnavailable':
    '没有已发布的配方匹配当前选择的分离角色。',
  'models.form.pd.preview.reason.vendorMismatch':
    '集群中可用的加速器厂商与所选传输方案不匹配。',
  'models.form.pd.preview.reason.multipleVendors':
    '请为当前部署选择一个加速器厂商。',
  'models.form.pd.preview.reason.conductorWorkerUnconfirmed':
    '当前调度范围内没有具备可路由 IPv4 地址且支持 KV Conductor 运行时的就绪 Worker。',
  'models.form.pd.preview.reason.workerUnconfirmed':
    '当前调度范围内没有支持 PD 计划运行时的就绪 Worker。',
  'models.form.pd.preview.reason.motorEventsEngineRequirement':
    'Motor KV 事件选路需要官方 vLLM-Ascend {requirement} Runner 镜像。',
  'models.form.pd.preview.reason.motorEventsEnginePlatform':
    'Motor KV 事件选路需要兼容的 vLLM-Ascend Runner 镜像，请核对配置。',
  'models.form.pd.preview.reason.motorEventsEngineVersion':
    'Motor KV 事件选路需要 vLLM-Ascend {requirement}（当前版本：{version}），请核对配置。',
  'models.form.pd.preview.reason.motorEventsEngineVersionUnconfirmed':
    '无法确认 vLLM-Ascend 版本是否满足 Motor KV 事件选路要求（{requirement}），请核对配置。',
  'models.form.pd.preview.reason.motorEventsEngineUnverified':
    'Motor KV 事件选路仅在官方 vLLM-Ascend Runner 镜像上验证过，请核对配置。',
  'models.form.pd.preview.reason.conductorFeatureCustomTransport':
    '自定义传输方案下使用 KV Conductor 需要将 Router 设为 MindIE-Motor。',
  'models.form.pd.preview.reason.conductorFeatureRequired':
    'KV Conductor 需要搭配 MindIE-Motor 并开启 KV 事件选路。',
  'models.form.pd.preview.reason.motorEventsEngineSettingsUnsupported':
    'Motor KV 事件选路需要启用前缀缓存并使用部署默认分词器。',
  'models.form.pd.preview.reason.routerBundlePlatformMismatch':
    '未找到与引擎内置 Router 镜像兼容的 Worker。',
  'models.form.pd.preview.reason.routerImagePlatformMismatch':
    '所选 Router 镜像与目标 Worker 架构不兼容。',
  'models.form.pd.preview.reason.multipleArtifacts':
    '此角色匹配到多个 Runner 镜像，请缩小 Worker 调度范围。',
  'models.form.pd.preview.reason.bundledRouterVersionNotFound':
    '内置 Router 版本 {version} 不可用。',
  'models.form.pd.preview.reason.versionNotFound':
    '此角色不支持版本 {version}。',
  'models.form.pd.preview.reason.versionNotFoundGeneric':
    '所选版本对此角色不可用。',
  'models.form.pd.preview.reason.portConflict':
    '命名端口 {port} 与其他端口声明冲突。',
  'models.form.pd.preview.reason.portConflictGeneric':
    '存在冲突的命名端口声明。',
  'models.form.pd.preview.reason.unsupportedPortScope':
    '命名端口 {port} 需要实例级作用域。',
  'models.form.pd.preview.reason.unsupportedPortScopeGeneric':
    '命名端口需要实例级作用域。',
  'models.form.pd.preview.reason.invalidConnectorOverrideKey':
    '当前传输方案和角色要求保留 {key}={value}。',
  'models.form.pd.preview.reason.invalidConnectorOverride':
    '请为此角色仅设置一个 --kv-transfer-config JSON 对象。',
  'models.form.pd.preview.reason.imageAndVersion':
    '不能同时设置自定义镜像并固定后端版本。',
  'models.form.pd.preview.reason.vllmEventsManagedCommandRequired':
    'vLLM KV 事件选路需要使用托管的 Prefill 启动命令以暴露缓存元数据。',
  'models.form.pd.preview.reason.vllmEventsEnvUnsupported':
    'vLLM KV 事件选路要求使用完整 SHA-256 事件哈希和默认哈希种子。',
  'models.form.pd.preview.reason.vllmEventsConfigUnsupported':
    '请保留配方中的 KV 发布器、实时端点、重放端点与主题配置。',
  'models.form.pd.preview.reason.vllmEventsParamsUnsupported':
    'vLLM KV 事件选路要求开启 Prefill 扩缩容、指标及 sha256_cbor 缓存。',
  'models.form.pd.preview.reason.sglangEventsTokenizerMismatch':
    'SGLang KV 事件选路要求使用部署分词器并启用 Radix 缓存。',
  'models.form.pd.preview.reason.routerEntrypointUnverified':
    '该镜像缺少经过验证的 Router 入口命令与命令行能力记录。',
  'models.form.pd.preview.reason.routerCommandConflict':
    'Router 基础命令与参数 {flag} 冲突。',
  'models.form.pd.preview.reason.routerCommandConflictGeneric':
    'Router 基础命令与必需参数冲突。',
  'models.form.pd.preview.reason.unknownPort':
    'Router 命令引用了未声明的端口 {port}。',
  'models.form.pd.preview.reason.unknownPortGeneric':
    'Router 命令引用了未声明的端口。',
  'models.form.pd.preview.reason.routerIncompatible':
    '所选 Router 未声明兼容 {router}。',
  'models.form.pd.preview.reason.routerIncompatibleGeneric':
    '所选 Router 与当前传输方案不兼容。',
  'models.form.pd.preview.reason.motorRouterCommandExecutable':
    'Motor Router 启动命令必须以可执行程序开头。',
  'models.form.pd.preview.reason.motorCommandManaged':
    'Motor Coordinator 使用平台托管的配置与启动命令。',
  'models.form.pd.preview.reason.managedRouterCommandOverride':
    '完整自定义 Router 启动命令仅支持在自定义传输方案下使用。',
  'models.form.pd.preview.reason.routerImageRequired':
    '自定义传输方案下使用 MindIE-Motor Router 必须填写镜像名称。',
  'models.form.pd.preview.reason.motorArtifactUnverified':
    'Motor 需要经过验证的 Coordinator 镜像，请核对配置。',
  'models.form.pd.preview.reason.routerCommandRequired':
    '自定义传输方案需要填写 Router 启动命令。',
  'models.form.pd.preview.reason.sglangRouterBundleUnverified':
    '原生 SGLang Router 需要已验证的可执行程序。',
  'models.form.pd.preview.reason.routerKvEventsUnverified':
    'KV 事件选路需要经过验证的原生 vLLM Router 可执行程序。',
  'models.form.pd.preview.reason.epdNativeRouterRequired':
    'E/P/D 需要支持 --epd-config 且经过验证的原生 vLLM Router。',
  'models.form.pd.preview.reason.sglangGatewayMissing':
    '请使用包含 SGLang Model Gateway 的发布镜像。',
  'models.form.pd.preview.reason.conductorImageInvalid':
    '自定义后端的 KV Conductor 必须填写镜像名称。',
  'models.form.pd.preview.reason.conductorBindingManagedFlag':
    'KV Conductor 的 {flag} 必须使用 {expected}。',
  'models.form.pd.preview.reason.conductorBindingManagedPort':
    'KV Conductor 端口由 GPUStack 自动分配。',
  'models.form.pd.preview.reason.conductorArgumentUnsupported':
    '内置 KV Conductor 不支持参数 {flag}。',
  'models.form.pd.preview.reason.conductorArgumentUnsupportedGeneric':
    '内置 KV Conductor 不支持此参数。',
  'models.form.pd.preview.reason.conductorArgumentOptionPrefix':
    'KV Conductor 参数必须以选项标志开头。',
  'models.form.pd.preview.reason.conductorArgumentLiteral':
    'KV Conductor 参数必须使用字面值。',
  'models.form.pd.preview.reason.conductorArgumentPlaceholders':
    "KV Conductor 命令占位符仅支持 '{{worker_ip}}' 和 '{{port}}'。",
  'models.form.pd.preview.reason.conductorArgumentPositiveInt':
    'KV Conductor 参数 {flag} 需要一个正整数。',
  'models.form.pd.preview.reason.routerCatalogImageUnavailable':
    '没有兼容的 {router} 发布镜像。',
  'models.form.pd.preview.reason.routerCatalogImageUnavailableGeneric':
    '没有兼容的 Router 发布镜像。',
  'models.form.pd.preview.reason.routerCatalogStandaloneImageUnavailable':
    '没有已发布的 {router} 独立镜像。',
  'models.form.pd.preview.reason.routerCatalogStandaloneImageUnavailableGeneric':
    '没有已发布的独立 Router 镜像。',
  'models.form.pd.preview.reason.routerCatalogImageMultiple':
    '{router} 匹配到多个兼容的发布镜像，请缩小 Worker 调度范围或指定版本。',
  'models.form.pd.preview.reason.routerCatalogImageMultipleGeneric':
    '匹配到多个兼容的 Router 发布镜像，请缩小 Worker 调度范围或指定版本。',
  'models.form.pd.preview.reason.routerCommandParseError':
    'Router 启动命令格式无效：{detail}',
  'models.form.pd.preview.reason.conductorCatalogImageUnavailable':
    '没有兼容的 KV Conductor 发布镜像。',
  'models.form.pd.preview.reason.conductorCatalogImageNotPublished':
    '没有已发布的 KV Conductor 镜像。',
  'models.form.pd.preview.reason.conductorCatalogImageMultiple':
    'KV Conductor 匹配到多个兼容的发布镜像，请缩小 Worker 调度范围或指定版本。',
  'models.form.pd.preview.reason.conductorVersionUnsupported':
    'KV Conductor 从 MindIE-Motor 继承版本，不能单独设置后端版本。',
  'models.form.pd.preview.reason.conductorBackendUnsupported':
    'KV Conductor 从 MindIE-Motor 继承后端，不能单独选择其他后端。',
  'models.form.pd.preview.reason.conductorImageBlank':
    'KV Conductor 镜像名称不能为空。',
  'models.form.pd.preview.reason.conductorImageRouterRequired':
    '启动 KV Conductor 需要有效的 MindIE-Motor Router 镜像。',
  'models.form.pd.preview.reason.conductorImageUnavailable':
    'KV Conductor 需要解析出 MindIE-Motor 镜像，或显式填写镜像名称。',
  'models.form.pd.preview.reason.conductorCommandExecutableRequired':
    'KV Conductor 启动命令必须以可执行程序开头。',
  'models.form.pd.preview.reason.conductorCommandParseError':
    'KV Conductor 启动命令格式无效：{detail}',
  'models.form.pd.preview.reason.conductorEnvInvalid':
    "KV Conductor 环境变量仅支持字面值或 '{{worker_ip}}/{{port}}'，且不能覆盖 CPU 隔离设置。",
  'models.form.pd.preview.reason.invalidGpuSelector':
    'GPU 选择器无效：{detail}',
  'models.form.pd.preview.reason.invalidGpuSelectorGeneric': 'GPU 选择器无效。',
  'models.form.pd.preview.reason.epdRequiresTopology':
    'Encoder 角色需要选择 E/P/D 分离角色。',
  'models.form.pd.preview.reason.epdRequiresEncoder':
    'E/P/D 需要配置一个 Encoder 角色。',
  'models.form.pd.preview.reason.epdRequiresRouter':
    'E/P/D 需要配置一个 Router 角色。',
  'models.form.pd.preview.reason.epdNoRecipe':
    '传输方案「{mode}」暂无可用的 E/P/D 配方。',
  'models.form.pd.preview.reason.encoderUnsupportedFeatures':
    'Encoder 不支持扩展 KV 缓存或推测解码。',
  'models.form.pd.preview.reason.disaggregationLoraUnsupported':
    'PD 分离部署暂不支持 LoRA 适配器。',
  'models.form.pd.preview.reason.disaggregationScheduledScalingUnsupported':
    'PD 分离部署不支持定时扩缩容。',
  'models.form.pd.preview.reason.sglangRouterFamilyPinUnsupported':
    '请先选择具体的 SGLang Router 组件后再固定版本。',
  'models.form.pd.preview.reason.routerSingleReplica':
    'Router 角色的副本数必须为 1。',
  'models.form.pd.preview.reason.conductorSingleReplica':
    'KV Conductor 角色的副本数必须为 1。',
  'models.form.pd.preview.reason.conductorCpuOnly':
    'KV Conductor 仅使用 CPU，不能配置 GPU 或模型引擎参数。',
  'models.form.pd.preview.reason.customCacheUnsupported':
    '自定义 PD 模式不能与 GPUStack 托管的扩展 KV 缓存同时启用。',
  'models.form.pd.preview.reason.igwGlobalPolicy':
    '启用 --enable-igw 的 vLLM Router 使用全局路由策略，请将 {flags} 替换为 --policy。',
  'models.form.pd.preview.reason.backendCannotDisaggregate':
    '后端 {backends} 不支持 PD 分离部署。',
  'models.form.pd.preview.reason.roleBackendModeMismatch':
    '角色「{role}」使用的后端「{backend}」与传输方案「{mode}」不兼容。',
  'models.form.roles.encoder': 'Encoder',
  'models.form.pd.backendCommand': '后端命令',
  'models.form.pd.platformBinding': '平台绑定',
  'models.form.pd.restoreDefault': '恢复默认值 {key}',
  'models.form.pd.runnerImage': '随 Runner 提供',
  'models.form.pd.imageSource.runner': 'Runner',
  'models.form.pd.imageSource.roleCatalog': '角色镜像目录',
  'models.form.pd.imageSource.standalone': '独立镜像',
  'models.form.pd.imageSource.backendVersion': '后端版本',
  'models.form.pd.imageSource.backendDefault': '后端默认',
  'models.form.pd.imageSource.custom': '自定义',
  'models.form.pd.imageSource.motorCatalog': 'MindIE-Motor',
  'models.form.pd.preview.topology': '分离角色',
  'models.form.pd.preview.kvEvents': 'KV 事件选路',
  'models.form.pd.preview.hybridFallback': '混部回退',
  'models.form.pd.preview.epdUnavailable':
    '此传输方案暂无已发布的 E/P/D 配方。',
  'models.form.pd.preview.epdImageUnsupported':
    '自动检测提示该模型可能不支持 E/P/D 所需的图像输入。',
  'models.form.pd.preview.epdRequirements': '请选择支持图像输入的模型。',
  'models.form.pd.preview.legacy': '此服务端仅提供传输方案建议。',
  'models.form.pd.preview.failed': '兼容性检查失败，请重试。',
  'models.form.pd.preview.standaloneImage': '独立镜像',
  'models.form.roles.kvConductor': 'KV Conductor',
  'models.form.roles.conductor.scheduletype':
    '为此 CPU 角色选择兼容的 Worker。自动调度支持 Worker 标签。',
  'models.form.roles.conductor.description':
    'GPUStack 在 CPU 上运行此服务，为 MindIE-Motor 记录 Prefill 的 KV 缓存位置。',
  'models.form.roles.conductor.imageSource': '镜像来源',
  'models.form.roles.conductor.imageAuto': '使用 MindIE-Motor 镜像（自动）',
  'models.form.roles.conductor.imageAutoHint': '自动复用 MindIE-Motor 镜像。',
  'models.form.roles.conductor.customImage': '自定义镜像',
  'models.form.roles.conductor.runCommand.placeholder':
    "留空使用默认入口命令；'{{'worker_ip'}}' 和 '{{'port'}}' 为可选（省略时自动追加，填写时直接渲染）",
  'models.form.roles.conductor.runCommand.tips':
    "可选。留空将使用 KV Conductor 默认启动命令。可按需包含 '{{'worker_ip'}}' 与 '{{'port'}}' 模板，省略时由 GPUStack 自动追加。",
  'models.form.roles.router.type': 'Router 类型',
  'models.form.roles.router.imageSource': '镜像来源',
  'models.form.roles.router.imageAuto': '自动',
  'models.form.roles.router.customImage': '自定义镜像',
  'models.form.roles.router.imageAutoHint': '根据所选 PD 方案自动解析镜像。',
  'models.form.roles.router.command.customImage.placeholder':
    '留空使用 Router 默认入口命令，或填写自定义启动命令以覆盖',
  'models.form.roles.router.command.customImage.tips':
    '可选。留空将使用该 Router 类型的默认入口命令，也可输入自定义命令进行覆盖。',
  'models.form.roles.router.command.motor.placeholder':
    '留空默认执行 python3 -m motor.coordinator.main',
  'models.form.roles.router.command.motor.tips':
    '可选。留空将使用 MindIE-Motor Coordinator 默认入口命令；coordinator.json 仍由 GPUStack 自动管理。',
  'models.instance.workloads.state.pending': '等待中',
  'models.instance.workloads.state.running': '运行中',
  'models.instance.workloads.state.stopped': '已停止',
  'models.instance.workloads.state.failed': '失败',
  'models.instance.workloads.state.unknown': '未知',
  'models.instance.workloads.localDPSize': '本地 DP 数：{count}',
  'models.instance.workloads.logicalDPSize': '逻辑 DP 数：{count}',
  'models.instance.workloads.apiReady': 'API 就绪',
  'models.instance.workloads.apiNotReady': 'API 未就绪',
  'models.instance.workloads.apiUnknown': 'API 就绪状态未知',
  'models.instance.workloads': 'Workload / rank',
  'models.instance.workloads.pending': '等待 Workload 登记',
  'models.instance.monitor.rank': '监控 DP {rank}',
  'models.instance.monitor.engine': '监控共享 Engine',
  'models.instance.monitor.smg': '监控 SMG（attempt {attempt}）',
  'models.instance.monitor.logicalDP': '监控逻辑 DP',
  'models.instance.monitor.logicalRank': '逻辑 DP {rank} · 共享 Engine',
  'models.instance.monitor.logicalHint':
    '逻辑 DP 筛选共享 Engine；缺少原生 dp_rank 的指标可能显示 No data。',
  'models.instance.monitor.target': '监控 Worker {worker} 上的 R{run}',
  'models.form.external.conflict': '只能启用一种数据并行负载均衡模式。',

  'models.scaling.paused': '已暂停',
  'models.scaling.waiting': '等待定时伸缩',
  'models.scaling.resume': '恢复调度',
  'models.scaling.pause.tip':
    '暂停部署并保留定时计划。恢复后将按当前时间执行计划。',
  'models.scaling.resume.tip':
    '定时部署恢复后将按当前时间执行计划。窗口外的目标副本数可能仍为 0。',

  'models.scaling.manual.confirm':
    '此操作将关闭相关部署的定时伸缩，并保留基线副本数和规则。是否继续？',
  'models.button.deploy': '部署模型',
  'models.button.exportYaml': '导出 YAML',
  'models.button.importYaml': '导入 YAML',
  'models.form.yamlFile': 'YAML 文件',
  'models.import.checking': '正在校验…',
  'models.import.hint.nothing': '当前内容里没有可导入的部署',
  'models.import.pickFile': '选择 YAML 文件',
  'models.import.empty.title': '导入 YAML 文件',
  'models.import.empty.description':
    '选择一个描述部署的文件。导入前会先比对，差异会完整列出，确认后才会写入。',
  'models.import.cluster.target': '目标集群',
  'models.import.cluster.follow': '跟随文件',
  'models.import.loaded': '{count} 个部署 · 与 {cluster} 集群现状一致',
  'models.import.loaded.hint':
    '这份文档与 {cluster} 集群的现状一致，没有要写入的内容。',
  'models.import.counts':
    '{count} 个部署 · 导入到 {cluster} · {changes} 项变更',
  'models.import.parsed': '{count} 个部署',
  'models.import.fieldsDoc': '字段说明',
  'models.import.nav.invalid': '无法导入',
  'models.import.scope.whole': '整篇文档',
  'models.import.scope.wholeShort': '整篇',
  'models.import.pane.current': '集群现状 · 只读',
  'models.import.pane.draft': '待导入内容 · 可编辑',
  'models.import.pane.absent': '集群里没有同名部署',
  'models.import.pane.none': '集群里没有匹配的部署',
  'models.import.pane.allNew': '这些全是新增部署，不会替换任何现有部署',
  'models.import.pane.waiting': '尚无可对比的内容',
  'models.import.entry': '第 {index} 个部署',
  'models.import.errors.title': '{count} 个部署存在配置错误',
  'models.import.errors.position': '{current}/{total}',
  'models.import.errors.previous': '上一条',
  'models.import.errors.next': '下一条',
  'models.import.summary':
    '将新建 {create} 个，更新 {update} 个，{unchanged} 个无变化。',
  'models.import.summary.replaces': '更新会按文件内容整体替换。',
  'models.import.action.create': '新建',
  'models.import.action.update': '更新',
  'models.import.action.unchanged': '无变化',
  'models.import.yaml.revalidate': '重新校验',
  'models.import.changes': '{count} 项变更',
  'models.import.blocked': '{count} 个部署无法导入，修正后才能提交。',
  'models.import.pd.unresolved': '导入前请先完成 PD 部署计划的预检。',
  'models.import.pd.title': '确认 PD 部署计划',
  'models.import.pd.confirm': '导入时将保存以下已预览的计划。',
  'models.import.overwrite.title': '确认导入',
  'models.import.overwrite.confirm':
    '以下 {count} 个已有部署将被文件内容整体替换，文件里没写的设置会恢复默认值。',
  'models.import.overwrite.rest':
    '另将新建 {create} 个部署，{unchanged} 个无变化。',
  'models.import.invalid': '文件无法导入。请修正以下问题，系统会重新校验。',
  'models.title': '模型',
  'models.title.edit': '编辑模型',
  'models.title.duplicate': '克隆模型',
  'models.table.models': '模型',
  'models.table.name': '模型名称',
  'models.form.source': '来源',
  'models.form.repoid': '仓库 ID',
  'models.form.repoid.desc': '只支持 .gguf 格式',
  'models.form.filename': '文件名',
  'models.form.replicas': '副本数',
  'models.form.selector': '选择器',
  'models.form.env': '环境变量',
  'models.form.configurations': '配置',
  'models.form.tabs.basic': '基本信息',
  'models.form.tabs.pd': 'PD 分离配置',
  'models.form.tabs.performance': '性能',
  'models.form.tabs.scheduling': '调度',
  'models.form.tabs.advanced': '高级',
  'models.form.s3address': 'S3 地址',
  'models.form.partialoffload.tips':
    '启用 CPU 卸载后，GPU 不足时 GPUStack 会自动使用 CPU 内存。请确保推理后端已正确配置为混合 CPU+GPU 或纯 CPU 推理。',
  'models.form.distribution.tips':
    '允许在单个节点资源不足时，将部分计算卸载到一个或多个远程节点。',
  'models.openinplayground': '在 Playground 中打开',
  'models.instances': '实例',
  'models.table.replicas.edit': '调整副本数',
  'model.form.ollama.model': 'Ollama 模型',
  'model.form.ollamaholder': '请选择或输入模型名称',
  'model.deploy.sort': '排序',
  'model.deploy.search.placeholder': '按 <kbd>/</kbd> 开始搜索模型',
  'model.form.ollamatips':
    '提示：以下为 GPUStack 预设的 Ollama 模型，请选择你想要的模型或者直接在右侧表单 【{name}】 输入框中输入你要部署的模型。',
  'models.sort.name': '名称',
  'models.sort.size': '大小',
  'models.sort.likes': '点赞量',
  'models.sort.trending': '趋势',
  'models.sort.downloads': '下载量',
  'models.sort.updated': '更新时间',
  'models.search.result': '{count} 个结果',
  'models.data.card': '模型简介',
  'models.available.files': '可用文件',
  'models.viewin.hf': '在 Hugging Face 中查看',
  'models.viewin.modelscope': '在 ModelScope 中查看',
  'models.architecture': '架构',
  'models.search.noresult': '未找到相关模型',
  'models.search.nofiles': '无可用文件',
  'models.search.networkerror': '网络连接异常!',
  'models.search.hfvisit': '请确保您可以访问',
  'models.search.unsupport': '暂不支持该模型，部署后可能无法使用',
  'models.form.categories': '模型类别',
  'models.form.scheduletype': '调度方式',
  'models.form.scheduletype.auto': '自动',
  'models.form.scheduletype.manual': '手动',
  'models.form.scheduletype.gpu': '指定 GPU',
  'models.form.scheduletype.gpuType': '指定 GPU 类型',
  'models.form.scheduletype.auto.tips':
    '自动根据当前资源情况部署模型实例到合适的 GPU 上。',
  'models.form.scheduletype.manual.tips': '可指定模型实例部署的 GPU。',
  'models.form.gpuallocation': 'GPU 分配',
  'models.form.gpumode.full': '整卡',
  'models.form.gpumode.slicing': '切分',
  'models.form.gpuType.noSlicedCapacity':
    '该 GPU 类型没有可切分的容量，请选择其他 GPU 类型。',
  'models.form.gpuType.noPartitionProfile':
    '该 GPU 类型没有可用的切分规格，请选择其他 GPU 类型。',
  'models.form.manual.schedule': '手动调度',
  'models.table.gpuindex': 'GPU 序号',
  'models.table.vgpu': 'vGPU',
  'models.table.vgpu.slice': '{memory}% 显存 / {cores}% 算力',
  'models.table.backend': '后端',
  'models.table.acrossworker': '跨节点推理',
  'models.table.cpuoffload': 'CPU 卸载',
  'models.table.layers': '层',
  'models.form.backendSwitch.title': '更换推理后端？',
  'models.form.backendSwitch.description':
    '更换推理后端会重置后端参数、自定义镜像和运行命令。环境变量将被清空或替换为新后端的默认值。',
  'models.form.backend': '后端',
  'models.form.backend_parameters': '后端参数',
  'models.form.backend_parameters.sglang.parserReplacement':
    'SGLang 1.0 已移除这个工具调用解析器名称，请改用 {replacement}。',
  'models.form.backend_parameters.priorityScheduling.tips':
    '在引擎中开启优先级调度。开启「启用请求优先级」后，GPUStack 会自行让引擎以优先级调度启动；这里写了调度策略，则以这里的为准。',
  'models.instance.params.configured': '用户配置',
  'models.instance.params.autoInjected': '自动注入参数',
  'models.search.gguf.tips':
    'GGUF 模型用 llama-box（支持 Linux, macOS 和 Windows）。',
  'models.search.vllm.tips':
    ' 非 GGUF 的语音模型用 vox-box，其它非 GGUF 的模型用 vLLM（仅支持 x86 Linux）。',
  'models.search.voxbox.tips': '若需部署语音模型取消勾选。',
  'models.form.ollamalink':
    '在 <a href="https://www.ollama.com/library" target="_blank">Ollama Library</a> 中查找',
  'models.form.backend_parameters.llamabox.placeholder':
    '例如，--ctx-size=8192（参数名和值用 = 号或空格分隔）',
  'models.form.backend_parameters.vllm.placeholder':
    '例如，--max-model-len=8192（参数名和值用 = 号或空格分隔）',
  'models.form.backend_parameters.router.placeholder':
    '例如，--prefill-policy=cache_aware（参数名和值用 = 号或空格分隔）',
  'models.form.backend_parameters.sglang.placeholder':
    '例如，--context-length=8192（参数名和值用 = 号或空格分隔）',
  'models.form.backend_parameters.vllm.tips':
    '更多 {backend} 参数说明查看<a href={link} target="_blank">这里</a>。',
  'models.logs.pagination.prev': '上一 {lines} 行',
  'models.logs.pagination.next': '下一 {lines} 行',
  'models.logs.pagination.last': '最后一页',
  'models.logs.pagination.first': '第一页',
  'models.logs.pagination.jump': '跳转到指定页',
  'models.form.localPath': '本地路径',
  'models.form.filePath': '模型路径',
  'models.form.backendVersion': '后端版本',
  'models.form.backendVersion.tips':
    '固定以使用期望的 {backend} 版本 {version}，在线环境会自动创建虚拟环境安装对应版本的 {backend}。在 GPUStack 升级后也将保持固定的后端版本。{link}',
  'models.form.customImage': '自定义镜像',
  'models.form.customImage.entry': '使用自定义镜像…',
  'models.form.customImage.backToVersion': '切换至版本选择',
  'models.form.customImage.tips':
    '使用自定义 {backend} 镜像替代目录版本。GPUStack 不再按 runner 目录校验该镜像，请确认它支持目标设备和分布式部署方式。',
  'models.form.customRunCommand.tips':
    '内置后端只填写启动参数，不包含可执行文件；GPUStack 仍会追加主机、端口，并在适用时追加分布式推理参数。',
  'models.form.gpuselector': 'GPU 选择器',
  'models.form.backend.llamabox':
    '用于 GGUF 格式模型，支持 Linux, macOS 和 Windows。',
  'models.form.backend.vllm':
    '内置支持 NVIDIA、AMD、昇腾、海光、摩尔线程、天数智芯、沐曦和平头哥 PPU 设备。',
  'models.form.backend.voxbox': '仅支持 NVIDIA GPU 和 CPU。',
  'models.form.backend.mindie': '仅支持昇腾 NPU。',
  'models.form.backend.sglang':
    '内置支持 NVIDIA、AMD、昇腾、摩尔线程、沐曦和平头哥 PPU 设备。',
  'models.form.search.gguftips':
    '当 macOS 或 Windows 作节点时勾选 GGUF（搜索语音模型时取消勾选）',
  'models.form.button.addlabel': '添加标签',
  'models.filter.category': '按类别过滤',
  'models.list.more.logs': '查看更多',
  'models.catalog.release.date': '发布日期',
  'models.localpath.gguf.tips.title': 'GGUF 格式模型',
  'models.localpat.safe.tips.title': 'safetensors 格式模型',
  'models.localpath.shared.tips.title': '分片的 GGUF 格式模型',
  'models.localpath.gguf.tips': '指向模型文件，例如 /data/models/model.gguf。',
  'models.localpath.safe.tips':
    '指向包含 .safetensors, config.json 文件的模型目录，例如 /data/models/model。',
  'models.localpath.chunks.tips':
    '指向模型第一个分片文件，例如 /data/models/model-00001-of-00004.gguf。',
  'models.form.replicas.tips': '多副本数实现 { api } 接口推理请求的负载均衡。',
  'models.table.list.empty': '暂无已部署模型',
  'models.table.list.getStart':
    '<span style="margin-right: 5px;font-size: 13px;">一键部署</span><span style="font-size: 14px;font-weight: 700">DeepSeek-R1-Distill-Qwen-1.5B</span><span style="margin-left: 5px;font-size: 13px;">立即使用！</span>',
  'models.table.llamaAcrossworker': 'Llama-box 跨节点',
  'models.table.vllmAcrossworker': 'vLLM 跨节点',
  'models.form.releases': '版本',
  'models.form.moreparameters': '参数说明',
  'models.table.vram.allocated': '分配显存',
  'models.table.vram.workers': '{n} 节点',
  'models.instance.workergpu': '{n} 节点 / {m} 卡',
  'models.instance.mainworker': '主节点（Main）',
  'models.instance.worker': '运行节点',
  'models.instance.workerip': '节点 IP:端口',
  'models.form.backend.warning':
    '当前后端不支持 GGUF 格式模型。请在“推理后端”中添加一个支持 GGUF 的后端。',
  'models.form.backend.warning.gguf':
    '请确认当前使用的自定义后端已支持 GGUF 格式模型。',
  'models.form.ollama.warning': '部署 Ollama 模型后端使用 llama-box。',
  'models.form.backend.warning.llamabox':
    '要使用 llama-box 后端，请指定模型文件的完整路径（例如：<span style="font-weight: 700">/data/models/model.gguf</span>）。对于分片模型，请提供第一个分片的路径（例如：<span style="font-weight: 700">/data/models/model-00001-of-00004.gguf</span>）。',
  'models.form.keyvalue.paste':
    '粘贴多行文本，每行包含一个键值对，键和值之间用 = 号分隔，不同的键值对之间用换行符分隔。',
  'models.form.files': '个文件',
  'models.table.status': '状态',
  'models.form.validationPolicyUnavailable': '无法加载引擎兼容性检查策略。',
  'models.form.skipEngineValidation': '跳过引擎兼容性检查',
  'models.form.skipEngineValidation.tips':
    '命中的引擎兼容性规则将显示为警告。资源和平台限制仍然生效，引擎可能无法启动。',
  'models.form.roles.inheritModel': '继承模型设置',
  'models.engineValidation.warning': '引擎兼容性警告',
  'models.form.deployAnyway': '仍然部署',
  'models.form.evaluationBlocked': '无法部署此配置，请检查模型参数和可用资源。',
  'models.form.submit.anyway': '仍然提交',
  'models.form.evaluating': '评估模型兼容性中...',
  'models.form.incompatible': '检测到不兼容',
  'models.form.nativeAnthropicApi': '原生 Anthropic API',
  'models.form.nativeAnthropicApi.tips':
    '当推理服务自身实现了 Anthropic Messages API（如较新版本的 vLLM）时开启，/v1/messages 请求将被原样转发。保持关闭时 /v1/messages 仍然可用，但会先转换为 /v1/chat/completions。',
  'models.form.restart.onerror': '错误时重启',
  'models.form.restart.onerror.tips': '当发生错误时，将自动尝试恢复。',
  'models.form.requestPriorityMode': '启用请求优先级',
  'models.form.requestPriorityMode.tips':
    '为部署的每个 vLLM / SGLang 引擎开启优先级调度，并由网关按调用方的优先级档位调度请求。在运行中的部署上修改会重启其实例。需要 vLLM 0.9.2+ 或 SGLang 0.5.3+；更早版本的引擎不会开启优先级调度，请求也不带优先级。',
  'models.form.check.params': '正在校验配置...',
  'models.form.check.pdResourceEstimate': '资源估算',
  'models.form.check.passed': '兼容性检查通过',
  'models.form.check.claims': '该模型大约需要消耗 {vram} 显存和 {ram} 内存。',
  'models.form.check.claims2': '该模型大约需要消耗 {vram} 显存。',
  'models.form.check.claims3': '该模型大约需要消耗 {ram} 内存。',
  'models.form.check.claims.group':
    '该部署组大约需要消耗 {vram} 显存和 {ram} 内存。',
  'models.form.check.claims.role': '{role} × {replicas}：每副本约 {vram} 显存',
  'models.form.check.claims.role.total':
    '{role} × {replicas}：合计约 {vram} 显存',
  'models.form.check.claims.role.ram': '{role} × {replicas}：合计约 {ram} 内存',
  'models.form.update.tips': '更改仅在删除并重新创建实例后生效。',
  'models.table.download.progress': '进度',
  'models.table.button.apiAccessInfo': 'API 接入信息',
  'models.table.button.apiAccessInfo.tips': `当您需要将本模型与第三方应用集成时，请使用以下信息：接入地址、模型名称和 API 密钥。这些信息是确保外部系统能正确连接并调用模型服务的关键凭证。`,
  'models.table.apiAccessInfo.endpoint': '接入地址',
  'models.table.apiAccessInfo.modelName': '模型名称',
  'models.table.apiAccessInfo.apikey': 'API 密钥',
  'models.table.apiAccessInfo.openaiCompatible': 'OpenAI 兼容',
  'models.table.apiAccessInfo.anthropicCompatible': 'Anthropic 兼容',
  'models.table.apiAccessInfo.jinaCompatible': 'Jina 兼容',
  'models.table.apiAccessInfo.gotoCreate': '去创建',
  'models.search.parts': '{n} 个文件',
  'models.search.evaluate.error': '评估过程中发生了错误：',
  'models.ollama.deprecated.title': '弃用通知',
  'models.ollama.deprecated.current':
    '<span class="bold-text">当前版本（v0.6.1）：</span>Ollama 模型目前仍可使用。',
  'models.ollama.deprecated.upcoming':
    '<span class="bold-text">即将发布的版本（v0.7.0）：</span>Ollama 模型源将在 UI 中被移除。',
  'models.ollama.deprecated.following':
    '<span class="bold-text">在 v0.7.0 更新后：</span> 所有先前部署的模型仍将正常运行。',
  'models.ollama.deprecated.issue':
    '参见 GitHub 上的问题 <a href="https://github.com/gpustack/gpustack/issues/1979" target="_blank">#1979</a>。',
  'models.ollama.deprecated.notice': `Ollama 模型来源自 v0.6.1 起已被弃用。更多信息请参见相关的 <a href="https://github.com/gpustack/gpustack/issues/1979" target="_blank">GitHub 问题</a>。`,
  'models.backend.mindie.310p':
    'Ascend 310P 仅支持 FP16，需要设置 --dtype=float16。',
  'models.form.gpuCount': '每副本 GPU 数量',
  'models.form.gpuType': 'GPU 类型',
  'models.form.optimizeLongPrompt': '优化长提示',
  'models.form.enableSpeculativeDecoding': '启用推测解码',
  'models.form.check.clusterUnavailable': '当前集群不可用',
  'models.form.check.otherClustersAvailable':
    '可用的集群有: {clusters}。请切换集群。',
  'models.button.accessSettings': '访问设置',
  'models.table.accessScope': '访问范围',
  'models.table.accessScope.all': '所有用户',
  'models.table.userSelection': '用户选择',
  'models.button.accessSettings.tips': '访问设置的更改将在一分钟后生效。',
  'models.table.userSelection.tips': '管理员用户默认可以访问所有模型。',
  'models.table.filterByName': '按用户名筛选',
  'models.table.admin': '管理员',
  'models.table.noselected': '未选择用户',
  'models.table.users.all': '所有用户',
  'models.table.users.selected': '已选用户',
  'models.table.nouserFound': '未找到用户',
  'models.form.performance': '性能',
  'models.form.gpus.notfound': '未找到 GPU',
  'models.form.gpus.loadFailed': 'GPU 清单加载失败。',
  'models.form.extendedkvcache': '启用扩展 KV 缓存',
  'models.form.chunkSize': '缓存分块大小',
  'models.form.maxCPUSize': 'CPU 缓存最大占用 (GiB)',
  'models.form.remoteURL': '远程存储地址',
  'models.form.remoteURL.tips':
    '参考 <a href="https://docs.lmcache.ai/api_reference/configurations.html" target="_blank">配置文档</a> 配置。',
  'models.form.runCommandPlaceholder':
    '例如，vllm serve Qwen/Qwen2.5-1.5B-Instruct',
  'models.accessSettings.public': '公开',
  'models.accessSettings.authed': '认证用户',
  'models.accessSettings.allowedUsers': '指定用户',
  'models.accessSettings.public.tips':
    '公开后，任何人无需认证即可访问，可能存在数据泄露风险。',
  'models.table.button.deploy': '立即部署',
  'models.form.backendVersion.holder': '输入或选择一个版本',
  'models.form.gpusperreplica': '每副本 GPU 数量',
  'models.form.gpusAllocationType': 'GPU 分配方式',
  'models.form.gpusAllocationType.auto': '自动',
  'models.form.gpusAllocationType.custom': '自定义',
  'models.form.gpusAllocationType.auto.tips':
    '系统自动计算每个副本的 GPU 数量，默认是 2 的幂，不超过选择的 GPU 数量。',
  'models.form.gpusAllocationType.custom.tips':
    '您可以指定每个副本的 GPU 数量。',
  'models.mymodels.status.inactive': '已停止',
  'models.mymodels.status.degrade': '未就绪',
  'models.mymodels.status.active': '可用',
  'models.form.kvCache.tips':
    '扩展 KV 缓存和推测解码需要 vLLM 或 SGLang 引擎。请选择兼容的后端。',
  'models.form.kvCache.tips2': '需要 vLLM 或 SGLang 引擎。',
  'models.form.kvCache.backend': '缓存后端',
  'models.form.kvCache.local': '进程内缓存',
  'models.form.kvCache.service.tips':
    '仅列出与部署位于同一集群且与所选后端兼容的缓存服务。',
  'models.form.kvCache.shared.compatibleBackends':
    '缓存服务需要 vLLM 或 SGLang 引擎。',
  'models.kvCache.degraded.tips': '该实例的共享缓存未生效',
  'models.kvCache.endpointDead.tips':
    '该实例启动时接入的共享缓存当前不可用，重启实例以恢复',
  'models.kvCache.service': '缓存服务',
  'models.kvCache.hitRate': '外部缓存命中率（{window}）',
  'models.kvCache.hitRate.window': '1 小时',
  'models.form.scheduling': '调度',
  'models.form.scaling': '定时伸缩',
  'models.form.scaling.enable': '启用定时伸缩',
  'models.form.scaling.enable.tips':
    '在周期性时间窗口内调整副本数（例如白天多、夜间少）。不在任何窗口内时，模型回落到所配置的副本数作为基线。',
  'models.form.scaling.tz.note':
    '调度时间使用服务器统一时区（GPUSTACK_TIMEZONE，默认取服务器时区）。',
  'models.form.scaling.rules': '规则',
  'models.form.scaling.cron': 'Cron 表达式',
  'models.form.scaling.useCron': '使用 CRON 表达式',
  'models.form.scaling.repeat': '重复周期',
  'models.form.scaling.repeat.daily': '每天',
  'models.form.scaling.repeat.weekdays': '工作日（周一至周五）',
  'models.form.scaling.repeat.weekends': '周末（周六、周日）',
  'models.form.scaling.repeat.weekly': '每周',
  'models.form.scaling.repeat.monthly': '每月',
  'models.form.scaling.repeat.cron': 'CRON',
  'models.form.scaling.weekdaysLabel': '星期',
  'models.form.scaling.monthdaysLabel': '日期',
  'models.form.scaling.startTime': '开始时间',
  'models.form.scaling.endTime': '结束时间',
  'models.form.scaling.time.hour': '时',
  'models.form.scaling.time.minute': '分',
  'models.form.scaling.crossDay': '次日结束',
  'models.form.scaling.nextDayBadge': '+1 天',
  'models.form.scaling.timezone': '时区',
  'models.form.scaling.tz.all': '所有调度均使用 {tz} 时区',
  'models.form.scaling.duration': '时长',
  'models.form.scaling.durationUnit': '时间单位',
  'models.form.scaling.windowReplicas': '窗口内副本数',
  'models.form.scaling.unit.minutes': '分钟',
  'models.form.scaling.unit.hours': '小时',
  'models.form.scaling.unit.days': '天',
  'models.form.scaling.startCron': '窗口开始',
  'models.form.scaling.endCron': '窗口结束',
  'models.form.scaling.baseline': '基线副本数',
  'models.form.scaling.baseline.tips': '当前时间不在任何窗口内时使用的副本数。',
  'models.form.scaling.baselineNote':
    '上方填写的 Replicas 将作为基线副本数（Baseline）——当前时间不在任何时段窗口内时使用该副本数。',
  'models.form.scaling.preview.unavailable':
    '无法预览此表达式，原始内容保持不变。',
  'models.form.scaling.draft.title': '请处理未保存的计划草稿',
  'models.form.scaling.draft.discard':
    '无法确认草稿有效。请继续编辑，或放弃更改并关闭计划。放弃后将恢复原配置；没有原配置时不保存计划。',
  'models.form.scaling.draft.edit': '继续编辑',
  'models.form.scaling.cron.required': '请输入 cron 表达式',
  'models.form.scaling.cron.fiveFields': '仅支持 5 段：分 时 日 月 周',
  'models.form.scaling.cron.invalid': '无效的 cron 表达式',
  'models.form.scaling.meaning': '摘要',
  'models.form.scaling.summary.monthDays': '{days} 号',
  'models.form.scaling.freq.minute': '每分钟',
  'models.form.scaling.freq.hour': '每小时一次',
  'models.form.scaling.freq.day': '每天一次',
  'models.form.scaling.freq.week': '每周一次',
  'models.form.scaling.freq.month': '每月一次',
  'models.form.scaling.freq.year': '每年一次',
  'models.form.scaling.next': '下一个窗口：',
  'models.form.scaling.current': '当前窗口：',
  'models.form.scaling.addRule': '添加规则',
  'models.form.scaling.removeRule': '删除规则',
  'models.form.scaling.rules.invalid':
    '请检查每条规则的 cron 表达式、副本数和时长。',
  'models.form.scaling.rules.required': '请至少添加一条规则，或关闭定时伸缩。',
  'models.form.scaling.hint':
    '每条规则在开始时间开启一个窗口，持续设定的时长，期间维持其副本数；不在任何窗口内时，模型使用上方的基线副本数。窗口重叠时，以最近开始的窗口为准。',
  'models.form.scaling.conflict':
    '冲突：开始时间相同（{times}）的规则副本数不同。请改用相同的副本数，或使用不同的开始时间。',
  'models.form.scaling.overlap':
    '重叠：时间窗（{times}）有重叠；重叠处以最近开始的规则为准。',
  'models.form.ramRatio': '内存与显存比例',
  'models.form.ramSize': '内存最大占用 (GiB)',
  'models.form.ramRatio.tips':
    'KV 缓存在系统内存与 GPU 显存之间的比例。例如设置为 2.0 表示系统内存中可缓存的数据量是显存的两倍。',
  'models.form.ramSize.tips': `KV 缓存在系统内存中的最大值。当设置该值时，将覆盖 "{content}" 的配置。`,
  'models.form.chunkSize.tips':
    '每个 KV 缓存块包含的 token 数量。数值越大可提升吞吐量，但也会增加内存占用。',
  'models.form.mode': '模式',
  'models.form.algorithm': '算法',
  'models.form.draftModel': '草稿模型',
  'models.form.numDraftTokens': '草稿生成 Token 数',
  'models.form.ngramMinMatchLength': 'N-gram 最小匹配长度',
  'models.form.ngramMaxMatchLength': 'N-gram 最大匹配长度',
  'models.form.mode.throughput': '吞吐',
  'models.form.mode.latency': '延迟',
  'models.form.mode.baseline': '标准',
  'models.form.mode.throughput.tips': '在高并发请求下优化吞吐性能。',
  'models.form.mode.latency.tips': '在低并发请求下优化响应延迟。',
  'models.form.mode.baseline.tips':
    '以完整（原始）精度运行，并优先保证兼容性。',
  'models.form.draftModel.placeholder': '请选择或输入草稿模型',
  'models.form.draftModel.tips':
    '可填写本地路径（如 /path/to/model），或从 Hugging Face、ModelScope 选择模型（如 Tengyunw/qwen3_8b_eagle3）。系统将根据主模型来源自动匹配；主模型为本地路径时，使用模型库所用的仓库。对应 vLLM 的 model（--spec-model）、SGLang 的 --speculative-draft-model-path。',
  'models.form.algorithm.tips':
    '对应 vLLM 的 method（--spec-method）、SGLang 的 --speculative-algorithm。其他算法按后端的名称原样传入，如 dflash；指定草稿模型时，vLLM 可以从草稿模型的配置中读取算法。',
  'models.form.numDraftTokens.tips':
    '对应 vLLM 的 num_speculative_tokens（--spec-tokens）、SGLang 的 --speculative-num-draft-tokens。留空时由后端决定。',
  'models.form.quantization': '量化',
  'models.form.backend.custom': '用户定义',
  'models.form.rules.nameWithRoute':
    '启用模型路由时，名称必须以字母开头。长度不超过 63 个字符，只能包含字母、数字、点（.）、下划线（_）和连字符（-），且必须以字母或数字结尾。',
  'models.form.rules.name':
    '长度不超过 63 个字符，只能包含字母、数字、点（.）、下划线（_）和连字符（-），且必须以字母或数字开头和结尾。',
  'models.catalog.button.explore': '浏览更多模型',
  'models.catalog.precision': '精度',
  'models.form.gpuPerReplica.tips': '输入自定义数值',
  'models.form.generic_proxy': '启用通用代理',
  'models.form.enableModelRoute': '启用模型路由',
  'models.form.enableModelRoute.tips':
    '创建与部署同名的模型路由。部署名称必须以字母开头。',
  'models.form.generic_proxy.tips':
    '启用通用代理后可支持访问非 OpenAI-API 标准的 URI 路径。',
  'models.form.generic_proxy.button': '通用代理',
  'models.accessControlModal.includeusers': '显示用户',
  'models.table.genericProxy':
    '使用以下路径前缀，并在请求头 <span class="bold-text">X-GPUStack-Model</span> 或请求体中的 model 字段设置模型名称后访问该模型。该路径的所有子路径请求会被转发到推理后端。',
  'models.form.backendVersion.deprecated': '已弃用',
  'models.accessSettings.public.desc': '任何人无需认证即可访问。',
  'models.accessSettings.authed.tips': '平台内所有已认证用户可访问。',
  'models.accessSettings.allowedUsers.tips': '仅允许选定的特定用户访问。',
  'models.form.backendVersions.tips': `如需使用更多版本，请前往{link}页面并编辑对应的后端以添加版本。`,
  'models.catalog.nogpus.tips': '所选集群中没有兼容该模型的 GPU。',
  'models.form.modelfile.notfound':
    '你指定的模型文件路径在 GPUStack Server 节点上不存在。建议在 GPUStack Server 节点和 GPUStack 节点上使用相同的模型文件路径，这有助于 GPUStack 做出更优的调度与决策。',
  'models.form.readyWorkers': '节点就绪',
  'models.form.maxContextLength': '最大上下文长度',
  'models.form.backend.helperText': '该社区后端暂未启用，部署后将自动启用',
  'models.table.instance.benchmark': '运行基准测试',
  'models.table.modelView': '模型列表',
  'models.table.instanceView': '实例列表',
  'models.table.category': '类别',
  'models.instance.currentRun': '当前运行',
  'models.instance.previousRun': '上一次运行',
  'models.instance.startHistory': '运行记录',
  'models.instance.startHistory.tips':
    '显示上一次因错误自动重启之前的那次运行的日志。',
  'models.instance.logs.waiting': '正在等待日志生成…',
  'models.instance.logs.waitTimeout': '等待日志超时，请重试。',
  'models.instance.logs.workerUnreachable': '无法连接到 Worker。',
  'models.instance.logs.workerTimeout': '请求 Worker 超时。',
  'models.instance.logs.historyUnavailable': '所选历史轮次的日志已不可用。',
  'models.instance.logs.historyChanged':
    '实例已重启，当前 Worker 无法继续读取原先选定的历史日志。',
  'models.instance.logs.emptySnapshot': '此次运行没有日志输出。',
  'models.instance.logs.requestFailed': '无法读取实例日志。',
  'models.instance.logs.downloading': '正在下载… {size}',
  'models.instance.logs.downloadingPercent': '正在下载… {percent}%',
  'models.form.lora.label': 'LoRA 适配器',
  'models.form.lora.add': '添加 LoRA 适配器',
  'models.form.lora.select': '选择 LoRA',
  'models.form.lora.name': 'LoRA 名称',
  'models.form.lora.rule.empty': '输入不能为空',
  'models.form.lora.rule.duplicate': 'LoRA name 不能重复',
  // Model catalog source configuration
  'models.catalog.source.title': '模型库来源',
  'models.catalog.source.empty.hint':
    '你自己的 URL 会完整替换官方模型库；文档中写上 include_platform_entries: true 时，改为叠加在官方内容之上。',
  'models.catalog.source.official':
    '在随本版本打包的内置模型库之上，跟随 GPUStack 发布的官方模型库。',

  // --- Prefill/decode disaggregation ---
  'models.form.pd.enable': '启用',
  // Why the server derived no transport. Keyed by `PDModeUnresolvedCode`;
  // the server also sends English prose, which is rendered only when this
  // catalog has no entry for the code it sent.
  'models.form.pd.unresolved.vendor_not_in_cluster':
    '集群里没有 {vendor} 加速卡（现有：{vendors}）。',
  'models.form.pd.unresolved.vendors_unknown':
    '还没读到集群的加速卡信息，暂时无法推导传输方案。',
  'models.form.pd.unresolved.no_built_in_recipe':
    '没有内置方案覆盖 {backend} × {vendors}。可改用「自定义」传输方案，自行提供连接参数。',
  'models.form.pd.unresolved.multiple_vendors':
    '集群里有多种加速卡都能承载这一组（{vendors}），而 PD 组不能跨厂商。请指定一种。',
  'models.form.pd.unresolved.no_preferred_recipe':
    '有多个方案都适用，但没有一个被标为首选。',
  'models.form.pd.unresolved.thisEngine': '该引擎',
  'models.form.pd.enable.tips':
    '将预填充（Prefill）与解码（Decode）拆分到不同实例，代价是多一跳网络与一次 KV 传输。并发低、prompt 短或前缀命中率很高时，聚合部署通常更快。建议先跑一轮基准再决定。',
  'models.form.pd.mode': '传输方案',
  'models.form.pd.mode.tips':
    '连接态参数（connector、端口、对端地址）全部由所选模式推导，无需手工配置。',
  'models.form.pd.mode.custom.tips':
    '自定义模式不会自动配置 PD 连接。请自行设置各角色的 KV 传输参数、互联端口和对端地址。',
  'models.form.pd.mode.backend.mismatch':
    '需要 {targets}，当前引擎是 {backend}。跨角色混用引擎请选「自定义」模式。',
  'models.form.pd.mode.runtime.mismatch':
    '需要 {runtime} 加速卡，{scope, select, partition{所选分区} other{当前集群}}只有 {vendors}。',
  'models.form.pd.mode.only.custom':
    '当前引擎与加速卡组合没有内置配方。仍可用「自定义」模式：连接器、端口与握手变量由你自己填写。',
  'models.form.pd.vendor': '加速卡厂商',
  'models.form.pd.vendor.tips':
    '当前集群有多个厂商的加速卡可以承载这个组，而 PD 组不能跨厂商 —— KV 传输通道不同。请选择部署到哪个分区。',
  'models.form.pd.replicas.moved': 'PD 部署的副本数由各角色分别设置。',
  'models.form.pd.disabled.gguf':
    'PD 分离仅支持 vLLM / SGLang 引擎，当前模型为 GGUF 格式。',
  'models.form.pd.disabled.backend':
    'PD 分离仅支持 vLLM / SGLang 引擎。其他引擎可通过「自定义」模式使用。',
  'models.form.pd.disabled.schedule':
    'PD 部署暂不支持定时伸缩，请通过各角色的副本数调整。',
  'models.form.pd.igwStagePolicy':
    'IGW 的两个阶段都使用 --policy。现有的 --prefill-policy 和 --decode-policy 不生效。',
  'models.form.pd.lora.cleared':
    '当前暂不支持 PD 分离与 LoRA 同时使用。已关闭 LoRA 配置，保存后生效。',
  'models.form.pd.scheduling.cleared':
    'PD 部署按角色配置 GPU 与调度策略，已清空模型级选择，请按需在各角色中重新配置。',
  'models.form.pd.cache.cleared':
    'PD 部署下 KV 缓存按角色配置，模型级设置已清空 —— 请在角色配置中为需要的角色单独选择。',
  'models.form.roles': '角色配置',
  'models.form.roles.prefill': 'Prefill',
  'models.form.roles.decode': 'Decode',
  'models.form.roles.router': 'Router',
  'models.form.roles.override': '自定义',
  'models.form.roles.inherited': '继承',
  'models.form.roles.backend.inherit': '继承上层',
  'models.form.roles.group.backend': '引擎与镜像',
  'models.form.roles.group.parameters': '引擎参数与环境变量',
  'models.form.roles.group.scheduling': '资源与调度',
  'models.form.roles.group.backend.tips': '不改就跟随模型的引擎与镜像。',
  'models.form.roles.group.scheduling.tips':
    '不改就由调度器按上面的拓扑亲和性决定落在哪些卡上。',
  'models.form.roles.group.cache': '共享 KV 缓存',
  'models.form.roles.replicas': '副本数',
  'models.form.roles.router.command.custom.placeholder':
    '输入完整 Router 命令，或留空复用后端定义',
  'models.form.roles.router.command.custom.tips':
    '请填写完整命令，或复用所选后端定义中的命令。',
  'models.form.roles.router.command.priority':
    '命令优先级：当前角色 → 后端版本 → 后端默认 → PD 方案。继承上层配置时，不继承父级推理命令。',
  'models.form.roles.router.command.help': '模板说明与示例',
  'models.form.roles.router.command.title': 'Router 命令模板',
  'models.form.roles.router.command.examples': '命令示例',
  'models.form.roles.router.command.variables': '变量说明',
  'models.form.roles.router.command.copy': '复制示例',
  'models.form.roles.router.command.example.current': '当前 PD 方案的启动命令',
  'models.form.roles.router.command.example.generic': '逐个传入端点',
  'models.form.roles.router.command.example.join': '逗号分隔的端点列表',
  'models.form.roles.router.command.example.note':
    '将完整示例复制到「执行命令」。P/D 地址会在引擎就绪后自动填入。',
  'models.form.roles.router.command.example.generic.note':
    '这是自定义 CLI 的写法示意，请将 your-router 和 flags 替换为镜像内实际程序及参数。',
  'models.form.roles.router.command.vars.workerIp':
    '当前 Router 所在 Worker 的 IP 地址。',
  'models.form.roles.router.command.vars.port':
    '分配给当前 Router 的服务端口，服务应监听此端口。',
  'models.form.roles.router.command.vars.ports':
    'Router 的命名端口。所选 PD 方案分配了 Prometheus 端口时才可使用。',
  'models.form.roles.router.command.vars.peers':
    '当前组内全部就绪端点的列表（包含多实例）。请用 for 遍历，for 中的列表名不额外包裹花括号。',
  'models.form.roles.router.command.vars.peerUrl':
    '循环中当前端点的 HTTP URL。遍历 decode 时可使用 d.url。',
  'models.form.roles.router.command.vars.peerAddress':
    '循环中当前端点的 IP 地址和服务端口。',
  'models.form.roles.router.command.vars.peerPorts':
    '当前端点的命名端口，bootstrap 仅在所选 PD 方案分配该端口时可用。',
  'models.form.roles.router.command.vars.urls':
    '对应端点的 URL 字符串列表。需先 join，再将整个表达式放在输出花括号中；不能直接输出整个列表。',
  'models.form.roles.router.command.vars.modelName':
    '部署对外提供服务时使用的模型名称。',
  'models.form.roles.router.command.syntax':
    '支持变量、单层 for 循环和 join。未知变量会被拒绝；缺少运行时值时无法启动。',
  'models.form.roles.router.command.membership':
    '引用 P/D 端点的命令会在成员变化时重新展开并重启 Router；静态地址需手动维护。',
  'models.form.roles.router.routeArgs': '路由参数',
  'models.form.roles.router.routeArgs.tips':
    '这里显示 Router 的启动参数。回填值可以编辑或删除，占位符在启动时解析。',
  'models.form.roles.router.locality':
    '仅 CPU，由系统就近 Prefill / Decode 自动选择 Worker',
  'models.form.roles.router.workerAllocation': 'Worker 分配',
  'models.form.roles.router.workerSelect': 'Worker 选择器',
  'models.form.roles.router.scheduletype.tips':
    '自动：在满足节点选择器的机器里，优先选已经跑着本组 Prefill / Decode 的那台。手动：直接指定一台 Worker。',
  'models.form.roles.router.workerSelector.tips':
    '按标签缩小候选范围。仍会在匹配到的机器里优先选离本组 Prefill / Decode 最近的。',
  'models.form.roles.cache.tips': '连接方式与优先级顺序由系统推导，无需配置。',
  'models.form.pd.mode.custom.confirm.title': '切换到自定义模式？',
  'models.form.pd.mode.custom.confirm.reason':
    '自定义模式不能与 GPUStack 管理的 KV 缓存同时使用。',
  'models.form.pd.mode.custom.confirm.effects':
    '切换后，模型及所有角色的缓存配置将调整为：',
  'models.form.pd.mode.custom.confirm.disable': '关闭 KV 缓存',
  'models.form.pd.mode.custom.confirm.clear': '清空缓存配置',
  'models.form.pd.mode.custom.confirm.save': '修改将在保存模型后生效。',
  'models.form.pd.mode.custom.confirm.ok': '关闭缓存并切换',
  'models.form.roles.cache.custom.conflict':
    '自定义 PD 模式下需在引擎参数中自行提供 --kv-transfer-config，不能同时选择缓存服务。',
  'models.state.pending': '等待中',
  'models.state.pending.noReadyInstances':
    '目前没有就绪的实例。请查看各实例的状态以了解详情。',
  'models.state.partial': '部分就绪',
  'models.state.running': '运行中',
  'models.state.error': '异常',
  'models.form.speculativeDecoding': '推测解码',
  'models.pd.tag': 'PD',
  'models.pd.roles.detail': '各角色状态',
  'models.pd.degraded.cache': '部分成员未挂载共享 KV 缓存，展开实例可见原因。',
  'models.pd.degraded.ratio': '就绪成员少于请求数量，当前以降低的容量服务。',
  'models.pd.degraded.hybridFallback':
    '部署正在以混部回退模式提供服务，仍可用的引擎角色在本地完成 Prefill 和 Decode 两个阶段。',
  'models.form.roles.override.empty':
    '该组当前没有任何值，将按「继承模型级配置」保存。至少填写一项才能保持为自定义。',
  'models.form.pd.mode.cleared': '关闭 PD 分离时已清空 PD 模式，请重新选择。',
  'models.form.pd.engineVersion.below':
    '该 PD 模式支持的后端版本为 {range}，当前选择的内置版本为 {version}。仍可部署，但可能启动失败或运行异常。',
  'models.form.pd.inProcessVersion.below':
    'PD 搭配 in process 缓存支持的后端版本为 {range}，当前选择的内置版本为 {version}。仍可部署，但可能启动失败或运行异常。',
  'models.form.pd.cacheServiceVersion.below':
    'PD 搭配 {provider} cache service 支持的后端版本为 {range}，当前选择的内置版本为 {version}。仍可部署，但可能启动失败或运行异常。',
  'models.pd.degraded.pairing':
    '没有任何 prefill 与 decode 成员在同一台机器上，因此每次 KV 传输都要走网络。在没有 RDMA 的链路上，这通常比不做分离更慢。请至少让一对同机，或为两个角色选择同一台机器上的 GPU。',
  'models.pd.degraded.gather': '未达拓扑目标：成员实际分布比要求的更松',
  'models.pd.degraded.scaleOut':
    '本组在严格模式下被限制在同一个拓扑域内，要新增的成员尚未被放置。已有成员仍在正常服务，停下来的是扩容。该成员的状态信息会说明是什么挡住了它；据此可在域内腾出空位、把拓扑约束改为宽松，或把副本数调回原值。',
  'models.pd.degraded.engineVersion':
    '当前固定的引擎版本低于所选 PD 方案声明支持的版本范围。这是允许的 —— 自建镜像可能带有私有版本号 —— 但方案所依赖的行为可能并不存在：例如 SGLang 低于 0.5.7 时，缩容下线的成员无法注销，仍会继续接收流量。',
  'models.pd.degraded.pairingUnverified':
    'GPUStack 无法确认 Prefill 和 Decode 的部分设置是否满足配对要求。常见情形是一个角色显式指定了某项配对参数的值，另一个角色沿用引擎默认值（如 --max-model-len、--block-size 或 --kv-cache-layout），或由引擎自动选择参数值（如一个角色将 --dtype 设为 auto，另一个设为 float16）。\n\n部署可继续，对于上述情况，请为两个角色显式设置具体值，以便 GPUStack 校验。',
  'models.pd.degraded.pairingTP':
    '按成员实际拿到的卡重新算出的有效张量并行度，违反了该 PD 方案声明的方向：NIXL 要求 decode 不窄于 prefill，昇腾 Mooncake 要求 prefill 不窄于 decode。准入阶段查不出来 —— 一个既不固定卡、也不写 --tensor-parallel-size 的角色，在落位之前根本没有数可查。请在两个角色上都设置 --tensor-parallel-size，或给它们符合方案要求的卡数。',
  'models.pd.admission.infeasible':
    '当前可用算力放不下这一组（需要 {required}，可用 {available}）。可减少副本数、换用切分卡型，或增加节点。',
  'models.pd.ratio.waiting': '配比 {configured}（当前 {current}，等待 {role}）',
  'models.instance.draining.tips':
    '正在停止实例；全部 Workload 停止前保留实例记录。',
  'models.pd.group.restarting.brief': '重启中…',
  'models.pd.group.restarting.progress':
    '等待全部旧 Workload 停止后重建通信组，当前 {ready}/{total} 就绪。',
  'models.pd.group.restart.confirm':
    '此修改需要重启整个 PD 组：将先停止全部 {total} 个实例，再以新配置重建，期间该模型不可用。',
  'models.pd.instance.stale': '该实例使用旧版配置，重启整组后生效。',
  'models.pd.stale': '配置已变更，需重启部署生效。',
  'models.pd.recreation.paused':
    '配置已变更，错误实例的自动重启和缺失实例的自动重建已暂停。请先停止部署，等待所有实例移除后，再启动部署以应用新配置。',
  'models.pd.instance.delete.stale':
    '该 PD 部署的配置尚待重启生效。删除此实例后不会自动重建。请重启整个部署，以应用配置并恢复副本。',
  'models.restart.failed': '重启模型失败。',
  'models.stale.tag': '待重启',
  'models.pd.group.id': '组',
  'models.pd.ratio': '配比',
  'models.form.roles.managed': '系统托管',
  'models.form.roles.managed.tips':
    '这个角色启动时使用的参数和环境变量。回填值可以编辑或删除。',
  'models.form.roles.managed.params.tips':
    '这个角色的引擎启动参数。回填值可以编辑或删除。',
  'models.form.roles.managed.env.tips':
    '这个角色的环境变量。回填值可以编辑或删除。',
  'models.form.roles.env.mode': '角色环境变量模式',
  'models.form.roles.env.merge': '继承并覆盖',
  'models.form.roles.env.replace': '只用本角色变量',
  'models.form.roles.resources': '资源',
  'models.form.roles.resources.cpu': 'CPU（核）',
  'models.form.roles.resources.memory': '内存（GiB）',
  'models.form.roles.cpuonly': '仅使用 CPU',

  'models.form.gather.title': '拓扑亲和性',
  'models.form.gather.target.auto': '自动',
  'models.form.gather.target.auto.tips': '选传输最快的可行位置',
  'models.form.gather.target.host': '同 Worker',
  'models.form.gather.target.host.tips': 'Prefill / Decode 在同一个 Worker',
  'models.form.gather.target.layer': '同{layer}',
  'models.form.gather.target.tips':
    '希望这组成员之间的传输链路不低于哪一档。同一加速器域的传输快于同机柜，因此跨机柜的域也算满足。Router 不占卡，不参与此约束。',
  'models.form.gather.unmet': '放不下时',
  'models.form.gather.unmet.prefer': '仍然部署',
  'models.form.gather.unmet.prefer.tips':
    '退到次优位置，并在模型上标记「未达拓扑目标」',
  'models.form.gather.unmet.must': '拒绝部署',
  'models.form.gather.unmet.must.tips': '不给出一个更慢的部署',
  'models.form.gather.fits': '放得下',
  'models.form.gather.fits.domain': '{domain} 放得下',
  'models.form.gather.short':
    '最大的 {domain} 只能放 {available}，需要 {needed}',
  'models.form.gather.noRoom': '这一档没有任何域放得下',
  'models.form.gather.unknown': '{count} 台 worker 容量读不到，这一档无法判断',
  'models.form.gather.declare': '在集群「拓扑」里填机柜后，可以选更粗的档次。',
  'models.form.gather.largeGroup':
    '这个规模下至少约 {percent}% 的请求会落在同一台机上，与拓扑和上面的选择都无关。这是按副本数算的下界 —— 真实比例取决于这个组最终摊在几台机器上，部署后可在组摘要里看到。若追求 KV 传输局部性，考虑部署多个较小的分离组。',

  'models.form.gather.spanning':
    '{role} 需要 {gpus} 张卡，而这个集群最宽的机器有 {widest} 张 —— 每个成员会占满整台机器，P 与 D 不会共享机器，同机配对为 0。KV 必然跨机，此时要看的是上面的拓扑档次把它限制在哪一层。',

  'models.form.gather.checking': '正在检查放得下哪一档…',
  'models.form.gather.unavailable':
    '暂时查不到放得下哪一档，所以只给出默认项。',
  'models.form.gather.retry': '重试',

  'models.form.groupSettings': '组级设置',
  'models.form.groupSettings.tips':
    '这些无法按角色区分：同一个值会同时作用于 Prefill 和 Decode。',

  // Topology-aware gather tiers. One chain, root to leaf: the option list is
  // flat in chain order and the retreat line says what happens when a rung
  // does not fit. The `chain.*` group headings are gone with the second chain.
  'models.form.gather.goFill': '去填',
  'models.form.gather.infeasible.warning':
    '按当前容量此组将无法部署；保存后组会一直等待，直到有空位。可选：改成「尽量靠近」（会跨机，KV 传输变慢）· 降低副本或每副本卡数',
  'models.pd.membership.dynamic':
    '支持动态扩缩容。GPUStack 通过 API 更新 Router 成员，无需因成员变化重建 Router。',
  'models.pd.membership.restart':
    '不支持动态成员更新。扩缩容、成员重建或重启后，GPUStack 会自动重建 Router；期间服务可能短暂不可用，正在处理的请求可能中断。',
  'models.pd.membership.manual':
    '此 Router 由你维护。扩缩容或成员变化后，请更新成员地址和 bootstrap 信息，必要时重启 Router。',
  'models.pd.instance.delete.restart':
    '补建成员后，GPUStack 会重建 Router；期间服务可能短暂不可用，正在处理的请求可能中断。',
  'models.pd.instance.delete.manual':
    'GPUStack 会补建成员。请同步更新你维护的 Router 的成员地址和 bootstrap 信息，必要时重启 Router。',
  'models.pd.membership.updating': '正在加载 Router 成员',
  'models.form.volumeMounts': '卷挂载',
  'models.form.volumeMounts.tips.k8s':
    'Kubernetes PVC 挂载需引用工作负载命名空间下已存在的 PVC。',
  'models.form.volumeMounts.add': '添加卷挂载',
  'models.form.volumeMounts.type': '挂载类型',
  'models.form.volumeMounts.type.hostPath': '宿主机路径',
  'models.form.volumeMounts.type.pvc': 'Kubernetes PVC',
  'models.form.volumeMounts.hostPath': '宿主机路径',
  'models.form.volumeMounts.hostPath.rootNotAllowed':
    '不能将根目录 / 作为宿主机挂载路径',
  'models.form.volumeMounts.claimName': 'PVC 名称',
  'models.form.volumeMounts.claimName.invalid':
    'PVC 名称必须符合 DNS-1123 规范',
  'models.form.volumeMounts.subPath': '子路径',
  'models.form.volumeMounts.subPath.invalid':
    '子路径必须为相对路径且不能包含 ..',
  'models.form.volumeMounts.mountPath': '容器挂载路径',
  'models.form.volumeMounts.mountPath.duplicate': '容器挂载路径不能重复',
  'models.form.volumeMounts.mountPath.reserved':
    '容器挂载路径与系统保留目录冲突',
  'models.form.volumeMounts.path.absolute': '路径必须是以 / 开头的绝对路径',
  'models.form.volumeMounts.path.traversal': '路径不能包含上级目录引用（..）',
  'models.form.volumeMounts.pvc.k8sOnly': '仅 Kubernetes 集群支持挂载 PVC',
  'models.form.volumeMounts.readOnly': '只读挂载',
  'models.form.volumeMounts.role.tips':
    '默认继承部署级卷挂载，也可为该角色单独覆盖挂载列表。',
  'models.form.volumeMounts.role.inherit': '继承',
  'models.form.volumeMounts.role.override': '覆盖',
  'models.form.volumeMounts.role.overrideEmpty': '已覆盖为空',
  'models.form.volumeMounts.role.inheritingCount':
    '当前继承部署级的 {count} 项卷挂载。',
  'models.form.volumeMounts.role.inheritingNone':
    '当前继承部署级卷挂载（暂未配置）。'
};
