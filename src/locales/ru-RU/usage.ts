export default {
  'usage.title': 'Использование',
  'usage.filter.user': 'Фильтр по пользователю',
  'usage.filter.model': 'Фильтр по модели',
  'usage.filter.apikey': 'Фильтр по API-ключу',
  'usage.filter.metric': 'Метрика',
  'usage.filter.groupBy': 'Группировать по',
  'usage.filter.group.user': 'Пользователь',
  'usage.filter.group.model': 'Модель',
  'usage.filter.group.apikey': 'API-ключ',
  'usage.filter.inputTokens': 'Входные Token',
  'usage.filter.outputTokens': 'Выходные Token',
  'usage.filter.totalTokens': 'Всего Token',
  'usage.filter.apiRequests': 'API-запросы',
  'usage.filter.modelsUsed': 'Использованные модели',
  'usage.table.user.modelsUsed': 'Использованные модели',
  'usage.table.user.apiKeysUsed': 'Использованные API-ключи',
  'usage.table.lastActive': 'Последняя активность',
  'usage.filter.granularity': 'Детализация',
  'usage.filter.granularity.hour': 'Час',
  'usage.filter.granularity.day': 'День',
  'usage.filter.granularity.week': 'Неделя',
  'usage.filter.granularity.month': 'Месяц',
  'usage.tabs.summary': 'Обзор',
  'usage.tabs.tokens': 'Token',
  'usage.tabs.requests': 'Мои запросы',

  // --- My requests tab: the requests the caller sent ---
  'usage.requests.col.apiKey': 'API-ключ',
  'usage.requests.col.model': 'Модель',
  'usage.tabs.gpuInstances': 'GPU-инстансы',
  'usage.tabs.storage': 'Хранилище',
  'usage.tabs.resourceEvents': 'События ресурсов',
  'usage.tabs.models': 'Модели',
  'usage.tabs.apikeys': 'API-ключи',
  'usage.tabs.users': 'Пользователь',
  'usage.export.chart': 'Экспортировать данные графика',
  'usage.export.table': 'Экспортировать данные таблицы',
  'usage.export.rows': 'Будет экспортировано около {total} строк.',
  'usage.export.rowsSlow':
    'Будет экспортировано около {total} строк. Это может занять некоторое время — не закрывайте эту страницу.',
  'usage.export.rowsExceeded':
    'Около {total} строк — больше лимита в {limit} строк за один экспорт. Сократите период до {days} дней или добавьте фильтры.',
  'usage.export.error.tooLarge':
    'Этот запрос возвращает около {total} строк — больше лимита в {limit} строк за один экспорт. Сократите период до {days} дней или добавьте фильтры.',
  'usage.export.splitAsCsv':
    'Результат слишком велик для одного файла, поэтому будет выгружен в виде {parts} файлов CSV в ZIP-архиве.',
  'usage.export.csvFallback':
    'Результат превышает ограничение Excel в {limit} строк на лист, поэтому будет экспортирован в CSV вместо xlsx.',
  'usage.export.error.splitTooManyParts':
    'При разбиении получится {total} файлов — больше лимита в {limit}. Сузьте период или экспортируйте меньше таблиц за один раз.',
  'usage.export.estimateFailed':
    'Не удалось оценить размер экспорта, поэтому в предпросмотре нет столбцов. Скачивание по-прежнему доступно; сервер в любом случае контролирует ограничения.',
  'usage.export.error.failed': 'Не удалось выполнить экспорт.',
  'usage.export.suggest.shortenRange': 'Сократить до {days} дней',
  'usage.export.suggest.split': 'Экспортировать в {parts} файлов CSV',
  'usage.user.currentAccount': 'Текущая учётная запись',
  'usage.table.cluster': 'Кластер',
  'usage.table.provider': 'Провайдер',
  'usage.table.deleted': 'Удалено',
  'usage.chart.cached': 'Кешированные',
  'usage.chart.uncached': 'Некешированные',
  'usage.chart.inputTokensCached':
    'Входные Token (кешированные/некешированные)',
  'usage.chart.moreGroups':
    'Ещё {count} элементов (всего {value} Token). Нажмите на столбец, чтобы увидеть все.',
  'usage.chart.apiKeyDetails': 'API-ключ',
  'usage.chart.groupCount': 'Всего: {count}',
  'usage.chart.searchModels': 'Поиск моделей',
  'usage.chart.searchUsers': 'Поиск пользователей',
  'usage.chart.searchApiKeys': 'Поиск API-ключей',
  'usage.chart.modelName': 'Имя модели',
  'usage.chart.userName': 'Имя пользователя',
  'usage.chart.apiKeyName': 'Имя ключа',
  'usage.chart.pageOf': 'Страница {page} из {total}',
  'usage.chart.previousPage': 'Предыдущая страница',
  'usage.chart.nextPage': 'Следующая страница',
  'usage.table.inputTokensCached': 'Кешированные входные Token',

  // --- Resource usage: shared metrics & units ---
  'usage.metric.tokens': 'Token',
  'usage.metric.input': 'Вход',
  'usage.metric.output': 'Выход',
  'usage.metric.gpuHours': 'GPU-часы',
  'usage.metric.runningTime': 'Время работы',
  'usage.metric.usage': 'Потребление',
  'usage.metric.gbDays': 'ГБ-дни',
  'usage.metric.gbHours': 'ГБ-часы',
  'usage.metric.activeUsers': 'Активные пользователи',
  'usage.metric.activeInstances': 'Активные инстансы',
  'usage.metric.activeStorage': 'Активное хранилище',
  'usage.metric.activeVolumes': 'Активные тома',
  'usage.metric.storageTypes': 'Типы хранилищ',
  'usage.metric.gpuHours.tip':
    'Время работы инстанса, взвешенное по количеству GPU: инстанс с N GPU, работающий H часов, считается как N × H GPU-часов. Равно часам инстансов, когда каждый инстанс использует один GPU.',
  'usage.metric.runningTime.tip':
    'Фактическое время работы экземпляра, независимо от числа занятых единиц: два часа работы — это 2 ч, держал он 1 карту или 8. Потребление — это же значение, взвешенное по числу единиц.',
  'usage.metric.usage.tip':
    'Время работы, взвешенное по числу тарифных единиц, которые занимал экземпляр: количество GPU для ускоренного экземпляра, число базовых единиц флейвора для CPU. В ячейке под числом показан его состав, а для экземпляра, у которого за период менялась конфигурация, — по строке на каждую конфигурацию.',
  'usage.metric.gbDays.tip':
    'Ёмкость хранилища, проинтегрированная по времени, в ГБ × дни: 10 ГБ в течение 5 дней = 50 ГБ-дней. (= ГБ-часы ÷ 24)',
  'usage.metric.gbHours.tip':
    'Ёмкость хранилища, проинтегрированная по времени, в ГБ × часы: 10 ГБ в течение 5 часов = 50 ГБ-часов.',

  // --- Resource usage: common table / labels ---
  'usage.common.noData': 'Нет данных',
  'usage.common.unknown': 'неизвестно',
  'usage.table.date': 'Дата',
  'usage.table.name': 'Имя',
  'usage.table.user': 'Пользователь',
  'usage.table.users': 'Пользователи',
  'usage.table.type': 'Тип',
  'usage.table.instance': 'Инстанс',
  'usage.table.resized': 'Конфигурация менялась',
  'usage.table.currentShape': 'Текущая',
  'usage.table.shapeAndMore': '{shape} и ещё {count}',
  'usage.table.instanceType': 'Тип инстанса',
  'usage.table.instanceTypes': 'Типы инстансов',
  'usage.table.instances': 'Инстансы',
  'usage.table.capacity': 'Ёмкость',
  'usage.export.tableNamed': 'Экспорт данных таблицы — {name}',

  // --- Summary tab ---
  'usage.summary.compute': 'Вычисления',
  'usage.summary.tokensOverTime': 'Token по времени',
  'usage.summary.mediaRequestsOverTime': 'Медиа-запросы по времени',
  'usage.summary.requests': 'Запросы',
  'usage.summary.images': 'Изображения',
  'usage.summary.videos': 'Видео',
  'usage.summary.ttsChars': 'TTS символы',
  'usage.summary.stt': 'STT',
  'usage.summary.usageOverTime': 'Потребление во времени',
  'usage.summary.gbDaysOverTime': 'ГБ-дни по времени',

  // --- GPU Instances / Storage filters ---
  'usage.filter.instance': 'Фильтр по инстансу',
  'usage.filter.storage': 'Фильтр по хранилищу',

  // --- Resource events ---
  'usage.events.resourceType': 'Тип ресурса',
  'usage.events.eventType': 'Тип события',
  'usage.events.resourceName': 'Фильтр по имени',
  'usage.events.col.time': 'Время',
  'usage.events.col.resource': 'Ресурс',
  'usage.events.col.event': 'Событие',
  'usage.events.col.message': 'Сообщение',
  'usage.events.resource.gpuInstance': 'GPU-инстанс',
  'usage.events.resource.cpuInstance': 'CPU-инстанс',
  'usage.events.type.created': 'Создан',
  'usage.events.type.deleted': 'Удалён',
  'usage.events.type.started': 'Запущен',
  'usage.events.type.stopped': 'Остановлен',
  'usage.events.type.updated': 'Обновлён',
  'usage.events.type.attached': 'Подключён',
  'usage.events.type.detached': 'Отключён',

  // --- Media usage ---
  'usage.tabs.media': 'Медиа',
  'usage.media.filter.all': 'Все',
  'usage.media.filter.image': 'Изображения',
  'usage.media.filter.video': 'Видео',
  'usage.media.filter.textToSpeech': 'TTS',
  'usage.media.filter.speechToText': 'STT',
  'usage.media.col.type': 'Тип',
  'usage.media.chart.requestDistribution': 'Распределение запросов',
  'usage.media.durationUnknown': 'Длительность неизвестна',
  'usage.media.tip.unknownDurationRequests':
    'ещё {count} запросов с неизвестной длительностью',
  'usage.requests.asyncVideoNote':
    'Асинхронные задачи генерации видео отображаются после завершения или отмены.',
  'usage.media.unit.images': '{count} изобр.',
  'usage.media.unit.videos': '{count} видео',
  'usage.media.unit.characters': '{count} симв.',
  'usage.media.metric.imageCount': 'Сгенерировано изображений',
  'usage.media.metric.imagePixels': 'Всего пикселей',
  'usage.media.metric.videoCount': 'Сгенерировано видео',
  'usage.media.metric.videoSeconds': 'Длительность видео',
  'usage.media.metric.audioCharacters': 'Символы TTS',
  'usage.media.metric.audioSeconds': 'Длительность STT',
  'usage.media.tip.imagePixels':
    'Суммарное количество пикселей сгенерированных изображений (MP).',
  'usage.media.tip.videoSeconds':
    'Суммарная длительность сгенерированных видео.',
  'usage.media.tip.audioCharacters':
    'Общее число входных символов, озвученных через TTS.',
  'usage.media.tip.audioSeconds':
    'Общая длительность аудио, распознанного через STT.'
};
