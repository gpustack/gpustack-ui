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
    'Входные (в скобках — попадания в кэш) / выходные токены; полоса показывает их доли. Для медиа-запросов отображаются нативные единицы (изображения/пиксели, видео/длительность, символы TTS или длительность STT).',
  'gateway.audit.col.images.tip': '{images} изображений / {pixels} пикселей',
  'gateway.audit.col.videos.tip': '{videos} видео / {seconds} с',
  'gateway.audit.col.videosWithSize.tip':
    '{videos} видео / {seconds} с · {width}×{height}',
  'gateway.audit.col.audioSpeech.tip': 'TTS: {characters} символов',
  'gateway.audit.col.audioTranscription.tip': 'STT: {seconds} с',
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
  'gateway.audit.link': 'Открыть аудит',

  // --- Gateway > Priority Classes: what a request priority is granted as ---
  'gateway.priorityClasses.add': 'Добавить класс',
  'gateway.priorityClasses.edit': 'Изменить класс',
  'gateway.priorityClasses.delete.tips':
    'Класс, который всё ещё назначен пользователю или API-ключу, удалить нельзя; сначала переназначьте его.',
  'gateway.priorityClasses.filter.name': 'Поиск по названию',
  'gateway.priorityClasses.builtin': 'Встроенный',
  'gateway.priorityClasses.table.name': 'Класс',
  'gateway.priorityClasses.table.value': 'Значение',
  'gateway.priorityClasses.form.rule.name':
    'Начните со строчной буквы; используйте только a-z, 0-9, - или _, до 32 символов.',
  'gateway.priorityClasses.form.name.placeholder':
    'в нижнем регистре, напр. urgent',
  'gateway.priorityClasses.form.value.description':
    'От -100 до 100; чем больше значение, тем срочнее, 0 — базовый уровень. Каждое значение принадлежит только одному классу.',
  'gateway.priorityClasses.default': 'По умолчанию',
  'gateway.priorityClasses.setDefault': 'Сделать классом по умолчанию',
  'gateway.priorityClasses.builtin.urgent':
    'Начало очереди: интерактивные запросы, которые должны идти раньше всех. Выдавайте только там, где это действительно нужно.',
  'gateway.priorityClasses.builtin.elevated':
    'Выше базового уровня: онлайн-сервисы, чувствительные к задержке.',
  'gateway.priorityClasses.builtin.baseline':
    'Базовый уровень: запросы без приоритета выполняются здесь; его получает новый пользователь.',
  'gateway.priorityClasses.builtin.deferred':
    'Ниже базового уровня: запросы, которые могут подождать своей очереди.'
};
