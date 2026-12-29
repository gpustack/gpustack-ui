export default {
  'providers.title': '提供商',
  'providers.button.add': '添加提供商',
  'providers.button.clone': '克隆提供商',
  'providers.row.renderError': '该条目无法渲染。',
  'providers.form.tokens.savedTokenlessWarning':
    '该提供商尚未保存 API Key。拉取与测试模型目前需要 Key，你可以手动添加模型。',
  'providers.form.tokens.reenterRequired':
    '提供商或代理地址已更改。保存前请重新输入 API Key（若无需鉴权，可留空）。',
  'providers.form.tokens.reenterPrimaryAndFallback':
    '提供商或代理地址已更改。保存前请重新输入 API Key（若无需鉴权，可留空）；高级设置中原有 {count} 个已保存的备用 API Key 若不重新输入，保存时也将被移除。',
  'providers.form.tokens.fallbackWillBeRemoved':
    '提供商或代理地址已更改。高级设置中原有 {count} 个已保存的备用 API Key 将在保存时被移除，如需保留请重新输入。',
  'providers.form.tokens.reenterToTestOrPull':
    '提供商或代理地址已更改，请重新输入 API Key 后再拉取或测试模型。',
  'providers.form.tokens.reenterFallbackRequired':
    '提供商或代理地址已更改，无法复用已保存的备用 API Key。保存前请重新输入或移除。',
  'providers.table.providerName': '提供商',
  'providers.table.models': '模型',
  'providers.table.proxy': '代理',
  'providers.form.tokens.title': 'API Key',
  'providers.form.tokens.add': '添加 API Key',
  'providers.form.models.add': '添加模型',
  'providers.form.proxy.enable': '启用代理',
  'providers.form.proxy.url': '代理地址',
  'providers.form.proxy.timeout': '代理超时（秒）',
  'providers.form.customConfig': '自定义配置',
  'providers.form.model.test': '测试',
  'providers.form.model.test.tips': '测试连接（只支持 LLM）',
  'providers.form.target.placeholder': '提供商/模型',
  'providers.form.fallback.token': '备用 API Key',
  'providers.form.custombeckendUrl': '自定义 Base URL',
  'providers.form.claudeCustomUrl': '自定义 API 地址',
  'providers.form.claudeCustomUrl.tips':
    '填写后该提供商仅提供 Anthropic 协议（/v1/messages），OpenAI 协议的请求不会被转换。留空则使用 api.anthropic.com 并通过 OpenAI 协议访问。',
  'providers.form.qwenDomain': '自定义域名',
  'providers.form.qwenDomain.tips':
    '可选。域名可在阿里云百炼（DashScope）控制台的「业务空间」中查看（形如 maas.aliyuncs.com）。兼容模式图像生成接口未部署在默认域名 dashscope.aliyuncs.com 上，图像模型需填写工作空间域名。',
  'providers.form.qwenDomain.imageNotice':
    '已选择 image 类别的模型：兼容模式图像生成接口未部署在默认域名 dashscope.aliyuncs.com 上。请将上方「自定义域名」设置为 DashScope 工作空间域名，否则图像调用将返回 404。',
  'providers.form.more': '+{count} 更多',
  'providers.form.addAll': '添加全部',
  'providers.form.rules.models': '请选择至少一个模型',
  'providers.form.rules.tokens': '请输入有效的 API Key',
  'providers.form.rules.model': '请选择模型',
  'providers.form.rules.absoluteHttpUrl':
    '请输入带协议的完整地址（如有端口需一并写明），例如 https://gateway.example.com:8080',
  'providers.form.rules.openaiCustomUrl':
    '请输入带协议和路径的完整地址，例如 https://gateway.example.com:8080/v1',
  'providers.form.rules.claudeCustomUrl.credentials':
    '地址中不能携带用户名/密码等凭据：它们会被作为每个请求的 Host 头发送。请改为将访问密钥填入 Provider 的 API Key。',
  'providers.form.rules.claudeCustomUrl.query':
    '该地址只接受源站及可选的路径前缀，查询串（?…）或片段（#…）会被丢弃。',
  'providers.form.rules.qwenDomain':
    '请输入纯域名（非 443 端口时需含端口），如 maas.aliyuncs.com 或 my-gateway.example.com:8443',
  'providers.form.model.duplicate': '存在相同的模型',
  'providers.table.registerRoute': '注册路由',
  'providers.form.azureServiceUrl': 'Azure OpenAI 服务 URL',
  'providers.form.ollamaServerHost': 'Ollama 服务地址',
  'providers.form.ollamaServerPort': 'Ollama 服务端口',
  'providers.form.hunyuanAuthId': '混元认证 ID',
  'providers.form.hunyuanAuthKey': '混元认证 Key',
  'providers.form.cloudflareAccountId': 'Cloudflare 账号 ID',
  'providers.form.targetLang': '翻译目标语言',
  'providers.form.modelVersion': '模型版本',
  'providers.form.modelVersion.tips': '用于指定 Triton Server 中的模型版本。',
  'providers.form.tritonDomain': 'Triton Server 域名',
  'providers.form.tritonDomain.tips': 'Triton Server 部署的指定请求的域名。',
  'providers.form.awsRegion': 'AWS 区域',
  'providers.form.systemoneEndpoint': '自定义 Base URL',
  'providers.form.systemoneEndpoint.tips':
    '可选。Jev 兼容决策服务的自定义 Base URL,无需路径后缀(如 http://jev.example.com:8010);留空使用 TypeSafe 托管服务 https://api.typesafe.ai。',
  'providers.form.decision': '决策',
  'providers.form.decisionTest.tips':
    '向决策服务发起一次决策调用(同时验证地址、token 与决策路径)。'
};
