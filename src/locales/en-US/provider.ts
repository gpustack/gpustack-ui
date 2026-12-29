export default {
  'providers.title': 'Providers',
  'providers.button.add': 'Add Provider',
  'providers.button.clone': 'Clone Provider',
  'providers.row.renderError': 'This item could not be rendered.',
  'providers.form.tokens.savedTokenlessWarning':
    'No API key is saved for this provider. Model pulling and testing currently require a key; you can still add models manually.',
  'providers.form.tokens.reenterRequired':
    'Provider or proxy URL is changed. Re-enter the API key before saving (or leave blank if authentication is not required).',
  'providers.form.tokens.reenterPrimaryAndFallback':
    'Provider or proxy URL is changed. Re-enter the API key before saving (or leave blank if authentication is not required). {count, plural, one {# saved fallback API key} other {# saved fallback API keys}} under Advanced will be removed unless re-entered.',
  'providers.form.tokens.fallbackWillBeRemoved':
    'Provider or proxy URL is changed. {count, plural, one {# saved fallback API key} other {# saved fallback API keys}} under Advanced will be removed on save unless re-entered.',
  'providers.form.tokens.reenterToTestOrPull':
    'Provider or proxy URL is changed. Re-enter the API key to pull or test models.',
  'providers.form.tokens.reenterFallbackRequired':
    'Provider or proxy URL is changed. Saved fallback API keys cannot be reused; re-enter or remove them before saving.',
  'providers.table.providerName': 'Provider',
  'providers.table.models': 'Models',
  'providers.table.proxy': 'Proxy',
  'providers.form.tokens.title': ' API Key',
  'providers.form.tokens.add': 'Add API Key',
  'providers.form.models.add': 'Add Model',
  'providers.form.proxy.enable': 'Enable Proxy',
  'providers.form.proxy.url': 'Proxy URL',
  'providers.form.proxy.timeout': 'Proxy Timeout (seconds)',
  'providers.form.customConfig': 'Custom Configuration',
  'providers.form.model.test': 'Test',
  'providers.form.model.test.tips': 'Test Connection (LLM only)',
  'providers.form.target.placeholder': 'provider/models',
  'providers.form.fallback.token': 'Fallback API Keys',
  'providers.form.custombeckendUrl': 'Custom Base URL',
  'providers.form.claudeCustomUrl': 'Custom API URL',
  'providers.form.claudeCustomUrl.tips':
    'When set, this provider serves the Anthropic protocol (/v1/messages) only, and OpenAI-style requests are not converted. Leave it empty to use api.anthropic.com through the OpenAI protocol.',
  'providers.form.qwenDomain': 'Custom Domain',
  'providers.form.qwenDomain.tips':
    'Optional. Find the domain in your DashScope (Bailian) workspace on the Alibaba Cloud console (e.g. maas.aliyuncs.com). The compatible-mode image API is not served on the default dashscope.aliyuncs.com — image models require the workspace domain.',
  'providers.form.qwenDomain.imageNotice':
    'An image model is selected: the compatible-mode image API is not served on the default dashscope.aliyuncs.com. Set Custom Domain above to your DashScope workspace domain, or image requests will fail with 404.',
  'providers.form.more': '+{count} more',
  'providers.form.addAll': 'Add All',
  'providers.form.rules.models': 'Please select at least one model',
  'providers.form.rules.tokens': 'Please enter a valid API Key',
  'providers.form.rules.model': 'Please select a model',
  'providers.form.rules.absoluteHttpUrl':
    'Please enter an absolute http(s) URL, including the port if there is one, e.g. https://gateway.example.com:8080',
  'providers.form.rules.openaiCustomUrl':
    'Please enter an absolute http(s) URL with a path, e.g. https://gateway.example.com:8080/v1',
  'providers.form.rules.claudeCustomUrl.credentials':
    'The URL must not carry credentials: they would be sent as the Host header of every request. Configure the endpoint key as the provider API key instead.',
  'providers.form.rules.claudeCustomUrl.query':
    'The URL takes an origin and an optional path prefix only; the query or fragment would be dropped.',
  'providers.form.rules.qwenDomain':
    'Please enter a bare domain, including the port when it is not 443, e.g. maas.aliyuncs.com or my-gateway.example.com:8443',
  'providers.form.model.duplicate': 'Duplicate model exists',
  'providers.table.registerRoute': 'Register Route',
  'providers.form.azureServiceUrl': 'Azure OpenAI Service URL',
  'providers.form.ollamaServerHost': 'Ollama Server Host',
  'providers.form.ollamaServerPort': 'Ollama Server Port',
  'providers.form.hunyuanAuthId': 'Hunyuan Auth ID',
  'providers.form.hunyuanAuthKey': 'Hunyuan Auth Key',
  'providers.form.cloudflareAccountId': 'Cloudflare Account ID',
  'providers.form.targetLang': 'Target Language',
  'providers.form.modelVersion': 'Model Version',
  'providers.form.tritonDomain': 'Triton Server Domain',
  'providers.form.modelVersion.tips':
    'Specifies the model version used in Triton Server.',
  'providers.form.tritonDomain.tips':
    'The domain used to send requests to the Triton Server deployment.',
  'providers.form.awsRegion': 'AWS Region',
  'providers.form.systemoneEndpoint': 'Custom Base URL',
  'providers.form.systemoneEndpoint.tips':
    'Optional. The custom base URL of your Jev-compatible decision service, with no path suffix (e.g. http://jev.example.com:8010). Leave empty to use the TypeSafe managed service at https://api.typesafe.ai.',
  'providers.form.decision': 'Decision',
  'providers.form.decisionTest.tips':
    'Send a decision round-trip to the service (validates the endpoint, token and decision path).'
};
