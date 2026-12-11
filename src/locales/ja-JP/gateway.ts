export default {
  'gateway.comingSoon.title': '近日公開',
  'gateway.comingSoon.subtitle':
    '{name}は開発中です。準備が整い次第、このページに表示されます。',

  // --- Gateway > Audit: the per-request audit list ---
  'gateway.audit.filter.caller': 'ユーザー / API キー',
  'gateway.audit.filter.route': 'ルート',
  'gateway.audit.filter.model': 'モデル',
  'gateway.audit.filter.provider': 'プロバイダー',
  'gateway.audit.filter.cluster': 'クラスター',
  'gateway.audit.filter.method': 'メソッド',
  'gateway.audit.filter.uri': 'URI（* と ? はワイルドカード）',
  'gateway.audit.filter.tagValue': '値（* と ? はワイルドカード）',
  'gateway.audit.filter.tag': 'タグで絞り込み',
  'gateway.audit.filter.tagTruncated':
    '期間内のタグの一部のみ表示されています。任意の値を入力して絞り込むこともできます。',
  'gateway.audit.requestId': 'リクエスト ID',
  'gateway.audit.col.tags': 'タグ',
  'gateway.audit.col.request': 'リクエスト',
  'gateway.audit.col.uri': 'URI',
  'gateway.audit.col.status': 'ステータス',
  'gateway.audit.apiKey': 'API キー：{name}',
  'gateway.audit.apiKeyDeleted': '削除済み · API キー：{name}',
  'gateway.audit.col.caller': '呼び出し元',
  'gateway.audit.col.route': 'ルート',
  'gateway.audit.col.modelProvider': 'モデル / プロバイダー',
  'gateway.audit.col.tokens': '使用量',
  'gateway.audit.col.tokens.shares':
    '入力（キャッシュ外）{input} · キャッシュヒット {cached} · 出力 {output}',
  'gateway.audit.col.tokens.tip':
    '入力（括弧内はキャッシュヒット）/ 出力トークン。バーは割合です。画像生成リクエストでは、生成枚数とピクセル数を表示します。',
  'gateway.audit.col.images.tip': '{images} 枚の画像 / {pixels} ピクセル',
  'gateway.audit.col.duration': '所要時間',
  'gateway.audit.col.duration.tip':
    'リクエスト時間 / {ttft}（最初のレスポンスまでの時間）。2 行目は {tps}（デコード速度、最初のトークン以降の毎秒トークン数）。ストリーミングの数値のみ。',
  'gateway.audit.col.tps': 'tokens/s',
  'gateway.audit.col.ttft.tip':
    '{ttft}：リクエスト到着から最初のレスポンス chunk までの時間。ストリーミングリクエストのみ。',
  'gateway.audit.col.ttft': 'TTFT',
  'gateway.audit.upstreamResponseId': 'レスポンス ID: {id}',
  'gateway.audit.provider': 'プロバイダー：{name}',
  'gateway.audit.cluster': 'クラスター: {name}',
  'gateway.audit.status.allOf': '{status}すべて',
  'gateway.audit.status.ok': '成功',
  'gateway.audit.status.failed': '失敗',
  'gateway.audit.archived': 'アーカイブ済み',
  'gateway.audit.link': '監査を表示'
};
