export default {
  'settings.enterValue': 'Введите {name}',
  'settings.general.description':
    'Управляйте параметрами развёртывания, уровнем логирования Server, архивами бенчмарков и источниками обновлений.',
  'settings.authentication.description':
    'Настройте единый вход и сопоставление атрибутов пользователей.',
  'settings.observability.description':
    'Задайте адреса для экспорта трассировок и журналов, а также URL Loki для поиска по журналам.',
  'settings.priorityClasses.description':
    'Управляйте классами приоритета запросов. Чем больше значение, тем выше приоритет.',
  'settings.general': 'Общие и диагностика',
  'settings.server_external_url': 'Внешний URL сервера',
  'settings.server_external_url.description':
    'Используется для обратных вызовов при входе и доступа к кластеру. Если поле пустое, укажите URL обратного вызова CAS отдельно. После изменения перезапустите все серверы.',
  'settings.system_default_container_registry': 'Реестр образов по умолчанию',
  'settings.system_default_container_registry.description':
    'Укажите адрес без протокола или оставьте поле пустым для выбора по умолчанию. Настройки кластера имеют приоритет. Перезапустите действующие узлы Worker, чтобы новые развёртывания использовали новый реестр.',
  'settings.general.basic': 'Основные настройки',
  'settings.troubleshooting': 'Диагностика',
  'settings.debug': 'Режим отладки',
  'settings.log_level': 'Уровень журналирования сервера',
  'settings.server_logging.description':
    'В режиме отладки используется DEBUG или TRACE. При отключении восстанавливается INFO. Изменения применяются на всех серверах за несколько секунд и не затрагивают рабочие узлы.',
  'settings.invalidExternalUrl':
    'Введите базовый HTTPS URL без учетных данных, параметров запроса и фрагмента.',
  'settings.invalidRegistry':
    'Укажите домен, IP, localhost или имя хоста с портом. Можно добавить путь проекта. Не указывайте протокол и учетные данные.',
  'settings.provider_test_egress_allowlist.section':
    'Список разрешённых адресов провайдеров',
  'settings.provider_test_egress_allowlist':
    'Разрешённые CIDR, IP или имена хостов',
  'settings.provider_test_egress_allowlist.description':
    'Частные, loopback и внутренние адреса по умолчанию блокируются для серверных проверок провайдеров и подключений Assistant. Добавьте внутренние CIDR, IP или домены (Enter или через запятую). Адреса метаданных облака всегда запрещены.',
  'settings.provider_test_egress_allowlist.strict': 'Строгий режим списка',
  'settings.provider_test_egress_allowlist.strict.description':
    'Если включено, разрешены только указанные цели и встроенные официальные адреса; неуказанные пользовательские публичные адреса также блокируются.',
  'settings.provider_test_egress_allowlist.strictSummary': 'Строгий',
  'settings.provider_test_egress_allowlist.strictWarning':
    'Строгий режим блокирует неуказанные пользовательские публичные адреса (например, Azure OpenAI или AWS Bedrock). Добавьте их домены, если они используются.',
  'settings.invalidEgressAllowlist':
    'Введите корректные IP, CIDR или имена хостов (не более 256). Без протокола, порта, пути, подстановок, диапазонов метаданных и 0.0.0.0/0.',
  'settings.partialSave':
    'Часть настроек сохранена. Проверьте оставшиеся изменения и повторите попытку.',
  'settings.generalReview':
    'Параметры развертывания больше не переопределяют это значение. Проверьте и сохраните его для повторного применения.',
  'settings.reviewSave': 'Подтвердить и сохранить',
  'settings.restart_required':
    'Перезапустите все серверы, чтобы применить новый URL.',
  'settings.authentication': 'Аутентификация и SSO',
  'settings.observability': 'Наблюдаемость',
  'settings.trace_export': 'Экспорт трассировок',
  'settings.log_export': 'Экспорт журналов',
  'settings.log_query': 'Запросы Loki',
  'settings.basic': 'Основное',
  'settings.identity': 'Поставщик удостоверений',
  'settings.mapping': 'Сопоставление атрибутов',
  'settings.mappingHint':
    'Укажите имена атрибутов поставщика или оставьте поля пустыми для настроек протокола по умолчанию.',
  'settings.enableSSO': 'Включить единый вход',
  'settings.localLogin':
    'Локальный вход останется доступным. Перед включением SSO или сменой провайдера убедитесь, что можете войти как локальный администратор в другом окне браузера.',
  'settings.provider': 'Протокол',
  'settings.external_auth_provider_name': 'Название кнопки входа',
  'settings.external_auth_default_inactive':
    'Не активировать новых пользователей автоматически',
  'settings.inactiveHint':
    'После первого входа администратор должен активировать учётную запись.',
  'settings.oidc_issuer': 'Issuer URL',
  'settings.oidc_client_id': 'Client ID',
  'settings.oidc_client_secret': 'Client Secret',
  'settings.oidc_redirect_uri': 'URI перенаправления',
  'settings.oidc_pkce': 'Включить PKCE',
  'settings.pkceHint': 'Проверять код авторизации с помощью S256.',
  'settings.oidc_skip_userinfo': 'Пропустить UserInfo',
  'settings.skipHint': 'Брать атрибуты из ID-токена.',
  'settings.saml_idp_entity_id': 'IdP Entity ID',
  'settings.saml_idp_server_url': 'IdP SSO URL',
  'settings.saml_idp_logout_url': 'URL выхода IdP',
  'settings.saml_idp_x509_cert': 'Сертификат подписи IdP',
  'settings.saml_sp_entity_id': 'SP Entity ID',
  'settings.saml_sp_acs_url': 'SP ACS URL',
  'settings.saml_sp_slo_url': 'SP SLO URL',
  'settings.saml_sp_x509_cert': 'Сертификат SP',
  'settings.saml_sp_private_key': 'Закрытый ключ SP',
  'settings.saml_sp_attribute_prefix': 'Префикс атрибутов',
  'settings.signing': 'Единый выход и подпись SP (необязательно)',
  'settings.cas_server_url': 'CAS Server URL',
  'settings.cas_callback_url': 'URL обратного вызова CAS',
  'settings.cas_validate_endpoint': 'Путь проверки билетов',
  'settings.callbackRequired':
    'Укажите URL обратного вызова HTTPS, зарегистрированный у провайдера идентификации. Используйте домен сайта вместо адреса обратной петли.',
  'settings.registerCallback':
    'Зарегистрируйте этот URL у поставщика удостоверений.',
  'settings.casCallback':
    'Зарегистрируйте этот URL обратного вызова и разрешите динамический параметр gpustack_cas_state. Для входа через CAS откройте консоль по HTTPS на том же хосте.',
  'settings.username': 'Имя пользователя',
  'settings.fullName': 'Полное имя',
  'settings.avatar': 'URL аватара',
  'settings.preview': 'Предпросмотр входа',
  'settings.previewHint': 'Предпросмотр черновика без входа в систему.',
  'settings.configured': 'Задано',
  'settings.replace': 'Заменить',
  'settings.keep': 'Оставить текущие данные',
  'settings.willClear': 'Будет удалено при сохранении',
  'settings.newCredential':
    'Адрес изменился. Введите новые данные или удалите их, если они необязательны.',
  'settings.enableExport': 'Включить внешний экспорт',
  'settings.enableQuery': 'Включить запросы журналов',
  'settings.experimental': 'Экспериментальная функция',
  'settings.trace_export.direct':
    'Настройки развёртывания направляют трассировки напрямую во внешний Collector. Встроенный Tempo отключён.',
  'settings.trace_export.description':
    'Трассировки инференса сохраняются во встроенном Tempo, а их копии отправляются во внешний Collector.',
  'settings.log_export.description':
    'Отфильтрованные журналы со скрытыми конфиденциальными данными отправляются во внешний Collector. Для поиска журналов в диагностике также настройте запросы к Loki.',
  'settings.log_query.description':
    'Поиск журналов для диагностики и ИИ-ассистента работает независимо от экспорта.',
  'settings.trace_export.endpoint': 'Адрес Collector (OTLP/gRPC)',
  'settings.log_export.endpoint': 'URL Collector (OTLP/HTTP)',
  'settings.url': 'Базовый URL Loki',
  'settings.tls': 'Включить TLS',
  'settings.tlsHint': 'Проверять Collector по доверенному сертификату.',
  'settings.authorization': 'Authorization',
  'settings.externalWarning':
    'Данные всех организаций будут передаваться этому получателю. Убедитесь, что ему можно доверять.',
  'settings.managed':
    'Эта группа доступна только для чтения. Измените её в настройках развёртывания.',
  'settings.upgradeReadOnly':
    'Системные настройки на этом Server доступны только для чтения. Если идёт обновление, дождитесь его завершения и снятия ограничения на запись.',
  'settings.keyRequired':
    'На этом Server нет действующего ключа шифрования. Можно тестировать черновики и сохранять настройки без учётных данных. Для сохранения учётных данных задайте одинаковый GPUSTACK_SYSTEM_SETTINGS_KEY на всех Server или укажите server.settingsKeySecretName в Helm.',
  'settings.keyUnavailable':
    'Ключ шифрования настроек недоступен или не подходит для расшифровки сохранённых учётных данных. Восстановите исходный ключ на всех Server и повторите попытку. Новый ключ не восстановит существующие данные.',
  'settings.readOnly': 'Только чтение',
  'settings.unsaved': 'Не сохранено',
  'settings.discard': 'Отменить изменения',
  'settings.continue': 'Продолжить редактирование',
  'settings.authentication.test': 'Проверить подключение',
  'settings.validate': 'Проверить настройки',
  'settings.trace_export.test': 'Отправить тестовый спан',
  'settings.log_export.test': 'Отправить тестовую запись',
  'settings.log_query.test': 'Проверить запрос',
  'settings.saved': 'Конфигурация сохранена.',
  'settings.stop': 'Отключить {name}?',
  'settings.authentication.stop':
    'Единый вход будет скрыт. Локальный вход останется доступным.',
  'settings.trace_export.stop':
    'Экспорт трассировок прекратится. Экспорт журналов не изменится.',
  'settings.log_export.stop':
    'Экспорт журналов прекратится. Экспорт трассировок не изменится.',
  'settings.log_query.stop':
    'Инструменты диагностики не смогут запрашивать Loki.',
  'settings.changeTarget': 'Подтвердите адрес экспорта',
  'settings.changeIdentity':
    'Изменить поставщика или сопоставление пользователей?',
  'settings.identityWarning':
    'Может потребоваться повторный вход. Существующие привязки могут помешать изменению.',
  'settings.identityConflict':
    'С этим протоколом связаны существующие учётные записи. Сохраните исходного провайдера и сопоставление имён пользователей или продолжайте использовать исходные настройки развёртывания.',
  'settings.conflict':
    'Конфликт конфигурации, источника или версии. Обновите данные и повторите попытку.',
  'settings.loadFailed': 'Не удалось загрузить конфигурацию.',
  'settings.catalogFailed':
    'Системные настройки недоступны. Обновите страницу.',
  'settings.saveFailed':
    'Не удалось сохранить. Проверьте ввод и параметры сервера.',
  'settings.checkFields': 'Проверьте выделенные поля.',
  'settings.invalidUrl':
    'Введите HTTP(S) URL без учётных данных, запроса и фрагмента.',
  'settings.requiresHttps': 'Для единого входа требуется HTTPS.',
  'settings.requiresTls': 'Для авторизации требуется TLS или HTTPS.',
  'settings.pem': 'Введите сертификат PEM.',
  'settings.hostPort':
    'Укажите хост и порт, например collector.example.com:4317.',
  'settings.logPath': 'Укажите полный путь приёма журналов, например /v1/logs.',
  'settings.useAuth': 'Использовать Authorization',
  'settings.authTestHint':
    'Проверить черновик без сохранения. Для проверки входа и атрибутов войдите в систему.',
  'settings.testHint': 'Проверить черновик с сервера без сохранения.',
  'settings.review_required':
    'Управление через развёртывание отключено. Прежние настройки приостановлены. Проверьте их, включите и сохраните для возобновления.',
  'settings.trace_export.setup_required':
    'Для экспорта включите управляемую трассировку. В Docker задайте GPUSTACK_MANAGED_TRACE_EXPORT=true и пересоздайте контейнер Server. В Helm обновите релиз Server с tracing.managedExport=true.',
  'settings.log_export.setup_required':
    'Включите управляемый сбор журналов и разрешите доступ к источникам. В Docker задайте GPUSTACK_MANAGED_LOG_EXPORT=true и пересоздайте контейнер Server. В Helm обновите релиз Server с logging.managedExport=true.',
  'settings.trace_export.forwarder_unavailable':
    'Управляемая трассировка включена, но локальная пересылка трассировок недоступна. Проверьте журналы запуска Server и настройки пересылки трассировок.',
  'settings.log_export.forwarder_unavailable':
    'Управляемый сбор журналов включён, но локальная пересылка журналов недоступна. Проверьте журналы запуска Server и настройки пересылки журналов.',
  'settings.exportSaved':
    'Конфигурация сохранена. Новые настройки загрузятся через несколько секунд.',
  'settings.test.oidc.success':
    'Данные обнаружения OIDC проверены. Для проверки учётных данных, обратного вызова и сопоставления пользователей выполните вход отдельно.',
  'settings.test.oidc.failure':
    'Проверка OIDC не удалась. Проверьте URL издателя, адреса в документе обнаружения и доступ Server к поставщику по HTTPS.',
  'settings.test.saml.success':
    'Конфигурация и сертификаты SAML проверены. Для проверки утверждений и сопоставления пользователей выполните вход отдельно.',
  'settings.test.saml.failure':
    'Проверка SAML не удалась. Проверьте настройки IdP и SP, сроки действия сертификатов и соответствие закрытого ключа сертификату SP.',
  'settings.test.cas.success':
    'Страница входа CAS доступна. Для проверки билетов и сопоставления пользователей выполните вход отдельно.',
  'settings.test.cas.failure':
    'Проверка CAS не удалась. Проверьте URL сервера CAS и доступ Server к странице входа по HTTPS.',
  'settings.test.trace_export.success':
    'Collector принял тестовый спан от Server. Запись в хранилище не проверялась.',
  'settings.test.trace_export.failure':
    'Не удалось отправить тестовый спан. Проверьте адрес OTLP/gRPC, TLS, авторизацию и доступ к сети с Server.',
  'settings.test.log_export.success':
    'Collector принял тестовую запись журнала от Server. Запись в хранилище не проверялась.',
  'settings.test.log_export.failure':
    'Не удалось отправить тестовую запись журнала. Проверьте полный URL OTLP/HTTP, авторизацию и доступ к сети с Server.',
  'settings.test.log_query.success':
    'Запрос к Loki выполнен. Пустой результат допустим.',
  'settings.test.log_query.failure':
    'Запрос к Loki не удался. Проверьте базовый URL, права на запросы и доступ к сети с Server.'
};
