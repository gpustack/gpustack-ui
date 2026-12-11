export default {
  'gateway.comingSoon.title': 'Скоро будет доступно',
  'gateway.comingSoon.subtitle':
    '«{name}» находится в разработке. Страница появится здесь, когда будет готова.',

  // --- Gateway > Audit: the per-request audit list ---
  'gateway.audit.filter.caller': 'Пользователь / API-ключ',
  'gateway.audit.filter.route': 'Маршрут',
  'gateway.audit.filter.model': 'Модель',
  'gateway.audit.filter.provider': 'Провайдер',
  'gateway.audit.filter.cluster': 'Кластер',
  'gateway.audit.filter.method': 'Метод',
  'gateway.audit.filter.uri': 'URI; подстановочные знаки: * и ?',
  'gateway.audit.filter.tagValue': 'Значение; подстановочные знаки: * и ?',
  'gateway.audit.filter.tag': 'Фильтр по тегу',
  'gateway.audit.filter.tagTruncated':
    'Показаны не все теги за период. Можно ввести любое значение для фильтра.',
  'gateway.audit.requestId': 'ID запроса',
  'gateway.audit.col.tags': 'Теги',
  'gateway.audit.col.request': 'Запрос',
  'gateway.audit.col.uri': 'URI',
  'gateway.audit.col.status': 'Статус',
  'gateway.audit.apiKey': 'API-ключ: {name}',
  'gateway.audit.apiKeyDeleted': 'Удалён · API-ключ: {name}',
  'gateway.audit.col.caller': 'Кто вызвал',
  'gateway.audit.col.route': 'Маршрут',
  'gateway.audit.col.modelProvider': 'Модель / Провайдер',
  'gateway.audit.col.tokens': 'Использование',
  'gateway.audit.col.tokens.shares':
    'Вход (без кэша) {input} · Попадание в кэш {cached} · Выход {output}',
  'gateway.audit.col.tokens.tip':
    'Входные (в скобках — попадания в кэш) / выходные токены; полоса показывает их доли. Для генерации изображения показаны количество изображений и пиксели.',
  'gateway.audit.col.images.tip': '{images} изображений / {pixels} пикселей',
  'gateway.audit.col.duration': 'Длительность',
  'gateway.audit.col.duration.tip':
    'Длительность запроса / {ttft} (время до первого chunk ответа); во второй строке {tps} (скорость декодирования, токенов в секунду после первого). Только для потоковых запросов.',
  'gateway.audit.col.tps': 'tokens/s',
  'gateway.audit.col.ttft.tip':
    '{ttft}: время от поступления запроса до первого chunk ответа. Только для потоковых запросов.',
  'gateway.audit.col.ttft': 'TTFT',
  'gateway.audit.upstreamResponseId': 'ID ответа: {id}',
  'gateway.audit.provider': 'Провайдер: {name}',
  'gateway.audit.cluster': 'Кластер: {name}',
  'gateway.audit.status.allOf': 'Все: {status}',
  'gateway.audit.status.ok': 'Успешно',
  'gateway.audit.status.failed': 'Ошибка',
  'gateway.audit.archived': 'В архиве',
  'gateway.audit.link': 'Открыть аудит'
};
