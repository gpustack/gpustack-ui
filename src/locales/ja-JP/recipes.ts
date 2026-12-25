export default {
  'models.recipe.contribute.action': 'レシピを提供',
  'models.recipe.contribute.title': 'GPUStack コミュニティにレシピを提供',
  'models.recipe.contribute.export':
    '共有する構成を選び、「YAML をエクスポート」をクリックします。',
  'models.recipe.contribute.review':
    'ファイルを確認し、認証情報、非公開モデル名、ローカルパス、内部アドレスを削除します。',
  'models.recipe.contribute.paste':
    'GitHub Issue フォームに YAML 全文を貼り付けます。ハードウェア環境やテスト結果も記載できます。',
  'models.recipe.contribute.notice':
    'Issue は公開されます。検証に合格すると、メンテナーがレビューするためのドラフト PR が自動作成されます。',
  'models.recipe.contribute.create': 'GitHub Issue を作成',
  'models.recipe.title': 'レシピ',
  'models.recipe.identifying': 'レシピを識別しています...',
  'models.recipe.waiting.model': 'モデルを選択するとレシピを検索します',
  'models.recipe.waiting.path': 'モデルパスを入力するとレシピを検索します',
  'models.recipe.none': 'このモデルのレシピが見つかりません',
  'models.recipe.search': 'レシピを検索',
  'models.recipe.backend': '推論バックエンド',
  'models.recipe.noVariants':
    'このモデルのチェックポイント向けの構成はありません。',
  'models.recipe.fit.matched': 'クラスターに一致',
  'models.recipe.fit.matched.tips':
    'デプロイ可能で、クラスターがこの構成の宣言するハードウェア条件を満たしています。',
  'models.recipe.fit.compatible': 'デプロイ可能',
  'models.recipe.fit.compatible.tips':
    'デプロイ可能ですが、この構成が宣言していないハードウェアです。',
  'models.recipe.fit.incompatible': 'デプロイ不可',
  'models.recipe.fit.incompatible.tips':
    'このクラスターにはデプロイできません。',
  'models.recipe.verification.upstream-verified': 'アップストリームで検証済み',
  'models.recipe.verification.upstream-supported': 'アップストリームでサポート',
  'models.recipe.verification.upstream-provided': 'アップストリーム提供',
  'models.recipe.verification.gpustack-verified': 'GPUStack で検証済み',
  'models.recipe.verification.upstream-verified.by': '{upstream} で検証済み',
  'models.recipe.verification.upstream-supported.by': '{upstream} でサポート',
  'models.recipe.verification.upstream-provided.by': '{upstream} 提供',
  'models.recipe.features': '機能',
  'models.recipe.notes': '注意事項',
  'models.recipe.apply': '適用',
  'models.recipe.from': '{source} より',
  'models.recipe.evaluating': 'クラスターを評価しています...',
  'models.recipe.gpus': '{label} × {count}',
  'models.recipe.verification.custom-provided': 'カスタム提供',
  'models.recipe.anyHardware': 'ハードウェア指定なし',
  'models.recipe.hardware': 'ハードウェア',
  'models.recipe.checkpoint': 'バリアント',
  'models.recipe.strategy': '戦略',
  'models.recipe.parallel.single': 'シングル GPU',
  'models.recipe.parallel.multiStage': 'マルチステージ',
  'models.recipe.parallel.tensor': 'テンソル並列',
  'models.recipe.parallel.pipeline': 'パイプライン並列',
  'models.recipe.parallel.data': 'データ並列',
  'models.recipe.parallel.prefillContext': 'プリフィルコンテキスト並列',
  'models.recipe.parallel.dataAttention': 'アテンションのデータ並列',
  'models.recipe.parallel.expert': 'エキスパート並列',
  'models.recipe.advanced': '詳細',
  'models.recipe.advanced.tips': 'パフォーマンスチューニング',
  'models.recipe.advanced.batchedTokens':
    'バッチのトークン予算。8192 がよく使われる値です',
  'models.recipe.advanced.numSeqs':
    'バッチあたりの最大同時シーケンス数。低いとレイテンシ重視、高いとスループット重視',
  'models.recipe.advanced.memoryUtilization':
    'KV キャッシュにより多くのメモリを割り当てます。共有 GPU では注意',
  'models.recipe.advanced.modelLen':
    'KV キャッシュに収まるサイズでコンテキスト長を自動設定',
  'models.recipe.preview.empty': '追加パラメーターなし',
  'models.recipe.preview.router': 'GPUStack が管理',
  'models.recipe.orientation.latency': 'レイテンシ重視',
  'models.recipe.orientation.throughput': 'スループット重視',
  'models.recipe.orientation.balanced': 'バランス',
  'models.recipe.orientation.production': '本番運用向け',
  'models.recipe.orientation.balanced.tips':
    '迷ったら、まずはこの設定をお試しください。応答速度と同時に処理できるリクエスト数のバランスを取ります。',
  'models.recipe.orientation.latency.tips':
    '少人数でのチャットやコード補完など、素早い応答が必要な場合に適しています。',
  'models.recipe.orientation.throughput.tips':
    '一括処理や多数の同時利用に適しています。毎秒の処理量を優先するため、個々の応答に時間がかかる場合があります。',
  'models.recipe.orientation.production.tips':
    '高負荷が続くサービス向けです。入力の処理と応答の生成にそれぞれ別の GPU が必要です。',
  'models.recipe.orientation.standard.tips':
    'モデルカタログの既定の設定を使用します。特定の性能目標に合わせた調整はありません。',
  'models.recipe.none.manual':
    'このモデルにはデプロイレシピがありません。以下で手動で設定してください。',
  'models.recipe.anyCard': '任意の GPU',
  'models.recipe.needsVendor':
    '{vendor} GPU が必要ですが、このクラスターにはありません。',
  'models.recipe.none.fit': 'このクラスターに適用できるレシピはありません',
  'models.recipe.needsModelScope':
    '起動時にダウンロードする {repos} は ModelScope にありません。',
  'models.recipe.needsMemory':
    'この構成には約 {required} GiB の GPU メモリが必要です。1 台のワーカーで利用できるのは最大 {available} GiB です。',
  'models.recipe.needsVersion':
    '{backend} {version} が必要ですが、このクラスターに該当するバージョンがありません。',
  'models.recipe.needsAnyVersion':
    'このクラスターには利用可能な {backend} バージョンがありません。',
  'models.recipe.offHardware':
    '{hardware} を持つワーカーがなく、このクラスターでは未検証です。',
  'models.recipe.gpusOnWorkers': '{workers} ワーカー × {label} × {count}',
  'models.recipe.needsWorkers':
    '{required} 台のワーカーにまたがりますが、このクラスターでこの GPU を持つワーカーは {available} 台です。',
  'models.recipe.needsGpusOnWorker':
    '1 台のワーカーにこの GPU が {gpus} 枚必要ですが、このクラスターにそのようなワーカーはありません。',
  'models.recipe.needsGpusOnWorkers':
    '{required} 台のワーカーそれぞれにこの GPU が {gpus} 枚必要ですが、このクラスターでそのようなワーカーは {available} 台です。',
  'models.recipe.needsMemoryWorkers':
    'この構成には約 {required} GiB の GPU メモリが必要です。{workers} 台のワーカーで利用できるのは合計で最大 {available} GiB です。',
  'models.recipe.needsMemoryForGpus':
    'この構成には約 {required} GiB の GPU メモリが必要です。1 台のワーカーで {gpus} 枚の GPU を使う場合、利用できるのは最大 {available} GiB です。',
  'models.recipe.needsMemoryForGpusOnWorkers':
    'この構成には約 {required} GiB の GPU メモリが必要です。{workers} 台のワーカーでそれぞれ {gpus} 枚の GPU を使う場合、利用できるのは合計で最大 {available} GiB です。',
  'models.recipe.offHardwareWorkers':
    '{hardware} を持つワーカーが {workers} 台未満のため、このクラスターでは未検証です。',
  'models.catalog.view.models': 'モデル',
  'models.catalog.view.recipes': 'レシピ',
  'models.recipe.manage.model': 'モデル',
  'models.recipe.manage.modelName': 'モデル名',
  'models.recipe.manage.modelNameTips':
    '既存のモデル名を入力すると構成はそのモデルに加わり、新しい名前を入力すると新しいモデルになります。新しいモデルはレシピにのみ表示されます。モデルカタログに表示するには、カタログのソースからそのモデルを追加してください。このバリアントをすでに含むモデルは自動で入力され、同じ構造のモデル（ファインチューニング元など）は候補として表示されます。',
  'models.recipe.manage.alike': '同じ構造',
  'models.recipe.manage.localPathTips':
    'サーバーまたはワーカー上のモデルのディレクトリ。保存時にハブではなくここから config.json を読み取ってモデルを識別するため、オフライン環境でローカルパスからデプロイしたモデルもこのモデルとして認識されます。',
  'models.recipe.manage.nameTaken':
    'このレシピには同じ名前の構成がすでにあります',
  'models.recipe.manage.displayName': '表示名',
  'models.recipe.manage.nameTips':
    '下で選んだモデルバリアント、ハードウェア、バックエンドから前半が作られ、後ろに入力する名前で区別します。',
  'models.recipe.manage.namePlaceholder': '名前（例: long-context）',
  'models.recipe.manage.version': 'バージョン要件',
  'models.recipe.manage.version.any': '任意のバージョン',
  'models.recipe.manage.version.atLeast': '以上',
  'models.recipe.manage.version.exactly': '一致',
  'models.recipe.manage.card': 'GPU を指定',
  'models.recipe.manage.vendor': 'GPU ベンダー',
  'models.recipe.manage.gpuModel': 'GPU モデル',
  'models.recipe.manage.gpuModelPlaceholder': 'GPU のモデルを選択または入力',
  'models.recipe.manage.gpuModelTips':
    'GPU 名に含まれる型番で、ベンダー名は含めません。H200 は H200 NVL や H200-SXM にも一致しますが、H20 には一致しません。',
  'models.recipe.manage.gpuCount': 'ワーカーあたりの GPU 数',
  'models.recipe.manage.workerCount': 'ワーカー数',
  'models.recipe.manage.features': '既定で有効な機能',
  'models.recipe.manage.pdFailed':
    '分離デプロイのオプションを読み込めませんでした。',
  'models.recipe.manage.pdMode': '転送方式',
  'models.recipe.manage.disaggregation': 'P/D と E/P/D の分離デプロイ',
  'models.recipe.manage.readyAll': 'すべてのレプリカの準備完了を待つ',
  'models.recipe.manage.recompute': 'KV の読み込み失敗時に再計算',
  'models.recipe.manage.pdTips':
    '各エンジンは上記の共有設定と個別の設定を使用します。投機的デコードは Prefill と Decode にのみ適用されます。Router と KV Conductor の設定は独立しています。',
  'models.recipe.manage.new': 'レシピを追加',
  'models.recipe.manage.add': '{name} に構成を追加',
  'models.recipe.manage.copy': '構成を複製',
  'models.recipe.manage.edit': '構成を編集',
  'models.recipe.manage.delete': '構成を削除',
  'models.recipe.manage.delete.confirm': '構成 {name} を削除しますか？',
  'models.recipe.manage.addAction': '構成を追加',
  'models.recipe.manage.verification': '検証',
  'models.recipe.manage.sourceColumn': 'ソース',
  'models.recipe.manage.filter.all': 'すべてのソース',
  'models.recipe.manage.community': 'コミュニティ',
  'models.recipe.manage.source.custom': 'カスタム',
  'models.recipe.manage.source.gpustack-catalog': 'GPUStack カタログ',
  'models.recipe.manage.source.custom-catalog': 'カスタムカタログ',
  'models.recipe.manage.noCard':
    'このレシピのモデルはカタログにないため、ここからはデプロイできません。',
  'models.recipe.manage.includeEnv': 'デプロイの環境変数を取り込む',
  'models.recipe.manage.loadFailed': 'デプロイレシピを読み込めませんでした。',
  'models.recipe.manage.changed':
    '構成が変更されました。更新された一覧を確認してください。',
  'models.recipe.manage.platform': 'すべての組織',
  'models.recipe.manage.visibility':
    '公開範囲は {scope} です。保存する前に、パラメーターと環境変数に認証情報が含まれていないか確認してください。',
  'models.recipe.manage.omittedRoleSettings':
    'カスタムイメージ、起動コマンド、マウント、配置ルール、共有キャッシュサービスは含まれません。保存前に各ロールの設定を確認してください。',
  'models.recipe.manage.saveFromDeployment': 'レシピとして保存',
  'models.recipe.manage.exportTips': 'エクスポートする構成を選択してください',
  'models.recipe.manage.import.tips':
    '「YAML をエクスポート」と同じ形式のレシピドキュメント。各構成はモデルのカスタムレシピに追加され、モデルに同名の構成がある場合は置き換えられます。',
  'models.recipe.manage.import.empty':
    'レシピドキュメントをアップロードまたは貼り付けてください',
  'models.recipe.manage.import.done': '{count} 件の構成をインポートしました',
  'models.recipe.generic': '汎用レシピ',
  'models.recipe.generic.tips':
    '任意のモデル向けの構成です。バックエンド、バージョン、パラメータのみを設定し、モデルはデプロイ時の選択のままです。',
  'models.recipe.manage.search': 'モデルまたはレシピを検索',
  'models.recipe.manage.verified': '検証済み',
  'models.recipe.manage.verifiedOnly': '検証済みのみ',
  'models.recipe.manage.anyModel': '任意のモデル',
  'models.recipe.manage.anyModelDeployTips':
    'このレシピは任意のモデルに適用できます。デプロイするには、先にモデルを選択してください。',
  'models.recipe.manage.scope.model': '特定のモデル',
  'models.recipe.manage.any': '任意',
  'models.recipe.manage.recipe': 'レシピ',
  'models.recipe.title.nodes': '×{count} ノード',
  'models.recipe.builder': 'レシピビルダー',
  'models.recipe.group.matched': 'このクラスタに適合',
  'models.recipe.group.others': 'その他のハードウェア',
  'models.recipe.group.showOthers':
    'その他のハードウェア向けレシピを表示（{count}）',
  'models.recipe.group.hideOthers': 'その他のハードウェア向けレシピを隠す',
  'models.recipe.adjusted': '{title}（調整済み）',
  'models.recipe.select.placeholder': 'レシピを選択'
};
