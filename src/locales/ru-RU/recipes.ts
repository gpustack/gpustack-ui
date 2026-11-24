export default {
  'models.recipe.title': 'Рецепт',
  'models.recipe.identifying': 'Определение рецепта...',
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
  'models.recipe.features': 'Функции',
  'models.recipe.notes': 'Примечания',
  'models.recipe.apply': 'Применить',
  'models.recipe.from': 'Из {source}',
  'models.recipe.evaluating': 'Проверка по кластеру...',
  'models.recipe.gpus': '{label} × {count}',
  'models.recipe.verification.custom-provided': 'Из пользовательского каталога',
  'models.recipe.anyHardware': 'Любое оборудование',
  'models.recipe.hardware': 'Оборудование',
  'models.recipe.checkpoint': 'Вариант',
  'models.recipe.strategy': 'Стратегия',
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
  'models.recipe.none.manual':
    'Для этой модели нет рецепта. Настройте развертывание ниже.',
  'models.recipe.anyCard': 'Любой GPU',
  'models.recipe.needsVendor': 'Нужны GPU {vendor}; в кластере их нет.',
  'models.recipe.none.fit': 'Нет рецепта, подходящего для этого кластера',
  'models.recipe.needsModelScope':
    'Загружает {repos}, которого нет на ModelScope.',
  'models.recipe.needsMemory':
    'Нужно около {required} ГБ памяти GPU; у самого большого воркера {available} ГБ.',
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
    'Нужно около {required} ГБ памяти GPU; у крупнейших воркеров ({workers}) вместе {available} ГБ.',
  'models.recipe.offHardwareWorkers':
    '{hardware} есть у меньшего числа воркеров, чем нужно ({workers}); на этом кластере не проверено.'
};
