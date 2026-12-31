export default {
  'settings.enterValue': '请输入 {name}',
  'settings.general.description':
    '管理部署默认值、Server 日志级别、基准测试归档和内容更新源。',
  'settings.authentication.description': '配置单点登录方式和用户属性映射。',
  'settings.observability.description':
    '设置链路追踪和日志的导出目标，以及 Loki 日志查询地址。',
  'settings.priorityClasses.description':
    '管理请求的优先级档位，数值越大，优先级越高。',
  'settings.general': '常规与排障',
  'settings.server_external_url': 'Server 外部访问地址',
  'settings.server_external_url.description':
    '用于登录回调和集群访问。留空时需单独配置 CAS 回调地址。重启所有 Server 后生效。',
  'settings.system_default_container_registry': '系统默认镜像仓库',
  'settings.system_default_container_registry.description':
    '省略协议，留空使用默认仓库。集群配置优先。已有 Worker 需重启，后续部署才会使用新仓库。',
  'settings.general.basic': '常规设置',
  'settings.troubleshooting': '日志排障',
  'settings.debug': '调试模式',
  'settings.log_level': 'Server 日志级别',
  'settings.server_logging.description':
    '调试模式对应 DEBUG 或 TRACE，关闭后恢复 INFO。修改会在几秒内同步到所有 Server，不影响 Worker。',
  'settings.invalidExternalUrl':
    '请输入 HTTPS 基址，不要包含凭据、查询参数或片段。',
  'settings.invalidRegistry':
    '请输入域名、IP、localhost 或带端口的主机名，可附加项目路径。不要包含协议或凭据。',
  'settings.provider_test_egress_allowlist.section': '模型提供商出口白名单',
  'settings.provider_test_egress_allowlist': '允许的 CIDR、IP 或主机名',
  'settings.provider_test_egress_allowlist.description':
    '服务端测试模型提供商和 AI 助手直连时，默认拒绝访问私有网络、回环及内网地址。可在此添加需要放行的内网 CIDR、IP 或域名（回车或逗号分隔）。云元数据地址始终被拒绝。',
  'settings.provider_test_egress_allowlist.strict': '严格白名单模式',
  'settings.provider_test_egress_allowlist.strict.description':
    '开启后仅允许访问白名单中的目标和内置官方默认地址，未列入的自定义公网端点也会被拒绝。',
  'settings.provider_test_egress_allowlist.strictSummary': '严格模式',
  'settings.provider_test_egress_allowlist.strictWarning':
    '严格模式会阻止未列入白名单的自定义公网端点（例如 Azure OpenAI、AWS Bedrock 等），如需使用请一并加入白名单。',
  'settings.invalidEgressAllowlist':
    '请输入合法的 IP、CIDR 或纯主机名（最多 256 项），不要包含协议、端口、路径、通配符、云元数据网段或 0.0.0.0/0。',
  'settings.partialSave': '部分设置已保存。请检查未保存的项目后重试。',
  'settings.generalReview':
    '部署已解除接管。请核对并保存，原配置才会重新启用。',
  'settings.reviewSave': '确认并保存',
  'settings.restart_required': '请重启所有 Server 使新地址生效。',
  'settings.authentication': '认证与 SSO',
  'settings.observability': '可观测性',
  'settings.trace_export': 'Trace 导出',
  'settings.log_export': 'Log 导出',
  'settings.log_query': 'Loki 查询',
  'settings.basic': '基本信息',
  'settings.identity': '身份提供商',
  'settings.mapping': '用户属性映射',
  'settings.mappingHint':
    '填写身份提供商返回的属性名。留空时沿用协议的默认规则。',
  'settings.enableSSO': '启用单点登录',
  'settings.localLogin':
    '本地登录仍可使用。启用单点登录或切换身份源前，请先在另一个浏览器窗口验证本地管理员账号能登录。',
  'settings.provider': '认证协议',
  'settings.external_auth_provider_name': '登录按钮名称',
  'settings.external_auth_default_inactive': '新用户默认未激活',
  'settings.inactiveHint': '首次登录的新用户需要管理员激活。',
  'settings.oidc_issuer': 'Issuer URL',
  'settings.oidc_client_id': 'Client ID',
  'settings.oidc_client_secret': 'Client Secret',
  'settings.oidc_redirect_uri': '回调地址',
  'settings.oidc_pkce': '启用 PKCE',
  'settings.pkceHint': '使用 S256 校验授权码。',
  'settings.oidc_skip_userinfo': '跳过 UserInfo',
  'settings.skipHint': '从 ID Token 获取用户属性。',
  'settings.saml_idp_entity_id': 'IdP Entity ID',
  'settings.saml_idp_server_url': 'IdP SSO URL',
  'settings.saml_idp_logout_url': 'IdP 登出 URL',
  'settings.saml_idp_x509_cert': 'IdP 签名证书',
  'settings.saml_sp_entity_id': 'SP Entity ID',
  'settings.saml_sp_acs_url': 'SP ACS URL',
  'settings.saml_sp_slo_url': 'SP SLO URL',
  'settings.saml_sp_x509_cert': 'SP 证书',
  'settings.saml_sp_private_key': 'SP 私钥',
  'settings.saml_sp_attribute_prefix': '属性前缀',
  'settings.signing': '单点登出与 SP 签名（可选）',
  'settings.cas_server_url': 'CAS Server URL',
  'settings.cas_callback_url': 'CAS 回调地址',
  'settings.cas_validate_endpoint': '票据校验路径',
  'settings.callbackRequired':
    '请填写在身份提供商登记的 HTTPS 回调地址，使用站点域名，避免使用回环地址。',
  'settings.registerCallback': '请将此地址登记到身份提供商。',
  'settings.casCallback':
    '请登记此回调地址并允许动态参数 gpustack_cas_state。从与回调地址同域的 HTTPS 控制台发起 CAS 登录。',
  'settings.username': '用户名',
  'settings.fullName': '姓名',
  'settings.avatar': '头像地址',
  'settings.preview': '预览登录页',
  'settings.previewHint': '根据草稿预览，不会发起登录。',
  'settings.configured': '已设置',
  'settings.replace': '替换',
  'settings.keep': '保留原凭据',
  'settings.willClear': '保存时将清除',
  'settings.newCredential':
    '目标已变更，请重新输入凭据。选填凭据也可明确清除。',
  'settings.enableExport': '启用外部导出',
  'settings.enableQuery': '启用日志查询',
  'settings.experimental': '实验性',
  'settings.trace_export.direct':
    '部署已配置直连外部 Collector，内置 Tempo 已停用。',
  'settings.trace_export.description':
    '保留内置 Tempo 中的推理 Trace，同时向外部 Collector 发送一份副本。',
  'settings.log_export.description':
    '向外部 Collector 发送经过过滤和脱敏的日志。要在诊断工具中查日志，还需配置 Loki 查询。',
  'settings.log_query.description':
    '供诊断工具和 AI 助手查询已有日志，独立于日志导出。',
  'settings.trace_export.endpoint': 'Collector 地址（OTLP/gRPC）',
  'settings.log_export.endpoint': 'Collector 地址（OTLP/HTTP）',
  'settings.url': 'Loki 查询基址',
  'settings.tls': '启用 TLS',
  'settings.tlsHint': '使用受信任的证书验证 Collector。',
  'settings.authorization': 'Authorization',
  'settings.externalWarning':
    '启用后将向此目标发送所有组织的数据，请确认目标可信。',
  'settings.managed': '部署参数接管了此组配置，页面只读。请在部署端修改。',
  'settings.upgradeReadOnly':
    '此 Server 已将系统配置设为只读。如正在升级，请等待升级完成并解除只读限制。',
  'settings.keyRequired':
    '当前 Server 缺少有效的加密密钥。仍可测试草稿和保存不含凭据的配置。要保存凭据，请为所有 Server 配置相同的 GPUSTACK_SYSTEM_SETTINGS_KEY，使用 Helm 时请设置 server.settingsKeySecretName。',
  'settings.keyUnavailable':
    '系统配置密钥不可用或无法解密已保存的凭据。请在所有 Server 上恢复原密钥后重试。新密钥无法恢复已有凭据。',
  'settings.readOnly': '只读',
  'settings.unsaved': '未保存',
  'settings.discard': '放弃修改',
  'settings.continue': '继续编辑',
  'settings.authentication.test': '检查连接',
  'settings.validate': '校验配置',
  'settings.trace_export.test': '发送测试 Span',
  'settings.log_export.test': '发送测试日志',
  'settings.log_query.test': '测试查询',
  'settings.saved': '配置已保存。',
  'settings.stop': '停用{name}？',
  'settings.authentication.stop':
    '登录页将隐藏单点登录入口，本地登录不受影响。',
  'settings.trace_export.stop': '将停止向外部发送 Trace，不影响 Log 导出。',
  'settings.log_export.stop': '将停止向外部发送日志，不影响 Trace 导出。',
  'settings.log_query.stop': '诊断工具将无法查询 Loki 日志。',
  'settings.changeTarget': '确认外部导出目标',
  'settings.changeIdentity': '确认更改身份源或用户名映射？',
  'settings.identityWarning':
    '用户可能需要重新登录。已有账号绑定冲突时无法保存。',
  'settings.identityConflict':
    '已有账号绑定了此登录协议，请保留原身份提供商和用户名映射，也可继续使用原部署配置。',
  'settings.conflict': '配置、托管来源或版本发生冲突，请刷新后重试。',
  'settings.loadFailed': '无法加载配置。',
  'settings.catalogFailed': '暂时无法加载系统配置目录，请刷新页面重试。',
  'settings.saveFailed': '未能保存，请检查输入和服务端配置。',
  'settings.checkFields': '请检查标红的字段。',
  'settings.invalidUrl': '请输入不含凭据、查询参数或片段的 HTTP(S) 地址。',
  'settings.requiresHttps': '单点登录地址必须使用 HTTPS。',
  'settings.requiresTls': '使用凭据时必须启用 TLS 或使用 HTTPS。',
  'settings.pem': '请填写 PEM 格式的证书。',
  'settings.hostPort': '请输入主机名和端口，如 collector.example.com:4317。',
  'settings.logPath': '请填写完整日志接收路径，如 /v1/logs。',
  'settings.useAuth': '使用 Authorization',
  'settings.authTestHint':
    '仅检查草稿，不保存。实际登录才能验证认证流程和属性映射。',
  'settings.testHint': '从 Server 测试草稿，不保存配置。',
  'settings.review_required':
    '部署已解除接管，原配置已暂停。请核对配置，确认后重新启用并保存。',
  'settings.trace_export.setup_required':
    '开始导出前，请启用托管链路追踪。Docker 请设置 GPUSTACK_MANAGED_TRACE_EXPORT=true 并重建 Server 容器。Helm 请设置 tracing.managedExport=true 并升级 Server release。',
  'settings.log_export.setup_required':
    '开始导出前，请启用托管日志采集并授予日志读取权限。Docker 请设置 GPUSTACK_MANAGED_LOG_EXPORT=true 并重建 Server 容器。Helm 请设置 logging.managedExport=true 并升级 Server release。',
  'settings.trace_export.forwarder_unavailable':
    '已启用托管链路追踪，但本机 Trace 转发服务不可用。请检查 Server 启动日志和追踪转发配置。',
  'settings.log_export.forwarder_unavailable':
    '已启用托管日志采集，但本机日志转发服务不可用。请检查 Server 启动日志和日志转发配置。',
  'settings.exportSaved': '配置已保存，新配置将在数秒内加载。',
  'settings.test.oidc.success':
    'OIDC 发现信息校验通过。请另行登录，验证凭据、回调和用户映射。',
  'settings.test.oidc.failure':
    'OIDC 检查失败。请核对 Issuer 地址和发现文档中的端点，并检查 Server 能否通过 HTTPS 访问身份提供商。',
  'settings.test.saml.success':
    'SAML 配置和证书校验通过。请另行登录，验证断言和用户映射。',
  'settings.test.saml.failure':
    'SAML 校验失败。请核对 IdP、SP 配置和证书有效期，并确认 SP 私钥与证书匹配。',
  'settings.test.cas.success':
    'CAS 登录入口可达。请另行登录，验证票据和用户映射。',
  'settings.test.cas.failure':
    'CAS 检查失败。请核对 CAS 服务地址，并检查 Server 能否通过 HTTPS 访问登录入口。',
  'settings.test.trace_export.success':
    'Collector 已接收 Server 发送的测试 Span，未检查下游存储。',
  'settings.test.trace_export.failure':
    '测试 Span 发送失败。请核对 OTLP/gRPC 地址、TLS 和授权信息，并检查 Server 的网络连接。',
  'settings.test.log_export.success':
    'Collector 已接收 Server 发送的测试日志，未检查下游存储。',
  'settings.test.log_export.failure':
    '测试日志发送失败。请核对完整的 OTLP/HTTP 地址和授权信息，并检查 Server 的网络连接。',
  'settings.test.log_query.success': 'Loki 查询成功，查询结果可以为空。',
  'settings.test.log_query.failure':
    'Loki 查询失败。请核对查询基址和查询权限，并检查 Server 的网络连接。'
};
