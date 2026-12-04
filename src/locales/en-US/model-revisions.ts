export default {
  'models.revisions.pd.runningPlanRevision': 'Running PD plan v{revision}',
  'models.revisions.pd.savedPlanRevision': 'Saved PD plan v{revision}',
  'models.revisions.pd.rollbackStoredPlan':
    'Rollback uses the recipe revision, component versions and images saved in PD plan v{revision}.',
  'models.revisions.readDenied':
    'You do not have permission to read the revision history.',
  'models.revisions.empty': 'This deployment has no saved revisions.',
  'models.revisions.pd.planRequiredForRollback':
    'This revision has no saved PD plan. Preview and save the desired deployment configuration before applying it.',
  'models.revisions.pd.features': 'Enabled features',
  'models.revisions.legacy.keepConfiguration': 'Use legacy configuration',
  'models.revisions.legacy.adoptRecipe': 'Adopt new recipe',
  'models.revisions.pd.pendingPlanRevision':
    'PD plan v{revision} · Pending application',
  'models.revisions.legacy.previewStart':
    'Preview new configuration before starting',
  'models.revisions.legacy.saveAndStart': 'Save and start',
  'models.revisions.catalog.listUpdate': 'Update available',
  'models.revisions.catalog.listTip':
    'Recipe revision {revision} is available. Preview changes before applying. The running deployment will continue as configured.',
  'models.revisions.pd.runningPlan': 'Running PD plan',
  'models.revisions.pd.historicalPlan': 'Stored PD plan',
  'models.revisions.pd.currentPlan': 'Current PD plan',
  'models.revisions.pd.targetPlan': 'Target PD plan',
  'models.revisions.pd.noRecordedPlan':
    'No PD plan was recorded for this revision.',
  'models.revisions.pd.recipeRevision': 'Recipe revision {revision}',
  'models.revisions.pd.imageSource': 'Image source: {source}',
  'models.revisions.legacy.registered': 'Legacy PD information recorded',
  'models.revisions.legacy.previewBeforeRestart':
    'Edit the deployment and preview a new plan before restarting.',
  'models.revisions.legacy.incomplete': 'Legacy PD configuration is incomplete',
  'models.revisions.legacy.stopped': 'Legacy PD deployment stopped',
  'models.revisions.legacy.review': 'Review legacy deployment',
  'models.revisions.legacy.register': 'Register',
  'models.revisions.legacy.description':
    'Review the detected configuration and missing facts before registering this deployment.',
  'models.revisions.legacy.known': 'Detected configuration',
  'models.revisions.legacy.missing': 'Missing facts',
  'models.revisions.legacy.failed':
    'Could not register the legacy PD deployment.',
  'models.revisions.catalog.check': 'Check recipe updates',
  'models.revisions.catalog.available':
    'Recipe revision {revision} is available',
  'models.revisions.catalog.pending':
    'Apply or roll back the pending deployment revision before updating the recipe.',
  'models.revisions.catalog.restart': 'Restart after saving',
  'models.revisions.catalog.apply': 'Apply recipe update',
  'models.revisions.pd.running_revision': 'Running PD Revision',
  'models.revisions.pd.saved_revision': 'Saved PD Revision',
  'models.revisions.pd.target_revision': 'PD Apply Target',
  'models.revisions.pd.last_successful_revision': 'Last Successful PD Revision',
  'models.revisions.pd.planChanged':
    'This rollback changes the resolved PD plan.',
  'models.revisions.rollBackAction': 'Roll back',
  'models.revisions.backToHistory': 'Back to history',
  'models.revisions.snapshot': 'Full configuration',
  'models.revisions.initialSnapshot':
    'This is the initial revision. Showing its full configuration.',
  'models.revisions.missingPrevious':
    'The preceding revision v{revision} is unavailable. Showing the selected revision’s full configuration.',
  'models.revisions.reviewRollback': 'Roll back {name} to {revision}',
  'models.revisions.list': 'Revisions ({count})',
  'models.revisions.changes': '{count} configuration changes',
  'models.revisions.title': 'Revision history',
  'models.revisions.latest': 'Latest',
  'models.revisions.rollback': 'Roll back to this revision',
  'models.revisions.titleWithName': 'Revision history · {name}',
  'models.revisions.restartOnRollback': 'Restart on rollback',
  'models.revisions.restartWarning':
    'Some changes require recreating instances to take effect. Restart the deployment after rollback to apply them.',
  'models.revisions.restartFailed':
    'Configuration rolled back, but restart failed. Retry restarting the deployment.',
  'models.revisions.retryRestart': 'Retry restart',
  'models.revisions.current': 'Current configuration',
  'models.revisions.target': 'v{revision}',
  'models.revisions.previousVersion': 'Previous revision {revision}',
  'models.revisions.selectedVersion': 'Selected revision {revision}',
  'models.revisions.rollbackToVersion': 'Roll back to v{revision}',
  'models.revisions.comparisonRange': 'v{previous} → v{revision}',
  'models.revisions.unchanged':
    'This revision matches the current configuration.',
  'models.revisions.failed': 'Unable to complete the revision history request.'
};
