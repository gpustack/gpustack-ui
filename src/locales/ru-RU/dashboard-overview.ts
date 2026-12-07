export default {
  'dashboard.overview.tokensHelp':
    'Входные токены (с кешем) + выходные. Кешированные токены учитываются один раз.',
  'dashboard.overview.requestsHelp':
    'Число запросов из отчётов использования, а не весь трафик шлюза или уникальные ID запросов.',
  'dashboard.overview.todayHelp':
    'Использование от местной полуночи до момента среза в рамках текущих фильтров.',
  'dashboard.overview.uncachedHelp':
    'Все входные токены минус кешированные входные токены.',
  'dashboard.overview.cachedHelp':
    'Кешированная часть входа уже включена во входные токены и общий итог.',
  'dashboard.overview.outputHelp': 'Выходные токены, созданные моделью.',
  'dashboard.overview.averageQpsHelp':
    'Число запросов делится на прошедшие секунды периода; оставшееся время сегодня не учитывается.',
  'dashboard.overview.averageActivityHelp':
    'Среднее число уникальных пользователей по интервалам, включая пустые и незавершённые.',
  'dashboard.overview.bucketActivityHelp':
    'Уникальные ID пользователей с использованием в этом интервале, а не входы или регистрации.',
  'dashboard.overview.modelHelp':
    'Как на странице использования: топ-5 маршрутов и остальной объём. История без маршрута отображается как Untracked.',
  'dashboard.overview.rankingHelp':
    'Рейтинг по выбранной метрике за текущий период. Доли рассчитаны от общего итога периода.',
  'dashboard.overview.deploymentsHelp':
    'До 10 активных развёртываний, отсортированных по токенам за период, затем за всё время. Ресурсы и реплики относятся ко всему развёртыванию.',
  'dashboard.overview.resourceHelp':
    'Сумма заявленных выделений ресурсов экземпляров, а не текущая загрузка.',
  'dashboard.overview.replicasHelp':
    'Число экземпляров модели, а не готовых реплик. Для внешних моделей — N/A.',
  'dashboard.overview.deploymentPeriodTokensHelp':
    'Входные и выходные токены этого развёртывания за выбранный период. Локальные развёртывания сопоставляются строго по ID.',
  'dashboard.overview.deploymentTokensHelp':
    'Все входные и выходные токены в рамках текущих фильтров независимо от периода.',
  'dashboard.overview.unchanged': 'Без изменений',
  'dashboard.overview.period.24h': 'Последние 24 часа',
  'dashboard.overview.period.7d': 'Последние 7 дней',
  'dashboard.overview.period.30d': 'Последние 30 дней',
  'dashboard.overview.comparedWith.24h': 'к предыдущим 24 часам',
  'dashboard.overview.comparedWith.7d': 'к предыдущим 7 дням',
  'dashboard.overview.comparedWith.30d': 'к предыдущим 30 дням',
  'dashboard.overview.tokens': 'Использование токенов',
  'dashboard.overview.requests': 'Запросы',
  'dashboard.overview.activeUsers': 'Активные пользователи',
  'dashboard.overview.cacheShare': 'Доля кэшированного ввода',
  'dashboard.overview.today': 'Сегодня',
  'dashboard.overview.lifetime': 'За всё время',
  'dashboard.overview.lifetimeHelp':
    'Всё записанное использование в рамках текущих фильтров, включая сегодня и выбранный период.',
  'dashboard.overview.activeHelp':
    'Уникальные пользователи за выбранный период',
  'dashboard.overview.cacheHelp': 'Кэшированный ввод / все входные токены',
  'dashboard.overview.comparisonHelp':
    'Сравнение с тем же временным окном, сдвинутым на выбранный период.',
  'dashboard.overview.cacheComparisonHelp':
    'Сравнение с тем же временным окном, сдвинутым на выбранный период. Изменение доли кэша показано в процентных пунктах.',
  'dashboard.overview.percentagePoints': 'п. п.',
  'dashboard.overview.new': 'Новое',
  'dashboard.overview.input': 'Ввод',
  'dashboard.overview.uncachedInput': 'Ввод без кэша',
  'dashboard.overview.cachedInput': 'Кэшированный ввод',
  'dashboard.overview.output': 'Вывод',
  'dashboard.overview.requestTrend': 'Динамика запросов',
  'dashboard.overview.averageQps': 'Средний QPS',
  'dashboard.overview.latestHour': 'Последний час',
  'dashboard.overview.todayActive': 'Активны сегодня',
  'dashboard.overview.hourlyAverage': 'В среднем за час',
  'dashboard.overview.dailyAverage': 'В среднем за день',
  'dashboard.overview.periodUnique': 'Уникальные за период',
  'dashboard.overview.hourlyActivity': 'Активность по часам',
  'dashboard.overview.dailyActivity': 'Активность по дням',
  'dashboard.overview.hourly': 'По часам',
  'dashboard.overview.daily': 'По дням',
  'dashboard.overview.modelDistribution': 'Использование моделей',
  'dashboard.overview.viewMode': 'Вид графика',
  'dashboard.overview.distributionView': 'Распределение',
  'dashboard.overview.trendView': 'Динамика',
  'dashboard.overview.inputOutputLabel': 'Состав',
  'dashboard.overview.inputOutputSummary': 'Ввод {input} · Вывод {output}',
  'dashboard.overview.inputOutputCachedSummary':
    'Ввод {input} (Кэш {cached}%) · Вывод {output}',
  'dashboard.overview.otherModels': 'Остальные ({count} маршрутов)',
  'dashboard.overview.empty': 'За этот период нет данных',
  'dashboard.overview.user': 'Пользователь',
  'dashboard.overview.userTop10': 'Топ 10 пользователей',
  'dashboard.overview.apiKeyTop10': 'Топ 10 API-ключей',
  'dashboard.overview.apiKeyOwner': 'Владелец: {user}',
  'dashboard.overview.userCount': 'Активные пользователи: {count}',
  'dashboard.overview.viewUser': 'Показать использование пользователя',
  'dashboard.overview.collapse': 'Свернуть',
  'dashboard.overview.rankingShowAll': 'Показать все ({count})',
  'dashboard.overview.rankingShowTop5': 'Показать топ-5',
  'dashboard.overview.periodTokens': 'Токены ({period})',
  'dashboard.overview.cumulativeTokens': 'Токены за всё время',
  'dashboard.overview.name': 'Название',
  'dashboard.overview.items': '{count} записей',
  'dashboard.overview.cluster': 'Кластер',
  'dashboard.overview.allClusters': 'Все кластеры',
  'dashboard.overview.refresh': 'Обновить',
  'dashboard.overview.modelNotListed':
    'Этой модели нет в текущем списке развёртываний.',
  'dashboard.overview.loadError': 'Не удалось загрузить панель',
  'dashboard.overview.retry': 'Повторить',
  'dashboard.overview.todayIncomplete': 'Сбор данных за сегодня продолжается',
  'dashboard.overview.clusterCoverage':
    'В части исторических записей нет данных о кластере. Показаны только записи с известной принадлежностью.',
  'dashboard.overview.updated': 'Обновлено',
  'dashboard.overview.resources.title': 'Статус ресурсов',
  'dashboard.overview.resources.none': 'Нет ресурсов',
  'dashboard.overview.resources.allReady': 'Все готовы',
  'dashboard.overview.resources.allOnline': 'Все онлайн',
  'dashboard.overview.resources.allRunning': 'Все работают',
  'dashboard.overview.resources.gpusAllOfflineReason': 'На проблемных узлах',
  'dashboard.overview.resources.gpuUtilizationSummary':
    'GPU {gpu} · VRAM {vram}',
  'dashboard.overview.resources.gpuVramAllocation':
    'VRAM {allocated} / {total}',
  'dashboard.overview.resources.gpuVramAllocationUnavailable': 'VRAM —',
  'dashboard.overview.resources.gpuVramAllocationDetail':
    'Выделено VRAM: {allocated} / {total} ({percent})',
  'dashboard.overview.resources.gpuVramAllocationHelp':
    'Выделенная и общая VRAM учитываются только для узлов в состоянии Ready (без узлов с ошибкой, недоступных, не готовых и на обслуживании).',
  'dashboard.overview.resources.unhealthyBadge': '{count} с ошибкой',
  'dashboard.overview.resources.offlineBadge': '{count} недоступно',
  'dashboard.overview.resources.notReadyBadge': '{count} не готово',
  'dashboard.overview.resources.clustersNotReadyTitle':
    '{count} кластеров не готовы',
  'dashboard.overview.resources.workersUnhealthyTitle':
    '{count} проблемных узлов',
  'dashboard.overview.resources.gpusOfflineTitle': '{count} GPU недоступны',
  'dashboard.overview.resources.gpusOfflineHelp':
    'По узлам в состоянии ошибки, недоступности или неготовности.',
  'dashboard.overview.resources.deploymentsUnhealthyTitle':
    '{count} проблемных развертываний',
  'dashboard.overview.resources.replicasUnhealthyTitle':
    '{count} проблемных реплик',
  'dashboard.overview.resources.moreItems': 'еще {count}',
  'dashboard.overview.resources.viewList': 'Открыть список',
  'dashboard.overview.resourceState.ready': 'Готов',
  'dashboard.overview.resourceState.running': 'Работает',
  'dashboard.overview.resourceState.online': 'Онлайн',
  'dashboard.overview.resourceState.offline': 'Офлайн',
  'dashboard.overview.resourceState.error': 'Ошибка',
  'dashboard.overview.resourceState.unreachable': 'Недоступен',
  'dashboard.overview.resourceState.not_ready': 'Не готов',
  'dashboard.overview.resourceState.partial': 'Частично',
  'dashboard.overview.resourceState.pending': 'Ожидание',
  'dashboard.overview.resourceState.provisioning': 'Подготовка',
  'dashboard.overview.resourceState.provisioned': 'Подготовлен',
  'dashboard.overview.resourceState.initializing': 'Инициализация',
  'dashboard.overview.resourceState.analyzing': 'Анализ',
  'dashboard.overview.resourceState.scheduled': 'Запланировано',
  'dashboard.overview.resourceState.downloading': 'Загрузка',
  'dashboard.overview.resourceState.starting': 'Запуск',
  'dashboard.overview.resourceState.maintenance': 'Обслуживание',
  'dashboard.overview.resourceState.stopped': 'Остановлено',
  'dashboard.overview.resourceState.deleting': 'Удаление'
};
