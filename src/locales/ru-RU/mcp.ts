export default {
  'mcp.tools.sync.title': 'Синхронизация инструментов',
  'mcp.tools.sync.button': 'Синхронизировать',
  'mcp.tools.sync.apply': 'Применить изменения',
  'mcp.tools.sync.unreachable': 'Не удалось подключиться к upstream MCP',
  'mcp.tools.sync.previewFailed':
    'Не удалось загрузить предпросмотр синхронизации. Убедитесь, что upstream доступен, и повторите.',
  'mcp.tools.sync.hint':
    'Новые инструменты по умолчанию включены; доступ определяется политикой провайдера. Удалённые upstream помечаются отключёнными, а не удаляются.',
  'mcp.tools.sync.noChange': 'Совпадает с upstream; изменений нет.',
  'mcp.tools.sync.added': 'Добавлено',
  'mcp.tools.sync.schemaChanged': 'Изменение схемы',
  'mcp.tools.sync.removed': 'Удалено',
  'mcp.tools.column.enabled': 'Включено',
  'mcp.tools.policy.inherit': 'Наследовать ({policy})',
  'mcp.tools.policy.follow': 'Политика провайдера',
  'mcp.tools.policy.follow.tips':
    'Без переопределения; используется политика доступа MCP-провайдера',
  'mcp.tools.policy.override': 'Переопределяет политику provider',
  'mcp.tools.policy.inherited': 'Наследует политику provider',
  'mcp.tools.empty.hint':
    'Пока нет управляемых инструментов. Нажмите «Синхронизировать».',
  'mcp.tools.manage': 'Управлять',
  'mcp.builtin.tag': 'Встроенный',
  'mcp.builtin.cannotDelete': 'Встроенный сервер MCP нельзя удалить.',
  'mcp.button.add': 'Добавить MCP-сервер',
  'mcp.table.slug': 'Slug',
  'mcp.table.endpoint': 'Эндпоинт',
  'mcp.table.transport': 'Протокол',
  'mcp.table.accessPolicy': 'Политика доступа',
  'mcp.form.slug.tips':
    'Сегмент URL под /mcp/default/. Строчные буквы, цифры и дефисы; начинается с буквы.',
  'mcp.form.slug.immutable':
    'Slug — это публичный путь; после создания он не меняется.',
  'mcp.form.slug.invalid':
    'Slug должен начинаться со строчной буквы и содержать только строчные буквы, цифры или дефисы (не более 63 символов).',
  'mcp.form.endpoint.invalid':
    'Эндпоинт должен начинаться с http:// или https://',
  'mcp.form.authType': 'Аутентификация upstream',
  'mcp.form.auth.token': 'Токен',
  'mcp.form.auth.username': 'Имя пользователя',
  'mcp.form.auth.password': 'Пароль',
  'mcp.form.auth.headerName': 'Имя заголовка',
  'mcp.form.auth.headerValue': 'Значение заголовка',
  'mcp.form.auth.addHeader': 'Добавить заголовок',
  'mcp.form.secret.placeholder':
    'Оставьте пустым, чтобы не менять сохранённое значение',
  'mcp.form.state': 'Тип интеграции',
  'mcp.form.state.enabled.tips':
    'Сервер доступен по своему пути, а его инструменты агрегируются в hub (/mcp-hub). Значение по умолчанию.',
  'mcp.form.state.direct.tips':
    'Без агрегации в hub; клиенты подключаются напрямую по /mcp/default/{slug}.',
  'mcp.form.state.direct.tooltip':
    'Инструменты доступны только по собственному пути сервера: клиенты подключаются напрямую по /mcp/default/{slug}, в агрегированный hub (/mcp-hub) они не попадают. Используйте для апстримов с обязательной сессией, которые stateless-hub не может проксировать, или для серверов, которые не нужно публиковать через агрегированный hub.',
  'mcp.form.state.disabled.tips':
    'Конфигурация сохраняется, но сервер не доступен ни через шлюз, ни через агрегированный hub.',
  'mcp.form.probe': 'Проверить подключение',
  'mcp.form.probe.success': 'Подключено. Обнаружено инструментов: {count}.',
  'mcp.form.probe.failed': 'Проверка подключения не удалась.',
  'mcp.form.probe.sessionRequired':
    'Этот апстрим требует MCP-сессию, поэтому агрегированный hub не может его проксировать. Выберите тип интеграции «Напрямую» или подключайте клиентов к его собственному пути.',
  'mcp.transport.streamable': 'Streamable HTTP',
  'mcp.transport.sse': 'SSE',
  'mcp.auth.none': 'Нет',
  'mcp.auth.bearer': 'Bearer Token',
  'mcp.auth.basic': 'Базовая аутентификация',
  'mcp.auth.headers': 'Пользовательские заголовки',
  'mcp.table.state': 'Тип интеграции',
  'mcp.serverState.enabled': 'Агрегация',
  'mcp.serverState.direct': 'Напрямую',
  'mcp.serverState.disabled': 'Отключено',
  'mcp.status.disabled': 'Отключен',
  'mcp.status.notSynced': 'Не синхронизирован',
  'mcp.status.progressing': 'Выполняется',
  'mcp.status.ready': 'Готов',
  'mcp.status.error': 'Ошибка',
  'mcp.status.notReady': 'Не готов',
  'mcp.statusReason.syncing': 'Идёт синхронизация инструментов',
  'mcp.statusReason.routePending': 'Ожидание маршрута шлюза',
  'mcp.statusReason.syncFailed': 'Сбой синхронизации инструментов',
  'mcp.statusReason.gatewayReconcileFailed': 'Сбой согласования шлюза',
  'mcp.statusReason.sessionRequired': 'Апстрим требует сессию',
  'mcp.policy.public': 'Публичный',
  'mcp.policy.authed': 'Аутентифицированный',
  'mcp.policy.allowedPrincipals': 'Разрешённые субъекты',
  'mcp.policy.owner': 'Только владельцы организации',
  'mcp.policy.admin': 'Только администраторы платформы',
  'mcp.detail.path': 'Публичный путь',
  'mcp.detail.lastSynced': 'Последняя синхронизация',
  'mcp.detail.healthStatus': 'Здоровье',
  'mcp.detail.statusReason': 'Причина',
  'mcp.detail.session': 'Сессия',
  'mcp.detail.session.required': 'Требуется',
  'mcp.detail.session.notRequired': 'Не требуется',
  'mcp.detail.session.hubExcluded':
    'Сервер агрегируется в hub, но требует сессию, которую stateless-агрегатор (/mcp-hub) не может обеспечить. Переключите тип интеграции на «Напрямую» или подключайте клиентов напрямую по адресу {path}.',
  'mcp.detail.protocolVersion': 'Версия протокола',
  'mcp.detail.authz': 'Авторизация',
  'mcp.detail.authz.delegated':
    'Инструменты выполняются от имени вызывающего: GPUStack авторизует каждый вызов по его роли. Доступ обеспечивается сервером и не может быть изменён здесь.',
  'mcp.detail.info.title': 'Сведения',
  'mcp.detail.tools.name': 'Имя',
  'mcp.detail.tools.description': 'Описание',
  'mcp.detail.tools.search': 'Поиск инструментов',
  'mcp.detail.tools.schema': 'Схема входных параметров',
  'mcp.detail.tools.title': 'Инструменты',
  'mcp.detail.tools.failed': 'Не удалось загрузить список инструментов.',
  'mcp.detail.tools.empty': 'Этот сервер не вернул ни одного инструмента.',
  'mcp.detail.clientConfig.path': 'URL сервера',
  'mcp.access.public.confirm.title': 'Сделать этот MCP-сервер публичным?',
  'mcp.access.public.confirm.content':
    'Любой, кто имеет доступ к шлюзу, сможет вызывать этот сервер и его инструменты без аутентификации.',
  'mcp.tools.access.public.confirm.title': 'Сделать этот инструмент публичным?',
  'mcp.tools.access.public.confirm.content':
    'Любой, кто имеет доступ к шлюзу, сможет вызывать этот инструмент без аутентификации, независимо от политики провайдера.',
  'noresult.mcp.title': 'Нет MCP-серверов',
  'noresult.mcp.subTitle':
    'Зарегистрируйте внешний MCP-сервер, чтобы предоставить его через шлюз с аутентификацией GPUStack.',
  'noresult.mcp.nofound': 'Подходящие MCP-серверы не найдены',
  'mcp.user.table.description': 'Описание',
  'mcp.user.button.viewTools': 'Просмотреть инструменты',
  'mcp.user.button.clientConfig': 'Конфигурация клиента',
  'mcp.user.empty.title': 'Нет доступных MCP-серверов',
  'mcp.user.empty.nofound': 'Подходящие MCP-серверы не найдены',
  'mcp.user.filter.nameOrSlug': 'Поиск по названию или слагу',
  'mcp.detail.clientConfig.failed':
    'Не удалось загрузить конфигурацию клиента.',
  'mcp.detail.notFound': 'MCP-сервер не найден',
  'mcp.detail.loadFailed': 'Не удалось загрузить MCP-сервер.',
  'mcp.clientConfig.modal.title': 'Конфигурация клиента',
  'mcp.clientConfig.modal.info':
    'Добавьте эту конфигурацию в свой MCP-клиент и замените заполнитель на свой API-ключ GPUStack.',
  'mcp.clientConfig.modal.publicInfo':
    'Для подключения к этому серверу API-ключ не требуется.',
  'mcp.clientConfig.modal.upstreamNote':
    'Ключ вышестоящего сервиса добавляется шлюзом и здесь не отображается.',
  'mcp.clientConfig.modal.intro.claude':
    'Используйте этот MCP-сервер в Claude Desktop / Claude Code.',
  'mcp.clientConfig.modal.steps.claude.1':
    'Откройте конфигурацию Claude (Desktop: Настройки → Разработчик → Изменить конфиг; Claude Code: ~/.claude.json)',
  'mcp.clientConfig.modal.steps.claude.2':
    'Объедините конфигурацию ниже в mcpServers, сохраните и перезапустите Claude',
  'mcp.clientConfig.modal.intro.codex':
    'Используйте этот MCP-сервер в Codex CLI.',
  'mcp.clientConfig.modal.steps.codex.1':
    'Добавьте конфигурацию ниже в ~/.codex/config.toml',
  'mcp.clientConfig.modal.intro.cursor':
    'Вызывайте инструменты прямо в Cursor IDE, не покидая редактор.',
  'mcp.clientConfig.modal.steps.cursor.1':
    'Откройте Cursor Settings (⇧+⌘+J / Ctrl+Shift+J)',
  'mcp.clientConfig.modal.steps.cursor.2':
    'Перейдите на вкладку "MCP Tools" и нажмите "New MCP Server"',
  'mcp.clientConfig.modal.steps.cursor.3':
    'Вставьте конфигурацию ниже и сохраните (Cmd+S / Ctrl+S)',
  'mcp.clientConfig.modal.intro.curl':
    'Подключение через Streamable HTTP, подходит для любого MCP-клиента с поддержкой этого транспорта.',
  'mcp.clientConfig.modal.steps.curl.1':
    'Используйте URL сервера и заголовок Authorization в вашем клиенте; ниже — пример запроса initialize',
  'mcp.toolTest.title': 'Тест инструмента',
  'mcp.toolTest.run': 'Выполнить',
  'mcp.toolTest.result': 'Результат',
  'mcp.toolTest.success': 'Успех',
  'mcp.toolTest.failed': 'Ошибка',
  'mcp.toolTest.jsonInvalid': '{name} — некорректный JSON',
  'mcp.toolTest.noArguments': 'Инструмент не принимает аргументов.',
  'mcp.toolTest.errorReported': 'Инструмент вернул ошибку, см. результат ниже.',
  'mcp.playground.enter': 'Открыть',
  'mcp.playground.selectTool': 'Выберите инструмент',
  'mcp.playground.tool': 'Инструмент',
  'mcp.playground.parameters': 'Параметры',
  'mcp.playground.partialFailed':
    'Не удалось загрузить инструменты для: {names}',
  'mcp.playground.sessionRequired.hint':
    'Эти агрегируемые серверы требуют сессию, поэтому их инструменты не появляются в агрегированном hub. Вызывайте их по прямым путям ниже или переключите тип интеграции на «Напрямую»:',
  'mcp.playground.tab.hub': 'Агрегированный hub',
  'mcp.playground.tab.direct': 'Прямые сервисы',
  'mcp.playground.direct.provider': 'Провайдер',
  'mcp.playground.direct.selectProvider': 'Выберите провайдера',
  'mcp.playground.direct.selectProvider.title':
    'Выберите сервис для тестирования',
  'mcp.playground.direct.selectProvider.subTitle':
    'Выберите провайдера справа — его инструменты загрузятся по прямому пути. Заполните параметры и вызовите инструмент.',
  'mcp.playground.direct.badge.aggregated': 'В hub',
  'mcp.playground.direct.badge.directOnly': 'Только напрямую',
  'mcp.playground.direct.empty.title': 'Нет доступных сервисов',
  'mcp.playground.direct.empty.subTitle':
    'Здесь отображаются MCP-сервисы, которые вы можете вызывать. Добавьте сервис или получите доступ, чтобы просматривать его код и тестировать инструменты по прямому пути.',
  'mcp.toolTest.resultPending':
    'Результат появится здесь после запуска инструмента.',
  'mcp.toolTest.rawJson': 'Исходный JSON',
  'mcp.toolTest.rendered': 'Отображение',
  'mcp.toolTest.block.image': 'Изображение',
  'mcp.toolTest.block.audio': 'Аудио',
  'mcp.toolTest.block.resource': 'Ресурс',
  'mcp.toolTest.block.text': 'Текст',
  'mcp.clientConfig.modal.mode.connect': 'Подключение клиента',
  'mcp.clientConfig.modal.mode.call': 'Вызов из кода',
  'mcp.clientConfig.modal.call.intro':
    'Вызывайте инструменты напрямую по протоколу MCP (JSON-RPC tools/call), используя эндпоинт выше и ваш ключ API.',
  'mcp.clientConfig.modal.call.step1':
    'Инициализируйте сессию и возьмите Mcp-Session-Id из заголовков ответа',
  'mcp.clientConfig.modal.call.step2':
    'Вызовите инструмент с идентификатором сессии',
  'mcp.clientConfig.modal.call.tip':
    'Хотите, чтобы LLM использовала эти инструменты автоматически? Подключите эндпоинт выше в клиенте, например Claude или Cursor.',
  'mcp.clientConfig.modal.hubInfo':
    'Агрегированный эндпоинт: один адрес обнаруживает и вызывает инструменты всех серверов, включённых в hub, с префиксом провайдера. Ключ API должен иметь область mcp.',
  'mcp.clientConfig.modal.curl': 'cURL',
  'mcp.tools.drawer.title': 'Просмотр инструментов'
};
