export default {
  'routes.lb.preview.and': 'かつ',
  'routes.lb.preview.count': 'ルール {count} 件',
  'routes.lb.preview.allTargets': '全リクエストに全プライマリを使用',
  'routes.lb.preview.subset': '全リクエストに {count} 件のプライマリを使用',
  'routes.lb.preview.others': 'その他のリクエスト',
  'routes.lb.preview.all': 'すべてのリクエスト',
  'routes.lb.preview.intro':
    '画像の有無、入力長、ヘッダーに応じてプライマリを指定します。',
  'routes.lb.preview.weightHint':
    '上から最初に一致したルールを使用します。比率はルール内の予測値です。',
  'routes.lb.preview.policyHint':
    '最初に一致したルールに {policy} を適用します。',
  'routes.lb.preview.undo': '元に戻す',
  'routes.lb.preview.add': 'ルールを追加',
  'routes.lb.preview.up': '上へ',
  'routes.lb.preview.down': '下へ',
  'routes.lb.preview.unused': 'リクエストを受け取らないプライマリ · {names}',
  'routes.lb.preview.duplicate':
    'ルール {n} は前の条件と重複するため一致しません。',
  'routes.lb.preview.title': '振り分けを試算',
  'routes.lb.preview.scope':
    '下書きで試算し、リクエストは送信しません。実際の負荷、セッション一致や判定サービスの応答は考慮しません。',
  'routes.lb.preview.text': 'テキスト',
  'routes.lb.preview.image': '画像あり',
  'routes.lb.preview.long': '長文',
  'routes.lb.preview.both': '長文と画像',
  'routes.lb.preview.custom': 'カスタム',
  'routes.lb.preview.unknown': '未計測',
  'routes.lb.preview.unavailable':
    '一致したすべてのプライマリが利用不可の場合を試す',
  'routes.lb.preview.noBackup': '予備なし',
  'routes.lb.preview.toBackup': 'プライマリ利用不可 · 予備 {target}',
  'routes.lb.preview.noRetry': '一致後は次のルールに進みません。',
  'routes.lb.preview.hit': 'ルール {n} に一致',
  'routes.lb.preview.errors': 'プライマリが {codes} を返した場合 · {target}',
  'routes.lb.preview.confirm': 'ルーティング方式の変更を確認',
  'routes.lb.preview.toPolicy':
    '保存するとすべての重みが 0 になり、選択したポリシーが適用されます。ルールは保持されます。',
  'routes.lb.preview.toWeight':
    '保存するとポリシープラグインの設定を削除し、重みを適用します。ルールは保持されます。',
  'routes.lb.preview.loadError':
    '設定を読み込めません。閉じて再度開いてください。',
  'routes.observe.primary': 'プライマリ',
  'routes.observe.backup': '予備',
  'routes.observe.local': 'ローカル {ready}/{total} 準備完了',
  'routes.observe.external': '外部 {enabled}/{total} 有効',
  'routes.observe.none': '未設定',
  'routes.observe.ready': '準備完了',
  'routes.observe.enabled': '有効',
  'routes.observe.unready': '未準備',
  'routes.observe.external_unverified':
    '外部は有効です。接続は実リクエストで確認します。',
  'routes.observe.externalWarning':
    'フォールバック時に外部プロバイダーへリクエストが送信される場合があります。',
  'routes.observe.invalid': '設定を確認',
  'routes.observe.empty': 'ターゲットなし',
  'routes.observe.no_primary': 'プライマリなし',
  'routes.observe.no_ready_target': '準備済みのターゲットなし',
  'routes.observe.primary_unready': 'プライマリ未準備',
  'routes.observe.primary_partial': '一部のプライマリが未準備',
  'routes.observe.backup_unready': '予備未準備',
  'routes.observe.status': 'ターゲット状態',
  'routes.observe.externalEnabled': '外部ターゲットあり',
  'routes.observe.notice': 'ターゲットの確認が必要なルート · {count} 件',
  'routes.observe.noBackup': '予備未設定',
  'routes.observe.noReports': 'リクエスト報告なし',
  'routes.observe.backupObserved': '予備を使用',
  'routes.observe.noBackupObserved': '予備の呼び出しなし',
  'routes.observe.latest': '最終 {time}',
  'routes.observe.limited': '集計上限に到達',
  'routes.observe.insufficient': 'データ不足',
  'routes.observe.hint.limited':
    '現在集計できません。しばらくしてから再試行してください。',
  'routes.observe.hint.insufficient':
    '呼び出し先の役割を判別できません。ターゲットの対応関係と最近の設定変更を確認してください。',
  'routes.observe.hint.attempts':
    '同じリクエストの利用報告が統合され、再試行や予備への呼び出しが記録に残らない場合があります。',
  'routes.observe.hint.partial':
    '一部のターゲットまたはリクエストは集計対象外です。確認できた件数のみ表示します。',
  'routes.observe.requests': '報告されたリクエスト',
  'routes.observe.backup_requests': '予備を使用',
  'routes.observe.backup_success': '予備の成功報告',
  'routes.observe.primary_success': '主の成功報告',
  'routes.observe.no_success': '成功報告なし',
  'routes.observe.latestPrimary': '主の最終呼び出し {time}',
  'routes.observe.latestBackup': '予備の最終呼び出し {time}',
  'routes.observe.trend': '毎分のリクエスト数',
  'routes.observe.targetCounts': '対象 {requests} 件 · 成功報告 {success} 件',
  'routes.observe.excluded': '識別できない {count} 件を除外',
  'routes.observe.scope':
    'リクエスト ID ごとに利用報告を集計します。複数のターゲットを使用したリクエストもあります。報告は遅延・欠落する場合があり、クライアント側の最終結果は確認できません。',
  'routes.observe.audit': 'リクエスト監査を表示',
  'routes.observe.auditScope':
    '日付とルートで絞り込みます。権限のある利用記録のみ表示されます。',
  'routes.observe.trace': 'デプロイのトレース',
  'routes.observe.window': '集計期間',
  'routes.observe.minutes': '直近{count}分',
  'routes.observe.viewMinutes': '直近{count}分を表示',
  'routes.observe.statistics': 'リクエスト統計',
  'routes.observe.outcomes': 'リクエスト結果の内訳',
  'routes.observe.hint.volume':
    'この期間は利用明細が多すぎるため、完全な統計を表示できません。',
  'routes.observe.hint.timeout':
    '集計がタイムアウトしました。更新して再試行してください。',
  'routes.observe.traffic': '直近15分',
  'routes.observe.details': 'ルートの稼働状況',
  'routes.observe.unavailable': 'ルート情報を取得できません',
  'routes.observe.partial': 'データ不完全',
  'routes.observe.asOf': '{time} 時点',
  'routes.observe.filter': 'すべてのルート',
  'routes.observe.filter.control': 'ターゲットの問題',
  'routes.observe.allRoutes': 'ルートを表示',
  'routes.observe.linkedRoutes': '関連ルートを表示',
  'routes.observe.clear': '連携フィルターを解除',
  'routes.observe.model': 'デプロイ',
  'routes.observe.provider': 'プロバイダー',
  'routes.observe.failover': 'フェイルオーバー',
  'routes.observe.fallbackHint':
    '既定では、主ターゲットが {codes} を返すと、利用可能な予備ターゲットに切り替えます。グループ内の再選択を設定している場合は、先に同じグループの他のターゲットを試します。',
  'routes.observe.refresh': '更新',
  'routes.observe.byTarget': 'ターゲット別',
  'routes.observe.primary_ready': 'プライマリ準備完了',
  'routes.observe.replicas': 'レプリカ {count}',
  'routes.observe.replicasHint':
    '準備完了数 / 期待数。同じ役割のデプロイと LoRA が共有するレプリカは一度だけ数えます。',
  'routes.perf.title': 'デプロイの性能',
  'routes.perf.window': '直近 15 分',
  'routes.perf.throughput': '平均出力スループット',
  'routes.perf.running': '実行中のリクエスト',
  'routes.perf.waiting': '待機中のリクエスト',
  'routes.perf.empty': 'このデプロイには性能データがありません。',
  'routes.title': 'ルート',
  'routes.button.add': 'ルートを追加',
  'routes.table.routeTargets': 'ルーティング先',
  'routes.table.traffic': 'トラフィックの割合',
  'routes.table.setAsFallback': 'フォールバックに設定',
  'routes.form.target.title': 'ルーティング先',
  'routes.form.target.add': 'ルーティング先を追加',
  'routes.form.target.fallback': '予備',
  'routes.form.target.addPrimary': 'プライマリを追加',
  'routes.form.target.addBackup': '予備を追加',
  'routes.form.target.unlimited': '制限なし',
  'routes.form.target.lastPrimary': 'プライマリを 1 件以上残してください。',
  'routes.form.target.swap': '予備と入れ替える',
  'routes.form.target.changeRoles': '切り替え先の確認',
  'routes.form.target.confirmSwitch': '変更を適用',
  'routes.form.target.removeTitle': 'ルーティング先を削除',
  'routes.form.target.swapWeighted':
    '{backup} が {name} のルールと重みを引き継ぎ、{name} が予備になります。',
  'routes.form.target.swapPolicy':
    '{backup} が {name} のルールを引き継ぎ、{name} が予備になります。',
  'routes.form.target.switchHint':
    '{name} は通常の振り分けから外れ、ルート全体の予備になります。',
  'routes.form.target.removePrimary':
    '{name} をルートから削除します。デプロイやプロバイダーには影響しません。',
  'routes.form.target.removeBackup':
    '{name} を削除すると、このルートに予備がなくなります。',
  'routes.form.target.allRequests': 'すべてのリクエスト',
  'routes.form.target.otherRequests': 'その他のリクエスト',
  'routes.form.target.affected': '影響を受けるリクエスト',
  'routes.form.target.needsPrimary':
    'まず次のリクエストに別のプライマリを割り当ててください。',
  'routes.form.target.noBackup': '予備は未設定です。',
  'routes.form.target.backupHint':
    '利用可能なプライマリがない場合やプライマリが {codes} を返した場合、既定で予備を試します。',
  'routes.form.target.backupRetry':
    'プライマリが利用できない場合は直接予備を試します。{codes} の場合は、まず条件に合う他のプライマリを試します。',
  'routes.form.target.reselectionHint':
    'プライマリと予備は別々に数えます。0 なら再選択しません。未試行の利用可能なインスタンスだけが対象です。',
  'routes.form.target.weight': '重み',
  'routes.form.target.remove': '削除',
  'routes.form.target.searchModel': 'モデルを検索または選択',
  'routes.form.target.model': 'モデル',
  'routes.form.metadata.title': 'メタデータ',
  'routes.form.metadata.add': 'メタデータを追加',
  'routes.table.label.fallback': 'フォールバック',
  'routes.form.metadata.size': 'サイズ',
  'routes.form.metadata.activeSize': 'アクティブサイズ',
  'routes.form.metadata.tags': 'タグ',
  'routes.form.metadata.maxTokens': '最大 Token 数',
  'routes.form.metadata.dimension': '次元数',
  'routes.form.metadata.license': 'ライセンス',
  'routes.form.metadata.releaseDate': 'リリース日',
  'routes.form.metadata.languages': '言語',
  'routes.form.metadata.icons': 'アイコン',
  'routes.form.metadata.uploadIcon': 'アイコンをアップロード',
  'routes.form.fallback.warning': '予備の変更は 1 分後に反映されます。',
  'routes.form.weight.tips':
    '正の整数を指定します。同じリクエストの候補となるプライマリ間で重みを比較します。',
  'routes.lb.routeBy': 'ルーティング方式',
  'routes.lb.showWeight': 'ポリシーの影響度を表示',
  'routes.lb.influence': '影響度',
  'routes.lb.sessionAffinity.summary':
    '同じセッションのリクエストには同じターゲットを優先します。',
  'routes.lb.leastLoad.summary':
    '処理中のリクエストが少ないインスタンスを優先します。',
  'routes.lb.systemone.summary':
    '判断サービスがタスクの要件とモデルの能力を基に評価します。',
  'routes.lb.sessionKeys.first': '最初に{source}を確認',
  'routes.lb.sessionKeys.count': 'キー {count} 件',
  'routes.lb.sessionKeys.source': 'キー {index} の取得元',
  'routes.lb.sessionKeys.key': 'セッションキー {index}',
  'routes.lb.sessionKeys.up': 'セッションキー {index} を上へ',
  'routes.lb.sessionKeys.down': 'セッションキー {index} を下へ',
  'routes.lb.systemone.criteria.count': 'モデル選択基準 {count} 件',
  'routes.lb.enablePolicy': 'ポリシーを有効化',
  'routes.lb.enablePolicy.tips':
    'オフ：各ターゲットに設定した重みで振り分けます。オン：下のポリシープラグインがターゲットを選び、何も有効でなければラウンドロビンです。',
  'routes.lb.showWeight.tips':
    '影響度はスコアの計算に使われます。トラフィックの割合は指定しません。',
  'routes.lb.routeBy.weight': 'ターゲットの重み',
  'routes.lb.routeBy.rr': 'Round Robin',
  'routes.lb.routeBy.rr.tips':
    'ポリシーが未設定のため、候補のインスタンスを順番に使います。',
  'routes.table.lbMode': 'ルーティング方式',
  'routes.lb.mode.weighted': 'ターゲット重み',
  'routes.lb.mode.policy': 'ポリシー',
  'routes.lb.form.mode.weighted': 'ターゲット重み',
  'routes.lb.form.mode.policy': 'ポリシー',
  'routes.lb.form.mode.weighted.tips':
    '条件に合うメインターゲットに重みで振り分けます。',
  'routes.lb.form.mode.policy.tips':
    '複数のポリシーを組み合わせて候補のインスタンスを評価できます。',
  'routes.lb.mode.invalid': '無効',
  'routes.lb.mode.invalid.tooltip':
    '重みが混在しています。このルートは利用できません — ゲートウェイはこのルートを提供しません。すべてのターゲットの重みを 0 超にするか、すべて 0 にしてください。',
  'routes.lb.sessionAffinity': 'セッションアフィニティ',
  'routes.lb.sessionAffinity.tips':
    'ヘッダーまたは本文のキーを順に確認し、同じセッションでは同じインスタンスを優先します。負荷、可用性、他のポリシーにより選択が変わることがあります。',
  'routes.lb.sessionKeys': 'セッションキー(順序あり、先頭一致)',
  'routes.lb.sessionKeys.source.header': 'ヘッダー',
  'routes.lb.sessionKeys.source.bodyKey': '本文のキー',
  'routes.lb.sessionKeys.keyPlaceholder': 'キー名(例: session-id)',
  'routes.lb.sessionKeys.add': 'セッションキーを追加',
  'routes.lb.sessionKeys.required':
    'セッションアフィニティを有効にする場合は少なくとも 1 つのセッションキーが必要です',
  'routes.lb.sessionKeys.keyRequired': 'キー名を入力してください',
  'routes.lb.leastLoad': '最小インフライトリクエスト',
  'routes.lb.leastLoad.tips':
    '処理中のリクエストが少ないインスタンスを優先します。カウンター共有時は全体、それ以外は現在のゲートウェイの負荷で評価します。',
  'routes.lb.weight.mixed':
    '重み付きモードではすべてのターゲットに 0 超の重みが必要です。ポリシールーティングを使用する場合は LB モードを切り替えてください。',
  'routes.form.target.maxRunningRequests': '最大同時リクエスト',
  'routes.form.target.maxRunningRequests.tips':
    '対象のインスタンスごとの同時リクエスト数の上限です。空欄は無制限です。カウンターを共有していない場合はゲートウェイごとに集計します。',
  'routes.form.target.setFallback': '予備に設定',
  'routes.form.target.advanced': '詳細設定',
  'routes.lb.systemone': '意思決定サービスルーティング',
  'routes.lb.systemone.tips':
    'タスクの難易度でターゲットをスコアリングします。各リクエスト(切り詰め後)はモデル選択の質問とともに Jev 互換意思決定サービスへ送られ、その回答が加重投票になります。意思決定の失敗、タイムアウト、または非 2xx 応答時は他のプラグインへサイレントにフォールバックします。',
  'routes.lb.systemone.provider': '意思決定サービス',
  'routes.lb.systemone.provider.tips':
    '意思決定サービスを選択:外部の TypeSafe プロバイダー、またはローカルにデプロイされた decision モデル(decision カテゴリの実行中のデプロイ)。',
  'routes.lb.systemone.provider.group.local': 'ローカルデプロイ',
  'routes.lb.systemone.provider.required': '意思決定サービスを選択してください',
  'routes.lb.systemone.provider.unset': '未設定',
  'routes.lb.systemone.instructions': '指示',
  'routes.lb.systemone.instructions.tips':
    '意思決定サービスに送るモデル選択の質問への追加ガイダンスです。',
  'routes.lb.systemone.instructions.required': '指示を入力してください',
  'routes.lb.systemone.criteria': 'モデル評価基準',
  'routes.lb.systemone.criteria.add': '評価基準を追加',
  'routes.lb.systemone.criteria.tips':
    'モデル名 → 能力の説明:意思決定サービスが各リクエストに適したモデルを選ぶための根拠です。',
  'routes.lb.systemone.criteria.generate': 'ターゲットから生成',
  'routes.lb.systemone.criteria.modelPlaceholder': 'モデル名',
  'routes.lb.systemone.criteria.descPlaceholder':
    '得意な処理（例：複雑な推論）',
  'routes.lb.systemone.criteria.required':
    'スマートルーティングを有効にする場合は評価基準を少なくとも 1 つ設定してください',
  'routes.lb.systemone.criteria.empty': '評価基準はまだありません',
  'routes.lb.systemone.criteria.nameRequired':
    'すべての評価基準にモデル名を入力してください',
  'routes.lb.systemone.criteria.valueRequired':
    'すべての評価基準に説明を入力してください',
  'routes.lb.systemone.criteria.duplicate':
    '評価基準のモデル名は重複できません',
  'routes.lb.groups.title': 'リクエストの振り分け',
  'routes.lb.groups.tips':
    '上から順にすべての条件を満たす最初のルールを使用します。一致しない場合は「その他のリクエスト」のプライマリを使用します。',
  'routes.lb.groups.add': 'グループを追加',
  'routes.lb.groups.remove': 'グループを削除',
  'routes.lb.groups.moveToEnd': '最後に移動',
  'routes.lb.groups.unnamed': '（無名）',
  'routes.lb.groups.default.tips':
    'default グループには条件がありません。他のどのグループにも一致しなかったリクエストを受け持ちます。編集はできず、削除のみ可能です。所属させるターゲットは、各ターゲットの「グループ」列で選択してください。',
  'routes.lb.groups.catchAllNotLast':
    'すべてのリクエストに一致できるのは最後のルールだけです。それより前のルールには条件を追加してください。',
  'routes.lb.groups.noMembersRequired':
    '「{name}」のプライマリを選択してください。',
  'routes.lb.groups.byModel': 'モデル名でグループ化',
  'routes.lb.groups.length': '長さ',
  'routes.lb.groups.context': 'コンテキスト長',
  'routes.lb.groups.context.tips':
    'リクエストのサイズがこの範囲内であることが条件です。リクエスト本文のバイト数、または推定プロンプトトークン数（バイト数からの換算ではなく、ゲートウェイがトークナイザーで計測した値）で測れます。ゲートウェイが計測しなかったリクエストは一致しません。空の側は判定されません。',
  'routes.lb.groups.context.add': 'コンテキスト条件を追加',
  'routes.lb.groups.context.remove': 'コンテキスト条件を削除',
  'routes.lb.groups.context.required':
    'コンテキスト条件の最小値または最大値の少なくとも一方を入力するか、条件を削除してください',
  'routes.lb.groups.context.type.bytes': 'バイト',
  'routes.lb.groups.context.type.tokens': 'トークン（推定）',
  'routes.lb.groups.nameRequired':
    'ルール ID がありません。ルート設定を確認してください。',
  'routes.lb.groups.nameInvalid':
    'ルール ID が無効です。ルート設定を確認してください。',
  'routes.lb.groups.duplicate':
    'ルール ID が重複しています。ルート設定を確認してください。',
  'routes.lb.groups.header': 'ヘッダー',
  'routes.lb.groups.header.tips':
    'リクエストヘッダーの条件です。すべて満たす必要があります。条件のないグループはすべてのリクエストに一致します。',
  'routes.lb.groups.header.add': 'ヘッダー条件を追加',
  'routes.lb.groups.header.remove': 'ヘッダー条件を削除',
  'routes.lb.groups.header.namePlaceholder': 'ヘッダー名、例: x-tenant',
  'routes.lb.groups.header.valuePlaceholder': '値',
  'routes.lb.groups.header.nameRequired':
    '各条件のヘッダー名を入力してください',
  'routes.lb.groups.header.valueRequired':
    '各ヘッダー条件の値を入力してください',
  'routes.lb.groups.match.exact': '完全一致',
  'routes.lb.groups.match.prefix': '前方一致',
  'routes.lb.groups.contextMin': '最小',
  'routes.lb.groups.contextMax': '最大',
  'routes.lb.groups.context.range':
    '最小コンテキスト長は最大コンテキスト長以下にしてください',
  'routes.lb.groups.tokens.range':
    '最小トークン数は最大トークン数以下にしてください',
  'routes.lb.groups.image': '画像コンテンツ',
  'routes.lb.groups.image.tips':
    'リクエストが画像部分を含むかどうか。「画像なし」も条件になります（テキスト専用プール）。チェックしない場合は条件を削除します。',
  'routes.lb.groups.image.add': '画像条件を追加',
  'routes.lb.groups.image.remove': '画像条件を削除',
  'routes.lb.groups.image.yes': '画像を含む',
  'routes.lb.groups.image.no': '画像なし',
  'routes.lb.groups.imageShort': '画像あり',
  // 一覧のステータスピル：短い あり / なし。エディタのセレクトが示す上の条件ラベルとは別。
  'routes.lb.groups.image.statusYes': 'あり',
  'routes.lb.groups.image.statusNo': 'なし',
  'routes.lb.groups.lengthUnit.tokens': 'Tokens',
  'routes.lb.groups.lengthUnit.bytes': 'Bytes',
  'routes.lb.groups.members': 'ターゲット',
  'routes.lb.groups.none': 'グループなし',
  'routes.lb.groups.noMembers': 'ターゲットなし',
  'routes.lb.groups.name': '名前',
  'routes.lb.ruleEditor.addTitle': '振り分けルールを追加',
  'routes.lb.ruleEditor.editTitle': '振り分けルールを編集',
  'routes.lb.ruleEditor.otherTitle': 'その他のリクエストの宛先を編集',
  'routes.lb.ruleEditor.otherHint':
    'どのルールにも一致しない場合、以下のプライマリターゲットを使います。',
  'routes.lb.ruleEditor.delete': 'ルールを削除',
  'routes.lb.ruleEditor.conditions': 'リクエストの条件',
  'routes.lb.ruleEditor.all': 'すべての条件に一致',
  'routes.lb.ruleEditor.addCondition': '条件を追加',
  'routes.lb.ruleEditor.remove': '条件 {index} を削除',
  'routes.lb.ruleEditor.if': '条件',
  'routes.lb.ruleEditor.and': 'かつ',
  'routes.lb.ruleEditor.content': 'リクエストの内容',
  'routes.lb.ruleEditor.tokens': '推定入力トークン数',
  'routes.lb.ruleEditor.bytes': 'リクエスト本文のサイズ',
  'routes.lb.ruleEditor.headerKey': '名前（例 X-Plan）',
  'routes.lb.ruleEditor.compare': '比較方法',
  'routes.lb.ruleEditor.minimum': '以上',
  'routes.lb.ruleEditor.maximum': '以下',
  'routes.lb.ruleEditor.range': '範囲（両端を含む）',
  'routes.lb.ruleEditor.targets': '使用するプライマリターゲット',
  'routes.lb.ruleEditor.multi':
    '複数選択時はルーティング方式に従って 1 つ選びます。',
  'routes.lb.ruleEditor.split': '想定配分',
  'routes.lb.ruleEditor.policy': '適用するポリシー',
  'routes.lb.ruleEditor.share': 'その他のリクエストにも {target} を使う',
  'routes.lb.ruleEditor.remaining':
    'その他のリクエストの宛先は {targets} です。',
  'routes.lb.ruleEditor.invalidBound': '0 以上の整数を入力してください。',
  'routes.lb.ruleEditor.needCondition': '条件を 1 つ以上追加してください。',
  'routes.lb.ruleEditor.needTarget':
    'プライマリターゲットを 1 つ以上選択してください。',
  'routes.lb.ruleEditor.emptyDefault':
    'その他のリクエスト用にプライマリターゲットを 1 つ以上残してください。',
  'routes.lb.ruleEditor.noTargets':
    '先にルートにプライマリターゲットを追加してください。',
  'routes.lb.groups.editTitle': 'グループを編集',
  'routes.lb.groups.addTitle': 'グループを追加',
  'routes.lb.failoverRetries': 'プライマリの再選択回数',
  'routes.lb.failoverRetries.tips':
    '失敗後に条件に合うプライマリを再選択する上限です。初回の試行は含みません。',
  'routes.lb.fallbackFailoverRetries': '予備の再選択回数',
  'routes.lb.fallbackFailoverRetries.tips':
    '初回の切り替え後に、他の利用可能な予備インスタンスを試す回数の上限です。'
};
