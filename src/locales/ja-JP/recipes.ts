export default {
  'models.recipe.title': 'デプロイレシピ',
  'models.recipe.identifying': 'レシピを識別しています...',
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
  'models.recipe.features': '機能',
  'models.recipe.notes': '注意事項',
  'models.recipe.apply': '適用',
  'models.recipe.from': '{source} より',
  'models.recipe.evaluating': 'クラスターを評価しています...',
  'models.recipe.gpus': '{label} × {count}',
  'models.recipe.verification.custom-provided': 'カスタムカタログ提供',
  'models.recipe.anyHardware': 'ハードウェア指定なし',
  'models.recipe.hardware': 'ハードウェア',
  'models.recipe.checkpoint': 'バリアント',
  'models.recipe.strategy': '戦略',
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
  'models.recipe.none.manual':
    'このモデルにはデプロイレシピがありません。以下で手動で設定してください。',
  'models.recipe.anyCard': '任意の GPU',
  'models.recipe.needsVendor':
    '{vendor} GPU が必要ですが、このクラスターにはありません。',
  'models.recipe.none.fit': 'このクラスターに適用できるレシピはありません',
  'models.recipe.needsModelScope':
    '起動時にダウンロードする {repos} は ModelScope にありません。',
  'models.recipe.needsMemory':
    '約 {required} GB の GPU メモリが必要ですが、最大のワーカーは {available} GB です。',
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
    '約 {required} GB の GPU メモリが必要ですが、最大の {workers} 台のワーカーの合計は {available} GB です。',
  'models.recipe.offHardwareWorkers':
    '{hardware} を持つワーカーが {workers} 台未満のため、このクラスターでは未検証です。'
};
