export default {
  'modelMonitoring.actualRunning': 'Рабочая конфигурация',
  'modelMonitoring.pdNoRunningPlan':
    'Сейчас нет доступного плана работающего PD-развёртывания.',
  'modelMonitoring.encoder.title': 'Encoder',
  'modelMonitoring.encoder.help':
    'Запросы на обработку изображений и задержки этапов за выбранный период. Перцентили каждого этапа рассчитываются отдельно.',
  'modelMonitoring.encoder.noMetrics':
    'За выбранный период нет доступных метрик Encoder.',
  'modelMonitoring.metric.encoder_requests': 'Частота запросов на кодирование',
  'modelMonitoring.metric.encoder_pending_requests':
    'Ожидающие запросы на кодирование',
  'modelMonitoring.metric.encoder_queue_wait': 'Ожидание в очереди Encoder',
  'modelMonitoring.metric.encoder_preprocess': 'Предобработка изображений',
  'modelMonitoring.metric.encoder_forward': 'Вычисления модели Encoder',
  'modelMonitoring.metric.encoder_transfer': 'Передача Encoder → Prefill',
  'modelMonitoring.metric.encoder_e2e': 'Задержка запроса Encoder',
  'modelMonitoring.metric.encoder_cache_hit_rate':
    'Доля попаданий в кэш изображений',
  'modelMonitoring.pd.kvConductorResponsibility':
    'Индексирует события KV от Prefill',
  'modelMonitoring.pd.routerInflight': 'Активные запросы',
  'modelMonitoring.pd.dpRank': 'Ранг DP',
  'modelMonitoring.pd.routerLoad': 'Оценка нагрузки',
  'modelMonitoring.kvConductor.title': 'KV Conductor',
  'modelMonitoring.kvConductor.help':
    'Состояние и регистрации Prefill берутся из последнего снимка. График индекса использует выбранный период.',
  'modelMonitoring.kvConductor.sampledAt': 'Время измерения',
  'modelMonitoring.kvConductor.registeredPrefills':
    'Зарегистрированные экземпляры Prefill',
  'modelMonitoring.kvConductor.registeredDP': 'Зарегистрированные ранги DP',
  'modelMonitoring.kvConductor.indexBlocks': 'Проиндексированные блоки KV',
  'modelMonitoring.kvConductor.status.stale': 'Данные устарели',
  'modelMonitoring.kvConductor.status.unavailable': 'Данные недоступны',
  'modelMonitoring.kvConductor.noInstances': 'Нет экземпляров KV Conductor.',
  'modelMonitoring.kvConductor.indexHistory': 'Размер индекса KV',
  'modelMonitoring.kvConductor.indexHistoryHelp':
    'Число блоков KV в индексе на момент каждого измерения. Сводный график суммирует доступные значения экземпляров Conductor.',
  'modelMonitoring.kvConductor.publishers': 'Источники событий Prefill',
  'modelMonitoring.kvConductor.prefillInstance': 'Экземпляр Prefill',
  'modelMonitoring.kvConductor.eventEndpoint': 'Адрес событий KV',
  'modelMonitoring.kvConductor.registration': 'Регистрация',
  'modelMonitoring.kvConductor.registration.registered': 'Зарегистрирован',
  'modelMonitoring.kvConductor.registration.unregistered': 'Не зарегистрирован',
  'modelMonitoring.kvConductor.noPublishers':
    'Нет данных об источниках событий Prefill.',
  'modelMonitoring.pd.encoderResponsibility': 'Кодирование входных изображений',
  'modelMonitoring.latencyStatistics': 'Статистика задержки',
  'modelMonitoring.latencyStatisticsHelp':
    'Выберите одну или несколько статистик для всех графиков задержки, включая экземпляры. Хотя бы одна остаётся выбранной. Метрики только со средним сохраняют Avg. Исходные данные не меняются.',
  'modelMonitoring.fixedAverageStatistics':
    'Эта метрика поддерживает только Avg и сохраняет среднее при выборе квантилей.',
  'modelMonitoring.state.statistic_not_supported':
    'Метрика не поддерживает выбранную статистику.',
  'modelMonitoring.pd.requestTiming': 'Сравнение времени запроса',
  'modelMonitoring.pd.timingQueue': 'Очередь',
  'modelMonitoring.pd.timingPrefill': 'Этап Prefill',
  'modelMonitoring.pd.timingDecode': 'Генерация Decode',
  'modelMonitoring.pd.timingRequest': 'Локальный полный запрос',
  'modelMonitoring.pd.timingHelp':
    'Сравнение очереди, обработки/генерации и локального полного запроса одной роли по одинаковой статистике. Полное время охватывает более широкий интервал: кривые нельзя складывать, а квантили — вычитать для расчёта ожидания. Неподдерживаемые этапы пропущены; отсутствие данных не означает ноль.',
  'modelMonitoring.pd.completionDuration': 'Время завершения передачи KV',
  'modelMonitoring.pd.completionHelp':
    'Время от запуска до завершения, включая отправку и ожидание бэкенда. Это не чистое сетевое время и не TTFT. NIXL: Decode; vLLM Mooncake: Prefill.',
  'modelMonitoring.pd.sglangCompletionHelp':
    'Время этапа передачи от Prefill. Рукопожатие Bootstrap на Decode не используется как замена. Требуется телеметрия коннектора; отсутствие данных не означает ноль.',
  'modelMonitoring.pd.transferThroughput': 'Пропускная способность передачи KV',
  'modelMonitoring.pd.transferThroughputHelp':
    'Байты завершённых передач в секунду реального времени; значение за интервал является средним. Это не квантиль скорости и не загрузка сетевой карты. NIXL: Decode; vLLM Mooncake и SGLang: Prefill. События передачи не равны уникальным запросам.',
  'modelMonitoring.pd.handoffBacklog': 'Очередь передачи KV',
  'modelMonitoring.pd.transferFailures': 'Ошибки передачи',
  'modelMonitoring.pd.bootstrapFailures': 'Ошибки рукопожатия',
  'modelMonitoring.pd.expiredKV': 'Истёкшие KV',
  'modelMonitoring.pd.eventUnit': 'событий',
  'modelMonitoring.pd.eventsHelp':
    'Оценка прироста счётчика за выбранный интервал с учётом сбросов; возможны дробные значения. Роли и экземпляры показываются отдельно, не как уникальные неудачные запросы. Нет данных не означает ноль. Ошибки NIXL могут включать ошибки рукопожатия и уведомления; повторно их не учитывают.',
  'modelMonitoring.histogramBoundsHelp':
    '«>» означает известную нижнюю границу за пределами диапазона гистограммы. Такие точки не рисуются как точные квантили.',
  'modelMonitoring.state.histogram_quantile_out_of_range':
    'Квантили превышают диапазон гистограммы; точная кривая недоступна.',
  'modelMonitoring.state.histogram_bounds_unavailable':
    'Не удалось проверить границы некоторых квантилей. Повторите запрос.',
  'modelMonitoring.state.histogram_first_bucket_unresolved':
    'Квантили попадают в первую корзину гистограммы; точная кривая недоступна.',

  'modelMonitoring.state.no_gateway_samples':
    'За выбранный интервал нет образцов запросов шлюза.',
  'modelMonitoring.state.gateway_bypassed':
    'Этот путь запроса обходит шлюз GPUStack.',
  'modelMonitoring.observationNotes': 'Сведения о наблюдениях',
  'modelMonitoring.observationUnsupported': 'Не поддерживается',
  'modelMonitoring.observationNotApplicable': 'Не применимо',

  'modelMonitoring.summaryUnavailable': 'Сводка недоступна',
  'modelMonitoring.valuesHelp':
    'Прочерк означает отсутствие валидных наблюдений; 0 — измеренное значение. Для расчёта задержки нужны выборки запросов.',

  'modelMonitoring.legendValuesHelp':
    'Легенда показывает последний действительный отсчёт каждой кривой. Сводки производительности используют статистику и диапазон, указанные в их справке.',
  'modelMonitoring.jumpTo': 'Перейти',
  'modelMonitoring.badge.avg': 'Сред.',
  'modelMonitoring.badge.current': 'Текущ.',
  'modelMonitoring.badge.selectedEnd': 'Конец',
  'modelMonitoring.metric.total_tokens': 'Всего токенов',
  'modelMonitoring.tokenTotalDefinition':
    'Всего токенов = входные токены + выходные токены; пропуски наблюдений остаются разрывами',
  'modelMonitoring.usedMemory': 'Использовано',
  'modelMonitoring.loadedRevisions': 'Показаны последние ревизии ({count})',
  'modelMonitoring.sectionNavigation': 'Разделы мониторинга',
  'modelMonitoring.sectionVisibility': 'Отображение разделов',
  'modelMonitoring.observedBy': 'Наблюдающий Router',
  'modelMonitoring.latestValidSample': 'Последний валидный отсчёт',
  'modelMonitoring.sampleCount': 'Наблюдения',
  'modelMonitoring.seriesLegend': 'Легенда графиков',
  'modelMonitoring.deploymentOverview': 'Обзор развёртывания',
  'modelMonitoring.modelRoute': 'Маршрут модели',
  'modelMonitoring.modelRoutes': 'Маршруты модели',
  'modelMonitoring.primaryRoute': 'Основной',
  'modelMonitoring.loraRoute': 'LoRA',
  'modelMonitoring.manageRoutes': 'Управление маршрутами',
  'modelMonitoring.viewAllRoutes': 'Показать все маршруты ({count})',
  'modelMonitoring.metadataUnavailable': 'Недоступно',
  'modelMonitoring.configurationRevision': 'Последняя ревизия конфигурации',
  'modelMonitoring.revisionCreated': 'Ревизия создана',
  'modelMonitoring.instanceCount': 'Экземпляров: {count}',
  'modelMonitoring.clusterFallback': 'Кластер #{id}',
  'modelMonitoring.hostFollowsGPU': 'Соответствует узлу выбранного GPU',
  'modelMonitoring.viewMode': 'Вид',
  'modelMonitoring.clearInstances': 'Сбросить фильтр экземпляров',
  'modelMonitoring.refreshInterval': 'Автообновление каждые 60 секунд',
  'modelMonitoring.chip': 'Чип',
  'modelMonitoring.viewRelatedInstances': 'Связанные экземпляры',
  'modelMonitoring.noGPUAllocated': 'GPU не выделены',
  'modelMonitoring.resourceVisibilityUnavailable':
    'Связанные ресурсы GPU недоступны для просмотра или ещё не переданы',
  'modelMonitoring.modelAndBackend': 'Модель и бэкенд',
  'modelMonitoring.deploymentScheduling': 'Развёртывание и планирование',
  'modelMonitoring.cacheEngineParameters': 'Кэш и параметры движка',
  'modelMonitoring.revisionCapabilities': 'Сведения о версии',
  'modelMonitoring.viewYaml': 'Просмотр YAML',
  'modelMonitoring.repository': 'Репозиторий',
  'modelMonitoring.deploymentMode': 'Режим развёртывания',
  'modelMonitoring.standardReplicas': 'Стандартные реплики',
  'modelMonitoring.desiredInstances': 'Желаемые экземпляры',
  'modelMonitoring.autoRestart': 'Автоперезапуск',
  'modelMonitoring.requestPriorityMode': 'Применение приоритета запросов',
  'modelMonitoring.placementStrategy': 'Стратегия размещения',
  'modelMonitoring.gpuPerInstance': 'GPU / экземпляр',
  'modelMonitoring.cacheConfiguration': 'Конфигурация кэша',
  'modelMonitoring.metricCapabilities': 'Доступные метрики наблюдения',
  'modelMonitoring.statisticsHelp': 'Справка по статистике',
  'modelMonitoring.statisticsExplanation':
    'Avg — среднее валидных наблюдений за выбранный интервал. P50, P95 и P99 оцениваются по корзинам гистограммы и показывают порог для 50%, 95% и 99% наблюдений. Точность зависит от границ корзин. Сводка охватывает весь выбранный интервал; точки тренда используют более короткое окно. Не усредняйте квантили разных экземпляров и не складывайте квантили разных этапов.',
  'modelMonitoring.instanceLatencyStatistics':
    'Показывает Avg / P50 / P95 / P99 для всех экземпляров вместе; используйте легенду, чтобы выделить нужную кривую.',
  'modelMonitoring.showAllSeries': 'Показать все кривые',
  'modelMonitoring.selectedSeriesNoSamples':
    'Нет валидных выборок для выбранной серии.',
  'modelMonitoring.legendInteractionHelp':
    'Нажмите на элемент легенды, чтобы изолировать кривую; нажмите повторно для возврата или используйте кнопку сброса в правом верхнем углу графика.',
  'modelMonitoring.chartInteractionHelp': 'Справка по графику',
  'modelMonitoring.legendMultiSelectionHelp':
    'Удерживайте Shift при клике по элементам легенды, чтобы скрывать или показывать отдельные кривые. Также работают Ctrl и Cmd.',
  'modelMonitoring.chartInspectionHelp':
    'Наведите курсор для просмотра значений. Переведите фокус на график и используйте стрелки для навигации по точкам; Escape закрывает подсказку. Таблица содержит все значения.',
  'modelMonitoring.moreSeries':
    'Ещё серий: {count}; все значения доступны в легенде или таблице.',
  'modelMonitoring.allDevicesHistoryRequiresBackend':
    'Текущий бэкенд не вернул историю по всем устройствам; показаны только доступные серии.',
  'modelMonitoring.outputThroughput': 'Пропускная способность выходных токенов',
  'modelMonitoring.cacheScope':
    'Уровень модели · не общие показатели разделяемого кэша',
  'modelMonitoring.notUpstreamHealth': 'Не состояние upstream',
  'modelMonitoring.close': 'Закрыть',
  'modelMonitoring.pdQueues': 'Очереди планирования P / D',
  'modelMonitoring.pdKVUsage': 'Использование KV движка P / D',
  'modelMonitoring.separateRoleQueues':
    'Наблюдения по ролям отдельно; не суммируйте в уникальные запросы',
  'modelMonitoring.separateRoleKV':
    'По ролям и экземплярам; не складывайте проценты',
  'modelMonitoring.viewInGrafana': 'Открыть в Grafana',
  'modelMonitoring.pdGrafanaScope':
    'PD Grafana показывает роли выбранных экземпляров и не изолирует отдельные экземпляры.',
  'modelMonitoring.state.partial_metric_data':
    'Часть наблюдений компонентов ограничена; доступные данные сохранены.',
  'modelMonitoring.state.incompatible_histogram_buckets':
    'Несовместимые корзины гистограммы: затронутые квантили недоступны; остальные валидные статистики сохранены.',
  'modelMonitoring.state.partial_source_observations':
    'Часть наблюдений источников неполна; затронутые статистики недоступны.',

  'modelMonitoring.runtimeHistory':
    'Подтверждённая история текущих экземпляров за выбранный интервал; удалённые экземпляры не включены.',
  'modelMonitoring.viewGPUTrends': 'Тренды GPU',
  'modelMonitoring.deployments': 'Развёртывания моделей',
  'modelMonitoring.deployment': 'Развёртывание',
  'modelMonitoring.deploymentUnavailable': 'Развёртывание недоступно',
  'modelMonitoring.switchDeploymentFailed':
    'Не удалось открыть выбранное развёртывание.',
  'modelMonitoring.overview': 'Обзор',
  'modelMonitoring.monitoring': 'Мониторинг',
  'modelMonitoring.instances': 'Экземпляры',
  'modelMonitoring.gpuResources': 'Ресурсы GPU',
  'modelMonitoring.configuration': 'Конфигурация',
  'modelMonitoring.viewDetails': 'Подробнее',
  'modelMonitoring.viewResources': 'Ресурсы GPU',
  'modelMonitoring.viewMonitoring': 'Открыть мониторинг',
  'modelMonitoring.performance': 'Сводка производительности',
  'modelMonitoring.window': 'Период',
  'modelMonitoring.instance': 'Экземпляр',
  'modelMonitoring.allInstances': 'Все экземпляры',
  'modelMonitoring.role': 'Роль',
  'modelMonitoring.allRoles': 'Все роли',
  'modelMonitoring.aggregate': 'Сводно',
  'modelMonitoring.byInstance': 'По экземплярам',
  'modelMonitoring.lastRefreshed': 'Обновлено',
  'modelMonitoring.lastSuccess': 'Последнее успешное обновление',
  'modelMonitoring.refresh': 'Обновить',
  'modelMonitoring.device': 'Устройство GPU',
  'modelMonitoring.scope': 'Область',
  'modelMonitoring.source': 'Источник',
  'modelMonitoring.launchImage': 'Образ запуска',
  'modelMonitoring.backend': 'Бэкенд',
  'modelMonitoring.cluster': 'Кластер',
  'modelMonitoring.deploymentCluster': 'Кластер развёртывания',
  'modelMonitoring.readyInstances': 'Готовые экземпляры',
  'modelMonitoring.modelSource': 'Источник модели',
  'modelMonitoring.created': 'Создано',
  'modelMonitoring.access': 'Политика доступа',
  'modelMonitoring.status': 'Статус',
  'modelMonitoring.current': 'Текущий отсчёт',
  'modelMonitoring.windowP99': 'P99 за выбранный интервал',
  'modelMonitoring.windowAverage': 'Среднее за выбранный интервал',
  'modelMonitoring.definition': 'Определение метрики',
  'modelMonitoring.table': 'Таблица',
  'modelMonitoring.chart': 'График',
  'modelMonitoring.time': 'Время',
  'modelMonitoring.partial': 'Частичное покрытие наблюдений',
  'modelMonitoring.intervalStats': 'За весь интервал: Avg / P50 / P95 / P99',
  'modelMonitoring.summaryScope': 'Область сводки за интервал',
  'modelMonitoring.allSeriesTable': 'Таблица включает все серии',
  'modelMonitoring.keyboardChart':
    'Временной ряд. Используйте стрелки влево/вправо, Home и End для просмотра точек. Таблица содержит все значения.',
  'modelMonitoring.engineScope':
    'Наблюдения движка в пределах выбранных экземпляров',
  'modelMonitoring.sharedHardware':
    'Общие физические ресурсы; не эксклюзивное потребление модели',
  'modelMonitoring.hardwareHistory':
    'История текущих связанных устройств в рамках владельца; не полная история размещений.',
  'modelMonitoring.physicalGPU': 'Физический GPU (общий)',
  'modelMonitoring.partition': 'Раздел GPU',
  'modelMonitoring.history': 'История',
  'modelMonitoring.historyAvailable': 'История доступна',
  'modelMonitoring.historyUnavailable':
    'История недоступна или идентификатор не подтверждён',
  'modelMonitoring.reportedAt': 'Последний отчёт узла',
  'modelMonitoring.selectedDeviceHistory': 'История выбранного устройства',
  'modelMonitoring.totalMemory': 'Всего',
  'modelMonitoring.resourceInventory': 'Связанные устройства',
  'modelMonitoring.currentScope': 'Текущая область',
  'modelMonitoring.stale':
    'Не удалось обновить данные. Сохранены последние успешные значения для этой области; данные устарели.',
  'modelMonitoring.requestError':
    'Не удалось обновить метрики. Повторите попытку без смены области.',
  'modelMonitoring.localLatency':
    'Измерено движком для выбранной роли; не отражает полную задержку на стороне клиента.',
  'modelMonitoring.pdTokens':
    'Входные токены: Prefill; выходные токены: Decode. Роли не суммируются повторно.',
  'modelMonitoring.roleQueues':
    'Локальная очередь роли; по умолчанию для группы используется Decode',
  'modelMonitoring.requestQueues': 'Выполняемые и ожидающие запросы',
  'modelMonitoring.tokenThroughput': 'Пропускная способность токенов',
  'modelMonitoring.trendStatistic': 'Статистика тренда',
  'modelMonitoring.intervalVsTrend':
    'Сводка охватывает весь выбранный интервал; точки графика используют более короткое скользящее окно:',
  'modelMonitoring.generationView': 'Метрика задержки генерации',
  'modelMonitoring.phaseNote':
    'Значения P99 отдельных этапов могут относиться к разным запросам. Их сумма не равна P99 общей задержки; используйте график локальной задержки запроса движка ниже.',
  'modelMonitoring.pdNote':
    'PD-развёртывание: метрики входных токенов поступают из Prefill, а выходные токены и задержка генерации — из Decode. Наблюдения движка по отдельным ролям не отражают полную задержку клиента. По умолчанию число запросов показано для Decode; переключите роль для просмотра другой.',
  'modelMonitoring.handoffScope':
    'Наблюдения передачи на стороне Decode; не полная задержка запроса',
  'modelMonitoring.bootstrap': 'Задержка рукопожатия KV bootstrap',
  'modelMonitoring.routerMembers': 'Состояние участников Router',
  'modelMonitoring.routerHealth': 'Состояние по данным Router',
  'modelMonitoring.healthy': 'Исправен',
  'modelMonitoring.unhealthy': 'Неисправен',
  'modelMonitoring.removed': 'Удалён',
  'modelMonitoring.unknown': 'Неизвестно',
  'modelMonitoring.unresolvedMember': 'Неподтверждённый upstream-участник',
  'modelMonitoring.ready': 'готово',
  'modelMonitoring.deploymentTotal': 'Готовность ролей развёртывания',
  'modelMonitoring.expandAll': 'Развернуть все',
  'modelMonitoring.collapseAll': 'Свернуть все',
  'modelMonitoring.historyScope':
    'История выполнения следует авторизованным сервером источникам и эпохам.',
  'modelMonitoring.draining': 'Освобождение',
  'modelMonitoring.inference': 'Инференс',
  'modelMonitoring.restartCount': 'Перезапуски',
  'modelMonitoring.actions': 'Действия',
  'modelMonitoring.logs': 'Логи',
  'modelMonitoring.engineParameters': 'Параметры движка',
  'modelMonitoring.roleConfiguration': 'Конфигурация ролей',
  'modelMonitoring.roleDependencies': 'Зависимости',
  'modelMonitoring.inherited': 'Унаследовано',
  'modelMonitoring.revealSecretValue': 'Показать значение для {key}',
  'modelMonitoring.hideSecretValue': 'Скрыть значение для {key}',
  'modelMonitoring.section.llm': 'Производительность LLM',
  'modelMonitoring.section.stages': 'Задержки запросов и этапов',
  'modelMonitoring.section.cache': 'Кэш движка',
  'modelMonitoring.section.pd': 'Диагностика PD',
  'modelMonitoring.section.gpu': 'Мониторинг GPU',
  'modelMonitoring.section.host': 'Мониторинг узла',
  'modelMonitoring.metric.ttft': 'Время до первого токена · TTFT',
  'modelMonitoring.metric.tpot': 'Время генерации · TPOT',
  'modelMonitoring.metric.itl': 'Интервал вывода · ITL',
  'modelMonitoring.metric.e2e': 'Локальная задержка запроса движка',
  'modelMonitoring.metric.queue': 'Время в очереди',
  'modelMonitoring.metric.prefill': 'Время Prefill',
  'modelMonitoring.metric.decode': 'Время Decode',
  'modelMonitoring.metric.input_tokens': 'Входные токены',
  'modelMonitoring.metric.output_tokens': 'Выходные токены',
  'modelMonitoring.metric.running_requests': 'Выполняемые запросы',
  'modelMonitoring.metric.waiting_requests': 'Ожидающие запросы',
  'modelMonitoring.metric.kv_usage': 'Использование KV-кэша',
  'modelMonitoring.metric.kvMaximum': 'Макс. заполнение KV движка',
  'modelMonitoring.metric.prefix_cache_hit_rate':
    'Попадания в префикс-кэш движка',
  'modelMonitoring.metric.external_cache_hit_rate': 'Попадания во внешний кэш',
  'modelMonitoring.metric.pd_kv_transfer': 'Длительность передачи KV',
  'modelMonitoring.metric.gpu_utilization': 'Загрузка GPU',
  'modelMonitoring.metric.gpu_memory_used': 'Память GPU: занято / всего',
  'modelMonitoring.metric.gpu_memory_total': 'Всего памяти GPU',
  'modelMonitoring.metric.gpu_power': 'Энергопотребление GPU',
  'modelMonitoring.metric.gpu_temperature': 'Температура GPU',
  'modelMonitoring.metric.host_cpu': 'Загрузка CPU узла',
  'modelMonitoring.metric.host_memory_used': 'Память узла: занято / всего',
  'modelMonitoring.metric.host_memory_total': 'Всего памяти узла',
  'modelMonitoring.help.ttft':
    'Время от поступления запроса в движок до первого выходного токена. В обзоре показан P99 за выбранный интервал.',
  'modelMonitoring.help.tpot':
    'Среднее время генерации одного выходного токена после первого для каждого запроса. В обзоре показан P99 этих средних значений.',
  'modelMonitoring.help.itl':
    'Интервалы между последовательными событиями вывода движка с учётом пакетного и спекулятивного декодирования. Отличаются от среднего TPOT запроса. В обзоре показан P99 выбранного периода.',
  'modelMonitoring.state.available': 'Доступно',
  'modelMonitoring.state.no_data': 'Нет данных',
  'modelMonitoring.state.no_observations': 'Нет выборок запросов',
  'modelMonitoring.state.unsupported': 'Эта метрика не предоставляется.',
  'modelMonitoring.state.not_applicable':
    'Не применимо к выбранной роли или области.',
  'modelMonitoring.state.query_error': 'Не удалось запросить эту метрику.',
  'modelMonitoring.state.restricted': 'Нет доступа к этим наблюдениям.',
  'modelMonitoring.state.stale': 'Данные наблюдений устарели.',
  'modelMonitoring.state.prometheus_unavailable':
    'Prometheus недоступен или не настроен.',
  'modelMonitoring.state.query_failed': 'Не удалось запросить эту метрику.',
  'modelMonitoring.state.insufficient_phase_rate_window':
    'Недостаточно выборок в этом интервале для скользящей метрики',
  'modelMonitoring.state.no_samples': 'Нет данных',
  'modelMonitoring.state.zero_observations': 'Нет выборок запросов',
  'modelMonitoring.state.role_not_applicable':
    'Эта метрика не применима к выбранной роли.',
  'modelMonitoring.state.metric_not_provided':
    'Текущий движок или экспортер не предоставляет эту метрику.',
  'modelMonitoring.state.source_identity_unresolved':
    'Не удалось подтвердить источник наблюдений.',
  'modelMonitoring.state.device_identity_unresolved':
    'Не удалось подтвердить устройство; история недоступна.',
  'modelMonitoring.state.resource_not_visible':
    'Наблюдения связанных ресурсов ограничены.',
  'modelMonitoring.state.legacy_history_unavailable':
    'История со стабильным идентификатором для этого устройства недоступна.',
  'modelMonitoring.customTimeRange': 'Произвольный период',
  'modelMonitoring.customRangeRequiresBackend':
    'Обновите бэкенд для выбора произвольного периода',
  'modelMonitoring.queryRangeLimit': 'Диапазон запроса: {minimum}–{maximum}',
  'modelMonitoring.retentionConfiguredTime':
    'Хранение в Prometheus: {duration}',
  'modelMonitoring.retentionUnknown': 'Срок хранения неизвестен',
  'modelMonitoring.retentionSizeBased':
    'Включено ограничение хранения по объёму',
  'modelMonitoring.retentionNotGuarantee':
    'Настроенный срок хранения не гарантирует наличие выборок за весь интервал или самую раннюю дату запроса.',
  'modelMonitoring.rangeCapabilityStale':
    'Последние успешно прочитанные настройки',
  'modelMonitoring.applyTimeRange': 'Применить период',
  'modelMonitoring.rangeStart': 'Начало',
  'modelMonitoring.rangeEnd': 'Конец',
  'modelMonitoring.fixedRangeRefresh':
    'Обновление повторно запрашивает этот фиксированный интервал без смещения границ.',
  'modelMonitoring.historicalScopeNote':
    'Тренды и статистика используют выбранный интервал; статус развёртывания и снимки ресурсов показывают последние отчёты.',
  'modelMonitoring.timeRangeError.missing': 'Выберите обе границы периода.',
  'modelMonitoring.timeRangeError.invalid': 'Начало должно быть раньше конца.',
  'modelMonitoring.timeRangeError.future': 'Конец не может быть в будущем.',
  'modelMonitoring.timeRangeError.tooShort': 'Выберите не менее {minimum}.',
  'modelMonitoring.timeRangeError.tooLong': 'Выберите не более {maximum}.',
  'modelMonitoring.selectedEnd': 'На конец выбранного интервала',
  'modelMonitoring.liveResourceSnapshot':
    'Строки ресурсов показывают последние полученные снимки, а не воспроизведение исторического интервала.',
  'modelMonitoring.originalTime': 'Исходное время',
  'modelMonitoring.segmentLoad': 'Целевая нагрузка',
  'modelMonitoring.segmentMeasurement': 'Измерение',
  'modelMonitoring.segmentProgress':
    'Длительность {seconds} с · прогресс {progress}%',
  'modelMonitoring.pd.scopeHelp':
    'Пулы P и D наблюдаются отдельно. Вход сервиса, движок и коннектор имеют разные границы измерения.',
  'modelMonitoring.pd.performance': 'Качество сервиса и пулы ролей',
  'modelMonitoring.pd.serviceExperience': 'Качество сервиса',
  'modelMonitoring.pd.ingressTTFT': 'TTFT сервиса',
  'modelMonitoring.pd.ingressE2E': 'Задержка запроса сервиса',
  'modelMonitoring.pd.ingressUnavailable':
    'На входе сервиса метрика не собирается. Локальная задержка движка не подставляется.',
  'modelMonitoring.pd.ingressHelp':
    'Измерения шлюза независимы от движка и клиента Benchmark. Higress предоставляет суммы длительности и количество запросов: доступно только Avg, без P50/P95/P99. Графики показывают весь трафик шлюза к развёртыванию за выбранный интервал, включая возможные посторонние запросы. Разделение по ролям P/D недоступно.',
  'modelMonitoring.pd.rolePools': 'Пулы ролей',
  'modelMonitoring.pd.poolHelp':
    'Сопоставляйте частоту запросов Router с входной пропускной способностью Prefill и выходной Decode, затем проверяйте очереди, задержку и KV каждой роли. Задержка использует выбранную статистику; не складывайте число запросов P/D или квантили.',
  'modelMonitoring.pd.poolView': 'Вид пулов ролей',
  'modelMonitoring.pd.inputThroughput': 'Входная пропускная способность',
  'modelMonitoring.pd.outputThroughput': 'Выходная пропускная способность',
  'modelMonitoring.pd.input': 'Prefill · Входная пропускная способность',
  'modelMonitoring.pd.output': 'Decode · Выходная пропускная способность',
  'modelMonitoring.pd.pWaiting': 'Prefill · Ожидающие запросы',
  'modelMonitoring.pd.dWaiting': 'Decode · Ожидающие запросы',
  'modelMonitoring.pd.queuesHelp':
    'Только выполняемые и ожидающие запросы этой роли. Один пользовательский запрос может присутствовать в P и D; сумма пулов не равна клиентской конкурентности.',
  'modelMonitoring.pd.kvHelp':
    'Каждая линия — локальный KV-пул движка. Сравнивайте самый загруженный пул; не скрывайте заполнение средним и не суммируйте проценты P и D.',
  'modelMonitoring.pd.roleDetails': 'Наблюдение кэша',
  'modelMonitoring.pd.prefixHelp':
    'Попадания при поиске префиксов в локальном кэше; это не успешность удалённой передачи KV.',
  'modelMonitoring.pd.poolCurrent': 'Текущая выборка роли',
  'modelMonitoring.pd.rolePoolHelp':
    'Готовность — состояние развёртывания; здоровье участников Router наблюдается отдельно.',
  'modelMonitoring.pd.roleResponsibilities': 'Назначение',
  'modelMonitoring.pd.roleResources': 'Связанные ресурсы',
  'modelMonitoring.pd.prefillResponsibility': 'Обработка входа и создание KV',
  'modelMonitoring.pd.decodeResponsibility': 'Приём KV и генерация токенов',
  'modelMonitoring.pd.routerResponsibility':
    'Маршрутизация и пересылка запросов',
  'modelMonitoring.pd.handoff': 'Передача KV',
  'modelMonitoring.pd.handoffHelp':
    'Границы наблюдений коннектора зависят от режима PD. Интервалы могут пересекаться; их нельзя суммировать в TTFT.',
  'modelMonitoring.pd.bootstrap': 'Длительность рукопожатия Bootstrap',
  'modelMonitoring.pd.allocation': 'Время выделения для приёма KV',
  'modelMonitoring.pd.bootstrapQueue': 'Запросы в очереди Bootstrap',
  'modelMonitoring.pd.inflightQueue': 'Запросы в процессе передачи',
  'modelMonitoring.pd.preallocQueue':
    'Запросы в очереди предварительного выделения',
  'modelMonitoring.pd.handoffQueueHelp':
    'Очереди жизненного цикла коннектора, отдельно от общей очереди движка. Один запрос может проходить несколько очередей; их нельзя суммировать как уникальные запросы.',
  'modelMonitoring.pd.routerRequests': 'Router · Частота запросов',
  'modelMonitoring.pd.requestRate': 'Частота запросов',
  'modelMonitoring.pd.routerRequestHelp':
    'Наблюдается в Router; количества запросов P и D не суммируются.',
  'modelMonitoring.pd.routerDuration': 'Наблюдаемое время пересылки',
  'modelMonitoring.pd.routerDurationHelp':
    'Время запроса Router может включать выполнение upstream. Это не чистые расходы выбора маршрута; его нельзя складывать с задержками движка.',
  'modelMonitoring.pd.tokenHelp':
    'Входные токены берутся из P, выходные — из D. Это обработка движком, не клиентская полезная пропускная способность.',
  'modelMonitoring.pd.transferDuration': 'Длительность передачи KV',
  'modelMonitoring.pd.transferPost': 'Время отправки передачи KV',
  'modelMonitoring.pd.transferQueue': 'Запросы в очереди передачи KV',
  'modelMonitoring.pd.transferSize': 'Объём передачи KV',
  'modelMonitoring.pd.transferSpeed': 'Скорость передачи KV по отчёту',
  'modelMonitoring.pd.tpotHelp':
    'Среднее время на выходной токен после первого для каждого завершённого запроса Decode. Показывает устойчивую скорость генерации, а не полную длительность этапа Decode. Агрегированные и поэкземплярные кривые используют выбранную статистику; квантили не усредняются и не складываются.',
  'modelMonitoring.pd.itlHelp':
    'Интервалы между последовательными событиями вывода движка Decode с учётом правил пакетного вывода. Помогают обнаружить колебания и паузы генерации. Это не клиентский интервал вывода и не средний TPOT запроса.',
  'modelMonitoring.pd.externalCacheHelp':
    'Поиск и попадания внешнего кэша по данным движка этой роли; не локальный кэш префиксов и не успешность передачи KV.',
  'modelMonitoring.trendStatisticsExplanation':
    'Avg — средняя задержка наблюдаемых запросов; P50, P95 и P99 оцениваются по корзинам гистограммы. Каждая точка использует скользящее окно, а не весь запуск или отдельный этап Benchmark. Квантили экземпляров нельзя усреднять или суммировать.',
  'modelMonitoring.trendWindow': 'Скользящее окно:',
  'modelMonitoring.pd.roleInstances': 'Роли и экземпляры',
  'modelMonitoring.pd.engineObservation': 'Наблюдения движка',
  'modelMonitoring.pd.routerObservation': 'Наблюдения Router',
  'modelMonitoring.pd.connectorObservation': 'Наблюдения Connector',
  'modelMonitoring.pd.serviceObservation': 'Наблюдения на входе сервиса'
};
