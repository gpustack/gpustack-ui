export default {
  'routes.lb.preview.and': 'и',
  'routes.lb.preview.count': 'Правил · {count}',
  'routes.lb.preview.allTargets': 'Все запросы используют все основные цели',
  'routes.lb.preview.subset': 'Основных целей для всех запросов · {count}',
  'routes.lb.preview.others': 'Остальные запросы',
  'routes.lb.preview.all': 'Все запросы',
  'routes.lb.preview.intro':
    'Выбирайте основные цели по наличию изображения, длине ввода или заголовкам.',
  'routes.lb.preview.weightHint':
    'Срабатывает первое совпадение. Доли рассчитаны для каждого правила отдельно.',
  'routes.lb.preview.policyHint':
    'После первого совпадения применяется {policy}.',
  'routes.lb.preview.undo': 'Отменить',
  'routes.lb.preview.add': 'Добавить правило',
  'routes.lb.preview.up': 'Выше',
  'routes.lb.preview.down': 'Ниже',
  'routes.lb.preview.unused': 'Не получают запросов · {names}',
  'routes.lb.preview.duplicate':
    'Правило {n} повторяет предыдущие условия и не сработает.',
  'routes.lb.preview.title': 'Проверить маршрут',
  'routes.lb.preview.scope':
    'Расчёт по черновику без отправки запроса. Нагрузка, сессии и ответы сервиса решений не учитываются.',
  'routes.lb.preview.text': 'Текст',
  'routes.lb.preview.image': 'С изображением',
  'routes.lb.preview.long': 'Длинный текст',
  'routes.lb.preview.both': 'Текст и изображение',
  'routes.lb.preview.custom': 'Свой запрос',
  'routes.lb.preview.unknown': 'Нет данных',
  'routes.lb.preview.unavailable': 'Все подходящие основные цели недоступны',
  'routes.lb.preview.noBackup': 'Резервная цель не задана',
  'routes.lb.preview.toBackup':
    'Нет доступных основных целей · Резерв {target}',
  'routes.lb.preview.noRetry':
    'После совпадения следующие правила не проверяются.',
  'routes.lb.preview.hit': 'Сработало правило {n}',
  'routes.lb.preview.errors': 'При ответе {codes} от основной цели · {target}',
  'routes.lb.preview.confirm': 'Изменить режим маршрутизации?',
  'routes.lb.preview.toPolicy':
    'Веса целей обнулятся, начнут действовать выбранные политики. Правила сохранятся.',
  'routes.lb.preview.toWeight':
    'Настройки плагинов политик будут удалены. Применятся веса целей. Правила сохранятся.',
  'routes.lb.preview.loadError':
    'Не удалось загрузить маршрут. Откройте редактор повторно.',
  'routes.observe.primary': 'Основная цель',
  'routes.observe.backup': 'Резерв',
  'routes.observe.local': 'Локально готово {ready}/{total}',
  'routes.observe.external': 'Внешних включено {enabled}/{total}',
  'routes.observe.none': 'Не настроено',
  'routes.observe.ready': 'Готово',
  'routes.observe.enabled': 'Включено',
  'routes.observe.unready': 'Не готово',
  'routes.observe.external_unverified':
    'Внешняя цель включена. Связь проверяется реальными запросами.',
  'routes.observe.externalWarning':
    'При переключении запросы могут отправляться внешнему провайдеру.',
  'routes.observe.invalid': 'Проверьте настройки',
  'routes.observe.empty': 'Нет целей',
  'routes.observe.no_primary': 'Нет основной цели',
  'routes.observe.no_ready_target': 'Нет готовых целей',
  'routes.observe.primary_unready': 'Основная цель не готова',
  'routes.observe.primary_partial': 'Часть целей не готова',
  'routes.observe.backup_unready': 'Резерв не готов',
  'routes.observe.status': 'Состояние целей',
  'routes.observe.externalEnabled': 'Есть внешние цели',
  'routes.observe.notice': 'Маршруты с проблемными целями · {count}',
  'routes.observe.noBackup': 'Нет резерва',
  'routes.observe.noReports': 'Нет данных о запросах',
  'routes.observe.backupObserved': 'Использован резерв',
  'routes.observe.noBackupObserved': 'Вызовы резерва не зафиксированы',
  'routes.observe.latest': 'Последний вызов {time}',
  'routes.observe.limited': 'Превышен лимит запроса',
  'routes.observe.insufficient': 'Недостаточно данных',
  'routes.observe.hint.limited':
    'Статистика временно недоступна. Повторите попытку позже.',
  'routes.observe.hint.insufficient':
    'Не удалось определить роли вызванных целей. Проверьте соответствие целей и недавние изменения конфигурации.',
  'routes.observe.hint.attempts':
    'Отчёты по одному запросу могут объединяться. Некоторые повторные вызовы или обращения к резерву могут не попасть в статистику.',
  'routes.observe.hint.partial':
    'Некоторые цели или запросы исключены из статистики. Показаны только подтверждённые данные.',
  'routes.observe.requests': 'Запросы в отчётах',
  'routes.observe.backup_requests': 'Через резерв',
  'routes.observe.backup_success': 'Успех на резерве',
  'routes.observe.primary_success': 'Успех на основной цели',
  'routes.observe.no_success': 'Нет отчёта об успехе',
  'routes.observe.latestPrimary': 'Последний основной вызов {time}',
  'routes.observe.latestBackup': 'Последний резервный вызов {time}',
  'routes.observe.trend': 'Запросы в минуту',
  'routes.observe.targetCounts': 'Запросы {requests} · Успех {success}',
  'routes.observe.excluded': 'Исключено нераспознанных записей · {count}',
  'routes.observe.scope':
    'Данные сгруппированы по ID запроса. Один запрос может обращаться к нескольким целям. Отчёты могут задерживаться или отсутствовать и не подтверждают результат у клиента.',
  'routes.observe.audit': 'Аудит запросов',
  'routes.observe.auditScope':
    'Фильтр по датам и маршруту. Видны только доступные вам записи потребления.',
  'routes.observe.trace': 'Трассировки развёртывания',
  'routes.observe.window': 'Период',
  'routes.observe.minutes': '{count} мин',
  'routes.observe.viewMinutes': 'За последние {count} мин',
  'routes.observe.statistics': 'Статистика запросов',
  'routes.observe.outcomes': 'Результаты запросов',
  'routes.observe.hint.volume':
    'За выбранный период слишком много записей для полной статистики.',
  'routes.observe.hint.timeout':
    'Время ожидания истекло. Обновите данные, чтобы повторить запрос.',
  'routes.observe.traffic': 'Последние 15 минут',
  'routes.observe.details': 'Активность маршрута',
  'routes.observe.unavailable': 'Данные маршрута недоступны',
  'routes.observe.partial': 'Неполные данные',
  'routes.observe.asOf': 'На {time}',
  'routes.observe.filter': 'Все маршруты',
  'routes.observe.filter.control': 'Проблемы целей',
  'routes.observe.allRoutes': 'К маршрутам',
  'routes.observe.linkedRoutes': 'Связанные маршруты',
  'routes.observe.clear': 'Снять фильтры связей',
  'routes.observe.model': 'Развёртывание',
  'routes.observe.provider': 'Провайдер',
  'routes.observe.failover': 'Резервирование',
  'routes.observe.fallbackHint':
    'По умолчанию при ответе {codes} от основной цели запрос переходит на доступную резервную цель. Если настроен повторный выбор внутри группы, сначала проверяются другие цели этой группы.',
  'routes.observe.refresh': 'Обновить',
  'routes.observe.byTarget': 'По целям',
  'routes.observe.primary_ready': 'Основная цель готова',
  'routes.observe.replicas': 'Реплики {count}',
  'routes.observe.replicasHint':
    'Готовые / требуемые реплики. Общие реплики развёртывания и его LoRA учитываются один раз для каждой роли.',
  'routes.perf.title': 'Производительность развертывания',
  'routes.perf.window': 'Последние 15 минут',
  'routes.perf.throughput': 'Средняя скорость вывода',
  'routes.perf.running': 'Выполняется сейчас',
  'routes.perf.waiting': 'В очереди сейчас',
  'routes.perf.empty': 'Нет данных о производительности развертывания.',
  'routes.title': 'Маршруты',
  'routes.button.add': 'Добавить маршрут',
  'routes.table.routeTargets': 'Цели маршрута',
  'routes.table.traffic': 'Доля трафика',
  'routes.table.setAsFallback': 'Назначить резервной целью',
  'routes.form.target.title': 'Цели маршрута',
  'routes.form.target.add': 'Добавить цель маршрута',
  'routes.form.target.fallback': 'Резерв',
  'routes.form.target.addPrimary': 'Добавить основную цель',
  'routes.form.target.addBackup': 'Добавить резервную цель',
  'routes.form.target.unlimited': 'Без ограничений',
  'routes.form.target.lastPrimary': 'Оставьте хотя бы одну основную цель.',
  'routes.form.target.swap': 'Поменять местами с резервной целью',
  'routes.form.target.changeRoles': 'Изменить роли целей',
  'routes.form.target.confirmSwitch': 'Применить изменения',
  'routes.form.target.removeTitle': 'Убрать цель из маршрута',
  'routes.form.target.swapWeighted':
    '{backup} унаследует правила и вес цели {name}. Цель {name} станет резервной.',
  'routes.form.target.swapPolicy':
    '{backup} унаследует правила цели {name}. Цель {name} станет резервной.',
  'routes.form.target.switchHint':
    '{name} перестанет получать обычный трафик и станет резервной целью для всего маршрута.',
  'routes.form.target.removePrimary':
    'Цель {name} будет убрана из маршрута. Развёртывание или провайдер не изменятся.',
  'routes.form.target.removeBackup':
    'После удаления {name} у маршрута не останется резервной цели.',
  'routes.form.target.allRequests': 'Все запросы',
  'routes.form.target.otherRequests': 'Остальные запросы',
  'routes.form.target.affected': 'Затронутые запросы',
  'routes.form.target.needsPrimary':
    'Сначала назначьте другую основную цель для этих запросов.',
  'routes.form.target.noBackup': 'Резервная цель не настроена.',
  'routes.form.target.backupHint':
    'Если основные цели недоступны или основная цель вернула {codes}, шлюз по умолчанию пробует резервную.',
  'routes.form.target.backupRetry':
    'Без доступных основных целей шлюз сразу пробует резервную. При {codes} он сначала пробует другие подходящие основные экземпляры.',
  'routes.form.target.reselectionHint':
    'Лимиты для основной и резервной целей независимы. При 0 повторного выбора нет. Доступны только ещё не опробованные экземпляры.',
  'routes.form.target.weight': 'Вес',
  'routes.form.target.remove': 'Удалить',
  'routes.form.target.searchModel': 'Найдите или выберите модель',
  'routes.form.target.model': 'Модель',
  'routes.form.metadata.title': 'Метаданные',
  'routes.form.metadata.add': 'Добавить метаданные',
  'routes.table.label.fallback': 'Резервная цель',
  'routes.form.metadata.size': 'Размер',
  'routes.form.metadata.activeSize': 'Активный размер',
  'routes.form.metadata.tags': 'Теги',
  'routes.form.metadata.maxTokens': 'Максимальное количество Token',
  'routes.form.metadata.dimension': 'Размерность',
  'routes.form.metadata.license': 'Лицензии',
  'routes.form.metadata.releaseDate': 'Дата выпуска',
  'routes.form.metadata.languages': 'Языки',
  'routes.form.metadata.icons': 'Значок',
  'routes.form.metadata.uploadIcon': 'Загрузить значок',
  'routes.form.fallback.warning':
    'Смена резервной цели вступит в силу через минуту.',
  'routes.form.weight.tips':
    'Укажите положительное целое число. Веса сравниваются среди подходящих основных целей одного запроса.',
  'routes.lb.routeBy': 'Способ маршрутизации',
  'routes.lb.showWeight': 'Показать влияние политик',
  'routes.lb.influence': 'Влияние',
  'routes.lb.sessionAffinity.summary':
    'Для запросов одного сеанса предпочтительна одна и та же цель.',
  'routes.lb.leastLoad.summary':
    'Приоритет у экземпляров с меньшим числом запросов в обработке.',
  'routes.lb.systemone.summary':
    'Сервис принятия решений учитывает задачу и возможности моделей.',
  'routes.lb.sessionKeys.first': 'Сначала проверяется поле «{source}»',
  'routes.lb.sessionKeys.count': 'Ключи ({count})',
  'routes.lb.sessionKeys.source': 'Источник ключа {index}',
  'routes.lb.sessionKeys.key': 'Ключ сеанса {index}',
  'routes.lb.sessionKeys.up': 'Переместить ключ сеанса {index} вверх',
  'routes.lb.sessionKeys.down': 'Переместить ключ сеанса {index} вниз',
  'routes.lb.systemone.criteria.count': 'Критерии выбора модели ({count})',
  'routes.lb.enablePolicy': 'Включить политику',
  'routes.lb.enablePolicy.tips':
    'Выкл.: трафик распределяется по весам, заданным на целевых объектах. Вкл.: цели выбирают модули политики ниже, а если ни один не включён — по кругу.',
  'routes.lb.showWeight.tips':
    'Влияние меняет оценку, но не задаёт долю трафика.',
  'routes.lb.routeBy.weight': 'Вес цели',
  'routes.lb.routeBy.rr': 'Round Robin',
  'routes.lb.routeBy.rr.tips':
    'Без активных политик подходящие экземпляры выбираются по очереди.',
  'routes.table.lbMode': 'Способ маршрутизации',
  'routes.lb.mode.weighted': 'Вес цели',
  'routes.lb.mode.policy': 'Политика',
  'routes.lb.form.mode.weighted': 'Вес цели',
  'routes.lb.form.mode.policy': 'Политика',
  'routes.lb.form.mode.weighted.tips':
    'Запросы распределяются по весу между подходящими основными целями.',
  'routes.lb.form.mode.policy.tips':
    'Можно сочетать политики для оценки подходящих экземпляров.',
  'routes.lb.mode.invalid': 'Недопустимо',
  'routes.lb.mode.invalid.tooltip':
    'Обнаружены смешанные веса: этот маршрут недоступен — шлюз отказывается его обслуживать. Установите всем целям вес >0 или всем 0.',
  'routes.lb.sessionAffinity': 'Привязка сессий',
  'routes.lb.sessionAffinity.tips':
    'Первый доступный ключ в заголовках или теле запроса задаёт предпочтительный экземпляр для сессии. Выбор может измениться из-за нагрузки, доступности или других политик.',
  'routes.lb.sessionKeys': 'Ключи сессии (по порядку, первое совпадение)',
  'routes.lb.sessionKeys.source.header': 'Заголовок',
  'routes.lb.sessionKeys.source.bodyKey': 'Ключ тела',
  'routes.lb.sessionKeys.keyPlaceholder': 'Имя ключа, напр. session-id',
  'routes.lb.sessionKeys.add': 'Добавить ключ сессии',
  'routes.lb.sessionKeys.required':
    'При включении привязки сессий требуется хотя бы один ключ',
  'routes.lb.sessionKeys.keyRequired': 'Введите имя ключа',
  'routes.lb.leastLoad': 'Минимум запросов в обработке',
  'routes.lb.leastLoad.tips':
    'Приоритет у экземпляров с меньшим числом активных запросов. При общих счётчиках учитывается нагрузка всех шлюзов, иначе только текущего.',
  'routes.lb.weight.mixed':
    'Во взвешенном режиме каждая цель должна иметь вес больше 0. Для маршрутизации по политике переключите режим LB.',
  'routes.form.target.maxRunningRequests': 'Макс. одновременных запросов',
  'routes.form.target.maxRunningRequests.tips':
    'Предел одновременных запросов на экземпляр этой цели. Пустое поле снимает ограничение. Без общих счётчиков каждый шлюз ведёт подсчёт отдельно.',
  'routes.form.target.setFallback': 'Сделать резервной',
  'routes.form.target.advanced': 'Дополнительно',
  'routes.lb.systemone': 'Маршрутизация через сервис решений',
  'routes.lb.systemone.tips':
    'Оценивает цели по сложности задачи: каждый запрос (усечённый) вместе с вопросом выбора модели отправляется в Jev-совместимый сервис принятия решений, чей ответ становится взвешенным голосом. При сбое, тайм-ауте решения или не-2xx ответе происходит тихий откат к остальным плагинам.',
  'routes.lb.systemone.provider': 'Сервис принятия решений',
  'routes.lb.systemone.provider.tips':
    'Выберите сервис решений: внешний провайдер TypeSafe или локально развёрнутую decision-модель (работающие развертывания категории decision).',
  'routes.lb.systemone.provider.group.local': 'Локальные развертывания',
  'routes.lb.systemone.provider.required': 'Выберите сервис принятия решений',
  'routes.lb.systemone.provider.unset': 'Не настроено',
  'routes.lb.systemone.instructions': 'Инструкции',
  'routes.lb.systemone.instructions.tips':
    'Дополнительные указания к вопросу выбора модели, отправляемому в сервис.',
  'routes.lb.systemone.instructions.required': 'Введите инструкции',
  'routes.lb.systemone.criteria': 'Критерии моделей',
  'routes.lb.systemone.criteria.add': 'Добавить критерий',
  'routes.lb.systemone.criteria.tips':
    'Имя модели → описание возможностей: на этом основании сервис выбирает модель для каждого запроса.',
  'routes.lb.systemone.criteria.generate': 'Сгенерировать из целей',
  'routes.lb.systemone.criteria.modelPlaceholder': 'Имя модели',
  'routes.lb.systemone.criteria.descPlaceholder':
    'Сильные стороны, напр. логика',
  'routes.lb.systemone.criteria.required':
    'При включении умной маршрутизации задайте хотя бы один критерий модели',
  'routes.lb.systemone.criteria.empty': 'Критерии ещё не заданы',
  'routes.lb.systemone.criteria.nameRequired':
    'Введите имя модели для каждого критерия',
  'routes.lb.systemone.criteria.valueRequired':
    'Заполните описание для каждого критерия модели',
  'routes.lb.systemone.criteria.duplicate':
    'Имена моделей в критериях не должны повторяться',
  'routes.lb.groups.title': 'Маршрутизация запросов',
  'routes.lb.groups.tips':
    'Используется первое правило, удовлетворяющее всем условиям. Остальные запросы направляются на основные цели из последней строки.',
  'routes.lb.groups.add': 'Добавить группу',
  'routes.lb.groups.remove': 'Удалить группу',
  'routes.lb.groups.moveToEnd': 'В конец',
  'routes.lb.groups.unnamed': '(без имени)',
  'routes.lb.groups.default.tips':
    'Группа default не имеет условий: она принимает все запросы, не совпавшие ни с одной другой группой. Её нельзя изменить, только удалить; цели, входящие в неё, выбираются в столбце «Группы» каждой цели.',
  'routes.lb.groups.catchAllNotLast':
    'Только последнее правило может соответствовать всем запросам. Добавьте условия к предыдущим правилам.',
  'routes.lb.groups.noMembersRequired': 'Выберите основную цель для «{name}».',
  'routes.lb.groups.byModel': 'Сгруппировать по имени модели',
  'routes.lb.groups.length': 'Длина',
  'routes.lb.groups.context': 'Длина контекста',
  'routes.lb.groups.context.tips':
    'Размер запроса должен попадать в эти границы — по длине тела в байтах или по оценённому числу prompt-токенов (это не пересчёт из байтов, а подсчёт токенизатором, который выполняет шлюз). Запросы, которые шлюз не измерял, не совпадают. Пустая граница не проверяется.',
  'routes.lb.groups.nameRequired':
    'Отсутствует идентификатор правила. Проверьте настройки маршрута.',
  'routes.lb.groups.nameInvalid':
    'Недопустимый идентификатор правила. Проверьте настройки маршрута.',
  'routes.lb.groups.duplicate':
    'Идентификаторы правил повторяются. Проверьте настройки маршрута.',
  'routes.lb.groups.header': 'Заголовки',
  'routes.lb.groups.header.tips':
    'Условия по заголовкам запроса; должны выполняться все. Группа без условий совпадает с любым запросом.',
  'routes.lb.groups.header.add': 'Добавить условие по заголовку',
  'routes.lb.groups.header.remove': 'Удалить условие заголовка',
  'routes.lb.groups.header.namePlaceholder': 'Имя заголовка, напр. x-tenant',
  'routes.lb.groups.header.valuePlaceholder': 'Значение',
  'routes.lb.groups.header.nameRequired':
    'Введите имя заголовка для каждого условия',
  'routes.lb.groups.header.valueRequired':
    'Введите значение для каждого условия по заголовку',
  'routes.lb.groups.match.exact': 'Точно',
  'routes.lb.groups.match.prefix': 'Префикс',
  'routes.lb.groups.context.add': 'Добавить условие контекста',
  'routes.lb.groups.context.remove': 'Удалить условие контекста',
  'routes.lb.groups.context.required':
    'Укажите хотя бы одну границу (мин или макс) для условия контекста или удалите условие',
  'routes.lb.groups.context.type.bytes': 'Байты',
  'routes.lb.groups.context.type.tokens': 'Токены (оценка)',
  'routes.lb.groups.contextMin': 'Мин',
  'routes.lb.groups.contextMax': 'Макс',
  'routes.lb.groups.context.range':
    'Минимальная длина контекста не должна превышать максимальную',
  'routes.lb.groups.tokens.range':
    'Минимальное число токенов не должно превышать максимальное',
  'routes.lb.groups.image': 'Содержимое с изображениями',
  'routes.lb.groups.image.tips':
    'Содержит ли запрос части с изображениями. «Без изображений» — тоже условие (пул только для текста); удалите условие, чтобы не проверять.',
  'routes.lb.groups.image.add': 'Добавить условие по изображениям',
  'routes.lb.groups.image.remove': 'Удалить условие по изображениям',
  'routes.lb.groups.image.yes': 'Содержит изображения',
  'routes.lb.groups.image.no': 'Без изображений',
  'routes.lb.groups.imageShort': 'С изображением',
  // Статусная метка в списке: короткие да / нет, отдельно от подписей
  // самого условия выше (их показывает селект редактора).
  'routes.lb.groups.image.statusYes': 'Да',
  'routes.lb.groups.image.statusNo': 'Нет',
  'routes.lb.groups.lengthUnit.tokens': 'Токены',
  'routes.lb.groups.lengthUnit.bytes': 'Байты',
  'routes.lb.groups.members': 'Цели',
  'routes.lb.groups.none': 'Нет групп',
  'routes.lb.groups.noMembers': 'Нет целей',
  'routes.lb.groups.name': 'Имя',
  'routes.lb.ruleEditor.addTitle': 'Добавить правило маршрутизации',
  'routes.lb.ruleEditor.editTitle': 'Изменить правило маршрутизации',
  'routes.lb.ruleEditor.otherTitle': 'Цели для остальных запросов',
  'routes.lb.ruleEditor.otherHint':
    'Если ни одно правило не подходит, запрос направляется на одну из этих основных целей.',
  'routes.lb.ruleEditor.delete': 'Удалить правило',
  'routes.lb.ruleEditor.conditions': 'Условия запроса',
  'routes.lb.ruleEditor.all': 'Должны выполняться все условия',
  'routes.lb.ruleEditor.addCondition': 'Добавить условие',
  'routes.lb.ruleEditor.remove': 'Удалить условие {index}',
  'routes.lb.ruleEditor.if': 'Если',
  'routes.lb.ruleEditor.and': 'И',
  'routes.lb.ruleEditor.content': 'Содержимое',
  'routes.lb.ruleEditor.tokens': 'Токены на входе (оценка)',
  'routes.lb.ruleEditor.bytes': 'Размер тела запроса',
  'routes.lb.ruleEditor.headerKey': 'Имя, напр. X-Plan',
  'routes.lb.ruleEditor.compare': 'Сравнение',
  'routes.lb.ruleEditor.minimum': 'Не меньше',
  'routes.lb.ruleEditor.maximum': 'Не больше',
  'routes.lb.ruleEditor.range': 'Диапазон (включительно)',
  'routes.lb.ruleEditor.targets': 'Основные цели',
  'routes.lb.ruleEditor.multi':
    'Можно выбрать несколько. Метод маршрутизации определит одну цель.',
  'routes.lb.ruleEditor.split': 'Ожидаемые доли',
  'routes.lb.ruleEditor.policy': 'Применяемая политика',
  'routes.lb.ruleEditor.share':
    'Использовать {target} и для остальных запросов',
  'routes.lb.ruleEditor.remaining':
    'Остальные запросы могут поступать на {targets}.',
  'routes.lb.ruleEditor.invalidBound': 'Введите неотрицательное целое число.',
  'routes.lb.ruleEditor.needCondition': 'Добавьте хотя бы одно условие.',
  'routes.lb.ruleEditor.needTarget': 'Выберите хотя бы одну основную цель.',
  'routes.lb.ruleEditor.emptyDefault':
    'Оставьте хотя бы одну основную цель для остальных запросов.',
  'routes.lb.ruleEditor.noTargets': 'Сначала добавьте основную цель маршрута.',
  'routes.lb.groups.editTitle': 'Изменить группу',
  'routes.lb.groups.addTitle': 'Добавить группу',
  'routes.lb.failoverRetries': 'Дополнительные попытки для основной цели',
  'routes.lb.failoverRetries.tips':
    'Сколько раз после ошибки можно выбрать другой подходящий основной экземпляр. Первая попытка не учитывается.',
  'routes.lb.fallbackFailoverRetries': 'Дополнительные попытки для резерва',
  'routes.lb.fallbackFailoverRetries.tips':
    'Сколько других резервных экземпляров можно попробовать после первой попытки на резерве.'
};
