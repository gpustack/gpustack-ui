export default {
  'routes.lb.preview.and': 'and',
  'routes.lb.preview.count': 'Rules · {count}',
  'routes.lb.preview.allTargets': 'All requests use all primary targets',
  'routes.lb.preview.subset': 'Primary targets for all requests · {count}',
  'routes.lb.preview.others': 'Other requests',
  'routes.lb.preview.all': 'All requests',
  'routes.lb.preview.intro':
    'Choose primary targets by image presence, input length or headers.',
  'routes.lb.preview.weightHint':
    'First match wins. Percentages estimate traffic within each rule.',
  'routes.lb.preview.policyHint': 'First match wins, then apply {policy}.',
  'routes.lb.preview.undo': 'Undo',
  'routes.lb.preview.add': 'Add rule',
  'routes.lb.preview.up': 'Move up',
  'routes.lb.preview.down': 'Move down',
  'routes.lb.preview.unused':
    'These primary targets receive no requests · {names}',
  'routes.lb.preview.duplicate':
    'Rule {n} repeats earlier conditions and cannot match.',
  'routes.lb.preview.title': 'Preview routing',
  'routes.lb.preview.scope':
    'Uses the draft without sending a request. Live load, session hits and decision service responses are excluded.',
  'routes.lb.preview.text': 'Text',
  'routes.lb.preview.image': 'Image',
  'routes.lb.preview.long': 'Long text',
  'routes.lb.preview.both': 'Long text + image',
  'routes.lb.preview.custom': 'Custom',
  'routes.lb.preview.unknown': 'Not measured',
  'routes.lb.preview.unavailable':
    'Simulate all matched primary targets being unavailable',
  'routes.lb.preview.noBackup': 'No standby configured',
  'routes.lb.preview.toBackup': 'No available primary · Standby {target}',
  'routes.lb.preview.noRetry': 'Later rules are skipped after a match.',
  'routes.lb.preview.hit': 'Matched rule {n}',
  'routes.lb.preview.errors': 'On primary HTTP {codes} · {target}',
  'routes.lb.preview.confirm': 'Confirm routing mode change',
  'routes.lb.preview.toPolicy':
    'Saving sets all target weights to zero and applies the selected policies. Routing rules are preserved.',
  'routes.lb.preview.toWeight':
    'Saving removes configured policy plugins and applies target weights. Routing rules are preserved.',
  'routes.lb.preview.loadError':
    'Route configuration could not be loaded. Close and reopen the editor.',
  'routes.observe.primary': 'Primary',
  'routes.observe.backup': 'Backup',
  'routes.observe.local': 'Local {ready}/{total} ready',
  'routes.observe.external': 'External {enabled}/{total} enabled',
  'routes.observe.none': 'Not configured',
  'routes.observe.ready': 'Ready',
  'routes.observe.enabled': 'Enabled',
  'routes.observe.unready': 'Not ready',
  'routes.observe.external_unverified':
    'External target enabled. Connectivity requires real requests.',
  'routes.observe.externalWarning':
    'Requests may be sent to an external provider when fallback conditions apply.',
  'routes.observe.invalid': 'Check configuration',
  'routes.observe.empty': 'No targets',
  'routes.observe.no_primary': 'No primary',
  'routes.observe.no_ready_target': 'No target ready',
  'routes.observe.primary_unready': 'Primary not ready',
  'routes.observe.primary_partial': 'Some primaries not ready',
  'routes.observe.backup_unready': 'Backup not ready',
  'routes.observe.status': 'Target status',
  'routes.observe.externalEnabled': 'Includes external targets',
  'routes.observe.notice': 'Routes with target issues · {count}',
  'routes.observe.noBackup': 'No backup configured',
  'routes.observe.noReports': 'No reported requests',
  'routes.observe.backupObserved': 'Backup used',
  'routes.observe.noBackupObserved': 'No backup calls observed',
  'routes.observe.latest': 'Last seen {time}',
  'routes.observe.limited': 'Query limit reached',
  'routes.observe.insufficient': 'Insufficient data',
  'routes.observe.hint.limited': 'Statistics are unavailable. Try again later.',
  'routes.observe.hint.insufficient':
    'Call roles are uncertain. Check the target mapping or recent configuration changes.',
  'routes.observe.hint.attempts':
    'Usage reports for the same request can be combined. Some retries or backup calls may be missing.',
  'routes.observe.hint.partial':
    'Some targets or requests could not be included. Only confirmed counts are shown.',
  'routes.observe.requests': 'Reported requests',
  'routes.observe.backup_requests': 'Used backup',
  'routes.observe.backup_success': 'Backup success reports',
  'routes.observe.primary_success': 'Primary success reports',
  'routes.observe.no_success': 'No success reported',
  'routes.observe.latestPrimary': 'Last primary call {time}',
  'routes.observe.latestBackup': 'Last backup call {time}',
  'routes.observe.trend': 'Requests per minute',
  'routes.observe.targetCounts':
    'Requests {requests} · Success reports {success}',
  'routes.observe.excluded': 'Excluded {count} unidentified entries',
  'routes.observe.scope':
    'Usage reports are grouped by request ID. A request can reach multiple targets. Late or missing reports are possible. Reports cannot confirm the final client outcome.',
  'routes.observe.audit': 'View request audit',
  'routes.observe.auditScope':
    'Filtered by date and route. Only consumption records you can access are visible.',
  'routes.observe.trace': 'Deployment traces',
  'routes.observe.window': 'Time range',
  'routes.observe.minutes': '{count} min',
  'routes.observe.viewMinutes': 'View last {count} min',
  'routes.observe.statistics': 'Request statistics',
  'routes.observe.outcomes': 'Request outcomes',
  'routes.observe.hint.volume':
    'This time range contains too many usage records to show complete statistics.',
  'routes.observe.hint.timeout': 'The query timed out. Refresh to retry.',
  'routes.observe.traffic': 'Last 15 minutes',
  'routes.observe.details': 'Route activity',
  'routes.observe.unavailable': 'Route data unavailable',
  'routes.observe.partial': 'Incomplete data',
  'routes.observe.asOf': 'As of {time}',
  'routes.observe.filter': 'All routes',
  'routes.observe.filter.control': 'Target issues',
  'routes.observe.allRoutes': 'View routes',
  'routes.observe.linkedRoutes': 'View linked routes',
  'routes.observe.clear': 'Clear linked filters',
  'routes.observe.model': 'Deployment',
  'routes.observe.provider': 'Provider',
  'routes.observe.failover': 'Failover',
  'routes.observe.fallbackHint':
    'By default, a {codes} response from a primary sends the request to an available backup. If configured, the gateway tries other targets in the same group first.',
  'routes.observe.refresh': 'Refresh',
  'routes.observe.byTarget': 'By target',
  'routes.observe.primary_ready': 'Primary ready',
  'routes.observe.replicas': 'Replicas {count}',
  'routes.observe.replicasHint':
    'Ready / desired replicas. A deployment and its LoRA targets share replicas and count once per role.',
  'routes.perf.title': 'Deployment performance',
  'routes.perf.window': 'Last 15 minutes',
  'routes.perf.throughput': 'Avg. output throughput',
  'routes.perf.running': 'Running now',
  'routes.perf.waiting': 'Waiting now',
  'routes.perf.empty': 'No performance data for this deployment.',
  'routes.title': 'Routes',
  'routes.button.add': 'Add Route',
  'routes.table.routeTargets': 'Route Targets',
  'routes.table.traffic': 'Traffic Share',
  'routes.table.setAsFallback': 'Set as Fallback',
  'routes.form.target.title': 'Route Targets',
  'routes.form.target.add': 'Add Route Target',
  'routes.form.target.fallback': 'Backup',
  'routes.form.target.addPrimary': 'Add primary',
  'routes.form.target.addBackup': 'Add backup',
  'routes.form.target.unlimited': 'Unlimited',
  'routes.form.target.lastPrimary': 'Keep at least one primary target.',
  'routes.form.target.swap': 'Swap with backup',
  'routes.form.target.changeRoles': 'Change target roles',
  'routes.form.target.confirmSwitch': 'Apply changes',
  'routes.form.target.removeTitle': 'Remove route target',
  'routes.form.target.swapWeighted':
    '{backup} will inherit the rules and weight of {name}. {name} will become the backup.',
  'routes.form.target.swapPolicy':
    '{backup} will take over the rules of {name}. {name} will become the backup.',
  'routes.form.target.switchHint':
    '{name} will stop receiving normal traffic and serve as the backup for this route.',
  'routes.form.target.removePrimary':
    'Remove {name} from this route. Its deployment or provider will remain unchanged.',
  'routes.form.target.removeBackup':
    'Removing {name} will leave this route without a backup.',
  'routes.form.target.allRequests': 'All requests',
  'routes.form.target.otherRequests': 'Other requests',
  'routes.form.target.affected': 'Affected requests',
  'routes.form.target.needsPrimary':
    'Assign another primary target to these requests first.',
  'routes.form.target.noBackup': 'No backup configured.',
  'routes.form.target.backupHint':
    'By default, the gateway tries the backup if no primary is available or the primary returns {codes}.',
  'routes.form.target.backupRetry':
    'If no primary is available, the gateway tries the backup directly. On {codes}, it first tries other eligible primary instances.',
  'routes.form.target.reselectionHint':
    'Each role has a separate limit. Set 0 for no extra attempts. Only untried available instances are eligible.',
  'routes.form.target.weight': 'Weight',
  'routes.form.target.remove': 'Remove',
  'routes.form.target.searchModel': 'Search or select a model',
  'routes.form.target.model': 'Model',
  'routes.form.metadata.title': 'Metadata',
  'routes.form.metadata.add': 'Add Metadata',
  'routes.table.label.fallback': 'Fallback',
  'routes.form.metadata.size': 'Size',
  'routes.form.metadata.activeSize': 'Active Size',
  'routes.form.metadata.tags': 'Tags',
  'routes.form.metadata.maxTokens': 'Max Tokens',
  'routes.form.metadata.dimension': 'Dimensions',
  'routes.form.metadata.license': 'Licenses',
  'routes.form.metadata.releaseDate': 'Release Date',
  'routes.form.metadata.languages': 'Languages',
  'routes.form.metadata.icons': 'Icon',
  'routes.form.metadata.uploadIcon': 'Upload Icon',
  'routes.form.fallback.warning':
    'Backup target changes take effect after one minute.',
  'routes.form.weight.tips':
    'Use a positive integer. Weights are relative to other eligible primary targets for the same request.',
  'routes.lb.routeBy': 'Route By',
  'routes.lb.showWeight': 'Show policy influence',
  'routes.lb.influence': 'Influence',
  'routes.lb.sessionAffinity.summary':
    'Prefer the same target for requests in a session.',
  'routes.lb.leastLoad.summary':
    'Prefer instances with fewer requests in progress.',
  'routes.lb.systemone.summary':
    'A decision service scores models based on the task and their capabilities.',
  'routes.lb.sessionKeys.first': 'Check {source} first',
  'routes.lb.sessionKeys.count': 'Keys ({count})',
  'routes.lb.sessionKeys.source': 'Source for key {index}',
  'routes.lb.sessionKeys.key': 'Session key {index}',
  'routes.lb.sessionKeys.up': 'Move session key {index} up',
  'routes.lb.sessionKeys.down': 'Move session key {index} down',
  'routes.lb.systemone.criteria.count': 'Model criteria ({count})',
  'routes.lb.enablePolicy': 'Enable Policy',
  'routes.lb.enablePolicy.tips':
    'Off: traffic is split by the weights set on each target. On: targets are picked by the policy plugins below, or round-robin when none is enabled.',
  'routes.lb.showWeight.tips': 'Influence affects scores, not traffic shares.',
  'routes.lb.routeBy.weight': 'Target Weight',
  'routes.lb.routeBy.rr': 'Round Robin',
  'routes.lb.routeBy.rr.tips':
    'No policies enabled. Matching instances take turns.',
  'routes.table.lbMode': 'Route By',
  'routes.lb.mode.weighted': 'Target Weight',
  'routes.lb.mode.policy': 'Policy',
  // Form-mode labels live apart from the list badges: the form asks for the
  // user's intent (routing method), the list shows the server-derived result
  // (weighted / policy / invalid).
  'routes.lb.form.mode.weighted': 'Target Weight',
  'routes.lb.form.mode.policy': 'Policy',
  'routes.lb.form.mode.weighted.tips':
    'Requests are split by weight among matching primary targets.',
  'routes.lb.form.mode.policy.tips':
    'Combine policies to score matching instances.',
  'routes.lb.mode.invalid': 'Invalid',
  'routes.lb.mode.invalid.tooltip':
    'Mixed weights detected: this route is unavailable — the gateway refuses to serve it. Set every target weight to >0, or all to 0.',
  'routes.lb.sessionAffinity': 'Session Affinity',
  'routes.lb.sessionAffinity.tips':
    'Use the first available header or body key to favor the same instance for a session. Load, availability or other policies can change the selection.',
  'routes.lb.sessionKeys': 'Session Keys (Ordered, First Match Wins)',
  'routes.lb.sessionKeys.source.header': 'Header',
  'routes.lb.sessionKeys.source.bodyKey': 'Body Key',
  'routes.lb.sessionKeys.keyPlaceholder': 'Key name, e.g. session-id',
  'routes.lb.sessionKeys.add': 'Add session key',
  'routes.lb.sessionKeys.required':
    'At least one session key is required when session affinity is enabled',
  'routes.lb.sessionKeys.keyRequired': 'Please enter a key name',
  'routes.lb.leastLoad': 'Least Inflight Request',
  'routes.lb.leastLoad.tips':
    'Favor instances with fewer in-flight requests. Scoring uses the combined load when gateways share counts and the local load otherwise.',
  'routes.lb.weight.mixed':
    'Weighted mode requires every target to have a weight greater than 0. To use policy routing, switch the LB mode.',
  'routes.form.target.maxRunningRequests': 'Max Inflight',
  'routes.form.target.maxRunningRequests.tips':
    'Maximum concurrent requests per instance of this target. Leave blank for no limit. Gateways count requests separately unless they share counters.',
  'routes.form.target.setFallback': 'Set as backup',
  'routes.form.target.advanced': 'Advanced',
  'routes.lb.systemone': 'Decision Service Routing',
  'routes.lb.systemone.tips':
    'Score targets by task difficulty: each request is sent (truncated) with a model-selection question to a Jev-compatible decision service, whose answer becomes a weighted vote. Decision failures, timeouts, or non-2xx responses fall back silently to the other plugins.',
  'routes.lb.systemone.provider': 'Decision Service',
  'routes.lb.systemone.provider.tips':
    'Select a decision service: an external TypeSafe provider, or a locally deployed decision model (running deployments in the decision category).',
  'routes.lb.systemone.provider.group.local': 'Local deployments',
  'routes.lb.systemone.provider.required': 'Please select a decision service',
  'routes.lb.systemone.provider.unset': 'Not configured',
  'routes.lb.systemone.instructions': 'Instructions',
  'routes.lb.systemone.instructions.tips':
    'Extra guidance for the model-selection question sent to the decision service.',
  'routes.lb.systemone.instructions.required': 'Please enter the instructions',
  'routes.lb.systemone.criteria': 'Model Criteria',
  'routes.lb.systemone.criteria.add': 'Add criterion',
  'routes.lb.systemone.criteria.tips':
    'Model name → capability description: the basis the decision service uses to pick a model.',
  'routes.lb.systemone.criteria.generate': 'Generate from targets',
  'routes.lb.systemone.criteria.modelPlaceholder': 'Model name',
  'routes.lb.systemone.criteria.descPlaceholder':
    'Strengths, e.g. complex reasoning',
  'routes.lb.systemone.criteria.required':
    'At least one model criterion is required when smart routing is enabled',
  'routes.lb.systemone.criteria.empty': 'No criteria yet',
  'routes.lb.systemone.criteria.nameRequired':
    'Please enter the model name for every criterion',
  'routes.lb.systemone.criteria.valueRequired':
    'Please fill in the description for every model criterion',
  'routes.lb.systemone.criteria.duplicate':
    'Model names in criteria must be unique',
  'routes.lb.groups.title': 'Request routing',
  'routes.lb.groups.tips':
    'The first rule matching every condition wins. Unmatched requests use the primary targets under Other requests.',
  'routes.lb.groups.add': 'Add group',
  'routes.lb.groups.remove': 'Remove group',
  'routes.lb.groups.moveToEnd': 'Move to end',
  'routes.lb.groups.unnamed': '(unnamed)',
  'routes.lb.groups.default.tips':
    "The default group has no conditions: it takes every request no other group matched. It cannot be edited, only removed; pick the targets that belong to it in each target's Groups.",
  'routes.lb.groups.catchAllNotLast':
    'Only the last rule can match all requests. Add conditions to the preceding rules.',
  'routes.lb.groups.noMembersRequired': 'Select a primary target for “{name}”.',
  'routes.lb.groups.byModel': 'Group by model name',
  'routes.lb.groups.length': 'Length',
  'routes.lb.groups.context': 'Context Length',
  'routes.lb.groups.context.tips':
    'The request’s size must fall within these bounds, measured either as body length in bytes or as the estimated prompt token count — a tokenizer count by the gateway, not a bytes-per-token ratio; requests it did not measure never match. A bound left open is not checked.',
  'routes.lb.groups.context.add': 'Add context condition',
  'routes.lb.groups.context.remove': 'Remove context condition',
  'routes.lb.groups.context.required':
    'Enter at least one of Min / Max for the context condition, or remove it',
  'routes.lb.groups.context.type.bytes': 'Bytes',
  'routes.lb.groups.context.type.tokens': 'Tokens (est.)',
  'routes.lb.groups.nameRequired':
    'A rule ID is missing. Check the route configuration.',
  'routes.lb.groups.nameInvalid':
    'A rule ID is invalid. Check the route configuration.',
  'routes.lb.groups.duplicate':
    'Duplicate rule IDs. Check the route configuration.',
  'routes.lb.groups.header': 'Header',
  'routes.lb.groups.header.tips':
    'Request header conditions, all of which must match. A group without conditions matches every request.',
  'routes.lb.groups.header.add': 'Add header condition',
  'routes.lb.groups.header.remove': 'Remove header condition',
  'routes.lb.groups.header.namePlaceholder': 'Header name, e.g. x-tenant',
  'routes.lb.groups.header.valuePlaceholder': 'Value',
  'routes.lb.groups.header.nameRequired':
    'Please enter the header name for every condition',
  'routes.lb.groups.header.valueRequired':
    'Please enter the value for every header condition',
  'routes.lb.groups.match.exact': 'Exact',
  'routes.lb.groups.match.prefix': 'Prefix',
  'routes.lb.groups.contextMin': 'Min',
  'routes.lb.groups.contextMax': 'Max',
  'routes.lb.groups.context.range':
    'The minimum context length must not be greater than the maximum',
  'routes.lb.groups.tokens.range':
    'The minimum token count must not be greater than the maximum',
  'routes.lb.groups.image': 'Image Content',
  'routes.lb.groups.image.tips':
    'Whether the request carries image parts. “No image” is a condition too (a text-only pool); remove the condition to not check it.',
  'routes.lb.groups.image.add': 'Add image condition',
  'routes.lb.groups.image.remove': 'Remove image condition',
  'routes.lb.groups.image.yes': 'Contains images',
  'routes.lb.groups.image.no': 'No image',
  'routes.lb.groups.imageShort': 'Has Image',
  // The list's status pill: a short yes / no, apart from the condition's
  // own labels above (which the editor's select shows).
  'routes.lb.groups.image.statusYes': 'Yes',
  'routes.lb.groups.image.statusNo': 'No',
  'routes.lb.groups.lengthUnit.tokens': 'Tokens',
  'routes.lb.groups.lengthUnit.bytes': 'Bytes',
  'routes.lb.groups.members': 'Targets',
  'routes.lb.groups.none': 'No groups',
  'routes.lb.groups.noMembers': 'No targets',
  'routes.lb.groups.name': 'Name',
  'routes.lb.ruleEditor.addTitle': 'Add routing rule',
  'routes.lb.ruleEditor.editTitle': 'Edit routing rule',
  'routes.lb.ruleEditor.otherTitle': 'Edit targets for other requests',
  'routes.lb.ruleEditor.otherHint':
    'Requests that match no rule use these primary targets.',
  'routes.lb.ruleEditor.delete': 'Delete rule',
  'routes.lb.ruleEditor.conditions': 'Request conditions',
  'routes.lb.ruleEditor.all': 'All conditions must match',
  'routes.lb.ruleEditor.addCondition': 'Add condition',
  'routes.lb.ruleEditor.remove': 'Remove condition {index}',
  'routes.lb.ruleEditor.if': 'If',
  'routes.lb.ruleEditor.and': 'And',
  'routes.lb.ruleEditor.content': 'Request content',
  'routes.lb.ruleEditor.tokens': 'Est. input tokens',
  'routes.lb.ruleEditor.bytes': 'Request body size',
  'routes.lb.ruleEditor.headerKey': 'Name, e.g. X-Plan',
  'routes.lb.ruleEditor.compare': 'Comparison',
  'routes.lb.ruleEditor.minimum': 'At least',
  'routes.lb.ruleEditor.maximum': 'At most',
  'routes.lb.ruleEditor.range': 'Range (inclusive)',
  'routes.lb.ruleEditor.targets': 'Use primary targets',
  'routes.lb.ruleEditor.multi':
    'Select one or more. The routing method picks one.',
  'routes.lb.ruleEditor.split': 'Expected split',
  'routes.lb.ruleEditor.policy': 'Active policy',
  'routes.lb.ruleEditor.share': 'Also use {target} for other requests',
  'routes.lb.ruleEditor.remaining': 'Other requests can go to {targets}.',
  'routes.lb.ruleEditor.invalidBound': 'Enter a whole number of 0 or greater.',
  'routes.lb.ruleEditor.needCondition': 'Add at least one condition.',
  'routes.lb.ruleEditor.needTarget': 'Select at least one primary target.',
  'routes.lb.ruleEditor.emptyDefault':
    'Keep at least one primary target for other requests.',
  'routes.lb.ruleEditor.noTargets': 'Add a primary target to this route first.',
  'routes.lb.groups.editTitle': 'Edit group',
  'routes.lb.groups.addTitle': 'Add group',
  'routes.lb.failoverRetries': 'Extra primary attempts',
  'routes.lb.failoverRetries.tips':
    'Maximum additional selections among eligible primary instances after an error. Excludes the initial attempt.',
  'routes.lb.fallbackFailoverRetries': 'Extra backup attempts',
  'routes.lb.fallbackFailoverRetries.tips':
    'Maximum number of other available backup instances to try after the first backup attempt.'
};
