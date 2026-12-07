export default {
  'dashboard.overview.tokensHelp':
    '入力（キャッシュ入力を含む）+ 出力 Token。キャッシュは一度だけ計上します。',
  'dashboard.overview.requestsHelp':
    '使用量レポートのリクエスト数。ゲートウェイ全通信や一意なリクエスト ID の数ではありません。',
  'dashboard.overview.todayHelp':
    '現在の絞り込み範囲で、現地の午前0時から集計締切までの使用量。',
  'dashboard.overview.uncachedHelp':
    '入力 Token 合計からキャッシュ入力を引いた値。',
  'dashboard.overview.cachedHelp':
    '入力内のキャッシュ部分。入力合計と Token 合計に含まれます。',
  'dashboard.overview.outputHelp': 'モデルが生成した出力 Token。',
  'dashboard.overview.averageQpsHelp':
    '選択期間のリクエスト数を経過秒数で割ります。本日の残り時間は含みません。',
  'dashboard.overview.averageActivityHelp':
    '空のバケットと未完了バケットを含む、各バケットの一意ユーザー数の平均。',
  'dashboard.overview.bucketActivityHelp':
    'このバケット内で使用量のあるユーザーの ID 重複を除く人数。ログイン数や登録数ではありません。',
  'dashboard.overview.modelHelp':
    '使用量ページと同じくルート別に集計した上位 10 件とその他。ルートのない過去の使用量は Untracked と表示します。',
  'dashboard.overview.rankingHelp':
    '選択期間の指標順ランキング。割合の分母は期間全体の合計です。',
  'dashboard.overview.deploymentsHelp':
    '最大10件のアクティブデプロイを期間トークン使用量順（同値時は累計順）で表示。リソースとレプリカはデプロイ全体の値です。',
  'dashboard.overview.resourceHelp':
    'モデルインスタンスで宣言された割り当て量の合計。リアルタイム使用率ではありません。',
  'dashboard.overview.replicasHelp':
    'モデルインスタンス数。準備完了レプリカ数ではありません。外部モデルは N/A です。',
  'dashboard.overview.deploymentPeriodTokensHelp':
    '選択期間内のこのデプロイの入力＋出力トークン。ローカルデプロイはデプロイ ID で厳密に集計します。',
  'dashboard.overview.deploymentTokensHelp':
    '現在の絞り込み範囲の累積入力＋出力。期間フィルターには依存しません。',
  'dashboard.overview.unchanged': '変化なし',
  'dashboard.overview.period.24h': '過去24時間',
  'dashboard.overview.period.7d': '過去7日間',
  'dashboard.overview.period.30d': '過去30日間',
  'dashboard.overview.comparedWith.24h': '前の24時間と比較',
  'dashboard.overview.comparedWith.7d': '前の7日間と比較',
  'dashboard.overview.comparedWith.30d': '前の30日間と比較',
  'dashboard.overview.tokens': 'トークン使用量',
  'dashboard.overview.requests': 'リクエスト数',
  'dashboard.overview.activeUsers': 'アクティブユーザー',
  'dashboard.overview.cacheShare': 'キャッシュ入力比率',
  'dashboard.overview.today': '今日',
  'dashboard.overview.lifetime': '累計',
  'dashboard.overview.lifetimeHelp':
    '現在の絞り込み範囲の全記録使用量。今日と選択期間を含みます。',
  'dashboard.overview.activeHelp': '選択期間内の重複を除いたユーザー数',
  'dashboard.overview.cacheHelp': 'キャッシュ入力 / すべての入力トークン',
  'dashboard.overview.comparisonHelp':
    '選択期間だけ前にずらした同じ時刻の期間と比較します。',
  'dashboard.overview.cacheComparisonHelp':
    '選択期間だけ前にずらした同じ時刻の期間と比較します。キャッシュ比率の変化はパーセントポイントです。',
  'dashboard.overview.percentagePoints': 'pt',
  'dashboard.overview.new': '新規',
  'dashboard.overview.input': '入力',
  'dashboard.overview.uncachedInput': '未キャッシュ入力',
  'dashboard.overview.cachedInput': 'キャッシュ入力',
  'dashboard.overview.output': '出力',
  'dashboard.overview.requestTrend': 'リクエスト推移',
  'dashboard.overview.averageQps': '平均 QPS',
  'dashboard.overview.latestHour': '直近1時間',
  'dashboard.overview.todayActive': '今日のアクティブ数',
  'dashboard.overview.hourlyAverage': '時間平均',
  'dashboard.overview.dailyAverage': '日平均',
  'dashboard.overview.periodUnique': '期間内ユニーク数',
  'dashboard.overview.hourlyActivity': '時間別アクティブユーザー',
  'dashboard.overview.dailyActivity': '日別アクティブユーザー',
  'dashboard.overview.hourly': '時間別',
  'dashboard.overview.daily': '日別',
  'dashboard.overview.modelDistribution': 'モデル使用量分布',
  'dashboard.overview.viewMode': '表示切替',
  'dashboard.overview.distributionView': '分布',
  'dashboard.overview.trendView': '推移',
  'dashboard.overview.inputOutputLabel': '内訳',
  'dashboard.overview.inputOutputSummary': '入力 {input} · 出力 {output}',
  'dashboard.overview.inputOutputCachedSummary':
    '入力 {input}（キャッシュ {cached}%）· 出力 {output}',
  'dashboard.overview.otherModels': 'その他（{count} ルート）',
  'dashboard.overview.empty': 'この期間の使用量はありません',
  'dashboard.overview.user': 'ユーザー',
  'dashboard.overview.userTop10': 'ユーザー Top 10',
  'dashboard.overview.apiKeyTop10': 'API キー Top 10',
  'dashboard.overview.apiKeyOwner': '所有者: {user}',
  'dashboard.overview.userCount': '{count} アクティブユーザー',
  'dashboard.overview.viewUser': 'ユーザーの使用量を表示',
  'dashboard.overview.collapse': '閉じる',
  'dashboard.overview.rankingShowAll': '全 {count} 件を表示',
  'dashboard.overview.rankingShowTop5': '上位 5 件のみ表示',
  'dashboard.overview.periodTokens': '{period} トークン使用量',
  'dashboard.overview.cumulativeTokens': '累計トークン使用量',
  'dashboard.overview.name': '名前',
  'dashboard.overview.items': '{count} 件',
  'dashboard.overview.cluster': 'クラスター',
  'dashboard.overview.allClusters': 'すべてのクラスター',
  'dashboard.overview.refresh': '更新',
  'dashboard.overview.modelNotListed':
    'このモデルは現在のデプロイ一覧にありません。',
  'dashboard.overview.loadError': 'ダッシュボードを読み込めません',
  'dashboard.overview.retry': '再試行',
  'dashboard.overview.todayIncomplete': '今日のデータは集計中です',
  'dashboard.overview.clusterCoverage':
    '一部の過去の使用量にクラスター情報がありません。この画面には帰属を確認できる記録のみ含まれます。',
  'dashboard.overview.updated': '更新日時',
  'dashboard.overview.resources.title': 'リソースステータス概要',
  'dashboard.overview.resources.none': 'リソースなし',
  'dashboard.overview.resources.allReady': 'すべて準備完了',
  'dashboard.overview.resources.allOnline': 'すべてオンライン',
  'dashboard.overview.resources.allRunning': 'すべて実行中',
  'dashboard.overview.resources.gpusAllOfflineReason': '異常ワーカー由来',
  'dashboard.overview.resources.gpuUtilizationSummary':
    'GPU {gpu} · VRAM {vram}',
  'dashboard.overview.resources.gpuVramAllocation':
    'VRAM {allocated} / {total}',
  'dashboard.overview.resources.gpuVramAllocationUnavailable': 'VRAM —',
  'dashboard.overview.resources.gpuVramAllocationDetail':
    'VRAM 割当: {allocated} / {total} ({percent})',
  'dashboard.overview.resources.gpuVramAllocationHelp':
    '割当済み／総 VRAM は準備完了（Ready）ワーカーのみを集計対象とします（エラー・到達不能・未準備・メンテナンス中は除外）。',
  'dashboard.overview.resources.unhealthyBadge': '{count} 件異常',
  'dashboard.overview.resources.offlineBadge': '{count} オフライン',
  'dashboard.overview.resources.notReadyBadge': '{count} 未準備',
  'dashboard.overview.resources.clustersNotReadyTitle':
    '{count} クラスター未準備',
  'dashboard.overview.resources.workersUnhealthyTitle': '{count} ワーカー異常',
  'dashboard.overview.resources.gpusOfflineTitle': '{count} GPU オフライン',
  'dashboard.overview.resources.gpusOfflineHelp':
    'エラー・到達不能・未準備状態のワーカーに属する GPU 数です。',
  'dashboard.overview.resources.deploymentsUnhealthyTitle':
    '{count} デプロイメント異常',
  'dashboard.overview.resources.replicasUnhealthyTitle': '{count} レプリカ異常',
  'dashboard.overview.resources.moreItems': '他 {count} 件',
  'dashboard.overview.resources.viewList': '一覧を見る',
  'dashboard.overview.resourceState.ready': '準備完了',
  'dashboard.overview.resourceState.running': '実行中',
  'dashboard.overview.resourceState.online': 'オンライン',
  'dashboard.overview.resourceState.offline': 'オフライン',
  'dashboard.overview.resourceState.error': 'エラー',
  'dashboard.overview.resourceState.unreachable': '到達不能',
  'dashboard.overview.resourceState.not_ready': '未準備',
  'dashboard.overview.resourceState.partial': '一部稼働',
  'dashboard.overview.resourceState.pending': '待機中',
  'dashboard.overview.resourceState.provisioning': 'プロビジョニング中',
  'dashboard.overview.resourceState.provisioned': 'プロビジョニング済み',
  'dashboard.overview.resourceState.initializing': '初期化中',
  'dashboard.overview.resourceState.analyzing': '分析中',
  'dashboard.overview.resourceState.scheduled': 'スケジュール済み',
  'dashboard.overview.resourceState.downloading': 'ダウンロード中',
  'dashboard.overview.resourceState.starting': '起動中',
  'dashboard.overview.resourceState.maintenance': 'メンテナンス中',
  'dashboard.overview.resourceState.stopped': '停止済み',
  'dashboard.overview.resourceState.deleting': '削除中'
};
