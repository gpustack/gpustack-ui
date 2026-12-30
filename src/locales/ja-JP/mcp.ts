export default {
  'mcp.tools.sync.title': 'ツールを同期',
  'mcp.tools.sync.button': '同期',
  'mcp.tools.sync.apply': '変更を適用',
  'mcp.tools.sync.unreachable': 'アップストリーム MCP サービスに接続できません',
  'mcp.tools.sync.previewFailed':
    '同期のプレビューを読み込めませんでした。アップストリームに到達できることを確認してから再試行してください。',
  'mcp.tools.sync.hint':
    '新規ツールは既定で有効になり、アクセスはプロバイダーのポリシーに従います。アップストリームで削除されたツールは削除されず無効化されます。',
  'mcp.tools.sync.noChange': 'アップストリームと一致、変更なし。',
  'mcp.tools.sync.added': '追加',
  'mcp.tools.sync.schemaChanged': 'Schema 変更',
  'mcp.tools.sync.removed': '削除済み',
  'mcp.tools.column.enabled': '有効',
  'mcp.tools.policy.inherit': '継承（{policy}）',
  'mcp.tools.policy.follow': 'プロバイダーポリシーに従う',
  'mcp.tools.policy.follow.tips':
    '個別設定せず、MCP プロバイダーのアクセスポリシーを継承',
  'mcp.tools.policy.override': 'provider ポリシーを上書き',
  'mcp.tools.policy.inherited': 'provider ポリシーを継承',
  'mcp.tools.empty.hint':
    'ガバナンス対象ツールがありません。「同期」でアップストリームから取得してください。',
  'mcp.tools.manage': '管理',
  'mcp.builtin.tag': '組み込み',
  'mcp.builtin.cannotDelete': '組み込み MCP サービスは削除できません。',
  'mcp.button.add': 'MCP サーバーを追加',
  'mcp.table.slug': 'スラッグ',
  'mcp.table.endpoint': 'エンドポイント',
  'mcp.table.transport': 'トランスポート',
  'mcp.table.accessPolicy': 'アクセス ポリシー',
  'mcp.form.slug.tips':
    '/mcp/default/ 配下の URL セグメントです。小文字・数字・ハイフンのみ使用でき、先頭は英字にします。',
  'mcp.form.slug.immutable':
    'スラッグは公開パスであるため、作成後は変更できません。',
  'mcp.form.slug.invalid':
    'スラッグは小文字の英字で始まり、小文字・数字・ハイフンのみ使用できます（最大 63 文字）。',
  'mcp.form.endpoint.invalid':
    'エンドポイントは http:// または https:// で始まる必要があります',
  'mcp.form.authType': 'アップストリーム認証',
  'mcp.form.auth.token': 'トークン',
  'mcp.form.auth.username': 'ユーザー名',
  'mcp.form.auth.password': 'パスワード',
  'mcp.form.auth.headerName': 'ヘッダー名',
  'mcp.form.auth.headerValue': 'ヘッダー値',
  'mcp.form.auth.addHeader': 'ヘッダーを追加',
  'mcp.form.secret.placeholder': '空欄の場合は保存済みの値を維持します',
  'mcp.form.state': '統合方式',
  'mcp.form.state.enabled.tips':
    '自身のパスで提供しつつ、ツールを集約 Hub（/mcp-hub）に含めます。既定の選択です。',
  'mcp.form.state.direct.tips':
    '集約 Hub には含めません。クライアントは /mcp/default/{slug} に直接接続します。',
  'mcp.form.state.direct.tooltip':
    'ツールをサーバー自身のパスでのみ提供します。クライアントは /mcp/default/{slug} に直接接続し、集約 Hub（/mcp-hub）には含まれません。ステートレスな Hub が中継できないセッション必須のアップストリームや、集約 Hub に公開したくないサーバーに適しています。',
  'mcp.form.state.disabled.tips':
    '設定は保持されますが、ゲートウェイにも集約 Hub にも公開されません。',
  'mcp.form.probe': '接続テスト',
  'mcp.form.probe.success': '接続しました。{count} 個のツールを検出しました。',
  'mcp.form.probe.failed': '接続テストに失敗しました。',
  'mcp.form.probe.sessionRequired':
    'このアップストリームは MCP セッションを必要とするため、集約 Hub では中継できません。「直接」を選択するか、クライアントを自身のパスに直接接続してください。',
  'mcp.transport.streamable': 'Streamable HTTP',
  'mcp.transport.sse': 'SSE',
  'mcp.auth.none': 'なし',
  'mcp.auth.bearer': 'Bearer トークン',
  'mcp.auth.basic': 'Basic 認証',
  'mcp.auth.headers': 'カスタム ヘッダー',
  'mcp.table.state': '統合方式',
  'mcp.serverState.enabled': '集約',
  'mcp.serverState.direct': '直接',
  'mcp.serverState.disabled': '無効',
  'mcp.status.disabled': '無効',
  'mcp.status.notSynced': '未同期',
  'mcp.status.progressing': '処理中',
  'mcp.status.ready': '準備完了',
  'mcp.status.error': 'エラー',
  'mcp.status.notReady': '準備未了',
  'mcp.statusReason.syncing': 'ツールを同期中です',
  'mcp.statusReason.routePending': 'ゲートウェイのルート待機中',
  'mcp.statusReason.syncFailed': 'ツール同期に失敗しました',
  'mcp.statusReason.gatewayReconcileFailed': 'ゲートウェイの調整に失敗しました',
  'mcp.statusReason.sessionRequired':
    'アップストリームがセッションを要求します',
  'mcp.policy.public': '公開',
  'mcp.policy.authed': '認証済みユーザー',
  'mcp.policy.allowedPrincipals': '許可されたプリンシパル',
  'mcp.policy.owner': '組織オーナーのみ',
  'mcp.policy.admin': 'プラットフォーム管理者のみ',
  'mcp.detail.path': '公開パス',
  'mcp.detail.lastSynced': '最終同期',
  'mcp.detail.healthStatus': 'ヘルス状態',
  'mcp.detail.statusReason': '理由',
  'mcp.detail.session': 'セッション',
  'mcp.detail.session.required': '必須',
  'mcp.detail.session.notRequired': '不要',
  'mcp.detail.session.hubExcluded':
    'このサーバーは集約されていますがセッションを必要とし、ステートレスな集約 Hub（/mcp-hub）では中継できません。統合方式を「直接」に切り替えるか、クライアントを {path} に直接接続してください。',
  'mcp.detail.protocolVersion': 'プロトコルバージョン',
  'mcp.detail.authz': '認可方式',
  'mcp.detail.authz.delegated':
    'ツールは呼び出し元として実行されます。GPUStack は呼び出し元のロールに基づいて各呼び出しを認可します。アクセス権はサーバー側で強制され、ここでは編集できません。',
  'mcp.detail.info.title': '基本情報',
  'mcp.detail.tools.name': 'ツール名',
  'mcp.detail.tools.description': '説明',
  'mcp.detail.tools.search': 'ツールを検索',
  'mcp.detail.tools.schema': '入力スキーマ',
  'mcp.detail.tools.title': 'ツール',
  'mcp.detail.tools.failed': 'ツール一覧を読み込めませんでした。',
  'mcp.detail.tools.empty': 'このサーバーはツールを返しませんでした。',
  'mcp.detail.clientConfig.path': 'サーバー URL',
  'mcp.access.public.confirm.title': 'この MCP サーバーを公開にしますか？',
  'mcp.access.public.confirm.content':
    'ゲートウェイに到達できる人は誰でも、認証なしでこのサーバーとツールを呼び出せるようになります。',
  'mcp.tools.access.public.confirm.title': 'このツールを公開にしますか？',
  'mcp.tools.access.public.confirm.content':
    'ゲートウェイにアクセスできる人は誰でも、プロバイダーのポリシーに関係なく、認証なしでこのツールを呼び出せるようになります。',
  'noresult.mcp.title': 'MCP サーバーがありません',
  'noresult.mcp.subTitle':
    '外部 MCP サーバーを登録すると、ゲートウェイ経由で GPUStack 認証付きで公開できます。',
  'noresult.mcp.nofound': '一致する MCP サーバーがありません',
  'mcp.user.table.description': '説明',
  'mcp.user.button.viewTools': 'ツールを表示',
  'mcp.user.button.clientConfig': 'クライアント設定',
  'mcp.user.empty.title': '利用可能な MCP サーバーはありません',
  'mcp.user.empty.nofound': '一致する MCP サーバーがありません',
  'mcp.user.filter.nameOrSlug': '名前またはスラッグを検索',
  'mcp.detail.clientConfig.failed': 'クライアント設定を読み込めませんでした。',
  'mcp.detail.notFound': 'MCP サーバーが見つかりません',
  'mcp.detail.loadFailed': 'MCP サーバーを読み込めませんでした。',
  'mcp.clientConfig.modal.title': 'クライアント設定',
  'mcp.clientConfig.modal.info':
    '以下の設定を MCP クライアントに追加し、プレースホルダーを GPUStack API キーに置き換えてください。',
  'mcp.clientConfig.modal.publicInfo':
    'このサーバーへの接続に API キーは不要です。',
  'mcp.clientConfig.modal.upstreamNote':
    '上流の認証情報はゲートウェイが注入するため、ここには含まれません。',
  'mcp.clientConfig.modal.intro.claude':
    'Claude Desktop / Claude Code でこの MCP サーバーを利用します。',
  'mcp.clientConfig.modal.steps.claude.1':
    'Claude の設定を開く（Desktop：設定 → 開発者 → 設定を編集、Claude Code：~/.claude.json）',
  'mcp.clientConfig.modal.steps.claude.2':
    '下の設定を mcpServers にマージして保存し、Claude を再起動',
  'mcp.clientConfig.modal.intro.codex':
    'Codex CLI でこの MCP サーバーを利用します。',
  'mcp.clientConfig.modal.steps.codex.1':
    '下の設定を ~/.codex/config.toml に追記',
  'mcp.clientConfig.modal.intro.cursor':
    'Cursor IDE 内で直接ツールを呼び出せます。',
  'mcp.clientConfig.modal.steps.cursor.1':
    'Cursor Settings を開く（⇧+⌘+J / Ctrl+Shift+J）',
  'mcp.clientConfig.modal.steps.cursor.2':
    '"MCP Tools" タブで "New MCP Server" をクリック',
  'mcp.clientConfig.modal.steps.cursor.3':
    '下の設定を貼り付けて保存（Cmd+S / Ctrl+S）',
  'mcp.clientConfig.modal.intro.curl':
    'Streamable HTTP で接続します。このトランスポート対応の MCP クライアントなら利用可能です。',
  'mcp.clientConfig.modal.steps.curl.1':
    'サーバー URL と Authorization ヘッダーをクライアントに設定。下は initialize リクエストの例',
  'mcp.toolTest.title': 'ツールをテスト',
  'mcp.toolTest.run': '実行',
  'mcp.toolTest.result': '結果',
  'mcp.toolTest.success': '成功',
  'mcp.toolTest.failed': '失敗',
  'mcp.toolTest.jsonInvalid': '{name} は有効な JSON ではありません',
  'mcp.toolTest.noArguments': 'このツールには引数がありません。',
  'mcp.toolTest.errorReported':
    'ツールがエラーを返しました。下の結果を確認してください。',
  'mcp.playground.enter': '開く',
  'mcp.playground.selectTool': 'ツールを選択',
  'mcp.playground.tool': 'ツール',
  'mcp.playground.parameters': 'パラメータ',
  'mcp.playground.partialFailed':
    '一部のサービスでツールの読み込みに失敗しました：{names}',
  'mcp.playground.sessionRequired.hint':
    'これらの集約済みサーバーはセッションを必要とするため、集約 Hub にはツールが並びません。下の直接パスで実行するか、統合方式を「直接」に切り替えてください：',
  'mcp.playground.tab.hub': '集約 Hub',
  'mcp.playground.tab.direct': '直接接続サービス',
  'mcp.playground.direct.provider': 'プロバイダー',
  'mcp.playground.direct.selectProvider': 'プロバイダーを選択',
  'mcp.playground.direct.selectProvider.title': 'テストするサービスを選択',
  'mcp.playground.direct.selectProvider.subTitle':
    '右側でプロバイダーを選ぶと、その直接パス経由でツールを読み込みます。パラメータを入力してツールを呼び出せます。',
  'mcp.playground.direct.badge.aggregated': '集約中',
  'mcp.playground.direct.badge.directOnly': '直接のみ',
  'mcp.playground.direct.empty.title': '利用可能なサービスはありません',
  'mcp.playground.direct.empty.subTitle':
    '呼び出し可能な MCP サービスがここに表示されます。サービスを追加するかアクセス権を取得すると、直接接続パス経由でコードの表示やツールのテストができます。',
  'mcp.toolTest.resultPending': 'ツールを実行すると結果がここに表示されます。',
  'mcp.toolTest.rawJson': '生 JSON',
  'mcp.toolTest.rendered': '表示',
  'mcp.toolTest.block.image': '画像',
  'mcp.toolTest.block.audio': '音声',
  'mcp.toolTest.block.resource': 'リソース',
  'mcp.toolTest.block.text': 'テキスト',
  'mcp.clientConfig.modal.mode.connect': 'クライアント接続',
  'mcp.clientConfig.modal.mode.call': 'コードから呼び出す',
  'mcp.clientConfig.modal.call.intro':
    '上記のエンドポイントと API キーを使い、MCP プロトコル（JSON-RPC tools/call）でツールを直接呼び出します。',
  'mcp.clientConfig.modal.call.step1':
    'セッションを初期化し、レスポンスヘッダーから Mcp-Session-Id を取得',
  'mcp.clientConfig.modal.call.step2': 'セッション id を付けてツールを呼び出す',
  'mcp.clientConfig.modal.call.tip':
    'LLM にこれらのツールを自動で使わせたい場合は、Claude や Cursor などのクライアントで上記エンドポイントに接続してください。',
  'mcp.clientConfig.modal.hubInfo':
    '集約エンドポイント：1つのアドレスで、Hub が有効なすべてのサーバーのツールを検出・呼び出せます（ツール名に provider 接頭辞が付きます）。API キーには mcp スコープが必要です。',
  'mcp.clientConfig.modal.curl': 'cURL',
  'mcp.tools.drawer.title': 'ツールを表示'
};
