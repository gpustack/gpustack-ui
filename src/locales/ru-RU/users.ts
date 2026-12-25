export default {
  'users.title': 'Пользователи',
  'users.button.create': 'Новый пользователь',
  'users.form.edit': 'Редактировать пользователя',
  'users.form.create': 'Новый пользователь',
  'users.table.username': 'Имя пользователя',
  'users.table.role': 'Роль',
  'users.table.status': 'Статус',
  'users.status.active': 'Активен',
  'users.status.inactive': 'Неактивен',
  'users.form.active': 'Активная учетная запись',
  'users.form.active.description':
    'Включить или отключить эту учетную запись пользователя',
  'users.form.fullname': 'Полное имя',
  'users.form.source': 'Источник',
  'users.form.source.local': 'Локальный',
  'users.form.source.tip.switchToLocal':
    'Переключение на «Локальный» требует ввода нового пароля. После этого пользователь будет входить через стандартную форму входа.',
  'users.form.source.tip.switchToExternal':
    'Переключение на внешний источник удаляет локальный пароль пользователя. После этого вход будет выполняться через настроенного провайдера идентификации.',
  'users.table.user': 'пользователи',
  'users.form.admin': 'Администратор',
  'users.form.user': 'Пользователь',
  'users.form.newpassword': 'Новый пароль',
  'users.form.currentpassword': 'Текущий пароль',
  'users.form.updatepassword': 'Изменить пароль',
  'users.form.rule.password':
    'Должен содержать заглавные и строчные буквы, цифры и спецсимволы (!@#$%^&*_+.), длина 6-64 символов, без пробелов.',
  'users.password.uppcase': 'Минимум одна заглавная буква',
  'users.password.lowercase': 'Минимум одна строчная буква',
  'users.password.number': 'Минимум одна цифра',
  'users.password.special': 'Минимум один спецсимвол',
  'users.password.length': 'Длина от 6 до 64 символов',
  'users.password.modify.title': 'Смена пароля',
  'users.password.modify.description':
    'В целях безопасности измените первоначальный пароль.',
  'users.password.modify.tips':
    'Регулярное обновление пароля помогает защитить вашу учётную запись.',
  'users.password.confirm': 'Подтвердите новый пароль',
  'users.password.confirm.empty': 'Подтвердите новый пароль',
  'users.password.confirm.error': 'Пароли не совпадают',
  'users.login.title': 'Вход в',
  'users.version.islatest': 'GPUStack {version} — последняя версия',
  'users.version.update': 'Доступно обновление GPUStack {version}',
  'users.settings.title': 'Настройки пользователя',
  'users.status.activate': 'Активировать аккаунт',
  'users.status.deactivate': 'Деактивировать аккаунт',
  'users.status.inactiveAccount': 'Неактивный аккаунт',
  'users.login.getInitialPassword':
    'Выполните следующую команду на вашем GPUStack Server, чтобы получить начальный пароль администратора.',
  'users.login.dockerContainerHint':
    'Для быстрого старта замените gpustack-server на gpustack. Если вы задали другое имя, укажите имя или ID контейнера сервера из вывода docker ps.',
  'requestPriority.policy.decrease_only': 'Только понижение',
  'requestPriority.policy.ceiling': 'Выбор в пределах потолка',
  'requestPriority.policy.fixed': 'Фиксированный',
  'users.table.requestPriority': 'Класс приоритета',
  'users.table.requestPriority.tips':
    'Класс, с которым выполняются запросы пользователя, и политика того, что могут выбрать для себя его собственные API-ключи.',
  'users.form.requestPriority': 'Класс приоритета',
  'users.form.requestPriority.description':
    'Класс, с которым планируются запросы пользователя; чем больше значение, тем срочнее. Новый пользователь получает класс по умолчанию.',
  'users.form.requestPriorityPolicy': 'Политика API-ключей',
  'users.form.requestPriorityPolicy.description':
    'Только понижение: ключи начинаются с класса пользователя и могут быть понижены. Выбор в пределах потолка: ключи начинаются с baseline и могут быть повышены до класса пользователя. Фиксированный: ключи всегда выполняются с классом пользователя.'
};
