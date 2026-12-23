export default {
  'modelMonitoring.actualRunning': '実行中の構成',
  'modelMonitoring.pdNoRunningPlan':
    '現在、表示できる実行中の PD プランはありません。',
  'modelMonitoring.encoder.title': 'Encoder',
  'modelMonitoring.encoder.help':
    '選択した期間の画像処理リクエストと工程ごとのレイテンシーを表示します。各工程のパーセンタイルは個別に集計されます。',
  'modelMonitoring.encoder.noMetrics':
    '選択した期間に利用可能な Encoder メトリクスがありません。',
  'modelMonitoring.metric.encoder_requests': 'エンコードリクエスト率',
  'modelMonitoring.metric.encoder_pending_requests':
    '処理待ちのエンコードリクエスト',
  'modelMonitoring.metric.encoder_queue_wait': 'Encoder キュー待ち時間',
  'modelMonitoring.metric.encoder_preprocess': '画像の前処理時間',
  'modelMonitoring.metric.encoder_forward': 'Encoder モデルの推論時間',
  'modelMonitoring.metric.encoder_transfer': 'Encoder → Prefill 転送時間',
  'modelMonitoring.metric.encoder_e2e': 'Encoder リクエストのレイテンシー',
  'modelMonitoring.metric.encoder_cache_hit_rate': '画像キャッシュヒット率',
  'modelMonitoring.pd.kvConductorResponsibility':
    'Prefill が発行する KV イベントを索引化します',
  'modelMonitoring.pd.routerInflight': '処理中のリクエスト',
  'modelMonitoring.pd.dpRank': 'DP ランク',
  'modelMonitoring.pd.routerLoad': '負荷スコア',
  'modelMonitoring.kvConductor.title': 'KV Conductor',
  'modelMonitoring.kvConductor.help':
    'ヘルス状態と Prefill の登録は最新のスナップショットに基づきます。インデックスの推移には選択した期間が適用されます。',
  'modelMonitoring.kvConductor.sampledAt': 'サンプル時刻',
  'modelMonitoring.kvConductor.registeredPrefills':
    '登録済み Prefill インスタンス数',
  'modelMonitoring.kvConductor.registeredDP': '登録済み DP ランク数',
  'modelMonitoring.kvConductor.indexBlocks': 'インデックス済み KV ブロック数',
  'modelMonitoring.kvConductor.status.stale': '古いサンプル',
  'modelMonitoring.kvConductor.status.unavailable': 'サンプルを取得できません',
  'modelMonitoring.kvConductor.noInstances':
    'KV Conductor インスタンスがありません。',
  'modelMonitoring.kvConductor.indexHistory': 'KV インデックスのサイズ',
  'modelMonitoring.kvConductor.indexHistoryHelp':
    '各サンプル時刻にインデックスに登録されていた KV ブロック数です。集約ビューでは各 Conductor インスタンスの取得可能な値を合計します。',
  'modelMonitoring.kvConductor.publishers': 'Prefill パブリッシャー',
  'modelMonitoring.kvConductor.prefillInstance': 'Prefill インスタンス',
  'modelMonitoring.kvConductor.eventEndpoint': 'KV イベントエンドポイント',
  'modelMonitoring.kvConductor.registration': '登録状態',
  'modelMonitoring.kvConductor.registration.registered': '登録済み',
  'modelMonitoring.kvConductor.registration.unregistered': '未登録',
  'modelMonitoring.kvConductor.noPublishers':
    'Prefill パブリッシャーの情報がありません。',
  'modelMonitoring.pd.encoderResponsibility': '画像入力のエンコード',
  'modelMonitoring.latencyStatistics': 'レイテンシ統計',
  'modelMonitoring.latencyStatisticsHelp':
    '監視のすべてのレイテンシ図で統計量を複数選択できます。最低 1 項目を選択し、インスタンス別表示にも適用します。Avg のみ対応する指標は Avg を維持します。元データは変更しません。',
  'modelMonitoring.fixedAverageStatistics':
    'この指標は Avg のみに対応し、分位数を選んでも平均値を表示します。',
  'modelMonitoring.state.statistic_not_supported':
    'この指標は選択した統計量に対応していません。',
  'modelMonitoring.pd.requestTiming': 'リクエスト時間の比較',
  'modelMonitoring.pd.timingQueue': 'キュー待機',
  'modelMonitoring.pd.timingPrefill': 'Prefill 段階',
  'modelMonitoring.pd.timingDecode': 'Decode 生成',
  'modelMonitoring.pd.timingRequest': 'ローカル全体',
  'modelMonitoring.pd.timingHelp':
    '同じ役割の待機、処理／生成段階、ローカル全体を同じ統計量で比較します。全体の時間はより広い区間を含み、曲線は加算できる内訳ではありません。分位数の差で待機を計算せず、非対応の段階は省略し、欠測は 0 にしません。',
  'modelMonitoring.pd.completionDuration': 'KV 転送完了時間',
  'modelMonitoring.pd.completionHelp':
    '転送開始から完了報告までの時間です。送信登録とバックエンド待機を含み、純粋な通信時間や TTFT ではありません。NIXL は Decode、vLLM Mooncake は Prefill を使用します。',
  'modelMonitoring.pd.sglangCompletionHelp':
    'Prefill コネクタが報告する転送段階の時間です。Decode の Bootstrap 時間では代用しません。転送情報が必要で、欠測は 0 ではありません。',
  'modelMonitoring.pd.transferThroughput': 'KV 転送スループット',
  'modelMonitoring.pd.transferThroughputHelp':
    '完了した転送バイト数の実時間あたりのレートです。区間値は選択期間の平均です。速度分位数や NIC 使用率ではありません。NIXL は Decode、vLLM Mooncake と SGLang は Prefill を使用します。転送イベントはユーザーリクエスト単位とは限りません。',
  'modelMonitoring.pd.handoffBacklog': '引き渡し待機リクエスト',
  'modelMonitoring.pd.transferFailures': '転送失敗',
  'modelMonitoring.pd.bootstrapFailures': 'ハンドシェイク失敗',
  'modelMonitoring.pd.expiredKV': '期限切れ KV',
  'modelMonitoring.pd.eventUnit': '件',
  'modelMonitoring.pd.eventsHelp':
    '選択期間のカウンター増加量の推定値です。リセットを考慮するため小数の場合があります。役割・インスタンス別に表示し、失敗リクエスト総数として加算しません。欠測は 0 ではありません。NIXL に含まれるハンドシェイク・通知失敗を二重計上しません。',
  'modelMonitoring.histogramBoundsHelp':
    '「>」は元のヒストグラム範囲を超える下限値です。超過した点を正確な分位値として描画しません。',
  'modelMonitoring.state.histogram_quantile_out_of_range':
    '分位値が計測範囲を超えているため、正確な曲線は表示できません。',
  'modelMonitoring.state.histogram_bounds_unavailable':
    '一部の分位値の範囲を検証できませんでした。再試行してください。',
  'modelMonitoring.state.histogram_first_bucket_unresolved':
    '分位値が最初のヒストグラムバケット内に収まっているため、正確な曲線は表示できません。',

  'modelMonitoring.state.no_gateway_samples':
    '選択期間にゲートウェイのリクエストサンプルがありません。',
  'modelMonitoring.state.gateway_bypassed':
    'このリクエスト経路は GPUStack ゲートウェイを経由しません。',
  'modelMonitoring.observationNotes': '観測の説明',
  'modelMonitoring.observationUnsupported': '未対応',
  'modelMonitoring.observationNotApplicable': '対象外',

  'modelMonitoring.summaryUnavailable': 'サマリーを利用できません',
  'modelMonitoring.valuesHelp':
    '「—」は有効な観測がないことを示し、0 は実測値です。レイテンシーの算出にはリクエストサンプルが必要です。',

  'modelMonitoring.legendValuesHelp':
    '凡例は各曲線の最後の有効サンプルです。性能サマリーは各ヘルプに記載された統計と範囲を使用します。',
  'modelMonitoring.jumpTo': '移動',
  'modelMonitoring.badge.avg': '平均',
  'modelMonitoring.badge.current': '現在',
  'modelMonitoring.badge.selectedEnd': '終了',
  'modelMonitoring.metric.total_tokens': '合計トークン',
  'modelMonitoring.tokenTotalDefinition':
    '合計トークン = 入力トークン + 出力トークン（欠損データは空白として残ります）',
  'modelMonitoring.usedMemory': '使用中',
  'modelMonitoring.loadedRevisions': '最新の {count} 件のリビジョンを表示中',
  'modelMonitoring.sectionNavigation': 'モニタリングセクション',
  'modelMonitoring.sectionVisibility': 'セクションの表示切替',
  'modelMonitoring.observedBy': '観測 Router',
  'modelMonitoring.latestValidSample': '最後の有効サンプル',
  'modelMonitoring.sampleCount': '観測数',
  'modelMonitoring.seriesLegend': '凡例',
  'modelMonitoring.deploymentOverview': 'デプロイ概要',
  'modelMonitoring.modelRoute': 'モデルルート',
  'modelMonitoring.modelRoutes': 'モデルルート',
  'modelMonitoring.primaryRoute': 'プライマリ',
  'modelMonitoring.loraRoute': 'LoRA',
  'modelMonitoring.manageRoutes': 'ルートを管理',
  'modelMonitoring.viewAllRoutes': 'すべての {count} 件のルートを表示',
  'modelMonitoring.metadataUnavailable': '利用不可',
  'modelMonitoring.configurationRevision': '最新の設定リビジョン',
  'modelMonitoring.revisionCreated': 'リビジョン作成日時',
  'modelMonitoring.instanceCount': '{count} インスタンス',
  'modelMonitoring.clusterFallback': 'クラスター #{id}',
  'modelMonitoring.hostFollowsGPU': '選択した GPU が属する Worker に連動',
  'modelMonitoring.viewMode': '表示',
  'modelMonitoring.clearInstances':
    'インスタンスフィルターを解除してすべて表示',
  'modelMonitoring.refreshInterval': '60 秒ごとに自動更新',
  'modelMonitoring.chip': 'チップ',
  'modelMonitoring.viewRelatedInstances': '関連インスタンスを表示',
  'modelMonitoring.noGPUAllocated': '割り当てられた GPU なし',
  'modelMonitoring.resourceVisibilityUnavailable':
    '関連する GPU リソースが表示できないか、まだ報告されていません',
  'modelMonitoring.modelAndBackend': 'モデルとバックエンド',
  'modelMonitoring.deploymentScheduling': 'デプロイとスケジューリング',
  'modelMonitoring.cacheEngineParameters': 'キャッシュとエンジンパラメーター',
  'modelMonitoring.revisionCapabilities': 'バージョン情報',
  'modelMonitoring.viewYaml': 'YAML を表示',
  'modelMonitoring.repository': 'リポジトリ',
  'modelMonitoring.deploymentMode': 'デプロイモード',
  'modelMonitoring.standardReplicas': '標準レプリカ',
  'modelMonitoring.desiredInstances': '目標インスタンス数',
  'modelMonitoring.autoRestart': '自動再起動',
  'modelMonitoring.requestPriorityMode': 'リクエスト優先度の適用',
  'modelMonitoring.placementStrategy': '配置戦略',
  'modelMonitoring.gpuPerInstance': 'GPU / インスタンス',
  'modelMonitoring.cacheConfiguration': 'キャッシュ設定',
  'modelMonitoring.metricCapabilities': '観測済みメトリクス機能',
  'modelMonitoring.statisticsHelp': '統計の説明',
  'modelMonitoring.statisticsExplanation':
    'Avg は選択期間内の有効な観測値の平均です。P50、P95、P99 はヒストグラムバケットを用いて、約 50%、95%、99% の観測値が下回る値を推定したもので、精度はバケット境界に依存します。サマリーは選択期間全体を対象とし、トレンド曲線上の各点はより短い集計窓を使用します。複数インスタンスのパーセンタイルを平均したり、異なる工程のパーセンタイルを加算したりしないでください。',
  'modelMonitoring.instanceLatencyStatistics':
    '全インスタンスの Avg / P50 / P95 / P99 をまとめて表示します。凡例をクリックして特定の系列に絞り込めます。',
  'modelMonitoring.showAllSeries': 'すべての曲線を復元',
  'modelMonitoring.selectedSeriesNoSamples':
    '選択した系列に有効なサンプルがありません。',
  'modelMonitoring.legendInteractionHelp':
    '凡例項目をクリックするとその曲線のみを表示します。もう一度クリックするか、グラフ右上のリセットボタンですべて復元できます。',
  'modelMonitoring.chartInteractionHelp': 'グラフの操作',
  'modelMonitoring.legendMultiSelectionHelp':
    'Shift キーを押しながら凡例項目をクリックすると、個別の曲線の表示・非表示を切り替えられます。Ctrl または Cmd キーでも操作できます。',
  'modelMonitoring.chartInspectionHelp':
    'ホバーで値を確認できます。グラフにフォーカスして矢印キーでサンプルを移動でき、Esc キーでツールチップを閉じます。表ではすべてのサンプルを確認できます。',
  'modelMonitoring.moreSeries':
    '他 {count} 件の系列があります。すべての値は凡例または表を確認してください。',
  'modelMonitoring.allDevicesHistoryRequiresBackend':
    'このバックエンドは全デバイスの履歴を提供していないため、返却された系列のみを表示しています。',
  'modelMonitoring.outputThroughput': '出力トークンスループット',
  'modelMonitoring.cacheScope': 'モデル単位 · 共有サービスの合計ではありません',
  'modelMonitoring.notUpstreamHealth': '上流のヘルス状態ではありません',
  'modelMonitoring.close': '閉じる',
  'modelMonitoring.pdQueues': 'P / D スケジューリングキュー',
  'modelMonitoring.pdKVUsage': 'P / D エンジン KV 使用率',
  'modelMonitoring.separateRoleQueues':
    'ロール別の観測値です。一意のリクエスト数として合算しないでください',
  'modelMonitoring.separateRoleKV':
    'ロール / インスタンス別表示 · パーセンテージを合算しないでください',
  'modelMonitoring.viewInGrafana': 'Grafana で表示',
  'modelMonitoring.pdGrafanaScope':
    'PD Grafana は選択したインスタンスに対応するロールを表示します。単一インスタンス単位では分離されません。',
  'modelMonitoring.state.partial_metric_data':
    '一部のコンポーネント観測が制限されています。利用可能なデータは保持されます。',
  'modelMonitoring.state.incompatible_histogram_buckets':
    'ヒストグラムバケットに互換性がないため、影響を受ける分位数は利用できません。その他の有効な統計は保持されます。',
  'modelMonitoring.state.partial_source_observations':
    '一部のソース観測が不完全なため、影響を受ける統計値は利用できません。',

  'modelMonitoring.runtimeHistory':
    '選択期間における現在のインスタンスの検証済みソース履歴です。削除されたインスタンスは含まれません。',
  'modelMonitoring.viewGPUTrends': 'GPU トレンドを表示',
  'modelMonitoring.deployments': 'モデルデプロイ',
  'modelMonitoring.deployment': 'デプロイ',
  'modelMonitoring.deploymentUnavailable': 'デプロイを利用できません',
  'modelMonitoring.switchDeploymentFailed':
    '選択したデプロイメントを開けませんでした。',
  'modelMonitoring.overview': '概要',
  'modelMonitoring.monitoring': 'モニタリング',
  'modelMonitoring.instances': 'インスタンス',
  'modelMonitoring.gpuResources': 'GPU リソース',
  'modelMonitoring.configuration': '設定',
  'modelMonitoring.viewDetails': '詳細を表示',
  'modelMonitoring.viewResources': 'GPU リソースを表示',
  'modelMonitoring.viewMonitoring': 'モニタリングを表示',
  'modelMonitoring.performance': 'パフォーマンスサマリー',
  'modelMonitoring.window': '時間範囲',
  'modelMonitoring.instance': 'インスタンス',
  'modelMonitoring.allInstances': 'すべてのインスタンス',
  'modelMonitoring.role': 'ロール',
  'modelMonitoring.allRoles': 'すべてのロール',
  'modelMonitoring.aggregate': '集約',
  'modelMonitoring.byInstance': 'インスタンス別',
  'modelMonitoring.lastRefreshed': '最終更新',
  'modelMonitoring.lastSuccess': '最終更新成功',
  'modelMonitoring.refresh': '更新',
  'modelMonitoring.device': 'GPU デバイス',
  'modelMonitoring.scope': '範囲',
  'modelMonitoring.source': 'ソース',
  'modelMonitoring.launchImage': '起動イメージ',
  'modelMonitoring.backend': 'バックエンド',
  'modelMonitoring.cluster': 'クラスター',
  'modelMonitoring.deploymentCluster': '所属クラスター',
  'modelMonitoring.readyInstances': '準備完了インスタンス',
  'modelMonitoring.modelSource': 'モデルの取得元',
  'modelMonitoring.created': '作成日時',
  'modelMonitoring.access': 'アクセスポリシー',
  'modelMonitoring.status': 'ステータス',
  'modelMonitoring.current': '現在のサンプル',
  'modelMonitoring.windowP99': '選択期間の P99',
  'modelMonitoring.windowAverage': '選択期間の平均',
  'modelMonitoring.definition': 'メトリクス定義',
  'modelMonitoring.table': '表',
  'modelMonitoring.chart': 'グラフ',
  'modelMonitoring.time': '時刻',
  'modelMonitoring.partial': '一部のインスタンスのみ観測',
  'modelMonitoring.intervalStats': '選択期間全体の Avg / P50 / P95 / P99',
  'modelMonitoring.summaryScope': '期間サマリーの範囲',
  'modelMonitoring.allSeriesTable': '表にはすべての系列が含まれます',
  'modelMonitoring.keyboardChart':
    '時系列グラフです。左右矢印キー、Home、End キーでサンプルを確認できます。表にはすべての値が含まれます。',
  'modelMonitoring.engineScope': 'エンジン観測 · 選択インスタンス範囲',
  'modelMonitoring.sharedHardware':
    '共有物理リソース · モデル専用の消費量ではありません',
  'modelMonitoring.hardwareHistory':
    '現在関連付けられているデバイスの所有者付き履歴です。過去の完全な配置記録ではありません。',
  'modelMonitoring.physicalGPU': '物理 GPU（共有）',
  'modelMonitoring.partition': 'GPU パーティション',
  'modelMonitoring.history': '履歴',
  'modelMonitoring.historyAvailable': '履歴利用可能',
  'modelMonitoring.historyUnavailable':
    '履歴が利用できないか、デバイス識別子が未確認です',
  'modelMonitoring.reportedAt': 'Worker 最終報告',
  'modelMonitoring.selectedDeviceHistory': '選択したデバイスの履歴',
  'modelMonitoring.totalMemory': '合計',
  'modelMonitoring.resourceInventory': '関連デバイス一覧',
  'modelMonitoring.currentScope': '現在の範囲',
  'modelMonitoring.stale':
    '更新に失敗しました。この範囲の前回成功時のデータを保持しているため、値は古くなっています。',
  'modelMonitoring.requestError':
    'メトリクスを更新できませんでした。範囲を変更せずに再試行してください。',
  'modelMonitoring.localLatency':
    '選択したロールのエンジンが記録した値であり、クライアントから見た全体のレイテンシーではありません。',
  'modelMonitoring.pdTokens':
    '入力トークンは Prefill、出力トークンは Decode から取得します。ロール間で重複加算しません。',
  'modelMonitoring.roleQueues': 'ロール内のキュー · グループ既定は Decode',
  'modelMonitoring.requestQueues': '実行中・待機中リクエスト',
  'modelMonitoring.tokenThroughput': 'トークンスループット',
  'modelMonitoring.trendStatistic': 'トレンド統計量',
  'modelMonitoring.intervalVsTrend':
    '統計サマリーは選択期間全体、曲線の各点はより短いレート集計窓を使用：',
  'modelMonitoring.generationView': '生成レイテンシー指標',
  'modelMonitoring.phaseNote':
    '各段階の P99 は異なるリクエストに由来する場合があるため、合算しても全体レイテンシーの P99 にはなりません。下の「エンジン内リクエストレイテンシー」グラフを確認してください。',
  'modelMonitoring.pdNote':
    'PD デプロイ：入力トークン指標は Prefill、出力トークンと生成レイテンシーは Decode から取得します。各ロールのエンジン観測はクライアント全体のレイテンシーではありません。リクエスト数は既定で Decode を表示します。他のロールは切り替えて確認してください。',
  'modelMonitoring.handoffScope':
    'Decode 側の引き継ぎ観測 · リクエスト全体のレイテンシーではありません',
  'modelMonitoring.bootstrap': 'KV Bootstrap ハンドシェイク遅延',
  'modelMonitoring.routerMembers': 'Router 上流メンバー状態',
  'modelMonitoring.routerHealth': 'Router が観測したヘルス状態',
  'modelMonitoring.healthy': '正常',
  'modelMonitoring.unhealthy': '異常',
  'modelMonitoring.removed': '削除済み',
  'modelMonitoring.unknown': '不明',
  'modelMonitoring.unresolvedMember': '上流の識別子が未確認',
  'modelMonitoring.ready': '準備完了',
  'modelMonitoring.deploymentTotal': 'デプロイ全体のロール準備状態',
  'modelMonitoring.expandAll': 'すべて展開',
  'modelMonitoring.collapseAll': 'すべて折りたたむ',
  'modelMonitoring.historyScope':
    '実行履歴はサーバーが承認したソースとエポック範囲に従います。',
  'modelMonitoring.draining': 'ドレイン中',
  'modelMonitoring.inference': '推論',
  'modelMonitoring.restartCount': '再起動回数',
  'modelMonitoring.actions': '操作',
  'modelMonitoring.logs': 'ログ',
  'modelMonitoring.engineParameters': 'エンジンパラメーター',
  'modelMonitoring.roleConfiguration': 'ロール設定',
  'modelMonitoring.roleDependencies': '依存関係',
  'modelMonitoring.inherited': '継承',
  'modelMonitoring.revealSecretValue': '{key} の値を表示',
  'modelMonitoring.hideSecretValue': '{key} の値を非表示',
  'modelMonitoring.section.llm': 'LLM パフォーマンス',
  'modelMonitoring.section.stages': 'リクエストと工程別レイテンシー',
  'modelMonitoring.section.cache': 'エンジンキャッシュ',
  'modelMonitoring.section.pd': 'PD 診断',
  'modelMonitoring.section.gpu': 'GPU モニタリング',
  'modelMonitoring.section.host': 'ホストモニタリング',
  'modelMonitoring.metric.ttft': '初回トークン時間 · TTFT',
  'modelMonitoring.metric.tpot': '生成時間 · TPOT',
  'modelMonitoring.metric.itl': '出力間隔 · ITL',
  'modelMonitoring.metric.e2e': 'エンジン内リクエストレイテンシー',
  'modelMonitoring.metric.queue': 'キュー待ち時間',
  'modelMonitoring.metric.prefill': 'Prefill 時間',
  'modelMonitoring.metric.decode': 'Decode 時間',
  'modelMonitoring.metric.input_tokens': '入力トークン',
  'modelMonitoring.metric.output_tokens': '出力トークン',
  'modelMonitoring.metric.running_requests': '実行中リクエスト',
  'modelMonitoring.metric.waiting_requests': '待機中リクエスト',
  'modelMonitoring.metric.kv_usage': 'KV キャッシュ使用率',
  'modelMonitoring.metric.kvMaximum': 'エンジン最高 KV 使用率',
  'modelMonitoring.metric.prefix_cache_hit_rate':
    'エンジンプレフィックスキャッシュヒット率',
  'modelMonitoring.metric.external_cache_hit_rate': '外部キャッシュヒット率',
  'modelMonitoring.metric.pd_kv_transfer': 'KV 転送時間',
  'modelMonitoring.metric.gpu_utilization': 'GPU 使用率',
  'modelMonitoring.metric.gpu_memory_used': 'GPU メモリ 使用中 / 合計',
  'modelMonitoring.metric.gpu_memory_total': 'GPU メモリ合計',
  'modelMonitoring.metric.gpu_power': 'GPU 消費電力',
  'modelMonitoring.metric.gpu_temperature': 'GPU 温度',
  'modelMonitoring.metric.host_cpu': 'ホスト CPU 使用率',
  'modelMonitoring.metric.host_memory_used': 'ホストメモリ 使用中 / 合計',
  'modelMonitoring.metric.host_memory_total': 'ホストメモリ合計',
  'modelMonitoring.help.ttft':
    'リクエストがエンジンに到達してから最初の出力トークンを返すまでの時間です。概要には選択期間の P99 を表示します。',
  'modelMonitoring.help.tpot':
    '各リクエストにおける最初のトークン以降の出力トークンあたりの平均生成時間です。概要にはそれらのリクエスト平均値の P99 を表示します。',
  'modelMonitoring.help.itl':
    'エンジンの連続する出力イベント間隔です。バッチや投機的デコード時の定義はエンジンに従い、リクエスト平均 TPOT とは異なります。概要は選択期間の P99 を表示します。',
  'modelMonitoring.state.available': '利用可能',
  'modelMonitoring.state.no_data': 'データなし',
  'modelMonitoring.state.no_observations': 'リクエストサンプルなし',
  'modelMonitoring.state.unsupported': 'このメトリクスは提供されていません。',
  'modelMonitoring.state.not_applicable':
    '選択したロールまたは範囲には適用されません。',
  'modelMonitoring.state.query_error': 'このメトリクスを取得できませんでした。',
  'modelMonitoring.state.restricted':
    'これらの観測データへのアクセス権がありません。',
  'modelMonitoring.state.stale': '観測データが古くなっています。',
  'modelMonitoring.state.prometheus_unavailable':
    'Prometheus が利用できないか、設定されていません。',
  'modelMonitoring.state.query_failed':
    'このメトリクスを取得できませんでした。',
  'modelMonitoring.state.insufficient_phase_rate_window':
    'この範囲ではローリング指標のサンプルが不足しています',
  'modelMonitoring.state.no_samples': 'データなし',
  'modelMonitoring.state.zero_observations': 'リクエストサンプルなし',
  'modelMonitoring.state.role_not_applicable':
    'このメトリクスは選択したロールには適用されません。',
  'modelMonitoring.state.metric_not_provided':
    '現在のエンジンまたはエクスポーターはこのメトリクスを提供していません。',
  'modelMonitoring.state.source_identity_unresolved':
    '観測ソースの識別子を確認できませんでした。',
  'modelMonitoring.state.device_identity_unresolved':
    'デバイスの識別子を確認できないため、履歴を利用できません。',
  'modelMonitoring.state.resource_not_visible':
    '関連リソースの観測は制限されています。',
  'modelMonitoring.state.legacy_history_unavailable':
    'このデバイスでは安定した識別子に基づく履歴を利用できません。',
  'modelMonitoring.customTimeRange': 'カスタム時間範囲',
  'modelMonitoring.customRangeRequiresBackend':
    'カスタム時間範囲を使用するにはバックエンドを更新してください',
  'modelMonitoring.queryRangeLimit': 'クエリ範囲：{minimum}〜{maximum}',
  'modelMonitoring.retentionConfiguredTime': 'Prometheus 保持期間：{duration}',
  'modelMonitoring.retentionUnknown': '保持期間不明',
  'modelMonitoring.retentionSizeBased': '容量ベースの保持が有効',
  'modelMonitoring.retentionNotGuarantee':
    '設定された保持期間は、全期間にわたるサンプルの存在や最古のクエリ可能時刻を保証するものではありません。',
  'modelMonitoring.rangeCapabilityStale': '最後に正常に読み取られた設定',
  'modelMonitoring.applyTimeRange': '時間範囲を適用',
  'modelMonitoring.rangeStart': '開始時刻',
  'modelMonitoring.rangeEnd': '終了時刻',
  'modelMonitoring.fixedRangeRefresh':
    '更新時は始点と終点を移動せず、この固定期間を再クエリします。',
  'modelMonitoring.historicalScopeNote':
    'トレンドと統計は選択期間を使用します。デプロイ状態とリソーススナップショットは最新の報告のまま表示されます。',
  'modelMonitoring.timeRangeError.missing':
    '開始時刻と終了時刻の両方を選択してください。',
  'modelMonitoring.timeRangeError.invalid':
    '開始時刻は終了時刻より前に指定してください。',
  'modelMonitoring.timeRangeError.future':
    '終了時刻に未来の日時は指定できません。',
  'modelMonitoring.timeRangeError.tooShort':
    '{minimum} 以上を選択してください。',
  'modelMonitoring.timeRangeError.tooLong':
    '{maximum} 以下を選択してください。',
  'modelMonitoring.selectedEnd': '選択した終了時刻',
  'modelMonitoring.liveResourceSnapshot':
    'リソース一覧は最新の報告スナップショットを表示しており、過去の時間範囲を再生したものではありません。',
  'modelMonitoring.originalTime': '元の時刻',
  'modelMonitoring.segmentLoad': '目標負荷',
  'modelMonitoring.segmentMeasurement': '測定点',
  'modelMonitoring.segmentProgress': '時間 {seconds} 秒・進捗 {progress}%',
  'modelMonitoring.pd.scopeHelp':
    'P と D は役割ごとに観測します。サービス入口、エンジン内部、コネクターの計測範囲は異なります。',
  'modelMonitoring.pd.performance': 'サービス品質とロールプール',
  'modelMonitoring.pd.serviceExperience': 'サービス品質',
  'modelMonitoring.pd.ingressTTFT': 'サービス TTFT',
  'modelMonitoring.pd.ingressE2E': 'サービスリクエスト遅延',
  'modelMonitoring.pd.ingressUnavailable':
    'サービス入口で未収集です。エンジン内部の遅延では代替しません。',
  'modelMonitoring.pd.ingressHelp':
    'エンジン内部および Benchmark クライアントとは独立したゲートウェイ計測です。Higress は累積時間と件数のみを提供するため Avg のみ利用でき、P50/P95/P99 はありません。選択期間の対象デプロイへの全ゲートウェイトラフィックを表示し、他のリクエストを含む場合があります。P/D ロール別には分割できません。',
  'modelMonitoring.pd.rolePools': 'ロールプール',
  'modelMonitoring.pd.poolHelp':
    'Router のリクエストレートと Prefill 入力・Decode 出力スループットを比較し、各役割のキュー、レイテンシ、KV を確認します。選択した統計量を適用し、P/D のリクエスト数や分位数は加算しません。',
  'modelMonitoring.pd.poolView': 'ロールプール表示',
  'modelMonitoring.pd.inputThroughput': '入力スループット',
  'modelMonitoring.pd.outputThroughput': '出力スループット',
  'modelMonitoring.pd.input': 'Prefill · 入力スループット',
  'modelMonitoring.pd.output': 'Decode · 出力スループット',
  'modelMonitoring.pd.pWaiting': 'Prefill · 待機リクエスト',
  'modelMonitoring.pd.dWaiting': 'Decode · 待機リクエスト',
  'modelMonitoring.pd.queuesHelp':
    'この役割の実行中・待機中リクエストです。同じ要求が P と D に現れるため、クライアント同時実行数として加算しません。',
  'modelMonitoring.pd.kvHelp':
    '各線はエンジン内 KV プールです。最も混雑したプールを確認し、平均で満杯のエンジンを隠したり割合を合計しません。',
  'modelMonitoring.pd.roleDetails': 'キャッシュ観測',
  'modelMonitoring.pd.prefixHelp':
    'エンジン内プレフィックスキャッシュの検索とヒットです。リモート KV 転送成功率ではありません。',
  'modelMonitoring.pd.poolCurrent': '役割内の現在サンプル',
  'modelMonitoring.pd.rolePoolHelp':
    'Ready 数はデプロイ状態です。Router メンバーの健全性は別の観測です。',
  'modelMonitoring.pd.roleResponsibilities': '役割',
  'modelMonitoring.pd.roleResources': '関連リソース',
  'modelMonitoring.pd.prefillResponsibility': '入力処理と KV 生成',
  'modelMonitoring.pd.decodeResponsibility': 'KV 受信とトークン生成',
  'modelMonitoring.pd.routerResponsibility': 'ルーティングと転送',
  'modelMonitoring.pd.handoff': 'KV 引き継ぎ',
  'modelMonitoring.pd.handoffHelp':
    'PD モードごとにコネクターの観測範囲が異なります。重複する可能性があるため、時間を合計して TTFT にしません。',
  'modelMonitoring.pd.bootstrap': 'Bootstrap ハンドシェイク時間',
  'modelMonitoring.pd.allocation': 'KV 受信用割当時間',
  'modelMonitoring.pd.bootstrapQueue': 'Bootstrap 待機リクエスト',
  'modelMonitoring.pd.inflightQueue': '引き継ぎ処理中リクエスト',
  'modelMonitoring.pd.preallocQueue': '事前割当待機リクエスト',
  'modelMonitoring.pd.handoffQueueHelp':
    'コネクター固有の段階別キューです。通常のエンジン待機とは別で、同じ要求が複数を通るため件数を加算しません。',
  'modelMonitoring.pd.routerRequests': 'Router · リクエストレート',
  'modelMonitoring.pd.requestRate': 'リクエストレート',
  'modelMonitoring.pd.routerRequestHelp':
    'Router の観測値です。P と D のリクエスト件数は加算しません。',
  'modelMonitoring.pd.routerDuration': '観測された転送時間',
  'modelMonitoring.pd.routerDurationHelp':
    'Router のリクエスト時間は上流の実行を含む場合があります。ルート選択だけの時間ではなく、エンジン時間と加算できません。',
  'modelMonitoring.pd.tokenHelp':
    '入力トークンは P、生成トークンは D から取得します。エンジン処理量で、クライアントの有効スループットではありません。',
  'modelMonitoring.pd.transferDuration': 'KV 転送時間',
  'modelMonitoring.pd.transferPost': 'KV 転送投入時間',
  'modelMonitoring.pd.transferQueue': 'KV 転送待機リクエスト',
  'modelMonitoring.pd.transferSize': 'KV 転送サイズ',
  'modelMonitoring.pd.transferSpeed': 'KV 転送の報告速度',
  'modelMonitoring.pd.tpotHelp':
    'Decode 側の完了リクエストごとの、最初の Token 以降の出力 Token あたり平均時間です。継続的な生成速度を確認でき、Decode 段階全体の時間とは異なります。集計とインスタンス別の両方に選択した統計量を適用し、分位数を平均・加算しません。',
  'modelMonitoring.pd.itlHelp':
    'Decode エンジンの連続する出力イベント間隔です。バッチ出力の定義はエンジンに従い、生成の揺らぎや停止を確認します。クライアントでの出力間隔やリクエスト平均 TPOT とは異なります。',
  'modelMonitoring.pd.externalCacheHelp':
    'この役割のエンジンが報告する外部キャッシュの検索とヒットです。ローカルプレフィックスや KV 転送成功率とは異なります。',
  'modelMonitoring.trendStatisticsExplanation':
    'Avg は観測リクエストの平均時間、P50・P95・P99 はヒストグラムから推定した分位数です。各点は移動窓の値で、実行全体や独立した Benchmark ステージの統計ではありません。インスタンスの分位数は平均や加算できません。',
  'modelMonitoring.trendWindow': '移動窓：',
  'modelMonitoring.pd.roleInstances': 'ロールとインスタンス',
  'modelMonitoring.pd.engineObservation': 'エンジン内の観測',
  'modelMonitoring.pd.routerObservation': 'Router の観測',
  'modelMonitoring.pd.connectorObservation': 'Connector の観測',
  'modelMonitoring.pd.serviceObservation': 'サービス入口の観測'
};
