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
    'Input (cache hits in parentheses) / output tokens; the bar shows their shares. An image request shows the images it produced and the pixels they cover instead.',
  'gateway.audit.col.images.tip': '{images} image(s) / {pixels} pixels',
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
  'gateway.audit.link': 'View audit'
};
