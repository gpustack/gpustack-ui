export default {
  'routes.title': 'Routes',
  'routes.button.add': 'Add Route',
  'routes.table.routeTargets': 'Route Targets',
  'routes.table.traffic': 'Traffic Share',
  'routes.table.setAsFallback': 'Set as Fallback',
  'routes.form.target.title': 'Route Targets',
  'routes.form.target.add': 'Add Route Target',
  'routes.form.target.fallback': 'Fallback',
  'routes.form.target.weight': 'Weight',
  'routes.form.target.remove': 'Remove',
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
    'Changes to fallback route target take effect after one minute.',
  'routes.form.weight.tips': 'Target traffic weight.',
  'routes.lb.routeBy': 'Route By',
  'routes.lb.enablePolicy': 'Enable Policy',
  'routes.lb.enablePolicy.tips':
    'Off: traffic is split by the weights set on each target. On: targets are picked by the policy plugins below, or round-robin when none is enabled.',
  'routes.lb.showWeight': 'Show Policy Weight',
  'routes.lb.showWeight.tips':
    'When on, each policy card shows its weight. Weight sets how strongly a policy counts when the router picks a target: higher wins more often. Unset uses the server default.',
  'routes.lb.routeBy.weight': 'Target Weight',
  'routes.lb.routeBy.rr': 'Round Robin',
  'routes.lb.routeBy.rr.tips':
    'No policy is enabled: requests are spread round robin across the targets',
  'routes.table.lbMode': 'Route By',
  'routes.lb.mode.weighted': 'Target Weight',
  'routes.lb.mode.policy': 'Policy',
  // Form-mode labels live apart from the list badges: the form asks for the
  // user's intent (routing method), the list shows the server-derived result
  // (weighted / policy / invalid).
  'routes.lb.form.mode.weighted': 'Target Weight',
  'routes.lb.form.mode.policy': 'Policy',
  'routes.lb.form.mode.weighted.tips':
    'Split traffic across targets by weight; every target must have a weight greater than 0.',
  'routes.lb.form.mode.policy.tips':
    'Targets are picked by the enabled policy plugins (Policy), or round-robin when none is enabled.',
  'routes.lb.mode.invalid': 'Invalid',
  'routes.lb.mode.invalid.tooltip':
    'Mixed weights detected: this route is unavailable — the gateway refuses to serve it. Set every target weight to >0, or all to 0.',
  'routes.lb.sessionAffinity': 'Session Affinity',
  'routes.lb.sessionAffinity.tips':
    'Route requests of the same session to the same target; sessions are identified by an ordered key chain (header or body key).',
  'routes.lb.sessionKeys': 'Session Keys (Ordered, First Match Wins)',
  'routes.lb.sessionKeys.source.header': 'Header',
  'routes.lb.sessionKeys.source.bodyKey': 'Body Key',
  'routes.lb.sessionKeys.keyPlaceholder': 'Key name, e.g. session-id',
  'routes.lb.sessionKeys.add': 'Add session key',
  'routes.lb.sessionKeys.required':
    'At least one session key is required when session affinity is enabled',
  'routes.lb.sessionKeys.empty': 'No session keys yet',
  'routes.lb.sessionKeys.keyRequired': 'Please enter a key name',
  'routes.lb.leastLoad': 'Least Inflight Request',
  'routes.lb.leastLoad.tips':
    'Score targets by their number of inflight requests and prefer routing requests to the target with the fewest inflight requests.',
  'routes.lb.influence': 'Weight',
  'routes.lb.weight.mixed':
    'Weighted mode requires every target to have a weight greater than 0. To use policy routing, switch the LB mode.',
  'routes.form.target.maxRunningRequests': 'Max Inflight',
  'routes.form.target.maxRunningRequests.tips':
    'The most requests one instance of this target serves at once; empty means no limit.',
  'routes.form.target.setFallback': 'Set',
  'routes.form.target.setFallback.tips':
    'Make this target the fallback: it moves to the bottom of the list.',
  'routes.form.target.advanced': 'Advanced',
  'routes.form.target.setFallback.pending':
    'Pick a model or provider for this target first',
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
    'Capability description, e.g. strongest reasoner / cheap and fast',
  'routes.lb.systemone.criteria.required':
    'At least one model criterion is required when smart routing is enabled',
  'routes.lb.systemone.criteria.empty': 'No criteria yet',
  'routes.lb.systemone.criteria.nameRequired':
    'Please enter the model name for every criterion',
  'routes.lb.systemone.criteria.valueRequired':
    'Please fill in the description for every model criterion',
  'routes.lb.systemone.criteria.duplicate':
    'Model names in criteria must be unique',
  'routes.lb.groups.title': 'Target Groups',
  'routes.lb.groups.tips':
    'Narrow the candidate targets per request before policy plugins apply. The first group whose conditions all match wins and keeps only the targets that list its name. Enabling it starts from a `default` group, kept last as the catch-all for requests no other group matched.',
  'routes.lb.groups.add': 'Add group',
  'routes.lb.groups.edit': 'Edit',
  'routes.lb.groups.remove': 'Remove group',
  'routes.lb.groups.unnamed': '(unnamed)',
  'routes.lb.groups.default.tips':
    "The default group has no conditions: it takes every request no other group matched. It cannot be edited, only removed; pick the targets that belong to it in each target's Target Groups.",
  'routes.lb.groups.default.reserved':
    'The name "default" is reserved for the catch-all group the section starts with; choose another name.',
  'routes.lb.groups.catchAllNotLast':
    'A group without conditions matches every request and shadows the groups after it. Only the last group may have none; add a condition to this one.',
  'routes.lb.groups.noMembersRequired':
    'Group "{name}" has no target. Pick the targets that belong to it in each target\'s Groups, or remove the group: a group no target belongs to is not kept.',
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
  'routes.lb.groups.nameRequired': 'Please enter a name for every group',
  'routes.lb.groups.nameInvalid':
    'Group names must start with a letter and contain only lowercase letters, digits and hyphens (63 characters max)',
  'routes.lb.groups.duplicate': 'Group names must be unique',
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
  'routes.lb.groups.match': 'Match',
  'routes.lb.groups.members': 'Targets',
  'routes.lb.groups.none': 'No groups',
  'routes.lb.groups.noMembers': 'No targets',
  'routes.lb.groups.name': 'Name',
  'routes.lb.groups.namePlaceholder':
    'Lowercase letters, digits and hyphens, e.g. premium',
  'routes.lb.groups.editTitle': 'Edit group',
  'routes.lb.groups.addTitle': 'Add group',
  'routes.lb.failoverRetries': 'In-group Failover Target Re-selections',
  'routes.lb.failoverRetries.tips':
    "How many times a request that failed on a target may be moved to another target of its group. 0 by default: the request is answered after the first attempt and moves on to the fallback target. A target is never tried twice, so the limit is also bounded by the group's size.",
  'routes.lb.fallbackFailoverRetries': 'Fallback Failover Target Re-selections',
  'routes.lb.fallbackFailoverRetries.tips':
    'The same limit for the fallback target, counted on its own once the request reaches it, whatever the in-group limit spent. 0 (the default) tries the fallback target once.',
  'routes.form.target.inGroups': 'Groups',
  'routes.form.target.inGroups.tips':
    'Click to choose the groups this target belongs to',
  'routes.form.target.inGroups.add': 'Add group',
  'routes.form.target.inGroups.allJoined': 'All groups joined',
  'routes.form.target.inGroups.ungrouped':
    'Not in any group: never selected while groups are defined',
  'routes.form.target.inGroups.fallback':
    'The fallback target is not routed through groups: it is tried when the other targets fail',
  'routes.form.target.fallbackShort': 'Fallback'
};
