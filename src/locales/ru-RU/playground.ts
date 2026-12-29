export default {
  'playground.video.extraParams': 'Пользовательские параметры (JSON)',
  'playground.video.extraParams.tips':
    'Укажите параметры модели в виде объекта JSON. Поле можно оставить пустым.',
  'playground.video.extraParams.invalid':
    'Введите корректный объект JSON или оставьте поле пустым.',
  'playground.video.extraParams.conflict':
    'Эти параметры задаются в форме: {keys}.',
  'playground.video.cancelGeneration': 'Отменить генерацию',
  'playground.video.clearRecord': 'Очистить локальную запись о видео',
  'playground.video.clearTitle': 'Очистить локальную запись о видео?',
  'playground.video.clearConfirm':
    'Сохранённые идентификатор видео и параметры будут удалены из браузера. Текущая задача и предпросмотр останутся на этой странице.',
  'playground.video.cacheUnavailable':
    'Браузеру не удалось получить доступ к сохранённой записи о видео.',
  'playground.video.task.t2va': 'Видео из текста',
  'playground.video.task.fl2va': 'Видео по первому/последнему кадру',
  'playground.video.task.ref2va': 'Видео по референсам',
  'playground.video.tasks.preview': 'Предпросмотр видео',
  'playground.video.tasks.playbackError':
    'Браузеру не удалось воспроизвести это видео.',
  'playground.video.loading': 'Загрузка видео…',
  'playground.video.tasks.status.queued': 'В очереди',
  'playground.video.tasks.status.in_progress': 'Генерация',
  'playground.video.tasks.status.completed': 'Завершено',
  'playground.video.tasks.status.failed': 'Ошибка',
  'playground.video.tasks.status.cancelled': 'Отменено',
  'playground.video.tasks.status.expired': 'Срок истёк',

  'playground.params.aspectRatio': 'Соотношение сторон',
  'playground.params.modelDefault': 'По умолчанию для модели',
  'playground.image.compare.invalidParameters':
    'Проверьте параметры: {fields}.',
  'playground.image.compare.applyFailed':
    'Не удалось применить параметры к моделям: {models}.',
  'playground.system.tips': 'Введите системные инструкции здесь',
  'playground.title': 'Песочница',
  'playground.system': 'Система',
  'playground.systemMessage': 'Системные инструкции',
  'playground.user': 'Пользователь',
  'playground.assistant': 'Ассистент',
  'playground.newMessage': 'Новое сообщение',
  'playground.viewcode': 'Посмотреть код',
  'playground.model': 'Модель',
  'playground.parameters': 'Параметры',
  'playground.viewcode.info':
    'Используйте этот код для интеграции текущих настроек в ваше приложение.',
  'playground.completion': 'Завершение',
  'playground.prompt': 'Промпт',
  'playground.timeToFirstToken': 'Время до первого Token',
  'playground.timePerOutputToken': 'Время на Token вывода',
  'playground.tokenusage': 'Использование Token',
  'models.openinplayground': 'Открыть в Песочнице',
  'playground.tokenoutput': 'Вывод',
  'playground.cachehitrate': 'Попаданий в кэш',
  'playground.cached': 'Из кэша',
  'playground.cachewrite': 'Запись в кэш',
  'playground.params.temperature.tips':
    'Управляет случайностью: уменьшение значения делает ответы менее случайными. По мере приближения температуры к нулю результаты становятся детерминированными и повторяющимися.',
  'playground.params.maxtokens.tips':
    'Максимальное количество генерируемых Token. Ограничено длиной контекста модели.',
  'playground.params.topp.tips':
    'Управляет разнообразием с помощью выборки по вероятностному ядру: 0.5 означает, что рассматривается половина вариантов с учётом их вероятностей.',
  'playground.params.seed.tips':
    'Если задано, система будет стараться выполнять выборку детерминированно, чтобы повторные запросы с тем же начальным значением генератора и параметрами возвращали одинаковый результат.',
  'playground.params.stop.tips':
    'Стоп-последовательность — это предопределённая или заданная пользователем строка текста, при появлении которой ИИ прекращает генерировать новые Token.',
  'playground.viewcode.tips':
    'Ваш API-ключ можно найти {here}. Передавайте ключ приложениям через переменные окружения или средство управления секретами.',
  'playground.viewcode.here': 'здесь',
  'playground.delete.img': 'Удалить изображение',
  'playground.img.upload': 'Загрузить изображение',
  'playground.img.upload.success': 'Успешная загрузка',
  'playground.img.upload.error': 'Ошибка загрузки',
  'playground.toolbar.clearmsg': 'Очистить историю',
  'playground.toolbar.autoplay': 'Автовоспроизведение',
  'playground.toolbar.prompts': 'Промпты',
  'playground.toolbar.compare2Model': 'Сравнение 2 моделей',
  'playground.toolbar.compare3Model': 'Сравнение 3 моделей',
  'playground.toolbar.compare4Model': 'Сравнение 4 моделей',
  'playground.toolbar.compare6Model': 'Сравнение 6 моделей',
  'playground.input.holder': 'Нажмите <kbd>/</kbd> для ввода',
  'playground.input.prompt.holder': 'Нажмите <kbd>/</kbd> для промпта',
  'playground.input.keyword.holder': 'Нажмите <kbd>/</kbd> для запроса',
  'playground.input.text.holder': 'Нажмите <kbd>/</kbd> для ввода текста',
  'playground.compare.apply': 'Применить',
  'playground.compare.applytoall': 'Применить ко всем моделям',
  'playground.model.noavailable': 'Нет доступных моделей',
  'playground.model.noavailable.tips':
    'Сначала разверните модель, которая не предназначена исключительно для создания эмбеддингов.',
  'playground.params.counts': 'Количество',
  'playground.params.quality': 'Качество',
  'playground.params.style': 'Стиль',
  'playground.params.size': 'Размер',
  'playground.params.voice': 'Голос',
  'playground.params.format': 'Формат',
  'playground.params.speed': 'Скорость',
  'playground.params.language': 'Язык',
  'playground.params.width': 'Ширина',
  'playground.params.height': 'Высота',
  'playground.params.custom': 'Дополнительно',
  'playground.params.empty.tips': 'Здесь появятся сгенерированные изображения',
  'playground.video.empty.tips': 'Здесь появятся сгенерированные видео.',
  'playground.video.generating': 'Генерация…',
  'playground.video.taskUnsupported':
    'В этом развёртывании нет задач, поддерживаемых текущим Playground. Проверьте раздел модели или используйте API для генерации с референсами.',
  'playground.video.firstFrame': 'Первый кадр',
  'playground.video.lastFrame': 'Последний кадр',
  'playground.video.media.uploadImage': 'Загрузить изображение',
  'playground.video.keyframes.required':
    'Укажите первый, последний или оба кадра.',
  'playground.video.references': 'Референсы',
  'playground.video.references.required':
    'Укажите URL референса или загрузите файл.',
  'playground.video.references.visualRequired':
    'Добавьте хотя бы одно изображение или видео.',
  'playground.video.media.image': 'Изображение',
  'playground.video.media.video': 'Видео',
  'playground.video.media.audio': 'Аудио',
  'playground.video.media.url': 'Введите HTTP(S) URL',
  'playground.video.media.invalid': 'Введите корректный HTTP или HTTPS URL.',
  'playground.video.media.formats': '{formats}; до {size} MiB на файл.',
  'playground.params.refImage': 'Исходное изображение',
  'playground.params.refImage.tips':
    'Укажите URL изображения или загрузите PNG или JPEG.',
  'playground.params.refImage.invalid':
    'Введите действительный URL изображения с HTTP или HTTPS.',
  'playground.params.standard': 'Стандарт',
  'playground.params.hd': 'HD',
  'playground.params.style.vivid': 'Яркий',
  'playground.params.style.natural': 'Естественный',
  'playground.embedding.documents': 'Документы',
  'playground.embedding.addtext': 'Добавить документ',
  'playground.embedding.inputyourtext':
    'Введите текст или добавьте изображения',
  'playground.embedding.output': 'Вывод',
  'playground.embedding.chart': 'График',
  'playground.rerank.query': 'Запрос',
  'playground.rerank.rank': 'Ранк',
  'playground.rerank.score': 'Оценка',
  'playground.rerank.query.holder': 'Введите запрос',
  'playground.rerank.topN.placeholder': 'Оставьте пустым для всех',
  'playground.rerank.topN.tips':
    'Максимальное количество наиболее релевантных документов в ответе. Оставьте пустым, чтобы вернуть все документы.',
  'playground.image.prompt': 'Текстовый промпт',
  'playground.audio.textinput': 'Текст',
  'playground.audio.texttospeech': 'Текст в речь',
  'playground.audio.speechtotext': 'Речь в текст',
  'playground.audio.texttospeech.tips': 'Здесь появится сгенерированная речь',
  'playground.audio.speechtotext.tips': 'Загрузите аудио или начните запись',
  'playground.audio.enablemic':
    'Разрешите доступ к микрофону в настройках браузера.',
  'playground.audio.enablemic.doc': 'Инструкция',
  'playground.audio.startrecord': 'Начать запись',
  'playground.audio.stoprecord': 'Остановить запись',
  'playground.audio.generating.tips': 'Здесь появится распознанный текст',
  'playground.audio.uploadfile.tips': 'Поддерживаемые форматы: {formats}',
  'playground.input.multiplePaste': 'Пакетный ввод',
  'playground.input.multiplePaste.tips':
    'Многострочный текст будет автоматически разделён на отдельные записи.',
  'playground.audio.button.generate': 'Сгенерировать текст',
  'playground.multiple.on': 'Включить',
  'playground.multiple.off': 'Выключить',
  'playground.image.params.sampler': 'Метод сэмплирования',
  'playground.image.params.schedule': 'Метод планирования',
  'playground.image.params.samplerSteps': 'Шаги сэмплирования',
  'playground.image.params.seed': 'Сид',
  'playground.image.params.randomseed': 'Случайный сид',
  'playground.image.params.negativePrompt': 'Негативный промпт',
  'playground.image.params.cfgScale': 'Коэффициент масштаба',
  'playground.image.params.custom': 'Расширенные',
  'playground.image.params.custom.tips': 'Стиль API',
  'playground.image.params.openai': 'Совместимость с OpenAI',
  'playground.embedding.handler.tips': 'Изменить высоту',
  'playground.embedding.pcatips1':
    'PCA используется для визуализации эмбеддингов путём снижения размерности.',
  'playground.embedding.pcatips2':
    'Близкие точки означают схожесть документов.',
  'playground.audio.button.play': 'Воспроизвести',
  'playground.audio.button.download': 'Скачать',
  'playground.audio.button.stop': 'Остановить',
  'playground.image.prompt.random': 'Случайный промпт',
  'playground.audio.button.fast': 'Ускорить',
  'playground.audio.button.slow': 'Замедлить',
  'playground.audio.generating': 'Генерация',
  'playgorund.audio.voice.error':
    'Голоса недоступны. Модель инициализируется. Обновите через некоторое время.',
  'playground.params.size.description':
    'Максимальный размер изображения зависит от параметров модели. <a href="https://github.com/gpustack/llama-box" target="_blank">Подробнее</a>',
  'playground.documents.verify.embedding': 'Добавьте минимум два документа.',
  'playground.documents.verify.rerank': 'Документы не могут быть пустыми.',
  'playground.image.guidance.tip':
    'Уровень контроля: влияет на качество и разнообразие изображений.',
  'playground.image.cfg_scale.tip': 'Уровень соответствия промпту.',
  'playground.image.strength.tip':
    'Чем выше значение — тем сильнее изменения исходного изображения.',
  'playground.image.edit.tips': 'Перетащите изображение для загрузки',
  'playground.image.saveMask': 'Сохранить маску',
  'playground.image.negativeMask': 'Негативная маска',
  'playground.image.brushSize': 'Размер кисти',
  'playground.image.download': 'Скачать изображение',
  'playground.image.generate': 'Сгенерировать',
  'playground.image.edit': 'Редактировать',
  'playground.image.fitview': 'Подогнать размер',
  'playground.chat.aithought': 'Рассуждение (CoT)',
  'playground.chat.thinking': 'Рассуждение...',
  'playground.image.mask.uploaded': 'Маска загружена',
  'playground.image.mask.upload':
    'Маска загрузки: Дополнительное редактирование запрещено после загрузки.',
  'playground.params.frequency_penalty.tips':
    'Число от -2.0 до 2.0. Положительные значения снижают вероятность повторения Token, уже часто встречающихся в тексте, уменьшая склонность модели дословно повторять одни и те же фразы.',
  'playground.params.presence_penalty.tips':
    'Число от -2.0 до 2.0. Положительные значения снижают вероятность повторения любых Token, присутствующих в тексте, повышая склонность модели к обсуждению новых тем.',
  'playground.image.origin': 'Оригинал',
  'playground.image.mask': 'Маска',
  'playground.image.negativeMask.tips':
    '1. После выделения области создание маски станет недоступным; поэтому сначала нарисуйте маску, а затем активируйте опцию. \n 2. После загрузки изображения маски создание новых масок невозможно.',
  'playground.model.noavailable.tips2':
    'Если нужная модель не отображается, убедитесь, что она запущена и ей присвоена правильная категория. Если категория указана неверно, её можно изменить вручную в настройках модели.',
  'playground.rerank.query.validate': 'Необходимо указать запрос.',
  'playground.image.generate.error':
    'Произошла ошибка. Не удалось сгенерировать изображение.',
  'playground.uploadfile.sizeError':
    'Размер файла превышает ограничение. Максимальный размер: {size}.',
  'playground.uploadImage.url.invalid':
    'Введите прямой URL изображения (например, https://.../image.png). Нажмите ESC для отмены.',
  'playground.uploadImage.url.holder': 'Введите URL изображения',
  'playground.uploadImage.url.button': 'Добавить изображение по URL',
  'playground.params.duration': 'Длительность (секунды)',
  'playground.params.resolution': 'Разрешение',
  'playground.params.taskType': 'Тип задачи',
  'playground.params.instructions': 'Инструкции',
  'playground.params.instructions.tips':
    'Инструкции по стилю и эмоциональной окраске голоса',
  'playground.params.maxTokens': 'Максимум новых Token',
  'playground.params.refAudio': 'Эталонное аудио',
  'playground.params.refAudio.tips':
    'Введите URL эталонного аудио или загрузите аудиофайл.',
  'playground.params.refAudio.text': 'Текст эталонного аудио (ICL)',
  'playground.params.refAudio.vectorMode':
    'Использовать только эмбеддинг голоса (без ICL)',
  'playground.params.streamMode': 'Включить потоковую передачу',
  'playground.speech.rules.refAudio':
    'Необходимо задать расшифровку эталонного аудио или эмбеддинг голоса.',
  'playground.decision.state': 'Состояние',
  'playground.decision.state.tooltip':
    'Обычный текст или объект/массив JSON (например, сообщения чата), описывающий ситуацию для принятия решения.',
  'playground.decision.state.invalidJson': 'Неверный JSON: {message}',
  'playground.decision.state.required': 'Укажите состояние.',
  'playground.decision.run.noModel': 'Выберите модель для запуска.',
  'playground.decision.run': 'Запустить решение',
  'playground.decision.run.scope':
    'Используются текущее состояние и все вопросы.',
  'playground.decision.answers.expand': 'Развернуть ответы',
  'playground.decision.answers.collapse': 'Свернуть ответы',
  'playground.decision.answers.resize': 'Изменить высоту панели ответов',
  'playground.decision.answers.resize.tooltip':
    'Перетащите или используйте клавиши со стрелками для изменения высоты.',
  'playground.decision.questions': 'Вопросы',
  'playground.decision.questions.type.choice': 'Выбор',
  'playground.decision.questions.type.score': 'Оценка',
  'playground.decision.questions.type.noul': 'Да/нет',
  'playground.decision.questions.format': 'Форматировать',
  'playground.decision.questions.invalidJson': 'Неверный JSON: {message}',
  'playground.decision.questions.notObject':
    'Вопросы должны быть JSON-объектом.',
  'playground.decision.answers': 'Ответы',
  'playground.decision.answers.placeholder':
    'Запустите решение, чтобы увидеть результаты.',
  'playground.decision.answers.empty': 'Ответ не содержит решений.',
  'playground.decision.answer.choice': 'Выбор',
  'playground.decision.answer.score': 'Оценка',
  'playground.decision.answer.confidence': 'Уверенность',
  'playground.decision.images.upload': 'Изображение',
  'playground.decision.images.copyPlaceholder': 'Копировать плейсхолдер',
  'playground.decision.images.notReferenced': 'Не используется',
  'playground.decision.assets': 'Ассеты',
  'playground.decision.assets.tooltip':
    'Изображения, отправляемые в виде карты assets. Ссылайтесь на них по плейсхолдеру (например, img-1) в любой строке state или questions (инструкции, критерии).',
  'playground.decision.assets.empty':
    'Нет ассетов. Загрузите изображение, чтобы ссылаться на него как img-N.',
  'playground.decision.assets.deletedStillReferenced':
    'Удалено из Assets, но в Questions всё ещё есть ссылки на {placeholders}. При необходимости скорректируйте вопросы.',
  'playground.decision.error.incompatibleImageParam':
    'Этот движок инференса не принимает параметр изображения "{field}". Удалите загруженные изображения и повторите попытку или проверьте поддерживаемый формат ввода изображений.',
  'playground.decision.error.incompatibleImageInput':
    'Этот движок инференса не поддерживает формат ввода изображений из этого запроса. Удалите загруженные изображения и повторите попытку или проверьте поддерживаемый формат ввода изображений.',
  'playground.tool': 'Инструмент',
  'playground.tools.title': 'Инструменты',
  'playground.tools.tips':
    'Переключайте Function Calling и добавляйте JSON Schema функций OpenAI. Встроенные примеры (calculator, get_weather, get_current_time) выполняются автоматически; остальные ждут ввод мок-результата.',
  'playground.tools.examples': 'Примеры',
  'playground.tools.definition': 'Определение',
  'playground.tools.tag.builtin': 'Встроенный',
  'playground.tools.tag.custom': 'Свой',
  'playground.tools.modal.addTitle': 'Добавить функцию',
  'playground.tools.modal.editTitle': 'Редактировать функцию',
  'playground.tools.modal.customHint':
    "Укажите JSON Schema функции ('{' name, description, parameters '}') или выберите пример.",
  'playground.tools.error.empty':
    'JSON определения инструмента не может быть пустым.',
  'playground.tools.error.invalidJson': 'Некорректный JSON: {message}',
  'playground.tools.error.mustBeObject':
    'Определение инструмента должно быть объектом JSON.',
  'playground.tools.error.invalidType':
    'Поле "type" инструмента должно быть равно "function".',
  'playground.tools.error.missingFunction':
    'Определение инструмента должно содержать объект "function".',
  'playground.tools.error.invalidName':
    'Имя функции "name" обязательно и может содержать только буквы, цифры, "_" и "-" (до 64 символов).',
  'playground.tools.error.duplicateName':
    'Инструмент с именем "{name}" уже существует.',
  'playground.tools.error.invalidParameters':
    'Поле "parameters" должно быть объектом JSON Schema.',
  'playground.tools.error.invalidDescription':
    'Поле "description" должно быть строкой.',
  'playground.tools.error.invalidStrict':
    'Поле "strict" должно быть логическим значением.',
  'playground.tools.error.schemaMustBeObject': '{field} должно быть объектом.',
  'playground.tools.error.schemaMustBeObjectType':
    '{field} должно быть равно "object".',
  'playground.tools.error.schemaInvalidType':
    '{field} должно быть допустимым типом JSON Schema (string, number, integer, boolean, object, array, null) или массивом таких типов.',
  'playground.tools.error.schemaMustBeString': '{field} должно быть строкой.',
  'playground.tools.error.schemaMustBeBoolean':
    '{field} должно быть логическим значением.',
  'playground.tools.error.schemaMustBeNumber': '{field} должно быть числом.',
  'playground.tools.error.schemaMustBePositiveNumber':
    '{field} должно быть положительным числом.',
  'playground.tools.error.schemaMustBeNonNegativeInteger':
    '{field} должно быть неотрицательным целым числом.',
  'playground.tools.error.schemaMustBeStringArray':
    '{field} должно быть массивом строк.',
  'playground.tools.error.schemaMustBeNonEmptyArray':
    '{field} должно быть непустым массивом.',
  'playground.tools.error.schemaMustBeSchemaArray':
    '{field} должно быть непустым массивом объектов схемы.',
  'playground.tools.error.schemaInvalidItems':
    '{field} должно быть объектом схемы или массивом объектов схемы.',
  'playground.tools.error.schemaInvalidAdditionalProperties':
    '{field} должно быть логическим значением или объектом схемы.',
  'playground.tools.error.schemaTooDeep':
    '{field} превышает максимальную глубину вложенности.',
  'playground.tools.error.emptyMockOutput':
    'Мок-результат инструмента не может быть пустым.',
  'playground.tools.status.calling': 'Вызов...',
  'playground.tools.status.completed': 'Готово',
  'playground.tools.status.error': 'Ошибка',
  'playground.tools.status.awaiting': 'Ожидание ответа',
  'playground.tools.arguments': 'Аргументы',
  'playground.tools.result': 'Результат',
  'playground.tools.mockOutput': 'Мок-результат инструмента',
  'playground.tools.mockOutput.hint':
    'Введите JSON или текстовый результат для продолжения',
  'playground.tools.submitOutput': 'Отправить результат'
};
