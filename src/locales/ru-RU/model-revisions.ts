export default {
  'models.revisions.pd.runningPlanRevision': 'Рабочий план PD v{revision}',
  'models.revisions.pd.savedPlanRevision': 'Сохранённый план PD v{revision}',
  'models.revisions.pd.rollbackStoredPlan':
    'При откате используются версии компонентов и образы, сохранённые в плане PD v{revision}.',
  'models.revisions.readDenied': 'У вас нет прав на просмотр истории ревизий.',
  'models.revisions.empty': 'У этого развёртывания нет сохранённых ревизий.',
  'models.revisions.pd.planRequiredForRollback':
    'У этой ревизии нет сохранённого плана PD. Перед применением просмотрите и сохраните нужную конфигурацию развёртывания.',
  'models.revisions.pd.features': 'Включённые функции',
  'models.revisions.pd.runningPlan': 'Выполняемый план PD',
  'models.revisions.pd.historicalPlan': 'Сохранённый план PD',
  'models.revisions.pd.currentPlan': 'Текущий план PD',
  'models.revisions.pd.targetPlan': 'Целевой план PD',
  'models.revisions.pd.noRecordedPlan': 'Для этой ревизии план PD не записан.',
  'models.revisions.pd.imageSource': 'Источник образа: {source}',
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
