export default {
  'mcp.button.add': 'Add MCP Server',
  'mcp.table.slug': 'Slug',
  'mcp.table.displayName': 'Display Name',
  'mcp.table.endpoint': 'Endpoint',
  'mcp.table.transport': 'Transport',
  'mcp.table.accessPolicy': 'Access Policy',
  'mcp.form.slug.tips':
    'URL segment under /mcp/default/. Lowercase letters, numbers and hyphens; starts with a letter.',
  'mcp.form.slug.immutable':
    'The slug is the public path and cannot be changed after creation.',
  'mcp.form.slug.invalid':
    'The slug must start with a lowercase letter and contain only lowercase letters, numbers, or hyphens (max 63 characters).',
  'mcp.form.endpoint.invalid':
    'The endpoint must start with http:// or https://',
  'mcp.form.upstreamPath': 'Upstream Path',
  'mcp.form.authType': 'Upstream Authentication',
  'mcp.form.auth.token': 'Token',
  'mcp.form.auth.username': 'Username',
  'mcp.form.auth.password': 'Password',
  'mcp.form.auth.headerName': 'Header Name',
  'mcp.form.auth.headerValue': 'Header Value',
  'mcp.form.auth.addHeader': 'Add Header',
  'mcp.form.secret.placeholder':
    'Leave blank to keep the stored value unchanged',
  'mcp.form.enabled.tips':
    'A disabled server keeps its configuration but is not exposed on the gateway.',
  'mcp.form.probe': 'Test Connection',
  'mcp.form.probe.success': 'Connected. {count} tools discovered.',
  'mcp.form.probe.failed': 'Connection test failed.',
  'mcp.transport.streamable': 'Streamable HTTP',
  'mcp.transport.sse': 'SSE',
  'mcp.auth.none': 'None',
  'mcp.auth.bearer': 'Bearer Token',
  'mcp.auth.basic': 'Basic Auth',
  'mcp.auth.headers': 'Custom Headers',
  'mcp.state.ready': 'Ready',
  'mcp.state.pending': 'Pending',
  'mcp.state.error': 'Error',
  'mcp.state.unreachable': 'Unreachable',
  'mcp.policy.public': 'Public',
  'mcp.policy.authed': 'Authenticated',
  'mcp.policy.allowedPrincipals': 'Allowed Principals',
  'mcp.detail.path': 'Public Path',
  'mcp.detail.lastChecked': 'Last Checked',
  'mcp.detail.info.title': 'Сведения',
  'mcp.detail.tools.schema': 'Схема входных параметров',
  'mcp.detail.tools.title': 'Tools',
  'mcp.detail.tools.failed': 'Could not load the tool list.',
  'mcp.detail.tools.empty': 'No tools were returned by this server.',
  'mcp.detail.clientConfig.title': 'Client Configuration',
  'mcp.detail.clientConfig.path': 'Server URL',
  'mcp.detail.clientConfig.keyPlaceholder':
    'Replace YOUR_GPUSTACK_API_KEY with your own GPUStack API key. The upstream credential is injected by the gateway and is never included here.',
  'mcp.access.public.confirm.title': 'Make this MCP server public?',
  'mcp.access.public.confirm.content':
    'Anyone who can reach the gateway will be able to call this server and its tools without authenticating.',
  'noresult.mcp.title': 'No MCP servers',
  'noresult.mcp.subTitle':
    'Register an external MCP server to expose it through the gateway with GPUStack authentication.',
  'noresult.mcp.nofound': 'No matching MCP servers',
  'mcp.user.table.description': 'Описание',
  'mcp.user.button.viewTools': 'Просмотреть инструменты',
  'mcp.user.button.clientConfig': 'Конфигурация клиента',
  'mcp.user.empty.title': 'Нет доступных MCP-серверов',
  'mcp.user.empty.nofound': 'Подходящие MCP-серверы не найдены',
  'mcp.user.filter.nameOrSlug': 'Поиск по названию или слагу',
  'mcp.detail.clientConfig.createApiKey': 'Нет API-ключа? Создайте его',
  'mcp.detail.clientConfig.failed':
    'Не удалось загрузить конфигурацию клиента.',
  'mcp.detail.notFound': 'MCP-сервер не найден',
  'mcp.user.policy.public': 'Публичный',
  'mcp.user.policy.authed': 'Авторизованные',
  'mcp.user.policy.allowedPrincipals': 'Предоставлено',
  'mcp.clientConfig.modal.title': 'Конфигурация клиента',
  'mcp.clientConfig.modal.info':
    'Добавьте эту конфигурацию в свой MCP-клиент и замените заполнитель на свой API-ключ GPUStack.',
  'mcp.clientConfig.modal.publicInfo':
    'Этот MCP-сервер публичный, API-ключ не требуется.',
  'mcp.clientConfig.modal.upstreamNote':
    'Ключ вышестоящего сервиса добавляется шлюзом и здесь не отображается.',
  'mcp.clientConfig.modal.curl': 'cURL',
  'mcp.tools.drawer.title': 'Просмотр инструментов'
};
