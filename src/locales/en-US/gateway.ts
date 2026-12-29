export default {
  'gateway.comingSoon.title': 'Coming soon',
  'gateway.comingSoon.subtitle':
    '{name} is under development. This page will appear here once it is ready.',

  // --- Gateway > Audit: the per-request audit list ---
  'gateway.audit.filter.caller': 'User / API Key',
  'gateway.audit.filter.route': 'Route',
  'gateway.audit.filter.model': 'Model',
  'gateway.audit.filter.provider': 'Provider',
  'gateway.audit.filter.cluster': 'Cluster',
  'gateway.audit.filter.method': 'Method',
  'gateway.audit.filter.uri': 'URI (* and ? are wildcards)',
  'gateway.audit.filter.tagValue': 'Value (* and ? are wildcards)',
  'gateway.audit.filter.tag': 'Filter by tag',
  'gateway.audit.filter.tagTruncated':
    'Only some of the tags in range are listed. Any value can still be typed to filter on.',
  'gateway.audit.requestId': 'Request ID',
  'gateway.audit.col.tags': 'Tags',
  'gateway.audit.col.request': 'Request',
  'gateway.audit.col.uri': 'URI',
  'gateway.audit.col.status': 'Status',
  'gateway.audit.apiKey': 'API Key: {name}',
  'gateway.audit.apiKeyDeleted': 'Deleted · API Key: {name}',
  'gateway.audit.col.caller': 'Caller',
  'gateway.audit.col.route': 'Route',
  'gateway.audit.col.modelProvider': 'Model / Provider',
  'gateway.audit.col.tokens': 'Usage',
  'gateway.audit.col.tokens.shares':
    'Input (uncached) {input} · Cache hit {cached} · Output {output}',
  'gateway.audit.col.tokens.tip':
    'Input (cache hits in parentheses) / output tokens; the bar shows their shares. Media requests show native units instead (images/pixels, videos/duration, TTS characters, or STT duration).',
  'gateway.audit.col.images.tip': '{images} image(s) / {pixels} pixels',
  'gateway.audit.col.videos.tip': '{videos} video(s) / {seconds}s',
  'gateway.audit.col.videosWithSize.tip':
    '{videos} video(s) / {seconds}s · {width}×{height}',
  'gateway.audit.col.audioSpeech.tip': 'TTS: {characters} character(s)',
  'gateway.audit.col.audioTranscription.tip': 'STT: {seconds}s',
  'gateway.audit.col.duration': 'Duration',
  'gateway.audit.col.duration.tip':
    'Request duration / {ttft} (time to the first response chunk); the second line is {tps} (decode speed, tokens after the first per second). Streaming figures only.',
  'gateway.audit.col.tps': 'tokens/s',
  'gateway.audit.col.ttft.tip':
    '{ttft}: the time from the request arriving to the first response chunk. Streaming requests only.',
  'gateway.audit.col.ttft': 'TTFT',
  'gateway.audit.upstreamResponseId': 'Response ID: {id}',
  'gateway.audit.provider': 'Provider: {name}',
  'gateway.audit.cluster': 'Cluster: {name}',
  'gateway.audit.status.allOf': 'All {status}',
  'gateway.audit.status.ok': 'Succeeded',
  'gateway.audit.status.failed': 'Failed',
  'gateway.audit.archived': 'Archived',
  'gateway.audit.link': 'View audit',

  // --- Gateway > Priority Classes: what a request priority is granted as ---
  'gateway.priorityClasses.add': 'Add Class',
  'gateway.priorityClasses.edit': 'Edit Class',
  'gateway.priorityClasses.delete.tips':
    'A class still granted to a user or an API key cannot be deleted; reassign them first.',
  'gateway.priorityClasses.filter.name': 'Search by name',
  'gateway.priorityClasses.builtin': 'Built-in',
  'gateway.priorityClasses.table.name': 'Class',
  'gateway.priorityClasses.table.value': 'Value',
  'gateway.priorityClasses.form.rule.name':
    'Start with a lowercase letter; use only a-z, 0-9, - or _, up to 32 characters.',
  'gateway.priorityClasses.form.name.placeholder': 'lowercase, e.g. realtime',
  'gateway.priorityClasses.form.value.description':
    'From -100 to 100; a larger value is more urgent, 0 is the baseline. Each value belongs to one class only.',
  'gateway.priorityClasses.default': 'Default',
  'gateway.priorityClasses.setDefault': 'Set as default',
  'gateway.priorityClasses.builtin.urgent':
    'Front of the queue: interactive requests that must go ahead of everything. Grant only where truly needed.',
  'gateway.priorityClasses.builtin.elevated':
    'Above the baseline: latency-sensitive online services.',
  'gateway.priorityClasses.builtin.baseline':
    'The baseline: requests without a priority run here, and it is what a new user is given.',
  'gateway.priorityClasses.builtin.deferred':
    'Below the baseline: requests that can wait their turn.'
};
