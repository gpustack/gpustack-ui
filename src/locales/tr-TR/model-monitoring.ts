export default {
  'modelMonitoring.actualRunning': 'Çalışan yapılandırma',
  'modelMonitoring.pdNoRunningPlan':
    'Şu anda görüntülenebilecek çalışan bir PD planı yok.',
  'modelMonitoring.encoder.title': 'Encoder',
  'modelMonitoring.encoder.help':
    'Seçilen zaman aralığındaki görüntü işleme isteklerini ve aşama gecikmelerini gösterir. Her aşamanın yüzdelikleri ayrı hesaplanır.',
  'modelMonitoring.encoder.noMetrics':
    'Seçilen zaman aralığında Encoder metriği yok.',
  'modelMonitoring.metric.encoder_requests': 'Kodlama isteği hızı',
  'modelMonitoring.metric.encoder_pending_requests':
    'Bekleyen kodlama istekleri',
  'modelMonitoring.metric.encoder_queue_wait': 'Encoder kuyruk bekleme süresi',
  'modelMonitoring.metric.encoder_preprocess': 'Görüntü ön işleme süresi',
  'modelMonitoring.metric.encoder_forward': 'Encoder model hesaplama süresi',
  'modelMonitoring.metric.encoder_transfer': 'Encoder → Prefill aktarım süresi',
  'modelMonitoring.metric.encoder_e2e': 'Encoder istek gecikmesi',
  'modelMonitoring.metric.encoder_cache_hit_rate':
    'Görüntü önbelleği isabet oranı',
  'modelMonitoring.pd.kvConductorResponsibility':
    'Prefill tarafından yayımlanan KV olaylarını dizine ekler',
  'modelMonitoring.pd.routerInflight': 'İşlemdeki istekler',
  'modelMonitoring.pd.dpRank': 'DP sırası',
  'modelMonitoring.pd.routerLoad': 'Yük puanı',
  'modelMonitoring.kvConductor.title': 'KV Conductor',
  'modelMonitoring.kvConductor.help':
    'Sağlık durumu ve Prefill kayıtları en son anlık görüntüden alınır. Dizin grafiği seçilen zaman aralığını kullanır.',
  'modelMonitoring.kvConductor.sampledAt': 'Ölçüm zamanı',
  'modelMonitoring.kvConductor.registeredPrefills': 'Kayıtlı Prefill örnekleri',
  'modelMonitoring.kvConductor.registeredDP': 'Kayıtlı DP sıraları',
  'modelMonitoring.kvConductor.indexBlocks': 'Dizine eklenen KV blokları',
  'modelMonitoring.kvConductor.status.stale': 'Eski ölçüm',
  'modelMonitoring.kvConductor.status.unavailable': 'Ölçüm kullanılamıyor',
  'modelMonitoring.kvConductor.noInstances': 'KV Conductor örneği yok.',
  'modelMonitoring.kvConductor.indexHistory': 'KV dizininin boyutu',
  'modelMonitoring.kvConductor.indexHistoryHelp':
    'Her ölçümde dizine eklenmiş KV bloklarının sayısıdır. Toplu görünüm, Conductor örneklerinden alınan değerleri toplar.',
  'modelMonitoring.kvConductor.publishers': 'Prefill yayıncıları',
  'modelMonitoring.kvConductor.prefillInstance': 'Prefill örneği',
  'modelMonitoring.kvConductor.eventEndpoint': 'KV olay uç noktası',
  'modelMonitoring.kvConductor.registration': 'Kayıt durumu',
  'modelMonitoring.kvConductor.registration.registered': 'Kayıtlı',
  'modelMonitoring.kvConductor.registration.unregistered': 'Kayıtlı değil',
  'modelMonitoring.kvConductor.noPublishers': 'Prefill yayıncısı bilgisi yok.',
  'modelMonitoring.pd.encoderResponsibility': 'Görüntü girdilerini kodlar',
  'modelMonitoring.latencyStatistics': 'Gecikme istatistikleri',
  'modelMonitoring.latencyStatisticsHelp':
    'Tüm izleme gecikme grafikleri için bir veya daha fazla istatistik seçin; örnek görünümüne de uygulanır. En az biri seçili kalır. Yalnızca Avg destekleyen ölçümler Avg olarak kalır. Kaydedilen veri değişmez.',
  'modelMonitoring.fixedAverageStatistics':
    'Bu ölçüm yalnızca Avg destekler ve yüzdelikler seçildiğinde de ortalamayı gösterir.',
  'modelMonitoring.state.statistic_not_supported':
    'Bu ölçüm seçilen istatistikleri desteklemiyor.',
  'modelMonitoring.pd.requestTiming': 'İstek süresi karşılaştırması',
  'modelMonitoring.pd.timingQueue': 'Kuyruk beklemesi',
  'modelMonitoring.pd.timingPrefill': 'Prefill aşaması',
  'modelMonitoring.pd.timingDecode': 'Decode üretimi',
  'modelMonitoring.pd.timingRequest': 'Yerel tam istek',
  'modelMonitoring.pd.timingHelp':
    'Aynı rolün kuyruk, işleme/üretim ve yerel tam istek sürelerini aynı istatistikle karşılaştırır. Tam süre daha geniş bir aralıktır; eğriler toplanabilen parçalar değildir ve bekleme için yüzdelikler çıkarılmaz. Desteklenmeyen aşamalar atlanır; eksik örnekler sıfır değildir.',
  'modelMonitoring.pd.completionDuration': 'KV aktarım tamamlanma süresi',
  'modelMonitoring.pd.completionHelp':
    'Aktarım başlangıcından tamamlanma bildirimine kadar geçen, gönderim ve arka uç beklemesini içeren süredir. Saf ağ süresi veya TTFT değildir. NIXL: Decode; vLLM Mooncake: Prefill.',
  'modelMonitoring.pd.sglangCompletionHelp':
    'Prefill bağlayıcısının bildirdiği aktarım süresidir. Decode Bootstrap süresiyle değiştirilmez. Telemetri gerekir; eksik veri sıfır değildir.',
  'modelMonitoring.pd.transferThroughput': 'KV aktarım verimi',
  'modelMonitoring.pd.transferThroughputHelp':
    'Tamamlanan aktarım baytlarının gerçek zaman saniyesi başına hızıdır; aralık değeri seçili dönemin ortalamasıdır. Tek aktarım yüzdeliği veya NIC kullanımı değildir. NIXL: Decode; vLLM Mooncake ve SGLang: Prefill. Aktarım olayları benzersiz kullanıcı istekleri değildir.',
  'modelMonitoring.pd.handoffBacklog': 'Devir bekleyen istekler',
  'modelMonitoring.pd.transferFailures': 'Aktarım hataları',
  'modelMonitoring.pd.bootstrapFailures': 'El sıkışma hataları',
  'modelMonitoring.pd.expiredKV': 'Süresi dolan KV',
  'modelMonitoring.pd.eventUnit': 'olay',
  'modelMonitoring.pd.eventsHelp':
    'Seçili aralıkta sıfırlamaları dikkate alan tahmini sayaç artışıdır; kesirli olabilir. Roller ve örnekler ayrı gösterilir, benzersiz başarısız istek toplamı olarak toplanmaz. Eksik veri sıfır değildir. NIXL hataları el sıkışma ve bildirim hatalarını içerebilir; iki kez sayılmaz.',
  'modelMonitoring.histogramBoundsHelp':
    '“>”, kaynak histogram aralığının ötesindeki bilinen alt sınırı gösterir. Bu noktalar kesin yüzdelik değerleri olarak çizilmez.',
  'modelMonitoring.state.histogram_quantile_out_of_range':
    'Yüzdelikler histogram aralığını aşıyor; kesin eğri kullanılamıyor.',
  'modelMonitoring.state.histogram_bounds_unavailable':
    'Bazı yüzdelik sınırları doğrulanamadı. Sorguyu yeniden deneyin.',
  'modelMonitoring.state.histogram_first_bucket_unresolved':
    'Yüzdelikler ilk histogram kovasına düşüyor; kesin eğri kullanılamıyor.',

  'modelMonitoring.state.no_gateway_samples':
    'Seçilen aralıkta ağ geçidi istek örneği yok.',
  'modelMonitoring.state.gateway_bypassed':
    'Bu istek yolu GPUStack ağ geçidini atlar.',
  'modelMonitoring.observationNotes': 'Gözlem açıklamaları',
  'modelMonitoring.observationUnsupported': 'Desteklenmiyor',
  'modelMonitoring.observationNotApplicable': 'Uygulanamaz',

  'modelMonitoring.summaryUnavailable': 'Özet kullanılamıyor',
  'modelMonitoring.valuesHelp':
    'Tire geçerli gözlem olmadığını gösterir; 0 ise ölçülen bir değerdir. Gecikme için istek örnekleri gerekir.',

  'modelMonitoring.legendValuesHelp':
    'Gösterge değerleri her eğrinin son geçerli örneğidir. Performans özetleri, kendi yardımlarında açıklanan istatistiği ve kapsamı kullanır.',
  'modelMonitoring.jumpTo': 'Şuraya atla',
  'modelMonitoring.badge.avg': 'Ort.',
  'modelMonitoring.badge.current': 'Anlık',
  'modelMonitoring.badge.selectedEnd': 'Bitiş',
  'modelMonitoring.metric.total_tokens': 'Toplam token',
  'modelMonitoring.tokenTotalDefinition':
    'Toplam token = girdi tokenları + çıktı tokenları; eksik gözlemler boşluk olarak kalır',
  'modelMonitoring.usedMemory': 'Kullanılan',
  'modelMonitoring.loadedRevisions': 'En son {count} revizyon gösteriliyor',
  'modelMonitoring.sectionNavigation': 'İzleme bölümleri',
  'modelMonitoring.sectionVisibility': 'Bölüm görünürlüğü',
  'modelMonitoring.observedBy': 'Gözlemleyen Router',
  'modelMonitoring.latestValidSample': 'Son geçerli örnek',
  'modelMonitoring.sampleCount': 'Gözlemler',
  'modelMonitoring.seriesLegend': 'Seri göstergesi',
  'modelMonitoring.deploymentOverview': 'Dağıtım genel bakışı',
  'modelMonitoring.modelRoute': 'Model rotası',
  'modelMonitoring.modelRoutes': 'Model rotaları',
  'modelMonitoring.primaryRoute': 'Birincil',
  'modelMonitoring.loraRoute': 'LoRA',
  'modelMonitoring.manageRoutes': 'Rotaları yönet',
  'modelMonitoring.viewAllRoutes': 'Tüm {count} rotayı görüntüle',
  'modelMonitoring.metadataUnavailable': 'Kullanılamıyor',
  'modelMonitoring.configurationRevision': 'En son yapılandırma revizyonu',
  'modelMonitoring.revisionCreated': 'Revizyon oluşturulma zamanı',
  'modelMonitoring.instanceCount': '{count} örnek',
  'modelMonitoring.clusterFallback': 'Küme #{id}',
  'modelMonitoring.hostFollowsGPU': 'Seçilen GPU’nun Worker’ını izler',
  'modelMonitoring.viewMode': 'Görünüm',
  'modelMonitoring.clearInstances':
    'Tümünü göstermek için örnek filtresini temizle',
  'modelMonitoring.refreshInterval': 'Her 60 saniyede bir otomatik yenile',
  'modelMonitoring.chip': 'Çip',
  'modelMonitoring.viewRelatedInstances': 'İlgili örnekleri görüntüle',
  'modelMonitoring.noGPUAllocated': 'Ayrılan GPU yok',
  'modelMonitoring.resourceVisibilityUnavailable':
    'İlgili GPU kaynakları görünür değil veya henüz bildirilmedi',
  'modelMonitoring.modelAndBackend': 'Model ve arka uç',
  'modelMonitoring.deploymentScheduling': 'Dağıtım ve zamanlama',
  'modelMonitoring.cacheEngineParameters': 'Önbellek ve motor parametreleri',
  'modelMonitoring.revisionCapabilities': 'Sürüm bilgileri',
  'modelMonitoring.viewYaml': 'YAML görüntüle',
  'modelMonitoring.repository': 'Depo',
  'modelMonitoring.deploymentMode': 'Dağıtım modu',
  'modelMonitoring.standardReplicas': 'Standart kopyalar',
  'modelMonitoring.desiredInstances': 'Hedeflenen örnekler',
  'modelMonitoring.autoRestart': 'Otomatik yeniden başlatma',
  'modelMonitoring.requestPriorityMode': 'İstek Önceliğini Uygula',
  'modelMonitoring.placementStrategy': 'Yerleşim stratejisi',
  'modelMonitoring.gpuPerInstance': 'GPU / örnek',
  'modelMonitoring.cacheConfiguration': 'Önbellek yapılandırması',
  'modelMonitoring.metricCapabilities': 'Gözlemlenen metrik yetenekleri',
  'modelMonitoring.statisticsHelp': 'İstatistik yardımı',
  'modelMonitoring.statisticsExplanation':
    'Avg, seçilen aralıktaki geçerli gözlemlerin ortalamasıdır. P50, P95 ve P99, histogram kovalarını kullanarak gözlemlerin yaklaşık %50, %95 ve %99’unun altında kaldığı değerleri tahmin eder. Doğruluk kova sınırlarına bağlıdır. Özet seçilen aralığın tamamını kapsar; eğilim noktaları daha kısa bir pencere kullanır. Ayrı örneklerin yüzdeliklerini ortalamayın veya farklı aşamaların yüzdeliklerini toplamayın.',
  'modelMonitoring.instanceLatencyStatistics':
    'Tüm örnekler için Avg / P50 / P95 / P99 değerlerini birlikte gösterir; bir seriye odaklanmak için göstergeyi kullanın.',
  'modelMonitoring.showAllSeries': 'Tüm eğrileri geri yükle',
  'modelMonitoring.selectedSeriesNoSamples':
    'Seçilen seri için geçerli örnek yok.',
  'modelMonitoring.legendInteractionHelp':
    'Eğrisini yalıtmak için bir gösterge öğesine tıklayın; tümünü geri yüklemek için tekrar tıklayın veya grafiğin sağ üstündeki sıfırlama düğmesini kullanın.',
  'modelMonitoring.chartInteractionHelp': 'Grafik yardımı',
  'modelMonitoring.legendMultiSelectionHelp':
    'Tek tek eğrileri göstermek veya gizlemek için gösterge öğelerine Shift tuşunu basılı tutarak tıklayın. Ctrl veya Cmd de kullanılabilir.',
  'modelMonitoring.chartInspectionHelp':
    'Değerleri incelemek için üzerine gelin. Grafiğe odaklanıp örnekleri incelemek için ok tuşlarını kullanın; Escape ipucunu kapatır. Tablo her örneği gösterir.',
  'modelMonitoring.moreSeries':
    '{count} seri daha; tüm değerler için göstergeye veya tabloya bakın.',
  'modelMonitoring.allDevicesHistoryRequiresBackend':
    'Bu arka uç tüm aygıtların geçmişini sağlamadı; yalnızca döndürülen seriler gösteriliyor.',
  'modelMonitoring.outputThroughput': 'Çıktı token verimi',
  'modelMonitoring.cacheScope':
    'Model kapsamı · paylaşılan hizmet toplamları değil',
  'modelMonitoring.notUpstreamHealth': 'Üst akış sağlığı değil',
  'modelMonitoring.close': 'Kapat',
  'modelMonitoring.pdQueues': 'P / D zamanlama kuyrukları',
  'modelMonitoring.pdKVUsage': 'P / D motor KV kullanımı',
  'modelMonitoring.separateRoleQueues':
    'Ayrı rol gözlemleri; benzersiz istek olarak toplamayın',
  'modelMonitoring.separateRoleKV':
    'Role / örneğe göre; yüzdeleri asla toplamayın',
  'modelMonitoring.viewInGrafana': 'Grafana’da görüntüle',
  'modelMonitoring.pdGrafanaScope':
    'PD Grafana seçilen örneklerin rollerini gösterir; tek tek örnekleri yalıtmaz.',
  'modelMonitoring.state.partial_metric_data':
    'Bazı bileşen gözlemleri sınırlı; kullanılabilir veriler korunuyor.',
  'modelMonitoring.state.incompatible_histogram_buckets':
    'Uyumsuz histogram kovaları: etkilenen yüzdelikler kullanılamıyor; diğer geçerli istatistikler korunuyor.',
  'modelMonitoring.state.partial_source_observations':
    'Bazı kaynak gözlemleri eksik; etkilenen istatistikler kullanılamıyor.',

  'modelMonitoring.runtimeHistory':
    'Seçilen aralıktaki mevcut örneklerin doğrulanmış kaynak geçmişi; silinen örnekler dahil değildir.',
  'modelMonitoring.viewGPUTrends': 'GPU eğilimlerini görüntüle',
  'modelMonitoring.deployments': 'Model dağıtımları',
  'modelMonitoring.deployment': 'Dağıtım',
  'modelMonitoring.deploymentUnavailable': 'Dağıtım kullanılamıyor',
  'modelMonitoring.switchDeploymentFailed': 'Seçilen dağıtım açılamadı.',
  'modelMonitoring.overview': 'Genel bakış',
  'modelMonitoring.monitoring': 'İzleme',
  'modelMonitoring.instances': 'Örnekler',
  'modelMonitoring.gpuResources': 'GPU kaynakları',
  'modelMonitoring.configuration': 'Yapılandırma',
  'modelMonitoring.viewDetails': 'Ayrıntıları görüntüle',
  'modelMonitoring.viewResources': 'GPU kaynaklarını görüntüle',
  'modelMonitoring.viewMonitoring': 'İzlemeyi görüntüle',
  'modelMonitoring.performance': 'Performans özeti',
  'modelMonitoring.window': 'Zaman aralığı',
  'modelMonitoring.instance': 'Örnek',
  'modelMonitoring.allInstances': 'Tüm örnekler',
  'modelMonitoring.role': 'Rol',
  'modelMonitoring.allRoles': 'Tüm roller',
  'modelMonitoring.aggregate': 'Toplu',
  'modelMonitoring.byInstance': 'Örneğe göre',
  'modelMonitoring.lastRefreshed': 'Son yenileme',
  'modelMonitoring.lastSuccess': 'Son başarılı yenileme',
  'modelMonitoring.refresh': 'Yenile',
  'modelMonitoring.device': 'GPU aygıtı',
  'modelMonitoring.scope': 'Kapsam',
  'modelMonitoring.source': 'Kaynak',
  'modelMonitoring.launchImage': 'Başlatma imajı',
  'modelMonitoring.backend': 'Arka uç',
  'modelMonitoring.cluster': 'Küme',
  'modelMonitoring.deploymentCluster': 'Dağıtım kümesi',
  'modelMonitoring.readyInstances': 'Hazır örnekler',
  'modelMonitoring.modelSource': 'Model kaynağı',
  'modelMonitoring.created': 'Oluşturulma',
  'modelMonitoring.access': 'Erişim politikası',
  'modelMonitoring.status': 'Durum',
  'modelMonitoring.current': 'Mevcut örnek',
  'modelMonitoring.windowP99': 'Seçilen aralık P99',
  'modelMonitoring.windowAverage': 'Seçilen aralık ortalaması',
  'modelMonitoring.definition': 'Metrik tanımı',
  'modelMonitoring.table': 'Tablo',
  'modelMonitoring.chart': 'Grafik',
  'modelMonitoring.time': 'Zaman',
  'modelMonitoring.partial': 'Kısmi gözlem kapsamı',
  'modelMonitoring.intervalStats': 'Tüm aralık Avg / P50 / P95 / P99',
  'modelMonitoring.summaryScope': 'Aralık özeti kapsamı',
  'modelMonitoring.allSeriesTable': 'Tablo tüm serileri içerir',
  'modelMonitoring.keyboardChart':
    'Zaman serisi. Örnekleri incelemek için sol/sağ ok tuşlarını, Home veya End tuşlarını kullanın. Tablo her değeri içerir.',
  'modelMonitoring.engineScope': 'Motor gözlemleri; seçilen örneklerle sınırlı',
  'modelMonitoring.sharedHardware':
    'Paylaşılan fiziksel kaynaklar; modele özel kullanım değil',
  'modelMonitoring.hardwareHistory':
    'Şu anda ilişkili aygıtların sahip bilgili geçmişi; eksiksiz bir geçmiş yerleşim kaydı değildir.',
  'modelMonitoring.physicalGPU': 'Fiziksel GPU (paylaşılan)',
  'modelMonitoring.partition': 'GPU bölümü',
  'modelMonitoring.history': 'Geçmiş',
  'modelMonitoring.historyAvailable': 'Geçmiş kullanılabilir',
  'modelMonitoring.historyUnavailable':
    'Geçmiş kullanılamıyor / kimlik doğrulanmadı',
  'modelMonitoring.reportedAt': 'Worker son bildirimi',
  'modelMonitoring.selectedDeviceHistory': 'Seçilen aygıt geçmişi',
  'modelMonitoring.totalMemory': 'Toplam',
  'modelMonitoring.resourceInventory': 'İlgili aygıt envanteri',
  'modelMonitoring.currentScope': 'Mevcut kapsam',
  'modelMonitoring.stale':
    'Yenileme başarısız oldu. Bu kapsam için son başarılı veriler korunuyor; değerler güncel değil.',
  'modelMonitoring.requestError':
    'Metrikler yenilenemedi. Kapsamı değiştirmeden yeniden deneyin.',
  'modelMonitoring.localLatency':
    'Seçilen rol için motor tarafından kaydedilir; istemcinin gördüğü tam gecikmeyi temsil etmez.',
  'modelMonitoring.pdTokens':
    'Girdi tokenları: Prefill; çıktı tokenları: Decode. Roller iki kez toplanmaz.',
  'modelMonitoring.roleQueues': 'Role özel kuyruk; grup varsayılanı Decode',
  'modelMonitoring.requestQueues': 'Çalışan ve bekleyen istekler',
  'modelMonitoring.tokenThroughput': 'Token verimi',
  'modelMonitoring.trendStatistic': 'Eğilim istatistiği',
  'modelMonitoring.intervalVsTrend':
    'İstatistikler seçilen aralığın tamamını kapsar; eğri noktaları daha kısa hız penceresini kullanır:',
  'modelMonitoring.generationView': 'Üretim gecikmesi metriği',
  'modelMonitoring.phaseNote':
    'Ayrı aşamaların P99 değerleri farklı isteklerden gelebilir. Bunları toplamak toplam gecikmenin P99 değerini vermez; aşağıdaki “Motor yerel istek gecikmesi” grafiğini kullanın.',
  'modelMonitoring.pdNote':
    'PD dağıtımı: girdi token metrikleri Prefill’den; çıktı tokenları ve üretim gecikmesi Decode’dan gelir. Ayrı rollerin motor gözlemleri tam istemci gecikmesini temsil etmez. İstek sayıları varsayılan olarak Decode’u gösterir; başka bir rolü incelemek için rolü değiştirin.',
  'modelMonitoring.handoffScope':
    'Decode tarafı devir gözlemleri; tam istek gecikmesi değil',
  'modelMonitoring.bootstrap': 'KV bootstrap el sıkışma gecikmesi',
  'modelMonitoring.routerMembers': 'Router üst akış üye durumu',
  'modelMonitoring.routerHealth': 'Router tarafından gözlemlenen sağlık',
  'modelMonitoring.healthy': 'Sağlıklı',
  'modelMonitoring.unhealthy': 'Sağlıksız',
  'modelMonitoring.removed': 'Kaldırıldı',
  'modelMonitoring.unknown': 'Bilinmiyor',
  'modelMonitoring.unresolvedMember': 'Doğrulanmamış üst akış kimliği',
  'modelMonitoring.ready': 'hazır',
  'modelMonitoring.deploymentTotal': 'Dağıtım genelinde rol hazırlığı',
  'modelMonitoring.expandAll': 'Tümünü genişlet',
  'modelMonitoring.collapseAll': 'Tümünü daralt',
  'modelMonitoring.historyScope':
    'Çalışma zamanı geçmişi, sunucu tarafından yetkilendirilen kaynak ve dönem kapsamını izler.',
  'modelMonitoring.draining': 'Boşaltılıyor',
  'modelMonitoring.inference': 'Çıkarım',
  'modelMonitoring.restartCount': 'Yeniden başlatmalar',
  'modelMonitoring.actions': 'İşlemler',
  'modelMonitoring.logs': 'Günlükler',
  'modelMonitoring.engineParameters': 'Motor parametreleri',
  'modelMonitoring.roleConfiguration': 'Rol Yapılandırması',
  'modelMonitoring.roleDependencies': 'Bağımlılıklar',
  'modelMonitoring.inherited': 'Devralındı',
  'modelMonitoring.revealSecretValue': '{key} değerini göster',
  'modelMonitoring.hideSecretValue': '{key} değerini gizle',
  'modelMonitoring.section.llm': 'LLM performansı',
  'modelMonitoring.section.stages': 'İstek ve aşama gecikmesi',
  'modelMonitoring.section.cache': 'Motor önbelleği',
  'modelMonitoring.section.pd': 'PD tanılama',
  'modelMonitoring.section.gpu': 'GPU izleme',
  'modelMonitoring.section.host': 'Ana makine izleme',
  'modelMonitoring.metric.ttft': 'İlk token süresi · TTFT',
  'modelMonitoring.metric.tpot': 'Üretim süresi · TPOT',
  'modelMonitoring.metric.itl': 'Çıktı aralığı · ITL',
  'modelMonitoring.metric.e2e': 'Motor yerel istek gecikmesi',
  'modelMonitoring.metric.queue': 'Kuyruk süresi',
  'modelMonitoring.metric.prefill': 'Prefill süresi',
  'modelMonitoring.metric.decode': 'Decode süresi',
  'modelMonitoring.metric.input_tokens': 'Girdi tokenları',
  'modelMonitoring.metric.output_tokens': 'Çıktı tokenları',
  'modelMonitoring.metric.running_requests': 'Çalışan istekler',
  'modelMonitoring.metric.waiting_requests': 'Bekleyen istekler',
  'modelMonitoring.metric.kv_usage': 'KV önbellek kullanımı',
  'modelMonitoring.metric.kvMaximum': 'En yüksek motor KV kullanımı',
  'modelMonitoring.metric.prefix_cache_hit_rate':
    'Motor önek önbelleği isabet oranı',
  'modelMonitoring.metric.external_cache_hit_rate':
    'Harici önbellek isabet oranı',
  'modelMonitoring.metric.pd_kv_transfer': 'KV aktarım süresi',
  'modelMonitoring.metric.gpu_utilization': 'GPU kullanımı',
  'modelMonitoring.metric.gpu_memory_used': 'GPU belleği kullanılan / toplam',
  'modelMonitoring.metric.gpu_memory_total': 'Toplam GPU belleği',
  'modelMonitoring.metric.gpu_power': 'GPU güç tüketimi',
  'modelMonitoring.metric.gpu_temperature': 'GPU sıcaklığı',
  'modelMonitoring.metric.host_cpu': 'Ana makine CPU kullanımı',
  'modelMonitoring.metric.host_memory_used':
    'Ana makine belleği kullanılan / toplam',
  'modelMonitoring.metric.host_memory_total': 'Toplam ana makine belleği',
  'modelMonitoring.help.ttft':
    'İsteğin motora ulaşmasından ilk çıktı tokenına kadar geçen süredir. Genel bakış, seçilen aralığın P99 değerini gösterir.',
  'modelMonitoring.help.tpot':
    'Her isteğin ilk tokendan sonraki çıktı tokenı başına ortalama üretim süresidir. Genel bakış, bu istek ortalamalarının P99 değerini gösterir.',
  'modelMonitoring.help.itl':
    'Motorun ardışık çıktı olayları arasındaki aralıklar, toplu ve spekülatif kod çözme kurallarına göre kaydedilir. İstek ortalaması TPOT değerinden farklıdır. Genel bakış seçilen dönemin P99 değerini gösterir.',
  'modelMonitoring.state.available': 'Kullanılabilir',
  'modelMonitoring.state.no_data': 'Veri yok',
  'modelMonitoring.state.no_observations': 'İstek örneği yok',
  'modelMonitoring.state.unsupported': 'Bu metrik sağlanmıyor.',
  'modelMonitoring.state.not_applicable':
    'Seçilen rol veya kapsam için geçerli değil.',
  'modelMonitoring.state.query_error': 'Bu metrik sorgulanamadı.',
  'modelMonitoring.state.restricted': 'Bu gözlemlere erişim izniniz yok.',
  'modelMonitoring.state.stale': 'Gözlemler güncel değil.',
  'modelMonitoring.state.prometheus_unavailable':
    'Prometheus kullanılamıyor veya yapılandırılmamış.',
  'modelMonitoring.state.query_failed': 'Bu metrik sorgulanamadı.',
  'modelMonitoring.state.insufficient_phase_rate_window':
    'Bu aralıkta kayan metrik için yeterli örnek yok',
  'modelMonitoring.state.no_samples': 'Veri yok',
  'modelMonitoring.state.zero_observations': 'İstek örneği yok',
  'modelMonitoring.state.role_not_applicable':
    'Bu metrik seçilen rol için geçerli değil.',
  'modelMonitoring.state.metric_not_provided':
    'Mevcut motor veya dışa aktarıcı bu metriği sağlamıyor.',
  'modelMonitoring.state.source_identity_unresolved':
    'Gözlem kaynağı kimliği doğrulanamadı.',
  'modelMonitoring.state.device_identity_unresolved':
    'Aygıt kimliği doğrulanamadı; geçmiş kullanılamıyor.',
  'modelMonitoring.state.resource_not_visible':
    'İlgili kaynak gözlemleri kısıtlı.',
  'modelMonitoring.state.legacy_history_unavailable':
    'Bu aygıt için kararlı kimlik geçmişi kullanılamıyor.',
  'modelMonitoring.customTimeRange': 'Özel zaman aralığı',
  'modelMonitoring.customRangeRequiresBackend':
    'Özel zaman aralıklarını kullanmak için arka ucu güncelleyin',
  'modelMonitoring.queryRangeLimit': 'Sorgu aralığı: {minimum}–{maximum}',
  'modelMonitoring.retentionConfiguredTime':
    'Prometheus saklama süresi: {duration}',
  'modelMonitoring.retentionUnknown': 'Saklama süresi bilinmiyor',
  'modelMonitoring.retentionSizeBased': 'Depolama boyutuna göre saklama etkin',
  'modelMonitoring.retentionNotGuarantee':
    'Yapılandırılan saklama süresi, aralığın tamamında örnek bulunacağını veya en erken sorgulanabilir zamanı garanti etmez.',
  'modelMonitoring.rangeCapabilityStale': 'Son başarıyla okunan ayarlar',
  'modelMonitoring.applyTimeRange': 'Zaman aralığını uygula',
  'modelMonitoring.rangeStart': 'Başlangıç zamanı',
  'modelMonitoring.rangeEnd': 'Bitiş zamanı',
  'modelMonitoring.fixedRangeRefresh':
    'Yenileme, uç noktalarını değiştirmeden bu sabit aralığı yeniden sorgular.',
  'modelMonitoring.historicalScopeNote':
    'Eğilimler ve istatistikler seçilen aralığı kullanır; dağıtım durumu ve kaynak anlık görüntüleri en son raporlar olarak kalır.',
  'modelMonitoring.timeRangeError.missing': 'Her iki uç noktayı da seçin.',
  'modelMonitoring.timeRangeError.invalid':
    'Başlangıç, bitişten önce olmalıdır.',
  'modelMonitoring.timeRangeError.future': 'Bitiş gelecekte olamaz.',
  'modelMonitoring.timeRangeError.tooShort': 'En az {minimum} seçin.',
  'modelMonitoring.timeRangeError.tooLong': 'En fazla {maximum} seçin.',
  'modelMonitoring.selectedEnd': 'Seçilen bitiş zamanında',
  'modelMonitoring.liveResourceSnapshot':
    'Kaynak satırları geçmiş aralığın tekrarını değil, en son bildirilen anlık görüntüleri gösterir.',
  'modelMonitoring.originalTime': 'Orijinal zaman',
  'modelMonitoring.segmentLoad': 'Hedef yük',
  'modelMonitoring.segmentMeasurement': 'Ölçüm',
  'modelMonitoring.segmentProgress':
    'Süre {seconds}s · aşama ilerlemesi %{progress}',
  'modelMonitoring.pd.scopeHelp':
    'P ve D ayrı rol havuzlarıdır. Servis girişi, motor ve bağlayıcı süreleri farklı sınırları ölçer.',
  'modelMonitoring.pd.performance': 'Servis deneyimi ve rol havuzları',
  'modelMonitoring.pd.serviceExperience': 'Servis deneyimi',
  'modelMonitoring.pd.ingressTTFT': 'Servis TTFT',
  'modelMonitoring.pd.ingressE2E': 'Servis istek gecikmesi',
  'modelMonitoring.pd.ingressUnavailable':
    'Servis girişinde toplanmıyor; motor gecikmesi yerine kullanılmaz.',
  'modelMonitoring.pd.ingressHelp':
    'Ağ geçidi ölçümleri motor ve Benchmark istemci sürelerinden bağımsızdır. Higress toplam süre ve istek sayısı sağlar: yalnızca Avg kullanılabilir, P50/P95/P99 yoktur. Grafikler seçilen aralıkta dağıtıma gelen tüm ağ geçidi trafiğini gösterir ve diğer istekleri içerebilir. P/D rolüne göre ayrılamaz.',
  'modelMonitoring.pd.rolePools': 'Rol havuzları',
  'modelMonitoring.pd.poolHelp':
    'Router istek hızını Prefill girdi ve Decode çıktı aktarımıyla karşılaştırın; ardından her rolün kuyruğunu, gecikmesini ve KV durumunu inceleyin. Gecikme seçilen istatistikleri kullanır; P/D istek sayıları veya yüzdelikler toplanmaz.',
  'modelMonitoring.pd.poolView': 'Rol havuzu görünümü',
  'modelMonitoring.pd.inputThroughput': 'Girdi işleme hızı',
  'modelMonitoring.pd.outputThroughput': 'Çıktı işleme hızı',
  'modelMonitoring.pd.input': 'Prefill · Girdi işleme hızı',
  'modelMonitoring.pd.output': 'Decode · Çıktı işleme hızı',
  'modelMonitoring.pd.pWaiting': 'Prefill · Bekleyen istekler',
  'modelMonitoring.pd.dWaiting': 'Decode · Bekleyen istekler',
  'modelMonitoring.pd.queuesHelp':
    'Yalnızca bu roldeki çalışan ve bekleyen istekler. Aynı kullanıcı isteği P ve D üzerinde görülebilir; havuzları istemci eşzamanlılığı olarak toplamayın.',
  'modelMonitoring.pd.kvHelp':
    'Her çizgi bir motorun yerel KV havuzudur. En yoğun havuzu karşılaştırın; dolu motoru ortalamayla gizlemeyin ve P/D yüzdelerini toplamayın.',
  'modelMonitoring.pd.roleDetails': 'Önbellek gözlemleri',
  'modelMonitoring.pd.prefixHelp':
    'Motor içi önek önbellek aramaları ve isabetleri; uzak KV aktarım başarısı değildir.',
  'modelMonitoring.pd.poolCurrent': 'Rol içi güncel örnek',
  'modelMonitoring.pd.rolePoolHelp':
    'Hazırlık dağıtım durumudur; Router üye sağlığı ayrı bir gözlemdir.',
  'modelMonitoring.pd.roleResponsibilities': 'Sorumluluklar',
  'modelMonitoring.pd.roleResources': 'İlişkili kaynaklar',
  'modelMonitoring.pd.prefillResponsibility': 'Girdi işleme ve KV üretimi',
  'modelMonitoring.pd.decodeResponsibility': 'KV alımı ve token üretimi',
  'modelMonitoring.pd.routerResponsibility': 'Yönlendirme ve istek iletimi',
  'modelMonitoring.pd.handoff': 'KV aktarımı',
  'modelMonitoring.pd.handoffHelp':
    'Bağlayıcı ölçümleri PD moduna göre farklı aşamalardır. Süreler çakışabilir; TTFT üretmek için toplanmaz.',
  'modelMonitoring.pd.bootstrap': 'Bootstrap el sıkışma süresi',
  'modelMonitoring.pd.allocation': 'KV alım ayırma süresi',
  'modelMonitoring.pd.bootstrapQueue': 'Bootstrap bekleyen istekler',
  'modelMonitoring.pd.inflightQueue': 'Aktarımda işlenen istekler',
  'modelMonitoring.pd.preallocQueue': 'Ön ayırma bekleyen istekler',
  'modelMonitoring.pd.handoffQueueHelp':
    'Genel motor kuyruğundan ayrı bağlayıcı yaşam döngüsü kuyruklarıdır. Aynı istek birden fazla kuyruktan geçebilir; benzersiz istek olarak toplamayın.',
  'modelMonitoring.pd.routerRequests': 'Router · İstek hızı',
  'modelMonitoring.pd.requestRate': 'İstek hızı',
  'modelMonitoring.pd.routerRequestHelp':
    'Router üzerinde gözlemlenir; P ve D istek sayıları toplanmaz.',
  'modelMonitoring.pd.routerDuration': 'Gözlemlenen iletim süresi',
  'modelMonitoring.pd.routerDurationHelp':
    'Router istek süresi üst motor yürütmesini içerebilir. Saf rota seçimi yükü değildir ve motor sürelerine eklenmez.',
  'modelMonitoring.pd.tokenHelp':
    'Girdi tokenları P, üretilen tokenlar D üzerinden okunur. Motor işleme hızıdır, istemci yararlı işleme hızı değildir.',
  'modelMonitoring.pd.transferDuration': 'KV aktarım süresi',
  'modelMonitoring.pd.transferPost': 'KV aktarım gönderim süresi',
  'modelMonitoring.pd.transferQueue': 'KV aktarımı bekleyen istekler',
  'modelMonitoring.pd.transferSize': 'KV aktarım boyutu',
  'modelMonitoring.pd.transferSpeed': 'Bildirilen KV aktarım hızı',
  'modelMonitoring.pd.tpotHelp':
    'Tamamlanan her Decode isteğinde ilk Token sonrasındaki çıktı Token başına ortalama süredir. Sürekli üretim hızını gösterir; Decode aşamasının toplam süresi değildir. Özet ve örnek eğrileri seçilen istatistikleri kullanır; yüzdelikler ortalanmaz veya toplanmaz.',
  'modelMonitoring.pd.itlHelp':
    'Decode motorunun ardışık çıktı olayları arasındaki aralıktır; toplu çıktı tanımı motora bağlıdır. Üretim dalgalanmalarını ve duraklamaları gösterir. İstemcideki çıktı aralığı veya istek ortalaması TPOT değildir.',
  'modelMonitoring.pd.externalCacheHelp':
    'Bu roldeki motorun bildirdiği harici önbellek aramaları ve isabetleri; yerel önek önbelleği veya KV aktarım başarısı değildir.',
  'modelMonitoring.trendStatisticsExplanation':
    'Avg gözlemlenen isteklerin ortalama süresidir; P50, P95 ve P99 histogram kovalarından tahmin edilen yüzdeliklerdir. Her nokta kayan pencere kullanır; tüm çalıştırma veya yalıtılmış Benchmark aşaması istatistiği değildir. Örnek yüzdelikleri ortalanamaz veya toplanamaz.',
  'modelMonitoring.trendWindow': 'Kayan pencere:',
  'modelMonitoring.pd.roleInstances': 'Roller ve örnekler',
  'modelMonitoring.pd.engineObservation': 'Motor gözlemleri',
  'modelMonitoring.pd.routerObservation': 'Router gözlemleri',
  'modelMonitoring.pd.connectorObservation': 'Connector gözlemleri',
  'modelMonitoring.pd.serviceObservation': 'Hizmet girişi gözlemleri'
};
