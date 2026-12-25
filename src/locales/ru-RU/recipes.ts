export default {
  'models.recipe.contribute.action': 'Предложить рецепт',
  'models.recipe.contribute.title': 'Предложить рецепт сообществу GPUStack',
  'models.recipe.contribute.export':
    'Выберите конфигурации и нажмите «Экспорт YAML».',
  'models.recipe.contribute.review':
    'Проверьте файл и удалите учётные данные, имена закрытых моделей, локальные пути и внутренние адреса.',
  'models.recipe.contribute.paste':
    'Вставьте весь YAML в форму GitHub Issue. При желании укажите оборудование и результаты тестов.',
  'models.recipe.contribute.notice':
    'Issue будет общедоступным. После проверки автоматически создаётся черновик PR для рассмотрения сопровождающими проекта.',
  'models.recipe.contribute.create': 'Создать GitHub Issue',
  'models.recipe.title': 'Рецепт',
  'models.recipe.identifying': 'Определение рецепта...',
  'models.recipe.waiting.model': 'Выберите модель, чтобы найти рецепт',
  'models.recipe.waiting.path': 'Укажите путь к модели, чтобы найти рецепт',
  'models.recipe.none': 'Рецепт для этой модели не найден',
  'models.recipe.search': 'Поиск рецептов',
  'models.recipe.backend': 'Бэкенд инференса',
  'models.recipe.noVariants':
    'Для этой контрольной точки модели нет конфигураций.',
  'models.recipe.fit.matched': 'Соответствует кластеру',
  'models.recipe.fit.matched.tips':
    'Можно развернуть, и в кластере есть оборудование, заявленное этой конфигурацией.',
  'models.recipe.fit.compatible': 'Можно развернуть',
  'models.recipe.fit.compatible.tips':
    'Можно развернуть, но на оборудовании, не заявленном этой конфигурацией.',
  'models.recipe.fit.incompatible': 'Нельзя развернуть',
  'models.recipe.fit.incompatible.tips': 'Нельзя развернуть в этом кластере.',
  'models.recipe.verification.upstream-verified': 'Проверено в апстриме',
  'models.recipe.verification.upstream-supported': 'Поддерживается в апстриме',
  'models.recipe.verification.upstream-provided': 'Предоставлено апстримом',
  'models.recipe.verification.gpustack-verified': 'Проверено GPUStack',
  'models.recipe.verification.upstream-verified.by': 'Проверено {upstream}',
  'models.recipe.verification.upstream-supported.by':
    'Поддерживается {upstream}',
  'models.recipe.verification.upstream-provided.by': 'Предоставлено {upstream}',
  'models.recipe.features': 'Функции',
  'models.recipe.notes': 'Примечания',
  'models.recipe.apply': 'Применить',
  'models.recipe.from': 'Из {source}',
  'models.recipe.evaluating': 'Проверка по кластеру...',
  'models.recipe.gpus': '{label} × {count}',
  'models.recipe.verification.custom-provided': 'Пользовательский',
  'models.recipe.anyHardware': 'Любое оборудование',
  'models.recipe.hardware': 'Оборудование',
  'models.recipe.checkpoint': 'Вариант',
  'models.recipe.strategy': 'Стратегия',
  'models.recipe.parallel.single': 'Один GPU',
  'models.recipe.parallel.multiStage': 'Многоэтапное развёртывание',
  'models.recipe.parallel.tensor': 'Тензорный параллелизм',
  'models.recipe.parallel.pipeline': 'Конвейерный параллелизм',
  'models.recipe.parallel.data': 'Параллелизм по данным',
  'models.recipe.parallel.prefillContext':
    'Параллелизм по контексту при предзаполнении',
  'models.recipe.parallel.dataAttention': 'Параллелизм внимания по данным',
  'models.recipe.parallel.expert': 'Параллелизм по экспертам',
  'models.recipe.advanced': 'Дополнительно',
  'models.recipe.advanced.tips': 'Настройка производительности',
  'models.recipe.advanced.batchedTokens':
    'Бюджет токенов на пакет; 8192 — частый оптимум',
  'models.recipe.advanced.numSeqs':
    'Макс. параллельных последовательностей в пакете: меньше — для задержки, больше — для пропускной способности',
  'models.recipe.advanced.memoryUtilization':
    'Больше памяти под KV-кэш; осторожно на общих GPU',
  'models.recipe.advanced.modelLen':
    'Автоматически подобрать длину контекста под объём KV-кэша',
  'models.recipe.preview.empty': 'Без дополнительных параметров',
  'models.recipe.preview.router': 'управляется GPUStack',
  'models.recipe.orientation.latency': 'Ориентация на задержку',
  'models.recipe.orientation.throughput':
    'Ориентация на пропускную способность',
  'models.recipe.orientation.balanced': 'Сбалансировано',
  'models.recipe.orientation.production': 'Ориентация на продакшен',
  'models.recipe.orientation.balanced.tips':
    'Если сомневаетесь, начните с этого варианта. Он сочетает быстрый отклик с обработкой нескольких запросов одновременно.',
  'models.recipe.orientation.latency.tips':
    'Для чата или автодополнения кода, когда нескольким пользователям нужны быстрые ответы.',
  'models.recipe.orientation.throughput.tips':
    'Для пакетной обработки или множества одновременных запросов. Общая производительность выше, но отдельный ответ может занять больше времени.',
  'models.recipe.orientation.production.tips':
    'Для сервисов с постоянной высокой нагрузкой. Для обработки запросов и генерации ответов нужны отдельные группы GPU.',
  'models.recipe.orientation.standard.tips':
    'Используются настройки каталога моделей по умолчанию без оптимизации под конкретную цель.',
  'models.recipe.none.manual':
    'Для этой модели нет рецепта. Настройте развертывание ниже.',
  'models.recipe.anyCard': 'Любой GPU',
  'models.recipe.needsVendor': 'Нужны GPU {vendor}; в кластере их нет.',
  'models.recipe.none.fit': 'Нет рецепта, подходящего для этого кластера',
  'models.recipe.needsModelScope':
    'Загружает {repos}, которого нет на ModelScope.',
  'models.recipe.needsMemory':
    'Для этой конфигурации нужно около {required} ГиБ видеопамяти. На одном воркере доступно не более {available} ГиБ.',
  'models.recipe.needsVersion':
    'Требуется {backend} {version}; в кластере нет подходящей версии.',
  'models.recipe.needsAnyVersion': 'В кластере нет доступной версии {backend}.',
  'models.recipe.offHardware':
    'Нет воркера с {hardware}; на этом кластере не проверено.',
  'models.recipe.gpusOnWorkers': '{label} × {count}, воркеров: {workers}',
  'models.recipe.needsWorkers':
    'Нужно воркеров: {required}; с такими GPU на этом кластере: {available}.',
  'models.recipe.needsGpusOnWorker':
    'Нужно {gpus} таких GPU на одном воркере; на этом кластере такого воркера нет.',
  'models.recipe.needsGpusOnWorkers':
    'Нужно {gpus} таких GPU на каждом из {required} воркеров; на этом кластере таких воркеров: {available}.',
  'models.recipe.needsMemoryWorkers':
    'Для этой конфигурации нужно около {required} ГиБ видеопамяти. На {workers} воркерах суммарно доступно не более {available} ГиБ.',
  'models.recipe.needsMemoryForGpus':
    'Для этой конфигурации нужно около {required} ГиБ видеопамяти. При использовании {gpus} GPU на одном воркере доступно не более {available} ГиБ.',
  'models.recipe.needsMemoryForGpusOnWorkers':
    'Для этой конфигурации нужно около {required} ГиБ видеопамяти. При использовании {gpus} GPU на каждом из {workers} воркеров суммарно доступно не более {available} ГиБ.',
  'models.recipe.offHardwareWorkers':
    '{hardware} есть у меньшего числа воркеров, чем нужно ({workers}); на этом кластере не проверено.',
  'models.catalog.view.models': 'Модели',
  'models.catalog.view.recipes': 'Рецепты',
  'models.recipe.manage.model': 'Модель',
  'models.recipe.manage.modelName': 'Название модели',
  'models.recipe.manage.modelNameTips':
    'Введите название существующей модели, чтобы добавить конфигурацию к ней, или новое название для новой модели. Новая модель показывается только в рецептах; чтобы она появилась в каталоге моделей, добавьте её через источник каталога. Модель, у которой уже есть этот вариант, подставляется сама; модели того же устройства, например исходная для дообучения, предлагаются.',
  'models.recipe.manage.alike': 'Того же устройства',
  'models.recipe.manage.localPathTips':
    'Каталог модели на сервере или воркере. При сохранении config.json читается отсюда, а не из хаба, чтобы опознать модель; так в кластере без доступа в интернет развертывания из локального пути распознаются как эта модель.',
  'models.recipe.manage.nameTaken':
    'В рецепте уже есть конфигурация с таким именем',
  'models.recipe.manage.displayName': 'Отображаемое имя',
  'models.recipe.manage.nameTips':
    'Начало — выбранные ниже вариант модели, оборудование и бэкенд; имя после него отличает эту конфигурацию.',
  'models.recipe.manage.namePlaceholder': 'Имя, например long-context',
  'models.recipe.manage.version': 'Требование к версии',
  'models.recipe.manage.version.any': 'Любая версия',
  'models.recipe.manage.version.atLeast': 'Не ниже',
  'models.recipe.manage.version.exactly': 'Точно',
  'models.recipe.manage.card': 'Конкретный GPU',
  'models.recipe.manage.vendor': 'Производитель GPU',
  'models.recipe.manage.gpuModel': 'Модель GPU',
  'models.recipe.manage.gpuModelPlaceholder': 'Выберите или введите модель GPU',
  'models.recipe.manage.gpuModelTips':
    'Модель из названия GPU, без производителя. H200 подходит и для H200 NVL, и для H200-SXM, но не для H20.',
  'models.recipe.manage.gpuCount': 'GPU на воркер',
  'models.recipe.manage.workerCount': 'Воркеры',
  'models.recipe.manage.features': 'Функции, включенные по умолчанию',
  'models.recipe.manage.pdFailed': 'Не удалось загрузить параметры разделения.',
  'models.recipe.manage.pdMode': 'Транспорт',
  'models.recipe.manage.disaggregation': 'Разделение P/D и E/P/D',
  'models.recipe.manage.readyAll': 'Ожидать готовности всех реплик',
  'models.recipe.manage.recompute': 'Пересчитывать при сбое загрузки KV',
  'models.recipe.manage.pdTips':
    'Роли движка используют общие настройки выше и свои параметры. Спекулятивное декодирование относится только к Prefill и Decode. Router и KV Conductor настраиваются отдельно.',
  'models.recipe.manage.new': 'Добавить рецепт',
  'models.recipe.manage.add': 'Добавить конфигурацию в {name}',
  'models.recipe.manage.copy': 'Клонировать конфигурацию',
  'models.recipe.manage.edit': 'Изменить конфигурацию',
  'models.recipe.manage.delete': 'Удалить конфигурацию',
  'models.recipe.manage.delete.confirm': 'Удалить конфигурацию {name}?',
  'models.recipe.manage.addAction': 'Добавить конфигурацию',
  'models.recipe.manage.verification': 'Проверка',
  'models.recipe.manage.sourceColumn': 'Источник',
  'models.recipe.manage.filter.all': 'Все источники',
  'models.recipe.manage.community': 'Сообщество',
  'models.recipe.manage.source.custom': 'Пользовательский',
  'models.recipe.manage.source.gpustack-catalog': 'Каталог GPUStack',
  'models.recipe.manage.source.custom-catalog': 'Пользовательский каталог',
  'models.recipe.manage.noCard':
    'Модели этого рецепта нет в каталоге, поэтому развернуть её отсюда нельзя.',
  'models.recipe.manage.includeEnv':
    'Добавить переменные окружения развёртывания',
  'models.recipe.manage.loadFailed':
    'Не удалось загрузить рецепты развертывания.',
  'models.recipe.manage.changed':
    'Конфигурация изменилась. Проверьте обновлённый список.',
  'models.recipe.manage.platform': 'Все организации',
  'models.recipe.manage.visibility':
    'Область видимости — {scope}. Перед сохранением проверьте параметры и переменные окружения на наличие секретов.',
  'models.recipe.manage.omittedRoleSettings':
    'Пользовательские образы, команды, монтирования, правила размещения и сервисы общего кэша не сохраняются. Проверьте параметры ролей перед сохранением.',
  'models.recipe.manage.saveFromDeployment': 'Сохранить как рецепт',
  'models.recipe.manage.exportTips': 'Выберите конфигурации для экспорта',
  'models.recipe.manage.import.tips':
    'Документ рецептов в формате «Экспорт YAML». Каждая конфигурация добавляется в пользовательский рецепт своей модели; конфигурация с тем же именем, что у существующей, заменяет её.',
  'models.recipe.manage.import.empty':
    'Загрузите или вставьте документ рецептов',
  'models.recipe.manage.import.done': 'Импортировано конфигураций: {count}',
  'models.recipe.generic': 'Общие рецепты',
  'models.recipe.generic.tips':
    'Конфигурации для любой модели: задают бэкенд, версию и параметры, а модель остаётся той, что выбрана при развертывании.',
  'models.recipe.manage.search': 'Поиск модели или рецепта',
  'models.recipe.manage.verified': 'Проверено',
  'models.recipe.manage.verifiedOnly': 'Только проверенные',
  'models.recipe.manage.anyModel': 'Любая модель',
  'models.recipe.manage.anyModelDeployTips':
    'Этот рецепт подходит для любой модели. Сначала выберите модель для развёртывания.',
  'models.recipe.manage.scope.model': 'Конкретная модель',
  'models.recipe.manage.any': 'Любая',
  'models.recipe.manage.recipe': 'Рецепт',
  'models.recipe.title.nodes':
    '{count, plural, one {×# узел} few {×# узла} other {×# узлов}}',
  'models.recipe.builder': 'Конструктор рецептов',
  'models.recipe.group.matched': 'Подходят этому кластеру',
  'models.recipe.group.others': 'Другое оборудование',
  'models.recipe.group.showOthers':
    'Показать рецепты для другого оборудования ({count})',
  'models.recipe.group.hideOthers': 'Скрыть рецепты для другого оборудования',
  'models.recipe.adjusted': '{title} (изменён)',
  'models.recipe.select.placeholder': 'Выберите рецепт'
};
