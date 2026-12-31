export default {
  'models.filter.workersLoadFailed': 'Не удалось загрузить воркеры.',
  'models.table.loadFailed': 'Не удалось загрузить развертывания.',
  'models.table.resourcesLoadFailed':
    'Не удалось загрузить кластеры или воркеры.',
  'models.table.resourcesForbidden':
    'У вас нет доступа к кластерам или воркерам.',
  'models.table.delete.pending': 'Удаляется',
  'models.form.pd.preview.startup': 'Конфигурация запуска',
  'models.form.pd.preview.recipeConnector': 'Коннектор рецепта',
  'models.form.pd.preview.routerCommandSource':
    'Источник команды маршрутизатора',
  'models.form.pd.preview.recipeMembership': 'Управление составом по рецепту',
  'models.form.pd.preview.source.role': 'Переопределение роли',
  'models.form.pd.preview.source.backend_version': 'Версия бэкенда',
  'models.form.pd.preview.source.backend_default':
    'Значение бэкенда по умолчанию',
  'models.form.pd.preview.source.recipe': 'Рецепт PD',
  'models.form.pd.preview.source.image_entrypoint': 'Точка входа образа',
  'models.form.pd.preview.membership.dynamic': 'Динамическое обновление',
  'models.form.pd.preview.membership.restart': 'Перезапуск при смене состава',
  'models.form.pd.preview.membership.manual': 'Ручное обновление',
  'models.form.pd.preview.savedRevisionChanged':
    'Сохранена более новая ревизия развёртывания. Откройте редактор заново и проверьте её перед сохранением.',
  'models.form.pd.preview.conductorIncluded': 'Включён',
  'models.form.pd.preview.conductorAbsent': 'Не включён',
  'models.form.pd.preview.detailsTitle': 'Детали плана PD',
  'models.form.pd.preview.runtime': 'Компоненты запуска',
  'models.form.pd.preview.launchCommand': 'Предпросмотр команды запуска',
  'models.form.pd.preview.launchCommandNote':
    'IP-адреса, порты, путь к модели и определяемый планировщиком параллелизм назначаются при запуске и здесь не отображаются.',
  'models.form.pd.preview.checks': 'Проверки совместимости',
  'models.form.pd.preview.checking': 'Проверка совместимости…',
  'models.form.pd.preview.kvEventsRecipeUnavailable':
    'В выбранном рецепте маршрутизация по событиям KV недоступна.',
  'models.form.pd.preview.kvEventsTopologyUnavailable':
    'Для выбранного транспорта и набора ролей маршрутизация по событиям KV недоступна.',
  'models.form.pd.preview.kvEventsPrefillRequired':
    'Образ Prefill должен публиковать события KV и предоставлять адрес подписки. Выберите подходящий образ на вкладке Prefill.',
  'models.form.pd.preview.kvEventsHelp':
    'Перед включением можно проверить изменения Router и дополнительные службы.',
  'models.form.pd.preview.kvEventsProposalRouterAndConductor':
    'Текущий {fromRouter} не поддерживает маршрутизацию по событиям KV в этой среде. После подтверждения Router переключится на {toRouter} и будет добавлен сервис KV Conductor для отслеживания расположения кэша Prefill.',
  'models.form.pd.preview.kvEventsProposalRouterSwitch':
    'Текущий {fromRouter} не поддерживает маршрутизацию по событиям KV в этой среде. После подтверждения Router переключится на {toRouter}.',
  'models.form.pd.preview.kvEventsProposalConductorOnly':
    'После подтверждения будет добавлен сервис KV Conductor для отслеживания расположения кэша Prefill при маршрутизации по событиям KV.',
  'models.form.pd.preview.kvEventsProposalRouterVersion':
    'После подтверждения версия Router будет автоматически обновлена до совместимой с маршрутизацией по событиям KV.',
  'models.form.pd.preview.hybridFallbackHelp':
    'Если все экземпляры Prefill или все экземпляры Decode станут недоступны, MindIE-Motor направит новые запросы на оставшиеся исправные экземпляры. Они выполнят оба этапа локально без перезапуска.',
  'models.form.pd.preview.hybridFallbackRecipeUnavailable':
    'Выбранный рецепт не поддерживает гибридный резервный режим.',
  'models.form.pd.preview.hybridFallbackRequiresAnyReady':
    'Гибридный резервный режим недоступен, если требуется готовность всех реплик.',
  'models.form.pd.preview.hybridFallbackProposalRouterSwitch':
    'После подтверждения Router переключится с {fromRouter} на {toRouter}, чтобы включить гибридный резервный режим.',
  'models.form.pd.preview.hybridFallbackProposalRouterAndConductor':
    'После подтверждения Router переключится с {fromRouter} на {toRouter}, чтобы включить гибридный резервный режим, и будет добавлен KV Conductor для маршрутизации по событиям KV.',
  'models.form.pd.preview.hybridFallbackProposalRouterVersion':
    'После подтверждения Router обновится до версии, поддерживающей гибридный резервный режим.',
  'models.form.pd.bindingRequired': 'Для сохранения нужен совместимый план PD.',
  'models.form.pd.recipeDefault': 'Рецепт',
  'models.form.pd.backendDefault': 'Значение бэкенда по умолчанию',
  'models.form.pd.userValue': 'Переопределение пользователя',
  'models.form.pd.preview.title': 'Оценка конфигурации',
  'models.form.pd.preview.satisfied': 'Совместимо',
  'models.form.pd.preview.reviewWarning': 'Есть риски, проверьте конфигурацию',
  'models.form.pd.preview.unresolvable': 'Не удалось сформировать конфигурацию',
  'models.form.pd.preview.mismatch': 'Конфликты конфигурации',
  'models.form.pd.preview.needs_confirmation': 'Требуется проверка',
  'models.form.pd.preview.versionUnconfirmed':
    'Используется пользовательский образ, возможна несовместимость. Проверьте конфигурацию.',
  'models.form.pd.preview.versionUnverifiedRange':
    'Выбранная версия выходит за пределы проверенного диапазона и может быть несовместима. Проверьте конфигурацию.',
  'models.form.pd.preview.sglangEventsEngineUnverified':
    'Маршрутизация по событиям KV в SGLang проверена только на официальных образах SGLang Runner. Проверьте конфигурацию.',
  'models.form.pd.preview.setting.backend': 'Бэкенд',
  'models.form.pd.preview.setting.backend_version': 'Версия бэкенда',
  'models.form.pd.preview.setting.image_name': 'Образ',
  'models.form.pd.preview.setting.run_command': 'Команда запуска',
  'models.form.pd.preview.setting.backend_parameters': 'Параметры бэкенда',
  'models.form.pd.preview.setting.env': 'Переменные окружения',
  'models.form.pd.preview.setting.features': 'Функции',
  'models.form.pd.preview.reason.versionMismatch':
    'Версия {version} не соответствует требованию ({constraint}) и может работать некорректно. Проверьте конфигурацию.',
  'models.form.pd.preview.reason.versionMismatchGeneric':
    'Выбранная версия не соответствует требованиям рецепта. Проверьте конфигурацию.',
  'models.form.pd.preview.reason.versionUnverifiedRangeDetail':
    'Версия {version} выходит за пределы проверенного диапазона ({constraint}) и может быть несовместима. Проверьте конфигурацию.',
  'models.form.pd.preview.reason.requiredImageManifestMismatch':
    'Для этого рецепта требуется проверенный манифест образа ({manifest}).',
  'models.form.pd.preview.reason.requiredImageManifestMismatchGeneric':
    'Для этого рецепта требуется проверенный манифест образа.',
  'models.form.pd.preview.reason.imageInputUnconfirmed':
    'Убедитесь, что модель поддерживает ввод изображений для E/P/D.',
  'models.form.pd.preview.reason.featureUnavailable':
    'В этом рецепте недоступны функции: {features}.',
  'models.form.pd.preview.reason.featureUnavailableGeneric':
    'Выбранные функции недоступны в этом рецепте.',
  'models.form.pd.preview.reason.backendMismatch':
    'Выбранный движок не поддерживает этот транспорт.',
  'models.form.pd.preview.reason.imageUnresolved':
    'Не удалось определить образ для этой роли.',
  'models.form.pd.preview.reason.imageIdentityUnconfirmed':
    'Ссылка на образ не имеет подтверждённого дайджеста манифеста.',
  'models.form.pd.preview.reason.sglangGatewayCliUnconfirmed':
    'Не удалось автоматически проверить параметры CLI для SGLang Model Gateway.',
  'models.form.pd.preview.reason.routerBundleUnconfirmed':
    'Не удалось автоматически проверить точку входа и параметры CLI для Router.',
  'models.form.pd.preview.reason.connectorDependencyMissing':
    'В образе отсутствует обязательный пакет {transport}.',
  'models.form.pd.preview.reason.connectorDependencyMissingGeneric':
    'В образе отсутствует обязательный транспортный пакет.',
  'models.form.pd.preview.reason.connectorDependencyUnconfirmed':
    'Убедитесь, что образ содержит пакет {transport}.',
  'models.form.pd.preview.reason.connectorDependencyUnconfirmedGeneric':
    'Убедитесь, что образ содержит требуемый транспортный пакет.',
  'models.form.pd.preview.reason.routerKvEventsDiscoveryUnsupported':
    'Версия Router {version} не поддерживает протокол обнаружения маршрутизации событий KV.',
  'models.form.pd.preview.reason.vllmKvEventsPrefillVersionRequired':
    'Для Router {router} с маршрутизацией событий KV требуется образ Prefill с vLLM 0.31.0 или новее.',
  'models.form.pd.preview.reason.featureCapabilityUnavailable':
    'Для функции «{feature}» не хватает возможностей образа: {capabilities}.',
  'models.form.pd.preview.reason.featureCapabilityUnavailableGeneric':
    'В образе отсутствуют возможности, необходимые для этой функции.',
  'models.form.pd.preview.reason.pdRequired':
    'Выберите транспорт PD перед оценкой развёртывания.',
  'models.form.pd.preview.reason.recipeUnavailable':
    'Нет опубликованного рецепта для выбранных ролей разделения.',
  'models.form.pd.preview.reason.vendorMismatch':
    'Доступные производители ускорителей не соответствуют выбранному транспорту.',
  'models.form.pd.preview.reason.multipleVendors':
    'Выберите одного производителя ускорителей для группы.',
  'models.form.pd.preview.reason.conductorWorkerUnconfirmed':
    'В выбранном размещении нет готового воркера с маршрутизируемым IPv4-адресом и поддержкой среды KV Conductor.',
  'models.form.pd.preview.reason.workerUnconfirmed':
    'В выбранном размещении нет готового воркера с поддержкой среды выполнения PD-плана.',
  'models.form.pd.preview.reason.motorEventsEngineRequirement':
    'Для маршрутизации событий KV Motor требуется официальный образ vLLM-Ascend {requirement} Runner.',
  'models.form.pd.preview.reason.motorEventsEnginePlatform':
    'Для маршрутизации событий KV Motor требуется совместимый образ vLLM-Ascend Runner. Проверьте конфигурацию.',
  'models.form.pd.preview.reason.motorEventsEngineVersion':
    'Для маршрутизации событий KV Motor требуется vLLM-Ascend {requirement} (текущая: {version}). Проверьте конфигурацию.',
  'models.form.pd.preview.reason.motorEventsEngineVersionUnconfirmed':
    'Не удалось подтвердить, что версия vLLM-Ascend соответствует {requirement} для маршрутизации событий KV Motor.',
  'models.form.pd.preview.reason.motorEventsEngineUnverified':
    'Маршрутизация событий KV Motor проверена только на официальных образах vLLM-Ascend Runner. Проверьте конфигурацию.',
  'models.form.pd.preview.reason.conductorFeatureCustomTransport':
    'Использование KV Conductor с пользовательским транспортом требует MindIE-Motor в качестве Router.',
  'models.form.pd.preview.reason.conductorFeatureRequired':
    'Для KV Conductor требуется MindIE-Motor с включённой маршрутизацией событий KV.',
  'models.form.pd.preview.reason.motorEventsEngineSettingsUnsupported':
    'Для маршрутизации событий KV Motor требуется префиксное кэширование и токенизатор развёртывания.',
  'models.form.pd.preview.reason.routerBundlePlatformMismatch':
    'Не найден воркер, совместимый со встроенным образом Router.',
  'models.form.pd.preview.reason.routerImagePlatformMismatch':
    'Выбранный образ Router несовместим с архитектурой целевого воркера.',
  'models.form.pd.preview.reason.multipleArtifacts':
    'Этой роли соответствует несколько образов Runner; сузьте размещение на воркерах.',
  'models.form.pd.preview.reason.bundledRouterVersionNotFound':
    'Встроенная версия Router {version} недоступна.',
  'models.form.pd.preview.reason.versionNotFound':
    'Версия {version} недоступна для этой роли.',
  'models.form.pd.preview.reason.versionNotFoundGeneric':
    'Выбранная версия недоступна для этой роли.',
  'models.form.pd.preview.reason.portConflict':
    'Именованный порт {port} конфликтует с другим объявлением.',
  'models.form.pd.preview.reason.portConflictGeneric':
    'Именованный порт конфликтует с другим объявлением.',
  'models.form.pd.preview.reason.unsupportedPortScope':
    'Именованный порт {port} должен иметь область действия экземпляра.',
  'models.form.pd.preview.reason.unsupportedPortScopeGeneric':
    'Именованный порт должен иметь область действия экземпляра.',
  'models.form.pd.preview.reason.invalidConnectorOverrideKey':
    'Сохраните {key}={value} для этого транспорта и роли.',
  'models.form.pd.preview.reason.invalidConnectorOverride':
    'Укажите ровно один JSON-объект --kv-transfer-config для этой роли.',
  'models.form.pd.preview.reason.imageAndVersion':
    'Нельзя одновременно указывать пользовательский образ и фиксировать версию бэкенда.',
  'models.form.pd.preview.reason.vllmEventsManagedCommandRequired':
    'Маршрутизация событий KV vLLM требует управляемую команду Prefill для публикации метаданных кэша.',
  'models.form.pd.preview.reason.vllmEventsEnvUnsupported':
    'Маршрутизация событий KV vLLM требует полные хэши событий SHA-256 и стандартное начальное значение хэша.',
  'models.form.pd.preview.reason.vllmEventsConfigUnsupported':
    'Сохраните издатель KV, активную конечную точку, конечную точку воспроизведения и тему из рецепта.',
  'models.form.pd.preview.reason.vllmEventsParamsUnsupported':
    'Маршрутизация событий KV vLLM требует масштабирование Prefill, метрики и кэширование sha256_cbor.',
  'models.form.pd.preview.reason.sglangEventsTokenizerMismatch':
    'Маршрутизация событий KV SGLang требует токенизатор развёртывания и кэш Radix.',
  'models.form.pd.preview.reason.routerEntrypointUnverified':
    'Образ не содержит проверенных сведений о точке входа и CLI-возможностях Router.',
  'models.form.pd.preview.reason.routerCommandConflict':
    'Базовая команда Router конфликтует с параметром {flag}.',
  'models.form.pd.preview.reason.routerCommandConflictGeneric':
    'Базовая команда Router конфликтует с обязательным параметром.',
  'models.form.pd.preview.reason.unknownPort':
    'Команда Router ссылается на необъявленный порт {port}.',
  'models.form.pd.preview.reason.unknownPortGeneric':
    'Команда Router ссылается на необъявленный порт.',
  'models.form.pd.preview.reason.routerIncompatible':
    'Выбранный Router не объявляет совместимость с {router}.',
  'models.form.pd.preview.reason.routerIncompatibleGeneric':
    'Выбранный Router несовместим с этим транспортом.',
  'models.form.pd.preview.reason.motorRouterCommandExecutable':
    'Команда запуска Motor Router должна начинаться с исполняемого файла.',
  'models.form.pd.preview.reason.motorCommandManaged':
    'Motor Coordinator использует управляемую конфигурацию и команду запуска.',
  'models.form.pd.preview.reason.managedRouterCommandOverride':
    'Полная команда Router поддерживается только для пользовательского транспорта.',
  'models.form.pd.preview.reason.routerImageRequired':
    'Для MindIE-Motor Router в пользовательском транспорте необходимо указать имя образа.',
  'models.form.pd.preview.reason.motorArtifactUnverified':
    'Для Motor требуется проверенный образ Coordinator. Проверьте конфигурацию.',
  'models.form.pd.preview.reason.routerCommandRequired':
    'Для пользовательского транспорта требуется команда запуска Router.',
  'models.form.pd.preview.reason.sglangRouterBundleUnverified':
    'Нативный SGLang Router требует проверенный исполняемый файл.',
  'models.form.pd.preview.reason.routerKvEventsUnverified':
    'Для маршрутизации событий KV требуется проверенный нативный исполняемый файл vLLM Router.',
  'models.form.pd.preview.reason.epdNativeRouterRequired':
    'Для E/P/D требуется проверенный нативный vLLM Router с поддержкой --epd-config.',
  'models.form.pd.preview.reason.sglangGatewayMissing':
    'Используйте опубликованный образ, содержащий SGLang Model Gateway.',
  'models.form.pd.preview.reason.conductorImageInvalid':
    'Для KV Conductor с пользовательским бэкендом требуется указать имя образа.',
  'models.form.pd.preview.reason.conductorBindingManagedFlag':
    'Параметр {flag} для KV Conductor должен использовать {expected}.',
  'models.form.pd.preview.reason.conductorBindingManagedPort':
    'Порт KV Conductor назначается GPUStack автоматически.',
  'models.form.pd.preview.reason.conductorArgumentUnsupported':
    'Встроенный KV Conductor не поддерживает параметр {flag}.',
  'models.form.pd.preview.reason.conductorArgumentUnsupportedGeneric':
    'Встроенный KV Conductor не поддерживает этот параметр.',
  'models.form.pd.preview.reason.conductorArgumentOptionPrefix':
    'Параметры KV Conductor должны начинаться с флага опции.',
  'models.form.pd.preview.reason.conductorArgumentLiteral':
    'Аргументы KV Conductor должны использовать литеральные значения.',
  'models.form.pd.preview.reason.conductorArgumentPlaceholders':
    "В шаблонах команды KV Conductor поддерживаются только '{{worker_ip}}' и '{{port}}'.",
  'models.form.pd.preview.reason.conductorArgumentPositiveInt':
    'Для параметра {flag} KV Conductor требуется одно положительное целое число.',
  'models.form.pd.preview.reason.routerCatalogImageUnavailable':
    'Нет совместимого опубликованного образа для {router}.',
  'models.form.pd.preview.reason.routerCatalogImageUnavailableGeneric':
    'Нет совместимого опубликованного образа Router.',
  'models.form.pd.preview.reason.routerCatalogStandaloneImageUnavailable':
    'Нет опубликованного отдельного образа для {router}.',
  'models.form.pd.preview.reason.routerCatalogStandaloneImageUnavailableGeneric':
    'Нет опубликованного отдельного образа Router.',
  'models.form.pd.preview.reason.routerCatalogImageMultiple':
    'Для {router} подходит несколько опубликованных образов. Сузьте размещение Worker или укажите версию.',
  'models.form.pd.preview.reason.routerCatalogImageMultipleGeneric':
    'Подходит несколько опубликованных образов Router. Сузьте размещение Worker или укажите версию.',
  'models.form.pd.preview.reason.routerCommandParseError':
    'Недопустимая команда запуска Router: {detail}',
  'models.form.pd.preview.reason.conductorCatalogImageUnavailable':
    'Нет совместимого опубликованного образа для KV Conductor.',
  'models.form.pd.preview.reason.conductorCatalogImageNotPublished':
    'Нет опубликованного образа для KV Conductor.',
  'models.form.pd.preview.reason.conductorCatalogImageMultiple':
    'Для KV Conductor подходит несколько опубликованных образов. Сузьте размещение Worker или укажите версию.',
  'models.form.pd.preview.reason.conductorVersionUnsupported':
    'KV Conductor наследует версию от MindIE-Motor и не поддерживает отдельную версию бэкенда.',
  'models.form.pd.preview.reason.conductorBackendUnsupported':
    'KV Conductor наследует бэкенд от MindIE-Motor и не принимает отдельный бэкенд.',
  'models.form.pd.preview.reason.conductorImageBlank':
    'Имя образа KV Conductor не может быть пустым.',
  'models.form.pd.preview.reason.conductorImageRouterRequired':
    'Для запуска KV Conductor требуется образ MindIE-Motor Router.',
  'models.form.pd.preview.reason.conductorImageUnavailable':
    'Для KV Conductor требуется определенный образ MindIE-Motor или явное имя образа.',
  'models.form.pd.preview.reason.conductorCommandExecutableRequired':
    'Команда запуска KV Conductor должна начинаться с исполняемого файла.',
  'models.form.pd.preview.reason.conductorCommandParseError':
    'Недопустимая команда KV Conductor: {detail}',
  'models.form.pd.preview.reason.conductorEnvInvalid':
    "Переменные среды KV Conductor поддерживают только литералы или '{{worker_ip}}'/'{{port}}' и не могут переопределять изоляцию CPU.",
  'models.form.pd.preview.reason.invalidGpuSelector':
    'Недопустимый селектор GPU: {detail}',
  'models.form.pd.preview.reason.invalidGpuSelectorGeneric':
    'Недопустимый селектор GPU.',
  'models.form.pd.preview.reason.epdRequiresTopology':
    'Для роли Encoder требуется топология E/P/D.',
  'models.form.pd.preview.reason.epdRequiresEncoder':
    'Для E/P/D требуется одна роль Encoder.',
  'models.form.pd.preview.reason.epdRequiresRouter':
    'Для E/P/D требуется роль Router.',
  'models.form.pd.preview.reason.epdNoRecipe':
    'Для транспорта «{mode}» нет опубликованного рецепта E/P/D.',
  'models.form.pd.preview.reason.encoderUnsupportedFeatures':
    'Encoder не поддерживает расширенный KV-кэш и спекулятивное декодирование.',
  'models.form.pd.preview.reason.disaggregationLoraUnsupported':
    'Разделенное развертывание PD не поддерживает адаптеры LoRA.',
  'models.form.pd.preview.reason.disaggregationScheduledScalingUnsupported':
    'Масштабирование по расписанию не поддерживается для разделенного развертывания PD.',
  'models.form.pd.preview.reason.sglangRouterFamilyPinUnsupported':
    'Выберите конкретный компонент SGLang Router, чтобы зафиксировать его версию.',
  'models.form.pd.preview.reason.routerSingleReplica':
    'Роль Router должна иметь ровно 1 реплику.',
  'models.form.pd.preview.reason.conductorSingleReplica':
    'Роль KV Conductor должна иметь ровно 1 реплику.',
  'models.form.pd.preview.reason.conductorCpuOnly':
    'KV Conductor использует только CPU и не поддерживает параметры GPU или движка модели.',
  'models.form.pd.preview.reason.customCacheUnsupported':
    'Пользовательский режим PD нельзя использовать вместе с управляемым GPUStack расширенным KV-кэшем.',
  'models.form.pd.preview.reason.igwGlobalPolicy':
    'vLLM Router с --enable-igw использует глобальную политику маршрутизации. Замените {flags} на --policy.',
  'models.form.pd.preview.reason.backendCannotDisaggregate':
    'Бэкенд {backends} не поддерживает разделение PD.',
  'models.form.pd.preview.reason.roleBackendModeMismatch':
    'Роль «{role}» использует бэкенд «{backend}», несовместимый с режимом PD «{mode}».',
  'models.form.roles.encoder': 'Encoder',
  'models.form.pd.backendCommand': 'Команда бэкенда',
  'models.form.pd.platformBinding': 'Привязка платформы',
  'models.form.pd.restoreDefault': 'Восстановить значение {key}',
  'models.form.pd.runnerImage': 'Входит в Runner',
  'models.form.pd.imageSource.runner': 'Runner',
  'models.form.pd.imageSource.roleCatalog': 'Каталог ролей',
  'models.form.pd.imageSource.standalone': 'Отдельный образ',
  'models.form.pd.imageSource.backendVersion': 'Версия бэкенда',
  'models.form.pd.imageSource.backendDefault': 'По умолчанию для бэкенда',
  'models.form.pd.imageSource.custom': 'Пользовательский',
  'models.form.pd.imageSource.motorCatalog': 'MindIE-Motor',
  'models.form.pd.preview.topology': 'Роли разделения',
  'models.form.pd.preview.kvEvents': 'Маршрутизация по событиям KV',
  'models.form.pd.preview.hybridFallback': 'Гибридный резервный режим',
  'models.form.pd.preview.epdUnavailable':
    'Для этого транспорта нет опубликованного рецепта E/P/D.',
  'models.form.pd.preview.epdImageUnsupported':
    'Автопроверка показывает, что модель может не поддерживать входные изображения, необходимые для E/P/D.',
  'models.form.pd.preview.epdRequirements':
    'Используйте модель, которая принимает изображения.',
  'models.form.pd.preview.legacy':
    'Этот сервер предлагает только варианты транспорта.',
  'models.form.pd.preview.failed':
    'Проверка совместимости не удалась. Повторите попытку.',
  'models.form.pd.preview.standaloneImage': 'Отдельный образ',
  'models.form.roles.kvConductor': 'KV Conductor',
  'models.form.roles.conductor.scheduletype':
    'Выберите совместимого воркера для этой роли. В автоматическом режиме можно задать метки воркеров.',
  'models.form.roles.conductor.description':
    'GPUStack запускает этот сервис на CPU. Он отслеживает расположение KV-кэша Prefill для MindIE-Motor.',
  'models.form.roles.conductor.imageSource': 'Источник образа',
  'models.form.roles.conductor.imageAuto':
    'Использовать образ MindIE-Motor (Авто)',
  'models.form.roles.conductor.imageAutoHint':
    'Автоматически использует образ MindIE-Motor.',
  'models.form.roles.conductor.customImage': 'Пользовательский образ',
  'models.form.roles.conductor.runCommand.placeholder':
    "Оставьте пустым для точки входа по умолчанию; '{{'worker_ip'}}' и '{{'port'}}' необязательны (добавляются автоматически, если не указаны)",
  'models.form.roles.conductor.runCommand.tips':
    "Необязательно. Оставьте пустым для команды запуска KV Conductor по умолчанию. Шаблоны '{{'worker_ip'}}' и '{{'port'}}' можно указать явно или опустить — GPUStack добавит их автоматически.",
  'models.form.roles.router.type': 'Тип Router',
  'models.form.roles.router.imageSource': 'Источник образа',
  'models.form.roles.router.imageAuto': 'Авто',
  'models.form.roles.router.customImage': 'Пользовательский образ',
  'models.form.roles.router.imageAutoHint':
    'Образ определяется автоматически по выбранному режиму PD.',
  'models.form.roles.router.command.customImage.placeholder':
    'Оставьте пустым для точки входа Router по умолчанию или введите команду для переопределения',
  'models.form.roles.router.command.customImage.tips':
    'Необязательно. Оставьте пустым для точки входа по умолчанию для этого типа Router или введите команду для переопределения.',
  'models.form.roles.router.command.motor.placeholder':
    'Оставьте пустым для запуска python3 -m motor.coordinator.main',
  'models.form.roles.router.command.motor.tips':
    'Необязательно. Оставьте пустым для точки входа MindIE-Motor Coordinator по умолчанию; GPUStack по-прежнему управляет coordinator.json.',
  'models.instance.workloads.state.pending': 'В ожидании',
  'models.instance.workloads.state.running': 'Выполняется',
  'models.instance.workloads.state.stopped': 'Остановлено',
  'models.instance.workloads.state.failed': 'Ошибка',
  'models.instance.workloads.state.unknown': 'Неизвестно',
  'models.instance.workloads.localDPSize': 'Количество локальных DP: {count}',
  'models.instance.workloads.logicalDPSize':
    'Количество логических DP: {count}',
  'models.instance.workloads.apiReady': 'API готов',
  'models.instance.workloads.apiNotReady': 'API не готов',
  'models.instance.workloads.apiUnknown': 'Готовность API неизвестна',
  'models.instance.workloads': 'Workload / rank',
  'models.instance.workloads.pending': 'Ожидание регистрации Workload',
  'models.instance.monitor.rank': 'Мониторинг DP {rank}',
  'models.instance.monitor.engine': 'Мониторинг общего Engine',
  'models.instance.monitor.smg': 'Мониторинг SMG (attempt {attempt})',
  'models.instance.monitor.logicalDP': 'Мониторинг логического DP',
  'models.instance.monitor.logicalRank': 'Логический DP {rank} · общий Engine',
  'models.instance.monitor.logicalHint':
    'Логический DP фильтрует общий Engine. Метрики без нативного dp_rank могут показывать No data.',
  'models.instance.monitor.target': 'Мониторинг R{run} на Worker {worker}',
  'models.form.external.conflict':
    'Можно включить только один режим балансировки нагрузки параллелизма данных.',

  'models.scaling.paused': 'Приостановлено',
  'models.scaling.waiting': 'Ожидание расписания',
  'models.scaling.resume': 'Возобновить расписание',
  'models.scaling.pause.tip':
    'Развёртывание будет приостановлено с сохранением расписания. При возобновлении расписание применяется к текущему времени.',
  'models.scaling.resume.tip':
    'Развёртывания с расписанием возобновляют текущий план. Вне активных окон число реплик может оставаться нулевым.',

  'models.scaling.manual.confirm':
    'Это действие отключит масштабирование по расписанию для затронутых развертываний. Базовое количество реплик и правила будут сохранены. Продолжить?',
  'models.button.deploy': 'Развернуть модель',
  'models.button.exportYaml': 'Экспорт YAML',
  'models.button.importYaml': 'Импорт YAML',
  'models.form.yamlFile': 'YAML-файл',
  'models.import.checking': 'Проверка…',
  'models.import.hint.nothing': 'Здесь нечего импортировать',
  'models.import.pickFile': 'Выбрать файл YAML',
  'models.import.empty.title': 'Импорт YAML-файла',
  'models.import.empty.description':
    'Выберите файл с описанием развёртываний. Он сначала проверяется, и различия показываются полностью — до того, как что-либо будет записано.',
  'models.import.cluster.target': 'Целевой кластер',
  'models.import.cluster.follow': 'Как указано в файле',
  'models.import.loaded':
    'Развёртываний: {count} · совпадает с текущим состоянием кластера {cluster}',
  'models.import.loaded.hint':
    'Документ совпадает с текущим состоянием кластера {cluster}, записывать нечего.',
  'models.import.counts':
    'Развёртываний: {count} · в кластер {cluster} · изменений: {changes}',
  'models.import.parsed': 'Развёртываний: {count}',
  'models.import.fieldsDoc': 'Справочник полей',
  'models.import.nav.invalid': 'Нельзя импортировать',
  'models.import.scope.whole': 'Весь документ',
  'models.import.scope.wholeShort': 'Целиком',
  'models.import.pane.current': 'В кластере · только чтение',
  'models.import.pane.draft': 'К импорту · можно править',
  'models.import.pane.absent': 'Развёртывания с таким именем нет',
  'models.import.pane.none': 'В этом кластере нет подходящих развёртываний',
  'models.import.pane.allNew':
    'Все развёртывания здесь новые — ни одно не заменяется',
  'models.import.pane.waiting': 'Пока нечего сравнивать',
  'models.import.entry': 'Развёртывание {index}',
  'models.import.errors.title':
    'Развёртывания с ошибками конфигурации: {count}',
  'models.import.errors.position': '{current}/{total}',
  'models.import.errors.previous': 'Предыдущее',
  'models.import.errors.next': 'Следующее',
  'models.import.summary':
    'Создать: {create}, обновить: {update}, без изменений: {unchanged}.',
  'models.import.summary.replaces':
    'Обновление заменяет развёртывание содержимым файла.',
  'models.import.action.create': 'Создать',
  'models.import.action.update': 'Обновить',
  'models.import.action.unchanged': 'Без изменений',
  'models.import.yaml.revalidate': 'Проверить снова',
  'models.import.changes': 'Изменений: {count}',
  'models.import.blocked':
    'Нельзя импортировать развёртываний: {count}. Исправьте их, чтобы продолжить.',
  'models.import.pd.unresolved':
    'Перед импортом разрешите планы развёртывания PD.',
  'models.import.pd.title': 'Подтвердите планы развёртывания PD',
  'models.import.pd.confirm':
    'При импорте будут сохранены проверенные планы ниже.',
  'models.import.overwrite.title': 'Подтвердите импорт',
  'models.import.overwrite.confirm':
    'Следующие существующие развёртывания ({count}) будут полностью заменены содержимым файла. Настройки, которых нет в файле, вернутся к значениям по умолчанию.',
  'models.import.overwrite.rest':
    'Также будет создано: {create}, без изменений: {unchanged}.',
  'models.import.invalid':
    'Файл не может быть импортирован. Исправьте указанные ниже проблемы — проверка выполнится снова.',
  'models.title': 'Модели',
  'models.title.edit': 'Редактировать модель',
  'models.title.duplicate': 'Клонировать модель',
  'models.table.models': 'Модели',
  'models.table.name': 'Название модели',
  'models.form.source': 'Источник',
  'models.form.repoid': 'ID репозитория',
  'models.form.repoid.desc': 'Поддерживается только формат .gguf',
  'models.form.filename': 'Имя файла',
  'models.form.replicas': 'Реплики',
  'models.form.selector': 'Селектор',
  'models.form.env': 'Переменные окружения',
  'models.form.configurations': 'Конфигурации',
  'models.form.tabs.basic': 'Основное',
  'models.form.tabs.pd': 'Разделение PD',
  'models.form.tabs.performance': 'Ускорение',
  'models.form.tabs.scheduling': 'Размещение',
  'models.form.tabs.advanced': 'Дополн.',
  'models.form.s3address': 'S3-адрес',
  'models.form.partialoffload.tips':
    'При включении CPU оффлоудинга GPUStack будет выделять оперативную память, если ресурсов GPU недостаточно. Вы должны правильно настроить бэкенд вывода для использования гибридного CPU+GPU или полного CPU вывода.',
  'models.form.distribution.tips':
    'Позволяет переносить часть слоёв модели на один или несколько удалённых Worker, когда ресурсов текущего Worker недостаточно.',
  'models.openinplayground': 'Открыть в Песочнице',
  'models.instances': 'инстансы',
  'models.table.replicas.edit': 'Редактировать реплики',
  'model.form.ollama.model': 'Модель Ollama',
  'model.form.ollamaholder': 'Выберите или введите название модели',
  'model.deploy.sort': 'Сортировка',
  'model.deploy.search.placeholder': 'Введите <kbd>/</kbd> для поиска моделей',
  'model.form.ollamatips':
    'Подсказка: ниже представлены предустановленные модели Ollama в GPUStack. Выберите нужную или введите модель для развертывания в поле 【{name}】 справа.',
  'models.sort.name': 'По имени',
  'models.sort.size': 'По размеру',
  'models.sort.likes': 'По лайкам',
  'models.sort.trending': 'Популярные',
  'models.sort.downloads': 'По загрузкам',
  'models.sort.updated': 'По обновлению',
  'models.search.result': '{count} результатов',
  'models.data.card': 'Карточка модели',
  'models.available.files': 'Доступные файлы',
  'models.viewin.hf': 'Посмотреть в Hugging Face',
  'models.viewin.modelscope': 'Посмотреть в ModelScope',
  'models.architecture': 'Архитектура',
  'models.search.noresult': 'Связанные модели не найдены',
  'models.search.nofiles': 'Нет доступных файлов',
  'models.search.networkerror': 'Ошибка сетевого подключения!',
  'models.search.hfvisit': 'Убедитесь, что доступен',
  'models.search.unsupport':
    'Модель не поддерживается и может быть нефункциональна после развертывания.',
  'models.form.scheduletype': 'Тип планирования',
  'models.form.categories': 'Категория модели',
  'models.form.scheduletype.auto': 'Авто',
  'models.form.scheduletype.manual': 'Ручной',
  'models.form.scheduletype.gpu': 'Указать GPU',
  'models.form.scheduletype.gpuType': 'Указать тип GPU',
  'models.form.scheduletype.auto.tips':
    'Автоматическое развертывание инстансов модели на подходящие GPU в зависимости от текущих ресурсов.',
  'models.form.scheduletype.manual.tips':
    'Позволяет вручную указать GPU для развертывания инстансов модели.',
  'models.form.gpuallocation': 'Распределение GPU',
  'models.form.gpumode.full': 'Целиком',
  'models.form.gpumode.slicing': 'Нарезка',
  'models.form.gpuType.noSlicedCapacity':
    'Нет доступной ёмкости для нарезки у этого типа GPU, выберите другой тип GPU.',
  'models.form.gpuType.noPartitionProfile':
    'Нет доступного профиля раздела у этого типа GPU, выберите другой тип GPU.',
  'models.form.manual.schedule': 'Ручное распределение',
  'models.table.gpuindex': 'Индекс GPU',
  'models.table.vgpu': 'vGPU',
  'models.table.vgpu.slice': '{memory}% VRAM / {cores}% вычислений',
  'models.table.backend': 'Бэкенды',
  'models.table.acrossworker': 'Распределение по Worker',
  'models.table.cpuoffload': 'CPU оффлоуд',
  'models.table.layers': 'Слои',
  'models.form.backendSwitch.title': 'Изменить бэкенд вывода?',
  'models.form.backendSwitch.description':
    'При смене бэкенда параметры, пользовательский образ и команда запуска сбрасываются. Переменные окружения будут очищены или заменены значениями нового бэкенда по умолчанию.',
  'models.form.backend': 'Бэкенд',
  'models.form.backend_parameters': 'Параметры бэкенда',
  'models.form.backend_parameters.sglang.parserReplacement':
    'В SGLang 1.0 это имя парсера вызовов инструментов удалено. Используйте {replacement}.',
  'models.form.backend_parameters.priorityScheduling.tips':
    'Включает планирование по приоритету в движке. При включённом «Включить приоритет запросов» GPUStack сам запускает движок с ним; политика, заданная здесь, используется вместо этого.',
  'models.instance.params.configured': 'Задано пользователем',
  'models.instance.params.autoInjected': 'Автовнедрённые параметры',
  'models.search.gguf.tips':
    'GGUF-модели используют llama-box (поддерживает Linux, macOS и Windows).',
  'models.search.vllm.tips':
    'Не-GGUF модели используют vox-box для аудио и vLLM (только x86 Linux) для остальных.',
  'models.search.voxbox.tips':
    'Для развертывания аудиомодели снимите отметку GGUF.',
  'models.form.ollamalink':
    'Больше моделей в библиотеке <a href="https://www.ollama.com/library" target="_blank">Ollama</a>',
  'models.form.backend_parameters.llamabox.placeholder':
    'например: --ctx-size=8192（параметр и значение разделены знаком = или пробелом）',
  'models.form.backend_parameters.vllm.placeholder':
    'например: --max-model-len=8192（параметр и значение разделены знаком = или пробелом）',
  'models.form.backend_parameters.router.placeholder':
    'например: --prefill-policy=cache_aware（параметр и значение разделены знаком = или пробелом）',
  'models.form.backend_parameters.sglang.placeholder':
    'например: --context-length=8192（параметр и значение разделены знаком = или пробелом）',
  'models.form.backend_parameters.vllm.tips':
    'Для получения подробной информации о параметрах {backend} см. <a href={link} target="_blank">здесь</a>.',
  'models.logs.pagination.prev': 'Предыдущие {lines} строк',
  'models.logs.pagination.next': 'Следующие {lines} строк',
  'models.logs.pagination.last': 'Последняя страница',
  'models.logs.pagination.first': 'Первая страница',
  'models.logs.pagination.jump': 'Перейти к странице',
  'models.form.localPath': 'Локальный путь',
  'models.form.filePath': 'Путь к модели',
  'models.form.backendVersion': 'Версия бэкенда',
  'models.form.backendVersion.tips':
    'Чтобы использовать желаемую версию {backend} {version}, система автоматически создаст виртуальную среду в онлайн-окружении для установки соответствующей версии. После обновления GPUStack версия бэкенда останется зафиксированной. {link}',
  'models.form.customImage': 'Пользовательский образ',
  'models.form.customImage.entry': 'Использовать свой образ…',
  'models.form.customImage.backToVersion': 'Выбрать версию вместо образа',
  'models.form.customImage.tips':
    'Используйте собственный образ {backend} вместо версии из каталога. GPUStack не проверяет совместимость этого образа по каталогу сред запуска; убедитесь, что он поддерживает ваши устройства и распределённую конфигурацию.',
  'models.form.customRunCommand.tips':
    'Для встроенных бэкендов укажите аргументы запуска без имени исполняемого файла. GPUStack добавит хост, порт и, при необходимости, параметры распределённого запуска.',
  'models.form.gpuselector': 'Селектор GPU',
  'models.form.backend.llamabox':
    'Для моделей формата GGUF. Поддержка Linux, macOS и Windows.',
  'models.form.backend.vllm':
    'Встроенная поддержка устройств NVIDIA, AMD, Ascend, Hygon, Moore Threads, Iluvatar, MetaX и T-Head PPU.',
  'models.form.backend.voxbox': 'Поддерживает только GPU NVIDIA и CPU.',
  'models.form.backend.mindie': 'Поддерживает только Ascend NPU.',
  'models.form.backend.sglang':
    'Встроенная поддержка устройств NVIDIA, AMD, Ascend, Moore Threads, MetaX и T-Head PPU.',
  'models.form.search.gguftips':
    'Для Worker на macOS/Windows отметьте GGUF (для аудиомоделей снимите).',
  'models.form.button.addlabel': 'Добавить метку',
  'models.filter.category': 'Фильтр по категориям',
  'models.list.more.logs': 'Показать больше',
  'models.catalog.release.date': 'Дата выпуска',
  'models.localpath.gguf.tips.title': 'Модель формата GGUF',
  'models.localpat.safe.tips.title': 'Модель формата Safetensors',
  'models.localpath.shared.tips.title': 'Шардированная GGUF-модель',
  'models.localpath.gguf.tips':
    'Укажите файл модели, например: /data/models/model.gguf.',
  'models.localpath.safe.tips':
    'Укажите каталог модели, содержащий файлы .safetensors и config.json, например /data/models/model.',
  'models.localpath.chunks.tips':
    'Укажите первый шард модели, например: /data/models/model-00001-of-00004.gguf.',
  'models.form.replicas.tips':
    'Несколько реплик обеспечивают балансировку нагрузки для { api } запросов.',
  'models.table.list.empty': 'Модели отсутствуют!',
  'models.table.list.getStart':
    '<span style="margin-right: 5px;font-size: 13px;">Начните работу с</span> <span style="font-size: 14px;font-weight: 700">DeepSeek-R1-Distill-Qwen-1.5B</span>',
  'models.table.llamaAcrossworker': 'Llama-box между Worker',
  'models.table.vllmAcrossworker': 'vLLM между Worker',
  'models.form.releases': 'Релизы',
  'models.form.moreparameters': 'Описание параметров',
  'models.table.vram.allocated': 'Выделенная VRAM',
  'models.table.vram.workers': '{n} Worker',
  'models.instance.workergpu': '{n} Worker / {m} GPU',
  'models.instance.mainworker': 'Главный Worker (Main)',
  'models.instance.worker': 'Worker',
  'models.instance.workerip': 'IP:порт Worker',
  'models.form.backend.warning':
    'Выбранный бэкенд не поддерживает модели GGUF. Пожалуйста, добавьте бэкенд с поддержкой GGUF в разделе Бэкенды вывода.',
  'models.form.backend.warning.gguf':
    'Пожалуйста, убедитесь, что выбранный пользовательский бэкенд поддерживает модели GGUF.',
  'models.form.ollama.warning':
    'Чтобы развернуть бэкенд для моделей Ollama с использованием llama-box , выполните следующие шаги.',
  'models.form.backend.warning.llamabox':
    'Чтобы использовать бэкенд llama-box , укажите полный путь к файлу модели (например,<span style="font-weight: 700">/data/models/model.gguf</span>). Для шардированных моделей укажите путь к первому шарду (например,<span style="font-weight: 700">/data/models/model-00001-of-00004.gguf</span>).',
  'models.form.keyvalue.paste':
    'Вставьте несколько строк текста, где каждая строка содержит пару ключ-значение. Ключ и значение разделяются знаком равенства (=), а разные пары — символами новой строки.',
  'models.form.files': 'Файлы',
  'models.table.status': 'Статус',
  'models.form.validationPolicyUnavailable':
    'Не удалось загрузить политику проверки совместимости движка.',
  'models.form.skipEngineValidation':
    'Пропустить проверку совместимости движка',
  'models.form.skipEngineValidation.tips':
    'Проблемы совместимости движка отображаются как предупреждения. Ограничения ресурсов и платформы сохраняются. Движок может не запуститься.',
  'models.form.roles.inheritModel': 'Наследовать настройку модели',
  'models.engineValidation.warning': 'Предупреждение о совместимости движка',
  'models.form.deployAnyway': 'Всё равно развернуть',
  'models.form.evaluationBlocked':
    'Не удаётся развернуть эту конфигурацию. Проверьте параметры модели и доступные ресурсы.',
  'models.form.submit.anyway': 'Отправить в любом случае',
  'models.form.evaluating': 'Анализ совместимости модели',
  'models.form.incompatible': 'Обнаружена несовместимость',
  'models.form.nativeAnthropicApi': 'Нативный Anthropic API',
  'models.form.nativeAnthropicApi.tips':
    'Включите, если сервер инференса сам реализует Anthropic Messages API (например, свежие версии vLLM): тогда запросы к /v1/messages доходят до него как есть. Если выключено, /v1/messages по-прежнему работает, но сначала преобразуется в /v1/chat/completions.',
  'models.form.restart.onerror': 'Автоперезапуск при ошибке',
  'models.form.restart.onerror.tips':
    'При возникновении ошибки система автоматически попытается перезапуститься.',
  'models.form.requestPriorityMode': 'Включить приоритет запросов',
  'models.form.requestPriorityMode.tips':
    'Запускать каждый движок vLLM / SGLang развёртывания с приоритетным планированием, чтобы шлюз планировал запросы по классу приоритета вызывающей стороны. Изменение на действующем развёртывании перезапускает его экземпляры. Требуется vLLM 0.9.2+ или SGLang 0.5.3+; движок более ранней версии запускается без приоритетного планирования, и запросы идут без приоритета.',
  'models.form.check.params': 'Проверка конфигурации...',
  'models.form.check.pdResourceEstimate': 'Оценка ресурсов',
  'models.form.check.passed': 'Проверка совместимости пройдена',
  'models.form.check.claims':
    'Модель требует примерно {vram} VRAM и {ram} RAM.',
  'models.form.check.claims2': 'Модель требует примерно {vram} VRAM.',
  'models.form.check.claims3': 'Модель требует примерно {ram} RAM.',
  'models.form.check.claims.group':
    'Группа требует примерно {vram} VRAM и {ram} RAM суммарно.',
  'models.form.check.claims.role':
    '{role} × {replicas}: примерно {vram} VRAM на реплику',
  'models.form.check.claims.role.total':
    '{role} × {replicas}: примерно {vram} VRAM суммарно',
  'models.form.check.claims.role.ram':
    '{role} × {replicas}: примерно {ram} RAM суммарно',
  'models.form.update.tips':
    'Изменения вступят в силу только после удаления и повторного создания инстанса.',
  'models.table.download.progress': 'Прогресс',
  'models.table.button.apiAccessInfo': 'Доступ к API',
  'models.table.button.apiAccessInfo.tips':
    'Для интеграции этой модели со сторонними приложениями используйте следующие данные: URL доступа, имя модели и ключ API. Эти учетные данные необходимы для обеспечения правильного подключения и использования сервиса модели.',
  'models.table.apiAccessInfo.endpoint': 'URL доступа',
  'models.table.apiAccessInfo.modelName': 'Имя модели',
  'models.table.apiAccessInfo.apikey': 'Ключ API',
  'models.table.apiAccessInfo.openaiCompatible': 'Совместимо с OpenAI',
  'models.table.apiAccessInfo.anthropicCompatible': 'Совместимо с Anthropic',
  'models.table.apiAccessInfo.jinaCompatible': 'Совместимо с Jina',
  'models.table.apiAccessInfo.gotoCreate': 'Перейти к созданию',
  'models.search.parts': '{n} частей',
  'models.search.evaluate.error': 'Возникла ошибка при вычислении: ',
  'models.ollama.deprecated.title': 'Объявление об устаревании',
  'models.ollama.deprecated.current':
    '<span class="bold-text">Текущая версия (v0.6.1): </span>Модели Ollama в настоящее время доступны для использования.',
  'models.ollama.deprecated.upcoming':
    '<span class="bold-text">Предстоящая версия (v0.7.0): </span>Источник моделей Ollama будет удалён из интерфейса.',
  'models.ollama.deprecated.following':
    '<span class="bold-text">После обновления до версии (v0.7.0),</span> все ранее развёрнутые модели продолжат работать в обычном режиме.',
  'models.ollama.deprecated.issue':
    'См. связанную проблему: <a href="https://github.com/gpustack/gpustack/issues/1979" target="_blank">#1979 на GitHub</a>.',
  'models.ollama.deprecated.notice':
    'Источник моделей Ollama объявлен устаревшим начиная с версии v0.6.1. Подробности см. в <a href="https://github.com/gpustack/gpustack/issues/1979" target="_blank">соответствующей проблеме на GitHub</a>.',
  'models.backend.mindie.310p':
    'Ascend 310P поддерживает только FP16, поэтому необходимо установить --dtype=float16.',
  'models.form.gpuCount': 'GPU на реплику',
  'models.form.gpuType': 'Тип GPU',
  'models.form.optimizeLongPrompt': 'Оптимизировать длинные промпты',
  'models.form.enableSpeculativeDecoding':
    'Включить спекулятивное декодирование',
  'models.form.check.clusterUnavailable': 'Текущий кластер недоступен',
  'models.form.check.otherClustersAvailable':
    'Доступные кластеры: {clusters}. Пожалуйста, переключитесь на другой кластер.',
  'models.button.accessSettings': 'Настройки доступа',
  'models.table.accessScope': 'Область доступа',
  'models.table.accessScope.all': 'Все пользователи',
  'models.table.userSelection': 'Выбор пользователей',
  'models.button.accessSettings.tips':
    'Изменения в настройках доступа вступают в силу через одну минуту.',
  'models.table.userSelection.tips':
    'Администраторы по умолчанию имеют доступ ко всем моделям.',
  'models.table.filterByName': 'Фильтр по имени пользователя',
  'models.table.admin': 'Администратор',
  'models.table.noselected': 'Пользователи не выбраны',
  'models.table.users.all': 'Все пользователи',
  'models.table.users.selected': 'Выбранные пользователи',
  'models.table.nouserFound': 'Пользователи не найдены',
  'models.form.performance': 'Производительность',
  'models.form.gpus.notfound': 'GPU не найдены',
  'models.form.gpus.loadFailed': 'Не удалось загрузить список GPU.',
  'models.form.extendedkvcache': 'Включить расширенный KV-кэш',
  'models.form.chunkSize': 'Размер чанков кэша',
  'models.form.maxCPUSize': 'Максимальный размер CPU кэша (ГиБ)',
  'models.form.remoteURL': 'URL удаленного хранилища',
  'models.form.remoteURL.tips':
    'Подробности см. в <a href="https://docs.lmcache.ai/api_reference/configurations.html" target="_blank">документации по конфигурации</a>.',
  'models.form.runCommandPlaceholder':
    'напр., vllm serve Qwen/Qwen2.5-1.5B-Instruct',
  'models.accessSettings.public': 'Публичный',
  'models.accessSettings.authed': 'Аутентифицированный',
  'models.accessSettings.allowedUsers': 'Разрешенные пользователи',
  'models.accessSettings.public.tips':
    'При публичном доступе любой пользователь может получить доступ к модели без аутентификации, что может привести к риску утечки данных.',
  'models.table.button.deploy': 'Развернуть сейчас',
  'models.form.backendVersion.holder': 'Введите или выберите версию',
  'models.form.gpusperreplica': 'GPU на реплику',
  'models.form.gpusAllocationType': 'Тип распределения GPU',
  'models.form.gpusAllocationType.auto': 'Авто',
  'models.form.gpusAllocationType.custom': 'Вручную',
  'models.form.gpusAllocationType.auto.tips':
    'Система автоматически вычисляет количество GPU на реплику, по умолчанию используя степени двойки и ограничиваясь выбранными GPU.',
  'models.form.gpusAllocationType.custom.tips':
    'Вы можете указать точное количество GPU на реплику.',
  'models.mymodels.status.inactive': 'Остановлен',
  'models.mymodels.status.degrade': 'Не готов',
  'models.mymodels.status.active': 'Готов',
  'models.form.kvCache.tips':
    'Для расширенного KV-кэша и спекулятивного декодирования нужен движок vLLM или SGLang. Выберите совместимый бэкенд.',
  'models.form.kvCache.tips2': 'Требуется движок vLLM или SGLang.',
  'models.form.kvCache.backend': 'Бэкенд кеширования',
  'models.form.kvCache.local': 'Кеш внутри процесса',
  'models.form.kvCache.service.tips':
    'Показаны только сервисы кеширования из того же кластера, совместимые с выбранным бэкендом.',
  'models.form.kvCache.shared.compatibleBackends':
    'Для сервисов кеширования нужен движок vLLM или SGLang.',
  'models.kvCache.degraded.tips':
    'Общий KV-кеш не активен для этого экземпляра',
  'models.kvCache.endpointDead.tips':
    'Общий кеш, к которому был подключён этот экземпляр, больше недоступен; перезапустите экземпляр для восстановления',
  'models.kvCache.service': 'Сервис кеширования',
  'models.kvCache.hitRate': 'Доля попаданий во внешний кеш ({window})',
  'models.kvCache.hitRate.window': '1h',
  'models.form.scheduling': 'Планирование',
  'models.form.scaling': 'Плановое масштабирование',
  'models.form.scaling.enable': 'Включить плановое масштабирование',
  'models.form.scaling.enable.tips':
    'Изменять количество реплик в повторяющихся временных окнах (например, больше днём и меньше ночью). Вне всех окон модель использует настроенное количество реплик в качестве базового значения.',
  'models.form.scaling.tz.note':
    'Время расписания использует общесерверный часовой пояс (GPUSTACK_TIMEZONE, по умолчанию — часовой пояс сервера).',
  'models.form.scaling.rules': 'Правила',
  'models.form.scaling.cron': 'Выражение cron',
  'models.form.scaling.useCron': 'Использовать CRON-выражение',
  'models.form.scaling.repeat': 'Повтор',
  'models.form.scaling.repeat.daily': 'Каждый день',
  'models.form.scaling.repeat.weekdays': 'Будни (Пн–Пт)',
  'models.form.scaling.repeat.weekends': 'Выходные (Сб–Вс)',
  'models.form.scaling.repeat.weekly': 'Каждую неделю',
  'models.form.scaling.repeat.monthly': 'Ежемесячно',
  'models.form.scaling.repeat.cron': 'CRON',
  'models.form.scaling.weekdaysLabel': 'Дни недели',
  'models.form.scaling.monthdaysLabel': 'Дни месяца',
  'models.form.scaling.startTime': 'Время начала',
  'models.form.scaling.endTime': 'Время окончания',
  'models.form.scaling.time.hour': 'Час',
  'models.form.scaling.time.minute': 'Минута',
  'models.form.scaling.crossDay': 'Заканчивается на следующий день',
  'models.form.scaling.nextDayBadge': '+1 дн.',
  'models.form.scaling.timezone': 'Часовой пояс',
  'models.form.scaling.tz.all': 'Все расписания используют часовой пояс {tz}',
  'models.form.scaling.duration': 'Длительность',
  'models.form.scaling.durationUnit': 'Единица времени',
  'models.form.scaling.windowReplicas': 'Реплики в окне',
  'models.form.scaling.unit.minutes': 'Минуты',
  'models.form.scaling.unit.hours': 'Часы',
  'models.form.scaling.unit.days': 'Дни',
  'models.form.scaling.startCron': 'Начало окна',
  'models.form.scaling.endCron': 'Конец окна',
  'models.form.scaling.baseline': 'Базовое количество реплик',
  'models.form.scaling.baseline.tips':
    'Количество реплик, используемое, когда текущее время вне всех окон.',
  'models.form.scaling.baselineNote':
    'Значение Replicas, заданное выше, используется как базовое — количество реплик, применяемое, когда текущее время вне всех окон.',
  'models.form.scaling.preview.unavailable':
    'Предпросмотр недоступен. Выражение сохранено без изменений.',
  'models.form.scaling.draft.title':
    'Проверьте несохранённые изменения расписания',
  'models.form.scaling.draft.discard':
    'Черновик может быть недействительным или неподдерживаемым. Продолжите редактирование либо отмените изменения и отключите расписание. Будет восстановлен исходный план; если его не было, расписание не будет сохранено.',
  'models.form.scaling.draft.edit': 'Продолжить редактирование',
  'models.form.scaling.cron.required': 'Введите выражение cron',
  'models.form.scaling.cron.fiveFields': 'Нужны 5 полей: мин час день мес дн',
  'models.form.scaling.cron.invalid': 'Недопустимое выражение cron',
  'models.form.scaling.meaning': 'Сводка',
  'models.form.scaling.summary.monthDays': 'День {days}',
  'models.form.scaling.freq.minute': 'Каждую минуту',
  'models.form.scaling.freq.hour': 'Раз в час',
  'models.form.scaling.freq.day': 'Раз в день',
  'models.form.scaling.freq.week': 'Раз в неделю',
  'models.form.scaling.freq.month': 'Раз в месяц',
  'models.form.scaling.freq.year': 'Раз в год',
  'models.form.scaling.next': 'Следующее окно:',
  'models.form.scaling.current': 'Текущее окно:',
  'models.form.scaling.addRule': 'Добавить правило',
  'models.form.scaling.removeRule': 'Удалить правило',
  'models.form.scaling.rules.invalid':
    'Проверьте выражение cron, число реплик и длительность каждого правила.',
  'models.form.scaling.rules.required':
    'Добавьте хотя бы одно правило или отключите плановое масштабирование.',
  'models.form.scaling.hint':
    'Каждое правило открывает окно в момент начала на заданную длительность и держит своё количество реплик. Вне всех окон модель использует базовое количество реплик, указанное выше. При перекрытии окон действует то, что началось позже всех.',
  'models.form.scaling.conflict':
    'Конфликт: правила с одинаковым временем начала ({times}) имеют разное количество реплик. Задайте одинаковое количество реплик или разное время начала.',
  'models.form.scaling.overlap':
    'Перекрытие: окна ({times}) перекрываются; в местах перекрытия действует правило, начавшееся позже.',
  'models.form.ramRatio': 'Соотношение ОЗУ к VRAM',
  'models.form.ramSize': 'Максимальный размер ОЗУ (ГиБ)',
  'models.form.ramRatio.tips':
    'Соотношение системной оперативной памяти к видеопамяти GPU, используемое для KV-кэша. Например, 2.0 означает, что кэш в ОЗУ может быть в два раза больше, чем в видеопамяти GPU.',
  'models.form.ramSize.tips':
    'Максимальный размер KV-кэша, хранящегося в системной памяти (ГиБ). Если задано, это значение переопределяет "{content}".',
  'models.form.chunkSize.tips': 'Количество Token на чанк KV-кэша.',
  'models.form.mode': 'Режим',
  'models.form.algorithm': 'Алгоритм',
  'models.form.draftModel': 'Черновая модель',
  'models.form.numDraftTokens': 'Количество черновых Token',
  'models.form.ngramMinMatchLength': 'Минимальная длина совпадения N-граммы',
  'models.form.ngramMaxMatchLength': 'Максимальная длина совпадения N-граммы',
  'models.form.mode.throughput': 'Пропускная способность',
  'models.form.mode.latency': 'Задержка',
  'models.form.mode.baseline': 'Стандартный',
  'models.form.mode.throughput.tips':
    'Оптимизировано для высокой пропускной способности при большом числе одновременных запросов.',
  'models.form.mode.latency.tips':
    'Оптимизировано для низкой задержки при небольшом числе одновременных запросов.',
  'models.form.mode.baseline.tips':
    'Работает с полной исходной точностью и отдаёт приоритет совместимости.',
  'models.form.draftModel.placeholder': 'Выберите или введите черновую модель',
  'models.form.draftModel.tips':
    'Вы можете ввести локальный путь (например, /path/to/model) или выбрать модель из Hugging Face или ModelScope (например, Tengyunw/qwen3_8b_eagle3). Система автоматически сопоставит модель на основе источника основной модели, а для модели из локального пути — по хабу, который использует каталог моделей. Передаётся как model (--spec-model) у vLLM или --speculative-draft-model-path у SGLang.',
  'models.form.algorithm.tips':
    'Соответствует method (--spec-method) у vLLM и --speculative-algorithm у SGLang. Другие алгоритмы передаются бэкенду под его собственным именем, например dflash; при заданной черновой модели vLLM может взять алгоритм из её конфигурации.',
  'models.form.numDraftTokens.tips':
    'Соответствует num_speculative_tokens (--spec-tokens) у vLLM и --speculative-num-draft-tokens у SGLang. Если не задано, решает бэкенд.',
  'models.form.quantization': 'Квантование',
  'models.form.backend.custom': 'Пользовательский',
  'models.form.rules.nameWithRoute':
    'При включённом маршруте модели имя должно начинаться с латинской буквы. Не более 63 символов: латинские буквы, цифры, точки (.), подчёркивания (_) и дефисы (-); последний символ — буква или цифра.',
  'models.form.rules.name':
    'До 63 символов; только буквы, цифры, точки (.), подчёркивания (_) и дефисы (-); должно начинаться и заканчиваться буквенно-цифровым символом.',
  'models.catalog.button.explore': 'Найти больше моделей',
  'models.catalog.precision': 'Точность',
  'models.form.gpuPerReplica.tips': 'Введите произвольное число',
  'models.form.generic_proxy': 'Включить универсальный прокси',
  'models.form.enableModelRoute': 'Включить маршрут модели',
  'models.form.enableModelRoute.tips':
    'Создаёт маршрут с тем же именем, что и развёртывание. Имя развёртывания должно начинаться с латинской буквы.',
  'models.form.generic_proxy.tips':
    'После включения универсального прокси вы можете получать доступ к URI-путям, которые не следуют стандарту OpenAI API.',
  'models.form.generic_proxy.button': 'Универсальный прокси',
  'models.accessControlModal.includeusers': 'Включить пользователей',
  'models.table.genericProxy':
    'Используйте следующий префикс пути и укажите имя модели либо в заголовке запроса <span class="bold-text">X-GPUStack-Model</span>, либо в поле model в теле запроса. Все запросы с этим префиксом пути будут перенаправлены в бэкенд вывода.',
  'models.form.backendVersion.deprecated': 'Устаревший',
  'models.accessSettings.public.desc': 'Доступно всем без аутентификации.',
  'models.accessSettings.authed.tips':
    'Доступно всем аутентифицированным пользователям платформы.',
  'models.accessSettings.allowedUsers.tips':
    'Доступ к модели имеют только назначенные пользователи.',
  'models.form.backendVersions.tips': `Чтобы использовать больше версий, перейдите на страницу {link} и отредактируйте бэкенд для добавления версий.`,
  'models.catalog.nogpus.tips':
    'В выбранном кластере нет доступных GPU, совместимых с этой моделью.',
  'models.form.modelfile.notfound':
    'Указанный путь к файлу модели не существует на GPUStack Server. Рекомендуется размещать файл модели по одному и тому же пути как на GPUStack Server, так и на Worker GPUStack. Это поможет системе принимать лучшие решения по распределению ресурсов.',
  'models.form.readyWorkers': 'Worker готово',
  'models.form.maxContextLength': 'Максимальная длина контекста',
  'models.form.backend.helperText':
    'Пока не включено. Будет включено после развёртывания.',
  'models.table.instance.benchmark': 'Запустить бенчмарк',
  'models.table.modelView': 'Список моделей',
  'models.table.instanceView': 'Список экземпляров',
  'models.table.category': 'Категория',
  'models.instance.currentRun': 'Текущий запуск',
  'models.instance.previousRun': 'Предыдущий запуск',
  'models.instance.startHistory': 'История запусков',
  'models.instance.startHistory.tips':
    'Показывает логи запуска до последнего перезапуска, вызванного ошибкой.',
  'models.instance.logs.waiting': 'Ожидание журналов…',
  'models.instance.logs.waitTimeout':
    'Время ожидания журналов истекло. Повторите попытку.',
  'models.instance.logs.workerUnreachable':
    'Не удалось подключиться к воркеру.',
  'models.instance.logs.workerTimeout':
    'Время ожидания ответа от воркера истекло.',
  'models.instance.logs.historyUnavailable':
    'Журналы выбранного запуска больше недоступны.',
  'models.instance.logs.historyChanged':
    'Экземпляр перезапущен. Этот воркер не может продолжить чтение журналов выбранного ранее запуска.',
  'models.instance.logs.emptySnapshot': 'В журнале этого запуска нет записей.',
  'models.instance.logs.requestFailed':
    'Не удалось загрузить журналы экземпляра.',
  'models.instance.logs.downloading': 'Загрузка… {size}',
  'models.instance.logs.downloadingPercent': 'Загрузка… {percent}%',
  'models.form.lora.label': 'Адаптеры LoRA',
  'models.form.lora.add': 'Добавить адаптер LoRA',
  'models.form.lora.select': 'Выбрать LoRA',
  'models.form.lora.name': 'Имя LoRA',
  'models.form.lora.rule.empty': 'Поле не может быть пустым',
  'models.form.lora.rule.duplicate': 'Имя LoRA должно быть уникальным',
  // Model catalog source configuration
  'models.catalog.source.title': 'Источник каталога',
  'models.catalog.source.empty.hint':
    'Ваш URL полностью заменяет официальный каталог; если в документе указано include_platform_entries: true, он добавляется к официальному содержимому.',
  'models.catalog.source.official':
    'Использует каталог, публикуемый GPUStack, в дополнение к каталогу из этого выпуска.',

  // --- Prefill/decode disaggregation ---
  'models.form.pd.enable': 'Включить',
  // Why the server derived no transport. Keyed by `PDModeUnresolvedCode`;
  // the server also sends English prose, which is rendered only when this
  // catalog has no entry for the code it sent.
  'models.form.pd.unresolved.vendor_not_in_cluster':
    'В этом кластере нет ускорителей {vendor} (есть: {vendors}).',
  'models.form.pd.unresolved.vendors_unknown':
    'Ускорители кластера ещё неизвестны, поэтому схему передачи нельзя определить.',
  'models.form.pd.unresolved.no_built_in_recipe':
    'Нет встроенной схемы для {backend} на {vendors}. Выберите «Пользовательскую» схему передачи и задайте параметры подключения самостоятельно.',
  'models.form.pd.unresolved.multiple_vendors':
    'В кластере несколько производителей ускорителей, способных разместить группу ({vendors}), а группа PD не может охватывать разных производителей. Выберите одного.',
  'models.form.pd.unresolved.no_preferred_recipe':
    'Подходит несколько схем, но ни одна не помечена как предпочтительная.',
  'models.form.pd.unresolved.thisEngine': 'этот движок',
  'models.form.pd.enable.tips':
    'Разделяет Prefill и Decode по разным экземплярам за счёт дополнительного сетевого перехода и одной передачи KV. При небольшом числе одновременных запросов, коротких промптах или высокой доле попаданий в префиксный кеш агрегированное развёртывание обычно быстрее. Сначала проведите бенчмарк агрегированного развёртывания.',
  'models.form.pd.mode': 'Транспорт',
  'models.form.pd.mode.tips':
    'Все параметры соединения - connector, порты, адреса узлов - выводятся из выбранного режима и не задаются вручную.',
  'models.form.pd.mode.custom.tips':
    'В пользовательском режиме PD-соединения не настраиваются автоматически. Для каждой роли самостоятельно задайте параметры передачи KV, порты для взаимодействия и адреса других узлов.',
  'models.form.pd.mode.backend.mismatch':
    'Требуется {targets}, выбран движок {backend}. Для смешивания движков по ролям используйте режим «Пользовательский».',
  'models.form.pd.mode.runtime.mismatch':
    'Требуются ускорители {runtime}; {scope, select, partition{в выбранном разделе} other{в этом кластере}} есть только {vendors}.',
  'models.form.pd.mode.only.custom':
    'Для этого сочетания движка и ускорителя нет встроенного рецепта. Режим «Пользовательский» по-прежнему доступен: коннектор, порты и переменные рукопожатия задаёте вы.',
  'models.form.pd.vendor': 'Производитель ускорителя',
  'models.form.pd.vendor.tips':
    'В этом кластере несколько производителей ускорителей могут разместить группу, а группа PD не может охватывать разных производителей — тракт передачи KV различается. Выберите раздел для развёртывания.',
  'models.form.pd.replicas.moved':
    'Количество реплик в развёртывании PD задаётся для каждой роли отдельно.',
  'models.form.pd.disabled.gguf':
    'Разделение PD поддерживается только движками vLLM и SGLang; эта модель в формате GGUF.',
  'models.form.pd.disabled.backend':
    'Разделение PD поддерживается только движками vLLM и SGLang. Остальные доступны через режим «Пользовательский».',
  'models.form.pd.disabled.schedule':
    'Плановое масштабирование недоступно для развёртывания PD. Меняйте число реплик по ролям.',
  'models.form.pd.igwStagePolicy':
    'IGW использует --policy на обоих этапах. Текущие параметры --prefill-policy и --decode-policy игнорируются.',
  'models.form.pd.lora.cleared':
    'Разделение PD и LoRA пока нельзя использовать одновременно. LoRA отключена в этой конфигурации; изменение вступит в силу после сохранения.',
  'models.form.pd.scheduling.cleared':
    'Выбор GPU и планирование в развёртывании PD настраиваются отдельно для каждой роли. Настройка на уровне модели очищена; при необходимости задайте её для каждой роли.',
  'models.form.pd.cache.cleared':
    'В развёртывании PD кэш KV настраивается по ролям; настройка на уровне модели очищена. Выберите её для нужных ролей.',
  'models.form.roles': 'Роли',
  'models.form.roles.prefill': 'Prefill',
  'models.form.roles.decode': 'Decode',
  'models.form.roles.router': 'Маршрутизатор',
  'models.form.roles.override': 'Пользовательские',
  'models.form.roles.inherited': 'Наследуется',
  'models.form.roles.backend.inherit': 'Наследовать настройки развёртывания',
  'models.form.roles.group.backend': 'Движок и образ',
  'models.form.roles.group.parameters': 'Параметры и переменные среды',
  'models.form.roles.group.scheduling': 'Ресурсы и планирование',
  'models.form.roles.group.backend.tips':
    'Если не менять, роль использует движок и образ самой модели.',
  'models.form.roles.group.scheduling.tips':
    'Если не менять, планировщик сам выберет карты, опираясь на заданную выше топологическую близость.',
  'models.form.roles.group.cache': 'Общий кэш KV',
  'models.form.roles.replicas': 'Реплики',
  'models.form.roles.router.command.custom.placeholder':
    'Введите полную команду Router или используйте определение бэкенда',
  'models.form.roles.router.command.custom.tips':
    'Введите полную команду или используйте команду выбранного бэкенда.',
  'models.form.roles.router.command.priority':
    'Приоритет: роль → версия бэкенда → команда бэкенда по умолчанию → схема PD. Команда инференса родителя не наследуется.',
  'models.form.roles.router.command.help': 'Переменные и примеры шаблонов',
  'models.form.roles.router.command.title': 'Шаблоны команды Router',
  'models.form.roles.router.command.examples': 'Примеры команд',
  'models.form.roles.router.command.variables': 'Справочник переменных',
  'models.form.roles.router.command.copy': 'Копировать пример',
  'models.form.roles.router.command.example.current':
    'Команда выбранного режима PD',
  'models.form.roles.router.command.example.generic':
    'Передача каждого узла отдельно',
  'models.form.roles.router.command.example.join':
    'Списки адресов через запятую',
  'models.form.roles.router.command.example.note':
    'Скопируйте весь пример в поле команды. Адреса P/D будут подставлены после готовности движков.',
  'models.form.roles.router.command.example.generic.note':
    'Пример синтаксиса своего CLI. Замените your-router и флаги на исполняемый файл и аргументы вашего образа.',
  'models.form.roles.router.command.vars.workerIp':
    'IP-адрес Worker, на котором работает этот Router.',
  'models.form.roles.router.command.vars.port':
    'Порт сервиса, выделенный этому Router. Сервис должен слушать этот порт.',
  'models.form.roles.router.command.vars.ports':
    'Именованный порт Router. Prometheus доступен, только если порт выделен выбранным режимом PD.',
  'models.form.roles.router.command.vars.peers':
    'Список готовых конечных точек группы, включая несколько экземпляров. Обходите его через for; имя списка внутри for не нужно заключать в скобки вывода.',
  'models.form.roles.router.command.vars.peerUrl':
    'HTTP URL текущей конечной точки в цикле. Для цикла по decode используйте d.url.',
  'models.form.roles.router.command.vars.peerAddress':
    'IP-адрес и порт сервиса текущей конечной точки в цикле.',
  'models.form.roles.router.command.vars.peerPorts':
    'Именованный порт конечной точки. bootstrap доступен, только если он выделен выбранным режимом PD.',
  'models.form.roles.router.command.vars.urls':
    'Списки строк URL. Примените join и заключите всё выражение в скобки вывода. Сам список напрямую вывести нельзя.',
  'models.form.roles.router.command.vars.modelName':
    'Имя модели, под которым развёртывание предоставляет сервис.',
  'models.form.roles.router.command.syntax':
    'Доступны переменные, одноуровневые циклы for и join. Неизвестные имена отклоняются; отсутствие значений при запуске приводит к ошибке.',
  'models.form.roles.router.command.membership':
    'Команды со ссылками на P/D заново формируются и перезапускают Router при изменении участников. Статические адреса обновляются вручную.',
  'models.form.roles.router.routeArgs': 'Аргументы маршрутизации',
  'models.form.roles.router.routeArgs.tips':
    'Аргументы запуска маршрутизатора. Предзаполненные значения можно изменить или удалить. Заполнители подставляются при запуске.',
  'models.form.roles.router.locality':
    'Только CPU; размещается автоматически, по возможности рядом с Prefill и Decode этой группы',
  'models.form.roles.router.workerAllocation': 'Назначение Worker',
  'models.form.roles.router.workerSelect': 'Worker',
  'models.form.roles.router.scheduletype.tips':
    'Автоматически: среди Worker, прошедших селектор, предпочитается тот, где уже работает Prefill или Decode этой группы. Вручную: указать Worker напрямую.',
  'models.form.roles.router.workerSelector.tips':
    'Сужает список кандидатов по меткам. Среди подходящих по-прежнему предпочитается ближайший к Prefill и Decode этой группы.',
  'models.form.roles.cache.tips':
    'Способ подключения и порядок приоритета выводятся системой; настройка не требуется.',
  'models.form.pd.mode.custom.confirm.title':
    'Переключить в пользовательский режим?',
  'models.form.pd.mode.custom.confirm.reason':
    'Пользовательский режим нельзя использовать с KV-кэшем под управлением GPUStack.',
  'models.form.pd.mode.custom.confirm.effects':
    'При переключении для этой модели и всех ролей будут внесены следующие изменения:',
  'models.form.pd.mode.custom.confirm.disable': 'Отключение KV-кэша',
  'models.form.pd.mode.custom.confirm.clear': 'Очистка настроек кэша',
  'models.form.pd.mode.custom.confirm.save':
    'Изменения вступят в силу после сохранения модели.',
  'models.form.pd.mode.custom.confirm.ok': 'Отключить кэш и переключить',
  'models.form.roles.cache.custom.conflict':
    'В пользовательском режиме нужен --kv-transfer-config в параметрах движка, поэтому кэш-сервис выбрать нельзя.',
  'models.state.pending': 'Ожидание',
  'models.state.pending.noReadyInstances':
    'Нет готовых экземпляров. Подробности можно узнать из статуса каждого экземпляра.',
  'models.state.partial': 'Частично готово',
  'models.state.running': 'Работает',
  'models.state.error': 'Ошибка',
  'models.form.speculativeDecoding': 'Спекулятивное декодирование',
  'models.pd.tag': 'PD',
  'models.pd.roles.detail': 'Состояние по ролям',
  'models.pd.degraded.cache':
    'Часть участников работает без общего кэша KV; причина — в карточке экземпляра.',
  'models.pd.degraded.ratio':
    'Готовых участников меньше, чем запрошено; развёртывание работает с меньшей ёмкостью.',
  'models.pd.degraded.hybridFallback':
    'Развёртывание работает в гибридном резервном режиме. Доступная роль движка выполняет этапы Prefill и Decode локально.',
  'models.form.roles.override.empty':
    'В этой группе нет ни одного значения, поэтому она будет сохранена как наследующая конфигурацию уровня модели. Заполните хотя бы одно поле, чтобы оставить её пользовательской.',
  'models.form.pd.mode.cleared':
    'Режим PD был сброшен при отключении разделения. Выберите его заново.',
  'models.form.pd.engineVersion.below':
    'Этот режим PD поддерживает версии бэкенда {range}; выбрана встроенная версия {version}. Развертывание разрешено, но возможны ошибки запуска или работы.',
  'models.form.pd.inProcessVersion.below':
    'PD с кешем внутри процесса поддерживает версии бэкенда {range}; выбрана встроенная версия {version}. Развертывание разрешено, но возможны ошибки запуска или работы.',
  'models.form.pd.cacheServiceVersion.below':
    'PD с сервисом кеша {provider} поддерживает версии бэкенда {range}; выбрана встроенная версия {version}. Развертывание разрешено, но возможны ошибки запуска или работы.',
  'models.pd.degraded.pairing':
    'Ни один участник Prefill не делит хост ни с одним участником Decode, поэтому каждая передача KV идёт по сети. На линии без RDMA это обычно медленнее, чем вообще не разделять роли. Разместите хотя бы одну пару на одном хосте или выберите для обеих ролей GPU одного и того же хоста.',
  'models.pd.degraded.gather':
    'Ниже цели по топологии: участники расположены дальше друг от друга, чем требовалось',
  'models.pd.degraded.scaleOut':
    'Группа закреплена за одним топологическим доменом в строгом режиме, а участник, которого требовалось добавить, так и не был размещён. Уже работающие участники продолжают обслуживать запросы как обычно — остановилось именно расширение. Что именно помешало, указано в сообщении о состоянии этого участника; исходя из него освободите ёмкость внутри домена, смягчите топологическое ограничение или верните прежнее число реплик.',
  'models.pd.degraded.engineVersion':
    'Закреплённая версия движка ниже диапазона, поддержку которого объявляет выбранный PD-рецепт. Это допустимо — у самостоятельно собранного образа может быть собственный номер версии, — но поведения, на которое рассчитывает рецепт, может не оказаться: например, на SGLang ниже 0.5.7 участника, выведенного при уменьшении числа реплик, нельзя снять с регистрации, и он продолжает принимать трафик.',
  'models.pd.degraded.pairingUnverified':
    'GPUStack не удалось подтвердить, что некоторые настройки Prefill и Decode соответствуют требованиям к связыванию ролей. Часто это происходит, когда для одной роли значение параметра связывания задано явно, а для другой движок использует значение по умолчанию (например, для --max-model-len, --block-size или --kv-cache-layout) либо выбирает значение автоматически (например, если для одной роли задано --dtype=auto, а для другой — --dtype=float16).\n\nРазвёртывание можно продолжить. В этих случаях явно задайте конкретное значение параметра для обеих ролей, чтобы GPUStack мог проверить настройки.',
  'models.pd.degraded.pairingTP':
    'Эффективная тензорная параллельность, пересчитанная по картам, которые участники действительно получили, нарушает направление, объявленное этим PD-рецептом: NIXL требует, чтобы Decode был не уже Prefill, Ascend Mooncake — чтобы Prefill был не уже Decode. На приёме это не поймать: у роли, которая не закрепляет карты и не задаёт --tensor-parallel-size, до размещения нет числа для проверки. Задайте --tensor-parallel-size в обеих ролях или выделите им количество GPU, допустимое рецептом.',
  'models.pd.admission.infeasible':
    'Доступной ёмкости недостаточно для этой группы (требуется {required}, доступно {available}). Уменьшите число реплик, выберите нарезанный тип карты или добавьте узлы.',
  'models.pd.ratio.waiting':
    'Соотношение {configured} (сейчас {current}, ожидается {role})',
  'models.instance.draining.tips':
    'Остановка экземпляра. Запись сохраняется до остановки всех Workload.',
  'models.pd.group.restarting.brief': 'Перезапуск…',
  'models.pd.group.restarting.progress':
    'Ожидание остановки всех старых Workload перед пересозданием группы: готово {ready}/{total}.',
  'models.pd.group.restart.confirm':
    'Это изменение требует перезапуска всей группы PD: сначала останавливаются все {total} экземпляров, затем они пересоздаются с новой конфигурацией; в это время модель недоступна.',
  'models.pd.instance.stale':
    'Этот экземпляр работает на старой конфигурации; перезапустите группу, чтобы применить изменение.',
  'models.pd.stale':
    'Конфигурация изменена; перезапустите развёртывание, чтобы применить.',
  'models.pd.recreation.paused':
    'Конфигурация изменена. Автоматический перезапуск экземпляров с ошибками и пересоздание отсутствующих экземпляров приостановлены. Остановите развёртывание, дождитесь удаления всех экземпляров, затем запустите его, чтобы применить новую конфигурацию.',
  'models.pd.instance.delete.stale':
    'В этом развёртывании PD есть изменения конфигурации, ожидающие перезапуска. После удаления этот экземпляр не будет пересоздан автоматически. Перезапустите всё развёртывание, чтобы применить конфигурацию и восстановить реплики.',
  'models.restart.failed': 'Не удалось перезапустить модель.',
  'models.stale.tag': 'Устарело',
  'models.pd.group.id': 'Группа',
  'models.pd.ratio': 'Соотношение',
  'models.form.roles.managed': 'Управляется системой',
  'models.form.roles.managed.tips':
    'Аргументы запуска и переменные окружения роли. Предзаполненные значения можно изменить или удалить.',
  'models.form.roles.managed.params.tips':
    'Аргументы запуска движка роли. Предзаполненные значения можно изменить или удалить.',
  'models.form.roles.managed.env.tips':
    'Переменные окружения роли. Предзаполненные значения можно изменить или удалить.',
  'models.form.roles.env.mode': 'Режим переменных окружения роли',
  'models.form.roles.env.merge': 'Наследовать и переопределять',
  'models.form.roles.env.replace': 'Только переменные роли',
  'models.form.roles.resources': 'Ресурсы',
  'models.form.roles.resources.cpu': 'CPU (ядра)',
  'models.form.roles.resources.memory': 'Память (ГиБ)',
  'models.form.roles.cpuonly': 'Только CPU',

  'models.form.gather.title': 'Топологическая аффинность',
  'models.form.gather.target.auto': 'Автоматически',
  'models.form.gather.target.auto.tips':
    'Самый быстрый подходящий путь передачи',
  'models.form.gather.target.host': 'Тот же Worker',
  'models.form.gather.target.host.tips': 'Prefill и Decode на одном Worker',
  'models.form.gather.target.layer': 'Один {layer}',
  'models.form.gather.target.tips':
    'Желаемое качество передачи между участниками группы. Передача внутри одного домена ускорителей быстрее, чем внутри стойки, поэтому домен, охватывающий несколько стоек, тоже считается подходящим. Маршрутизатор не занимает ускоритель и под это ограничение не попадает.',
  'models.form.gather.unmet': 'Если не помещается',
  'models.form.gather.unmet.prefer': 'Всё равно развернуть',
  'models.form.gather.unmet.prefer.tips':
    'Откатиться к следующему подходящему размещению и отметить модель как не достигшую цели по топологии',
  'models.form.gather.unmet.must': 'Отказать',
  'models.form.gather.unmet.must.tips':
    'Вместо того чтобы выдать более медленное развёртывание',
  'models.form.gather.fits': 'помещается',
  'models.form.gather.fits.domain': 'помещается в {domain}',
  'models.form.gather.short':
    'самый просторный {domain} вмещает {available} из {needed}',
  'models.form.gather.noRoom': 'на этом уровне нигде нет места',
  'models.form.gather.unknown':
    'на {count} Worker ёмкость неизвестна, поэтому проверить это нельзя',
  'models.form.gather.declare':
    'Заполните стойки в разделе «Топология» кластера, чтобы открыть более крупные уровни.',
  'models.form.gather.largeGroup':
    'При таком размере как минимум около {percent}% запросов образуют пару на одном хосте — независимо от топологии. Это нижняя граница, выведенная из числа реплик; реальная доля зависит от того, на скольких машинах в итоге окажется группа, и показывается в сводке группы после развёртывания. Ради локальности передачи KV рассмотрите вместо этого несколько групп меньшего размера.',
  'models.form.gather.spanning':
    '{role} требует {gpus} GPU, а самая широкая машина в этом кластере имеет {widest}, поэтому каждый участник занимает машины целиком: Prefill и Decode никогда не делят одну, а объединение в пары на хосте равно 0. KV всегда идёт между машинами — важно то, какой уровень выше удерживает его внутри.',
  'models.form.gather.checking': 'Проверяем, что помещается…',
  'models.form.gather.unavailable':
    'Сейчас не удалось проверить, что помещается, поэтому предлагается только значение по умолчанию.',
  'models.form.gather.retry': 'Повторить',
  'models.form.groupSettings': 'Настройки группы',
  'models.form.groupSettings.tips':
    'Их нельзя задать по-разному для ролей: одно значение применяется и к Prefill, и к Decode.',
  // Topology-aware gather tiers. One chain, root to leaf: the option list is
  // flat in chain order and the retreat line says what happens when a rung
  // does not fit. The `chain.*` group headings are gone with the second chain.
  'models.form.gather.goFill': 'Заполнить',
  'models.form.gather.infeasible.warning':
    'При текущей ёмкости эту группу разместить нельзя; после сохранения она будет ждать освобождения места. Варианты: переключиться на «как можно ближе» (может занять несколько хостов, KV-передача медленнее) · уменьшить число реплик или GPU на реплику',
  'models.pd.membership.dynamic':
    'Поддерживается динамическое масштабирование. GPUStack обновляет участников маршрутизатора через API без пересоздания маршрутизатора при изменении состава.',
  'models.pd.membership.restart':
    'Динамическое обновление участников недоступно. После масштабирования, восстановления или перезапуска участников GPUStack пересоздаёт маршрутизатор. Возможны кратковременная недоступность сервиса и сбои выполняемых запросов.',
  'models.pd.membership.manual':
    'Вы управляете этим маршрутизатором. После масштабирования или изменения состава обновите адреса участников и метаданные начальной загрузки, при необходимости перезапустите маршрутизатор.',
  'models.pd.instance.delete.restart':
    'После пересоздания участника GPUStack пересоздаёт маршрутизатор. Возможны кратковременная недоступность сервиса и сбои выполняемых запросов.',
  'models.pd.instance.delete.manual':
    'GPUStack пересоздаёт участника. Обновите адреса участников и метаданные начальной загрузки своего маршрутизатора, при необходимости перезапустите его.',
  'models.pd.membership.updating': 'Загрузка участников маршрутизатора',
  'models.form.volumeMounts': 'Монтирование томов',
  'models.form.volumeMounts.tips.k8s':
    'Монтирование Kubernetes PVC ссылается на существующий PVC в пространстве имён рабочей нагрузки.',
  'models.form.volumeMounts.add': 'Добавить монтирование',
  'models.form.volumeMounts.type': 'Тип монтирования',
  'models.form.volumeMounts.type.hostPath': 'Путь хоста',
  'models.form.volumeMounts.type.pvc': 'Kubernetes PVC',
  'models.form.volumeMounts.hostPath': 'Путь хоста',
  'models.form.volumeMounts.hostPath.rootNotAllowed':
    'Корневой путь / нельзя использовать в качестве пути хоста',
  'models.form.volumeMounts.claimName': 'Имя PVC',
  'models.form.volumeMounts.claimName.invalid':
    'Имя PVC должно соответствовать DNS-1123',
  'models.form.volumeMounts.subPath': 'Подпуть',
  'models.form.volumeMounts.subPath.invalid':
    'Подпуть должен быть относительным и не содержать ..',
  'models.form.volumeMounts.mountPath': 'Путь монтирования в контейнере',
  'models.form.volumeMounts.mountPath.duplicate':
    'Путь монтирования в контейнере должен быть уникальным',
  'models.form.volumeMounts.mountPath.reserved':
    'Путь монтирования конфликтует с зарезервированным системным путём',
  'models.form.volumeMounts.path.absolute':
    'Путь должен быть абсолютным и начинаться с /',
  'models.form.volumeMounts.path.traversal':
    'Путь не может содержать переходы к родительскому каталогу (..)',
  'models.form.volumeMounts.pvc.k8sOnly':
    'Монтирование Kubernetes PVC поддерживается только в кластерах Kubernetes',
  'models.form.volumeMounts.readOnly': 'Только чтение',
  'models.form.volumeMounts.role.tips':
    'Наследовать монтирования уровня развёртывания или задать отдельный список для роли.',
  'models.form.volumeMounts.role.inherit': 'Наследовать',
  'models.form.volumeMounts.role.override': 'Переопределить',
  'models.form.volumeMounts.role.overrideEmpty': 'Переопределено (нет)',
  'models.form.volumeMounts.role.inheritingCount':
    'Наследуется {count} монтирований уровня развёртывания.',
  'models.form.volumeMounts.role.inheritingNone':
    'Наследуются монтирования уровня развёртывания (не настроены).'
};
