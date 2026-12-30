export default {
  'mcp.tools.sync.title': 'Sync Tools',
  'mcp.tools.sync.button': 'Sync',
  'mcp.tools.sync.apply': 'Apply Changes',
  'mcp.tools.sync.unreachable': 'Cannot reach the upstream MCP server',
  'mcp.tools.sync.previewFailed':
    'Could not preview the sync. Check that the upstream is reachable, then retry.',
  'mcp.tools.sync.hint':
    'New tools land enabled, gated by the provider policy; tools the upstream removes are marked disabled, not deleted.',
  'mcp.tools.sync.noChange': 'In sync with upstream; no changes.',
  'mcp.tools.sync.added': 'Added',
  'mcp.tools.sync.schemaChanged': 'Schema changed',
  'mcp.tools.sync.removed': 'Removed',
  'mcp.tools.column.enabled': 'Enabled',
  'mcp.tools.policy.inherit': 'Inherit ({policy})',
  'mcp.tools.policy.follow': 'Follow provider policy',
  'mcp.tools.policy.follow.tips':
    "No override; use the MCP provider's access policy",
  'mcp.tools.policy.override': 'Overrides the provider policy',
  'mcp.tools.policy.inherited': 'Inherits the provider policy',
  'mcp.tools.empty.hint':
    'No governed tools yet. Click Sync to pull from upstream.',
  'mcp.tools.manage': 'Manage',
  'mcp.builtin.tag': 'Built-in',
  'mcp.builtin.cannotDelete': 'The built-in MCP server cannot be deleted.',
  'mcp.button.add': 'Add MCP Server',
  'mcp.table.slug': 'Slug',
  'mcp.table.endpoint': 'Endpoint',
  'mcp.table.transport': 'Transport',
  'mcp.table.accessPolicy': 'Access Policy',
  'mcp.form.slug.tips':
    'URL segment under /mcp/default/. Lowercase letters, numbers and hyphens; starts with a letter.',
  'mcp.form.slug.immutable':
    'The slug is the public path and cannot be changed after creation.',
  'mcp.form.slug.invalid':
    'The slug must start with a lowercase letter and contain only lowercase letters, numbers, or hyphens (max 63 characters).',
  'mcp.form.endpoint.invalid':
    'The endpoint must start with http:// or https://',
  'mcp.form.authType': 'Upstream Authentication',
  'mcp.form.auth.token': 'Token',
  'mcp.form.auth.username': 'Username',
  'mcp.form.auth.password': 'Password',
  'mcp.form.auth.headerName': 'Header Name',
  'mcp.form.auth.headerValue': 'Header Value',
  'mcp.form.auth.addHeader': 'Add Header',
  'mcp.form.secret.placeholder':
    'Leave blank to keep the stored value unchanged',
  'mcp.form.state': 'Integration',
  'mcp.form.state.enabled.tips':
    'Serve the server on its own path and aggregate its tools into the hub (/mcp-hub). Default.',
  'mcp.form.state.direct.tips':
    'Not aggregated into the hub; clients connect directly via /mcp/default/{slug}.',
  'mcp.form.state.direct.tooltip':
    'Serve the tools only on the server’s own path: clients connect directly via /mcp/default/{slug} and nothing is aggregated into the hub (/mcp-hub). Use it for session-bound upstreams the stateless hub cannot carry, or for servers you do not want to expose through the aggregate hub.',
  'mcp.form.state.disabled.tips':
    'Keeps its configuration but is exposed neither on the gateway nor in the hub.',
  'mcp.form.probe': 'Test Connection',
  'mcp.form.probe.success': 'Connected. {count} tools discovered.',
  'mcp.form.probe.failed': 'Connection test failed.',
  'mcp.form.probe.sessionRequired':
    'This upstream requires an MCP session, so the aggregate hub cannot serve it. Prefer the Direct integration, or have clients connect to its own path.',
  'mcp.transport.streamable': 'Streamable HTTP',
  'mcp.transport.sse': 'SSE',
  'mcp.auth.none': 'None',
  'mcp.auth.bearer': 'Bearer Token',
  'mcp.auth.basic': 'Basic Auth',
  'mcp.auth.headers': 'Custom Headers',
  'mcp.table.state': 'Integration',
  'mcp.serverState.enabled': 'Aggregated',
  'mcp.serverState.direct': 'Direct',
  'mcp.serverState.disabled': 'Disabled',
  'mcp.status.disabled': 'Disabled',
  'mcp.status.notSynced': 'Not Synced',
  'mcp.status.progressing': 'Progressing',
  'mcp.status.ready': 'Ready',
  'mcp.status.error': 'Error',
  'mcp.status.notReady': 'Not Ready',
  'mcp.statusReason.syncing': 'Tools are syncing',
  'mcp.statusReason.routePending': 'Waiting for the gateway route',
  'mcp.statusReason.syncFailed': 'Tool sync failed',
  'mcp.statusReason.gatewayReconcileFailed': 'Gateway reconcile failed',
  'mcp.statusReason.sessionRequired': 'Upstream requires a session',
  'mcp.policy.public': 'Public',
  'mcp.policy.authed': 'Authenticated',
  'mcp.policy.allowedPrincipals': 'Allowed Principals',
  'mcp.policy.owner': 'Org owners only',
  'mcp.policy.admin': 'Platform admins only',
  'mcp.detail.path': 'Public Path',
  'mcp.detail.lastSynced': 'Last Synced',
  'mcp.detail.healthStatus': 'Health',
  'mcp.detail.statusReason': 'Reason',
  'mcp.detail.session': 'Session',
  'mcp.detail.session.required': 'Required',
  'mcp.detail.session.notRequired': 'Not required',
  'mcp.detail.session.hubExcluded':
    'This server is aggregated into the hub but requires a session, which the stateless hub cannot carry. Switch its integration to Direct, or have clients connect to it directly at {path}.',
  'mcp.detail.protocolVersion': 'Protocol Version',
  'mcp.detail.authz': 'Authorization',
  'mcp.detail.authz.delegated':
    "Tools run as the caller: GPUStack authorizes each call by the caller's role. Access is enforced by the server and cannot be edited here.",
  'mcp.detail.info.title': 'Details',
  'mcp.detail.tools.name': 'Name',
  'mcp.detail.tools.description': 'Description',
  'mcp.detail.tools.search': 'Search tools',
  'mcp.detail.tools.schema': 'Input schema',
  'mcp.detail.tools.title': 'Tools',
  'mcp.detail.tools.failed': 'Could not load the tool list.',
  'mcp.detail.tools.empty': 'No tools were returned by this server.',
  'mcp.detail.clientConfig.path': 'Server URL',
  'mcp.access.public.confirm.title': 'Make this MCP server public?',
  'mcp.access.public.confirm.content':
    'Anyone who can reach the gateway will be able to call this server and its tools without authenticating.',
  'mcp.tools.access.public.confirm.title': 'Make this tool public?',
  'mcp.tools.access.public.confirm.content':
    'Anyone who can reach the gateway will be able to call this tool without authenticating, whatever the provider policy says.',
  'noresult.mcp.title': 'No MCP servers',
  'noresult.mcp.subTitle':
    'Register an external MCP server to expose it through the gateway with GPUStack authentication.',
  'noresult.mcp.nofound': 'No matching MCP servers',
  'mcp.user.table.description': 'Description',
  'mcp.user.button.viewTools': 'View Tools',
  'mcp.user.button.clientConfig': 'Client Config',
  'mcp.user.empty.title': 'No MCP servers available',
  'mcp.user.empty.nofound': 'No matching MCP servers',
  'mcp.user.filter.nameOrSlug': 'Search name or slug',
  'mcp.detail.clientConfig.failed': 'Could not load the client configuration.',
  'mcp.detail.notFound': 'MCP server not found',
  'mcp.detail.loadFailed': 'Could not load the MCP server.',
  'mcp.clientConfig.modal.title': 'Client Configuration',
  'mcp.clientConfig.modal.info':
    'Add the following configuration to your MCP client and replace the placeholder with your GPUStack API key.',
  'mcp.clientConfig.modal.publicInfo':
    'Connecting to this server does not require an API key.',
  'mcp.clientConfig.modal.upstreamNote':
    'The upstream credential is injected by the gateway and is never included here.',
  'mcp.clientConfig.modal.intro.claude':
    'Use this MCP server in Claude Desktop / Claude Code.',
  'mcp.clientConfig.modal.steps.claude.1':
    'Open the Claude config (Desktop: Settings → Developer → Edit Config; Claude Code: ~/.claude.json)',
  'mcp.clientConfig.modal.steps.claude.2':
    'Merge the config below into mcpServers, save and restart Claude',
  'mcp.clientConfig.modal.intro.codex': 'Use this MCP server in Codex CLI.',
  'mcp.clientConfig.modal.steps.codex.1':
    'Append the config below to ~/.codex/config.toml',
  'mcp.clientConfig.modal.intro.cursor':
    'Call tools right inside Cursor IDE without leaving your editor.',
  'mcp.clientConfig.modal.steps.cursor.1':
    'Open Cursor Settings (⇧+⌘+J / Ctrl+Shift+J)',
  'mcp.clientConfig.modal.steps.cursor.2':
    'Go to the "MCP Tools" tab and click "New MCP Server"',
  'mcp.clientConfig.modal.steps.cursor.3':
    'Paste the config below and save (Cmd+S / Ctrl+S)',
  'mcp.clientConfig.modal.intro.curl':
    'Connect over Streamable HTTP, works with any MCP client that supports this transport.',
  'mcp.clientConfig.modal.steps.curl.1':
    'Use the server URL and Authorization header in your client; below is a sample initialize request',
  'mcp.toolTest.title': 'Test tool',
  'mcp.toolTest.run': 'Call Tool',
  'mcp.toolTest.result': 'Result',
  'mcp.toolTest.success': 'Success',
  'mcp.toolTest.failed': 'Failed',
  'mcp.toolTest.jsonInvalid': '{name} is not valid JSON',
  'mcp.toolTest.noArguments': 'This tool takes no arguments.',
  'mcp.toolTest.errorReported':
    'The tool reported an error; see the result below.',
  'mcp.playground.enter': 'Open',
  'mcp.playground.selectTool': 'Select a tool',
  'mcp.playground.tool': 'Tool',
  'mcp.playground.parameters': 'Parameters',
  'mcp.playground.partialFailed': 'Tools failed to load for: {names}',
  'mcp.playground.sessionRequired.hint':
    'These aggregated servers require a session, so the aggregate hub does not list their tools. Call them on their direct paths below, or switch them to Direct:',
  'mcp.playground.tab.hub': 'Aggregated Hub',
  'mcp.playground.tab.direct': 'Direct Services',
  'mcp.playground.direct.provider': 'Provider',
  'mcp.playground.direct.selectProvider': 'Select a provider',
  'mcp.playground.direct.selectProvider.title': 'Select a service to test',
  'mcp.playground.direct.selectProvider.subTitle':
    'Choose a provider on the right to load its tools over its direct path, then fill in the parameters and call a tool.',
  'mcp.playground.direct.badge.aggregated': 'In hub',
  'mcp.playground.direct.badge.directOnly': 'Direct only',
  'mcp.playground.direct.empty.title': 'No available servers',
  'mcp.playground.direct.empty.subTitle':
    'MCP servers you can call appear here. Add a server or get access to one, then test its tools over its direct path.',
  'mcp.toolTest.resultPending': 'Results appear here after you run the tool.',
  'mcp.toolTest.rawJson': 'Raw JSON',
  'mcp.toolTest.rendered': 'Rendered',
  'mcp.toolTest.block.image': 'Image',
  'mcp.toolTest.block.audio': 'Audio',
  'mcp.toolTest.block.resource': 'Resource',
  'mcp.toolTest.block.text': 'Text',
  'mcp.clientConfig.modal.mode.connect': 'Connect a client',
  'mcp.clientConfig.modal.mode.call': 'Call from code',
  'mcp.clientConfig.modal.call.intro':
    'Call tools directly over the MCP protocol (JSON-RPC tools/call) using the endpoint above and your API key.',
  'mcp.clientConfig.modal.call.step1':
    'Initialize the session and read Mcp-Session-Id from the response headers',
  'mcp.clientConfig.modal.call.step2': 'Call the tool with the session id',
  'mcp.clientConfig.modal.call.tip':
    'Want an LLM to use these tools automatically? Connect the endpoint above in a client such as Claude or Cursor.',
  'mcp.clientConfig.modal.hubInfo':
    'Aggregated endpoint: one address discovers and calls the tools of every server enabled for the hub, namespaced by provider. The API key needs the mcp scope.',
  'mcp.clientConfig.modal.curl': 'cURL',
  'mcp.tools.drawer.title': 'View Tools'
};
