export default {
  'models.revisions.pd.runningPlanRevision': 'Рабочий план PD v{revision}',
  'models.revisions.pd.savedPlanRevision': 'Сохранённый план PD v{revision}',
  'models.revisions.pd.rollbackStoredPlan':
    'При откате используются ревизия рецепта, версии компонентов и образы, сохранённые в плане PD v{revision}.',
  'models.revisions.readDenied': 'У вас нет прав на просмотр истории ревизий.',
  'models.revisions.empty': 'У этого развёртывания нет сохранённых ревизий.',
  'models.revisions.pd.planRequiredForRollback':
    'У этой ревизии нет сохранённого плана PD. Перед применением просмотрите и сохраните нужную конфигурацию развёртывания.',
  'models.revisions.pd.features': 'Включённые функции',
  'models.revisions.legacy.keepConfiguration':
    'Использовать прежнюю конфигурацию',
  'models.revisions.legacy.adoptRecipe': 'Использовать новый рецепт',
  'models.revisions.pd.pendingPlanRevision':
    'План PD v{revision} · Ожидает применения',
  'models.revisions.legacy.previewStart':
    'Предпросмотр конфигурации перед запуском',
  'models.revisions.legacy.saveAndStart': 'Сохранить и запустить',
  'models.revisions.catalog.listUpdate': 'Доступно обновление',
  'models.revisions.catalog.listTip':
    'Доступна редакция рецепта {revision}. Перед применением можно посмотреть изменения. Текущее развёртывание продолжит работу.',
  'models.revisions.pd.runningPlan': 'Выполняемый план PD',
  'models.revisions.pd.historicalPlan': 'Сохранённый план PD',
  'models.revisions.pd.currentPlan': 'Текущий план PD',
  'models.revisions.pd.targetPlan': 'Целевой план PD',
  'models.revisions.pd.noRecordedPlan': 'Для этой ревизии план PD не записан.',
  'models.revisions.pd.recipeRevision': 'Ревизия рецепта {revision}',
  'models.revisions.pd.imageSource': 'Источник образа: {source}',
  'models.revisions.legacy.registered':
    'Сведения о прежнем развёртывании PD записаны',
  'models.revisions.legacy.previewBeforeRestart':
    'Перед перезапуском откройте настройки развёртывания и просмотрите новый план.',
  'models.revisions.legacy.incomplete': 'Конфигурация прежнего PD неполная',
  'models.revisions.legacy.stopped': 'Прежнее развёртывание PD остановлено',
  'models.revisions.legacy.review': 'Проверить прежнее развёртывание',
  'models.revisions.legacy.register': 'Зарегистрировать',
  'models.revisions.legacy.description':
    'Перед регистрацией проверьте обнаруженную конфигурацию и недостающие сведения.',
  'models.revisions.legacy.known': 'Обнаруженная конфигурация',
  'models.revisions.legacy.missing': 'Недостающие сведения',
  'models.revisions.legacy.failed':
    'Не удалось зарегистрировать прежнее развёртывание PD.',
  'models.revisions.catalog.check': 'Проверить обновления рецепта',
  'models.revisions.catalog.available': 'Доступна ревизия рецепта {revision}',
  'models.revisions.catalog.pending':
    'Перед обновлением рецепта примените или откатите ожидающую ревизию развёртывания.',
  'models.revisions.catalog.restart': 'Перезапустить после сохранения',
  'models.revisions.catalog.apply': 'Применить обновление рецепта',
  'models.revisions.pd.running_revision': 'Выполняемая ревизия PD',
  'models.revisions.pd.saved_revision': 'Сохранённая ревизия PD',
  'models.revisions.pd.target_revision': 'Целевая ревизия PD',
  'models.revisions.pd.last_successful_revision':
    'Последняя успешная ревизия PD',
  'models.revisions.pd.planChanged': 'Откат изменит рассчитанный план PD.',
  'models.revisions.rollBackAction': 'Откатить',
  'models.revisions.backToHistory': 'Вернуться к истории',
  'models.revisions.snapshot': 'Полная конфигурация',
  'models.revisions.initialSnapshot':
    'Это начальная ревизия. Показана её полная конфигурация.',
  'models.revisions.missingPrevious':
    'Предыдущая ревизия v{revision} недоступна. Показана полная конфигурация выбранной ревизии.',
  'models.revisions.reviewRollback': 'Откатить {name} до {revision}',
  'models.revisions.list': 'Ревизии ({count})',
  'models.revisions.changes': 'Изменений конфигурации: {count}',
  'models.revisions.title': 'История ревизий',
  'models.revisions.latest': 'Последняя',
  'models.revisions.rollback': 'Откатить до этой ревизии',
  'models.revisions.titleWithName': 'История ревизий · {name}',
  'models.revisions.restartOnRollback': 'Перезапустить после отката',
  'models.revisions.restartWarning':
    'Для применения некоторых изменений требуется пересоздать экземпляры. После отката перезапустите развёртывание.',
  'models.revisions.restartFailed':
    'Конфигурация восстановлена, но перезапуск не удался. Повторите перезапуск развёртывания.',
  'models.revisions.retryRestart': 'Повторить перезапуск',
  'models.revisions.current': 'Текущая конфигурация',
  'models.revisions.target': 'v{revision}',
  'models.revisions.previousVersion': 'Предыдущая ревизия {revision}',
  'models.revisions.selectedVersion': 'Выбранная ревизия {revision}',
  'models.revisions.rollbackToVersion': 'Откатить до v{revision}',
  'models.revisions.comparisonRange': 'v{previous} → v{revision}',
  'models.revisions.unchanged':
    'Эта ревизия совпадает с текущей конфигурацией.',
  'models.revisions.failed': 'Не удалось выполнить запрос истории ревизий.'
};
