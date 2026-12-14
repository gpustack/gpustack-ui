export default {
  'routes.title': 'Маршруты',
  'routes.button.add': 'Добавить маршрут',
  'routes.table.routeTargets': 'Цели маршрута',
  'routes.table.traffic': 'Доля трафика',
  'routes.table.setAsFallback': 'Назначить резервной целью',
  'routes.form.target.title': 'Цели маршрута',
  'routes.form.target.add': 'Добавить цель маршрута',
  'routes.form.target.fallback': 'Резервный',
  'routes.form.target.weight': 'Вес',
  'routes.form.target.remove': 'Удалить',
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
    'Изменения резервной цели маршрута вступают в силу через одну минуту.',
  'routes.form.weight.tips': 'Вес трафика для этой цели.',
  'routes.lb.routeBy': 'Способ маршрутизации',
  'routes.lb.enablePolicy': 'Включить политику',
  'routes.lb.enablePolicy.tips':
    'Выкл.: трафик распределяется по весам, заданным на целевых объектах. Вкл.: цели выбирают модули политики ниже, а если ни один не включён — по кругу.',
  'routes.lb.showWeight': 'Показать вес политик',
  'routes.lb.showWeight.tips':
    'При включении каждая карточка политики показывает её вес. Вес определяет, насколько сильно политика влияет на выбор цели маршрутизатором: чем выше, тем чаще побеждает. Если не задан, используется значение сервера по умолчанию.',
  'routes.lb.routeBy.weight': 'Вес цели',
  'routes.lb.routeBy.rr': 'Round Robin',
  'routes.lb.routeBy.rr.tips':
    'Политики не включены: запросы распределяются по целям по кругу',
  'routes.table.lbMode': 'Способ маршрутизации',
  'routes.lb.mode.weighted': 'Вес цели',
  'routes.lb.mode.policy': 'Политика',
  'routes.lb.form.mode.weighted': 'Вес цели',
  'routes.lb.form.mode.policy': 'Политика',
  'routes.lb.form.mode.weighted.tips':
    'Разделяет трафик между целями по весам; вес каждой цели должен быть больше 0.',
  'routes.lb.form.mode.policy.tips':
    'Цель выбирают включённые плагины политики (режим политики); без плагинов — круговой перебор.',
  'routes.lb.mode.invalid': 'Недопустимо',
  'routes.lb.mode.invalid.tooltip':
    'Обнаружены смешанные веса: этот маршрут недоступен — шлюз отказывается его обслуживать. Установите всем целям вес >0 или всем 0.',
  'routes.lb.sessionAffinity': 'Привязка сессий',
  'routes.lb.sessionAffinity.tips':
    'Маршрутизирует запросы одной сессии к одной цели; сессии определяются упорядоченной цепочкой ключей (заголовок или ключ тела).',
  'routes.lb.sessionKeys': 'Ключи сессии (по порядку, первое совпадение)',
  'routes.lb.sessionKeys.source.header': 'Заголовок',
  'routes.lb.sessionKeys.source.bodyKey': 'Ключ тела',
  'routes.lb.sessionKeys.keyPlaceholder': 'Имя ключа, напр. session-id',
  'routes.lb.sessionKeys.add': 'Добавить ключ сессии',
  'routes.lb.sessionKeys.required':
    'При включении привязки сессий требуется хотя бы один ключ',
  'routes.lb.sessionKeys.empty': 'Ключи сеанса ещё не заданы',
  'routes.lb.sessionKeys.keyRequired': 'Введите имя ключа',
  'routes.lb.leastLoad': 'Минимум запросов в обработке',
  'routes.lb.leastLoad.tips':
    'Оценивает цели по числу выполняемых запросов и предпочитает цель с наименьшим числом.',
  'routes.lb.influence': 'Вес',
  'routes.lb.weight.mixed':
    'Во взвешенном режиме каждая цель должна иметь вес больше 0. Для маршрутизации по политике переключите режим LB.',
  'routes.form.target.maxRunningRequests': 'Max Inflight',
  'routes.form.target.maxRunningRequests.tips':
    'Максимум запросов, которые один экземпляр этой цели обрабатывает одновременно; пусто — без ограничения.',
  'routes.form.target.setFallback': 'Назначить',
  'routes.form.target.setFallback.tips':
    'Сделать эту цель резервной: она переносится в конец списка.',
  'routes.form.target.advanced': 'Дополнительно',
  'routes.form.target.setFallback.pending':
    'Сначала выберите модель или провайдера для этой цели',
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
    'Описание возможностей, напр. сильнейшая логика / дёшево и быстро',
  'routes.lb.systemone.criteria.required':
    'При включении умной маршрутизации задайте хотя бы один критерий модели',
  'routes.lb.systemone.criteria.empty': 'Критерии ещё не заданы',
  'routes.lb.systemone.criteria.nameRequired':
    'Введите имя модели для каждого критерия',
  'routes.lb.systemone.criteria.valueRequired':
    'Заполните описание для каждого критерия модели',
  'routes.lb.systemone.criteria.duplicate':
    'Имена моделей в критериях не должны повторяться',
  'routes.lb.groups.title': 'Целевые группы',
  'routes.lb.groups.tips':
    'Сужают список целей-кандидатов для каждого запроса до применения плагинов политик. Побеждает первая группа, все условия которой выполнены, и остаются только цели, перечисляющие её имя. При включении создаётся группа `default` — она держится последней и принимает запросы, не совпавшие ни с одной группой.',
  'routes.lb.groups.add': 'Добавить группу',
  'routes.lb.groups.edit': 'Изменить',
  'routes.lb.groups.remove': 'Удалить группу',
  'routes.lb.groups.unnamed': '(без имени)',
  'routes.lb.groups.default.tips':
    'Группа default не имеет условий: она принимает все запросы, не совпавшие ни с одной другой группой. Её нельзя изменить, только удалить; цели, входящие в неё, выбираются в поле «Целевые группы» каждой цели.',
  'routes.lb.groups.default.reserved':
    'Имя «default» зарезервировано для группы по умолчанию, с которой начинается раздел; выберите другое имя.',
  'routes.lb.groups.catchAllNotLast':
    'Группа без условий соответствует каждому запросу и перекрывает группы после неё. Без условий может быть только последняя группа; добавьте условие в эту.',
  'routes.lb.groups.noMembersRequired':
    'У группы «{name}» нет ни одной цели. Выберите принадлежащие ей цели в поле «Группы» у каждой цели или удалите группу: группа без целей не сохраняется.',
  'routes.lb.groups.byModel': 'Сгруппировать по имени модели',
  'routes.lb.groups.length': 'Длина',
  'routes.lb.groups.context': 'Длина контекста',
  'routes.lb.groups.context.tips':
    'Размер запроса должен попадать в эти границы — по длине тела в байтах или по оценённому числу prompt-токенов (это не пересчёт из байтов, а подсчёт токенизатором, который выполняет шлюз). Запросы, которые шлюз не измерял, не совпадают. Пустая граница не проверяется.',
  'routes.lb.groups.nameRequired': 'Введите имя для каждой группы',
  'routes.lb.groups.nameInvalid':
    'Имя группы должно начинаться с буквы и содержать только строчные буквы, цифры и дефисы (не более 63 символов)',
  'routes.lb.groups.duplicate': 'Имена групп не должны повторяться',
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
  'routes.lb.groups.match': 'Условия',
  'routes.lb.groups.members': 'Цели',
  'routes.lb.groups.none': 'Нет групп',
  'routes.lb.groups.noMembers': 'Нет целей',
  'routes.lb.groups.name': 'Имя',
  'routes.lb.groups.namePlaceholder':
    'Строчные буквы, цифры и дефисы, напр. premium',
  'routes.lb.groups.editTitle': 'Изменить группу',
  'routes.lb.groups.addTitle': 'Добавить группу',
  'routes.lb.failoverRetries': 'Повторы выбора цели внутри группы',
  'routes.lb.failoverRetries.tips':
    'Сколько раз запрос, упавший на одной цели, может быть перенесён на другую цель той же группы. По умолчанию 0: ответ после первой попытки и переход к резервной цели. Одна цель не повторяется дважды, так что предел ограничен и размером группы.',
  'routes.lb.fallbackFailoverRetries': 'Повторы выбора резервной цели',
  'routes.lb.fallbackFailoverRetries.tips':
    'Тот же предел для резервной цели, считается отдельно после того, как запрос дошёл до неё, независимо от потраченного внутри группы. 0 (по умолчанию) — одна попытка резервной цели.',
  'routes.form.target.inGroups': 'Группы',
  'routes.form.target.inGroups.tips': 'Нажмите, чтобы выбрать группы этой цели',
  'routes.form.target.inGroups.add': 'Добавить в группу',
  'routes.form.target.inGroups.allJoined': 'Все группы добавлены',
  'routes.form.target.inGroups.ungrouped':
    'Ни в одной группе: не выбирается, пока определены группы',
  'routes.form.target.inGroups.fallback':
    'Резервная цель не маршрутизируется через группы: она пробуется, когда остальные цели отказывают',
  'routes.form.target.fallbackShort': 'Fallback'
};
