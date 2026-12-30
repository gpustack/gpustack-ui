export default {
  'benchmark.detail.image.textOnlyStage':
    'Bu aşamada yalnızca metin istekleri gönderildi, bu nedenle Encoder kullanılmadı.',
  'benchmark.form.image.dataset': 'Sentetik görsel ve metin',
  'benchmark.form.image.title': 'Görsel iş yükü',
  'benchmark.form.image.percent': 'Görselli istekler (%)',
  'benchmark.form.image.count': 'Görselli istek başına görsel',
  'benchmark.form.image.format': 'Görsel biçimi',
  'benchmark.form.image.resolution': 'Çözünürlük (genişlik × yükseklik)',
  'benchmark.form.image.customResolution': 'Özel',
  'benchmark.form.image.width': 'Genişlik (piksel)',
  'benchmark.form.image.height': 'Yükseklik (piksel)',
  'benchmark.form.image.textTokens': 'Metin girdisi token uzunluğu',
  'benchmark.form.image.positiveInteger': 'Pozitif bir tam sayı girin.',
  'benchmark.form.image.integerRange':
    '{min} ile {max} arasında bir tam sayı girin.',
  'benchmark.form.image.formatRequired': 'Bir görsel biçimi seçin.',
  'benchmark.form.image.tooManyPixels':
    'Bir istekteki tüm görseller için en çok {max, number} piksel kullanın.',
  'benchmark.form.image.summary':
    '%{image} görselli · %{text} yalnız metin · görselli istek başına {count} × {format} ({width} × {height})',
  'benchmark.form.image.targetUnsupported':
    'Seçilen dağıtım görsel kabul etmiyor. Bu iş yükü için görsel destekleyen bir hedef seçin.',
  'benchmark.detail.image.requestType': 'İstek türü',
  'benchmark.detail.image.all': 'Tümü',
  'benchmark.detail.image.image': 'Görsel ve metin',
  'benchmark.detail.image.text': 'Yalnızca metin',
  'benchmark.detail.image.noRequests': 'Bu aşamada bu tür istek bulunmuyor.',
  'benchmark.detail.image.modalitiesUnavailable':
    'Bu aşamada istek türü istatistikleri kullanılamıyor.',
  'benchmark.detail.image.successShare': 'Başarı oranı',
  'benchmark.detail.image.actualShare': 'Ölçülen görselli istek payı',
  'benchmark.detail.image.count': 'Gönderilen görsel sayısı',
  'benchmark.detail.image.pixels': 'Gönderilen görsel pikseli',
  'benchmark.detail.image.bytes': 'Gönderilen görsel baytı',
  'benchmark.detail.image.inputTokens':
    'Girdi tokenları (görsel tokenları dahil)',
  'benchmark.detail.image.textOutputTokenLength':
    'Metin girdisi / çıktı token uzunluğu',
  'benchmark.detail.image.stageSeed': 'Bu noktada kullanılan görsel tohumu',
  'benchmark.detail.image.seedPolicy': 'Görsel tohum kuralı',
  'benchmark.detail.image.perStageSeed': 'Her ölçüm noktası için türetilir',
  'benchmark.detail.image.fixedStageSeed': 'Tüm ölçüm noktalarında aynı tohum',
  'benchmark.detail.image.topology': 'Dağıtım topolojisi',
  'benchmark.detail.image.unknownTopology': 'Bilinmiyor',
  'benchmark.detail.image.aggregateTopology': 'Birleşik dağıtım',
  'benchmark.storage.panel': 'Kıyaslama arşivleri',
  'benchmark.storage.title': 'Arşiv depolama',
  'benchmark.storage.used': 'Kaydedilen izleme verileri',
  'benchmark.storage.remaining': 'Kullanılabilir kapasite',
  'benchmark.storage.unlimited': 'Sınırsız kapasite',
  'benchmark.storage.limit': 'Genel kapasite sınırı',
  'benchmark.storage.warning':
    'Depolama kullanımı %{threshold} düzeyine ulaştı.',
  'benchmark.storage.full':
    'Kapasite sınırına ulaşıldı. Yeni arşiv yazmaları duraklatıldı.',
  'benchmark.storage.belowUsage':
    'Sınır mevcut kullanımdan düşük. Arşivler okunabilir; yeni yazmalar boş alan bekler.',
  'benchmark.storage.policy':
    'Tüm kuruluşlar aynı arşiv depolama sınırını paylaşır. Mevcut arşivler otomatik olarak silinmez. Yer açtığınızda veya sınırı yükselttiğinizde bekleyen arşivleme işlemleri otomatik olarak yeniden denenir.',
  'benchmark.storage.scope':
    'Sıkıştırılmış benchmark izleme arşivlerinin boyutu hesaplanır. Veritabanı dizinleri, günlükleri ve yedekleri ayrı hesaplanır.',
  'benchmark.storage.invalid':
    'En fazla 8,388,607.999999999 GiB pozitif kapasite girin veya sınırsız kapasiteyi seçin.',
  'benchmark.storage.loadFailed': 'Depolama kapasitesi okunamadı.',
  'benchmark.storage.saveFailed':
    'Kapasite sınırı kaydedilemedi. Girdiniz korundu.',
  'benchmark.storage.permission':
    'Arşiv kapasitesini yalnızca platform yöneticileri yönetebilir.',
  'benchmark.storage.reload': 'Yeniden dene',
  'benchmark.monitoring.archive.capacityFull':
    'Arşivleme duraklatıldı · kapasite sınırı',
  'benchmark.monitoring.archive.capacityHelp':
    'Kaydedilmiş izleme okunabilir. Yöneticiden alan açmasını isteyin; arşivleme otomatik yeniden denenir.',
  'benchmark.monitoring.runChanged':
    'Bu bağlantı farklı bir kıyaslama çalışmasına ait. Bu sonuçların izleme verilerini görmek için geçerli çalışmayı açın.',
  'benchmark.monitoring.archive.not_archived': 'Arşivlenmedi',
  'benchmark.monitoring.archive.ready': 'İzleme kaydedildi',
  'benchmark.monitoring.archive.partial': 'Kısmi arşiv',
  'benchmark.monitoring.archive.partialSamples':
    'Kaydedildi · bazı kaynak örnekleri eksik',
  'benchmark.monitoring.archive.partialSamplesHelp':
    'Arşivleme tamamlandı. Bazı kaynak metriklerinin örneklerinde boşluklar var. İstemci benchmark sonuçları ayrı gösterilir.',
  'benchmark.monitoring.archive.partialSamplesBoundary':
    'Kaynak toplama zamanı ve hız/gecikme hareketli pencereleri sınır sorgu değerlendirmelerini boş bırakabilir. Kapsam ham toplama sayısını değil sorgu değerlendirme noktalarını sayar; eksikler sıfırla doldurulmaz.',
  'benchmark.monitoring.archive.sampleCoverage':
    'Geçerli aralıkta en düşük geçerli sorgu noktası kapsamı: {observed}/{expected} (%{percent}).',
  'benchmark.monitoring.archive.shortPhaseCoverage':
    'Kaydedilen {total} fazın {count} tanesi {seconds} saniyelik hareketli pencereyi aşmaz; ilgili hız/gecikme eğilimleri faz içinde tam pencereye sahip değildir.',
  'benchmark.monitoring.archive.failed': 'Arşivleme başarısız',
  'benchmark.monitoring.archive.expired': 'Arşivin süresi doldu',
  'benchmark.monitoring.archive.no_data': 'İzleme verisi yok',
  'benchmark.monitoring.archive.pending': 'Arşivleme bekliyor',
  'benchmark.monitoring.archive.capturing': 'Arşivleniyor',
  'benchmark.monitoring.archive.finalizing': 'Arşiv tamamlanıyor',
  'benchmark.monitoring.archive.unavailable': 'Arşive erişilemiyor',
  'benchmark.monitoring.archive.permission': 'Arşivi yeniden deneme izni yok',
  'benchmark.monitoring.archive.retryFailed': 'Arşivi yeniden deneme başarısız',
  'benchmark.monitoring.archive.retry': 'Arşivi yeniden dene',
  'benchmark.monitoring.archive.help':
    'Kaydedilen izleme, bu çalışmayı ve ölçülen aşamalarını yeniden oynatır.',
  'benchmark.monitoring.archive.size': 'İzleme arşivi boyutu: {size}',
  'benchmark.monitoring.archive.checkpointSize':
    'Şu ana kadar kaydedilen: {size}',
  'benchmark.monitoring.archive.capturedUntil': 'Toplanan son zaman',
  'benchmark.monitoring.archive.expiresAt': 'Son kullanma zamanı',
  'benchmark.monitoring.client': 'İstemci',
  'benchmark.monitoring.requestLatency': 'Toplam istek süresi',
  'benchmark.monitoring.resourceDrilldownHelp':
    'Geçerli aralığı koruyarak erişilebilir Worker veya GPU açılır. Ayrıntılar fiziksel donanım geçmişini gösterir; adlar çalıştırma anlık görüntüsüdür.',
  'benchmark.monitoring.peakSourceChanged': 'Tepe kaynağı değişti',
  'benchmark.monitoring.peakSourceUnavailable': 'Tepe kaynağı bilinmiyor',
  'benchmark.monitoring.peakComparisonDefinition':
    'Örneklenen tepeler kaynak ve zaman içerir. Değişimler yalnızca eşleşen kaynaklar için gösterilir.',
  'benchmark.detail.slo.boundary': 'SLO sınırı',
  'benchmark.detail.slo.firstBreachLoad': 'İlk başarısız yük:',
  'benchmark.detail.slo.measurementUnavailable': 'Ölçüm verisi yok',
  'benchmark.detail.slo.moreTargets': '{count} ek SLO hedefi',
  'benchmark.detail.slo.moreFailures': '+{count} hedef karşılanmadı',
  'benchmark.detail.slo.successBelow':
    'Başarı oranı %{actual}, %{threshold} sınırının altında',
  'benchmark.detail.slo.allMeasuredPassed':
    'Ölçülen tüm noktalar SLO hedeflerini karşıladı',
  'benchmark.detail.slo.noHigherBreach':
    'Daha yüksek yükte SLO ihlali gözlemlenmedi',
  'benchmark.detail.configSource.fallback.title':
    'Başlangıç yapılandırması kaydedilmemiş',
  'benchmark.detail.configSource.fallback.description':
    '{instances} için gösterilen ayarlar, kıyaslama oluşturulurken geçerli olan model yapılandırmasından alınmıştır ve yalnızca referans amaçlıdır.',
  'benchmark.form.multipleEndpoints.tips':
    'Bu örneğin birden fazla çıkarım uç noktası var. Örnek kıyaslaması istekleri yalnızca bir uç noktaya gönderdiğinden örneğin tam performansını ölçemeyebilir. Bunun yerine bir rotayı kıyaslamayı değerlendirin.',
  'benchmark.detail.result.selectMeasuredPoint':
    '{load} {unit} ölçüm noktasını seç',
  'benchmark.detail.metric.ttftP99': 'TTFT p99',
  'benchmark.detail.metric.tpotP99': 'TPOT p99',
  'benchmark.detail.metric.itlP99': 'ITL p99',
  'benchmark.detail.statistics.p25': 'P25',
  'benchmark.detail.statistics.p50': 'P50',
  'benchmark.detail.statistics.p75': 'P75',
  'benchmark.detail.statistics.p90': 'P90',
  'benchmark.detail.stopReason.throughputGainConverged':
    'Verim artışı yakınsaması',
  'benchmark.detail.stopReason.throughputGainConverged.detail':
    'Son {points} ince arama noktasında kaydedilen zirvenin toplam artışı %{gain} ile %{threshold} eşiğinin altında kaldı; ince arama sona erdi. Bu sonuç yalnızca ölçülen noktaları kapsar.',
  'benchmark.detail.stopReason.throughputGainConverged.baseline':
    'Pencere başlangıcı: {load} {unit} yükte {throughput} tok/s',
  'benchmark.detail.stopReason.throughputGainConverged.best':
    'Pencerede kaydedilen en iyi: {load} {unit} yükte {throughput} tok/s',
  'benchmark.detail.stopReason.throughputGainConverged.range':
    'En iyi noktanın iki yanındaki ölçülen yükler: {lower}–{upper} {unit}',
  'benchmark.detail.stopReason.throughputGainConverged.point':
    'İnce arama noktası {point}: {load} {unit}, toplam TPS {throughput} tok/s, o ana kadarki en iyi {best} tok/s',
  'benchmark.detail.statistics.load': 'Yük ve verim',
  'benchmark.detail.statistics.latency': 'Gecikme',
  'benchmark.detail.statistics.tokens': 'İstek boyutu istatistikleri',
  'benchmark.detail.statistics.requestRate': 'Gerçekleşen istek hızı',
  'benchmark.detail.statistics.concurrency': 'Gerçekleşen eşzamanlılık',
  'benchmark.detail.statistics.requestsUnit': 'istek',
  'benchmark.detail.statistics.tokensUnit': 'token/istek',
  'benchmark.detail.statistics.successTotal': 'Başarılı / toplam istek',
  'benchmark.detail.statistics.requestSize': 'İstek boyutu',
  'benchmark.detail.statistics.requestSizeNote':
    'Girdi / çıktı token dağılımları',
  'benchmark.detail.statistics.load.min.tip':
    'Bu aşamada kaydedilen en düşük değerdir. Hızlar olay zamanlarına dayanır; eşzamanlılık işlenmekte olan istekleri sayar.',
  'benchmark.detail.statistics.load.max.tip':
    'Bu aşamada kaydedilen en yüksek değerdir. Kısa hız sıçramaları sürdürülebilir kapasiteyi göstermez. Ana zirve aşamaların ortalama toplam TPS değerinden seçilir.',
  'benchmark.detail.statistics.latency.min.tip':
    'Bu aşamadaki gecikme ölçütünün en küçük örneğidir. Birimler satırda belirtilir.',
  'benchmark.detail.statistics.latency.max.tip':
    'Bu aşamadaki gecikme ölçütünün en büyük örneğidir. ITL Max en uzun akış çıktısı aralığıdır.',
  'benchmark.detail.statistics.tokens.min.tip':
    'Bu aşamadaki başarılı isteklerin en düşük girdi/çıktı token sayısıdır.',
  'benchmark.detail.statistics.tokens.max.tip':
    'Bu aşamadaki başarılı isteklerin en yüksek girdi/çıktı token sayısıdır.',
  'benchmark.detail.latency.scrollHint':
    'Tüm yüzdelikleri görmek için yatay kaydırın',
  'benchmark.detail.latency.metric': 'Metrik',
  'benchmark.detail.latency.endToEnd': 'Uçtan uca gecikme',
  'benchmark.detail.validity.throughputDeclineGeneric':
    'Toplam TPS’deki sürekli düşüş nedeniyle test erken sona erdi. SLO sınırı bulunamadı.',
  'benchmark.detail.validity.declineEvidence.peak':
    'Ölçülen zirve: {tps} tok/s',
  'benchmark.detail.validity.declineEvidence.concurrency':
    'Eşzamanlılık {rate}: {tps} tok/s (%{drop} düşüş)',
  'benchmark.detail.validity.declineEvidence.rate':
    'Hedef istek hızı {rate} req/s: {tps} tok/s (%{drop} düşüş)',
  'benchmark.detail.validity.declineEvidence.details':
    'Verim değişikliklerini görüntüle',
  'benchmark.detail.marker.sloCapacity.tip':
    'Yapılandırılan tüm SLO hedeflerini sağlayan en yüksek ölçülen yük.',
  'benchmark.detail.marker.peakThroughput.tip':
    'Ölçülen noktalar arasında kaydedilen en yüksek toplam TPS.',
  'benchmark.detail.stage.measuredRate.tip':
    'İstek tamamlanma zamanlarına göre saniyede başarıyla tamamlanan isteklerin ölçülen hızıdır. Yapılandırılan geliş hızı değildir.',
  'benchmark.detail.stage.measuredConcurrency.tip':
    'Başarılı isteklerin başlangıçtan tamamlanmaya kadar olan aralıklarına göre ölçülen ortalama eşzamanlılıktır.',
  'benchmark.detail.stage.configuredConcurrency': 'Hedef eşzamanlılık',
  'benchmark.detail.stage.configuredRate': 'Hedef istek hızı',
  'benchmark.detail.stage.measuredConcurrency': 'Gerçekleşen eşzamanlılık Ort.',
  'benchmark.detail.stage.measuredRate': 'Gerçekleşen istek hızı Ort.',
  'benchmark.detail.validity.throughputDecline':
    'Artan yükteki ardışık {points} aşamada toplam TPS ölçülen zirvenin en az %{threshold} altında kaldığı için test erken sona erdi. SLO sınırı bulunamadı.',
  'benchmark.detail.stopReason.throughputDecline': 'Verim düşüşü koruması',
  'benchmark.detail.result.load': 'Sonuç yükü',
  'benchmark.detail.result.boundaryPair':
    '{pass} {unit} SLO’yu sağladı; {fail} {unit} sağlamadı',
  'benchmark.detail.result.sloConcurrency':
    'SLO’yu sağlayan en yüksek ölçülen eşzamanlılık',
  'benchmark.detail.result.sloRate':
    'SLO’yu sağlayan en yüksek ölçülen istek hızı',
  'benchmark.detail.result.totalPeak': 'Ölçülen en yüksek toplam verim',
  'benchmark.detail.result.measured': 'Ölçüm sonucu',
  'benchmark.detail.result.currentMeasured': 'Güncel ölçüm sonucu',
  'benchmark.detail.result.noSloPoint': 'Ölçülen hiçbir nokta SLO’yu sağlamadı',
  'benchmark.detail.result.noSustainedSloRate':
    'Ölçülen hiçbir noktada SLO karşılanırken hedef istek hızı sürdürülemedi',
  'benchmark.detail.result.boundaryLocated': 'SLO sınırı bulundu',
  'benchmark.detail.result.boundaryUnknown':
    'Daha yüksek SLO sınırı bulunamadı',
  'benchmark.detail.result.inProgress': 'Ölçüm sürüyor',
  'benchmark.detail.result.peakFact':
    'Tepe Verim: {load} {unit} düzeyinde {throughput} tok/s',
  'benchmark.form.load.minimumRate': 'En az {min} req/s istek hızı girin',
  'benchmark.form.load.positiveConcurrency':
    'Pozitif bir tam sayı eşzamanlılık değeri girin',
  'benchmark.form.load.rangeError': 'Üst sınır alt sınırdan büyük olmalıdır',
  'benchmark.title': 'Kıyaslamalar',
  'benchmark.button.add': 'Kıyaslama Ekle',
  'benchmark.button.edit': 'Kıyaslamayı Düzenle',
  'benchmark.button.clone': 'Kıyaslamayı Klonla',
  'benchmark.button.compare': 'Karşılaştır',
  'benchmark.table.model': 'Model',
  'benchmark.form.target': 'Kıyaslama hedefi',
  'benchmark.form.clone.targetUnavailable':
    'Özgün kıyaslama hedefi şu anda kullanılamıyor. İş yükü ayarlarını korumak için kullanılabilir bir hedef seçin.',
  'benchmark.table.dataset': 'Veri Kümesi',
  'benchmark.table.requestRate': 'İstek Oranı',
  'benchmark.table.gpu': 'GPU ',
  'benchmark.table.tpot': 'TPOT',
  'benchmark.table.ttft': 'TTFT',
  'benchmark.table.rps': 'İstek/s',
  'benchmark.table.tps': 'Token/s',
  'benchmark.table.inputLen': 'Giriş Uzunluğu',
  'benchmark.table.outputLen': 'Çıkış Uzunluğu',
  'benchmark.form.profile': 'Profil',
  'benchmark.form.totalRequests': 'Toplam İstek',
  'benchmark.form.concurrencyList': 'Eşzamanlılık Seviyeleri',
  'benchmark.form.loadType': 'Yük Türü',
  'benchmark.form.loadType.fixedRate': 'Sabit Hız',
  'benchmark.form.loadType.concurrency': 'Eşzamanlılık',
  'benchmark.form.loadType.sweep': 'Otomatik Tarama',
  'benchmark.form.autoTune': 'Otomatik Ayar',
  'benchmark.form.autoTune.rate.tip':
    'Yük ekseni saniyedeki istek sayısını kontrol eder. Elle mod, aşama listesindeki istek hızlarını çalıştırır; her aşama bir ölçülen yük noktasıdır.',
  'benchmark.form.autoTune.concurrency.tip':
    'Yük ekseni eşzamanlı istek sayısını kontrol eder. Elle mod, aşama listesindeki eşzamanlılık düzeylerini çalıştırır; her aşama bir ölçülen yük noktasıdır.',
  'benchmark.form.autoTune.goal.throughput':
    'Gecikme SLO hedefi yoksa Otomatik Ayar toplam verimin zirvesini arar.',
  'benchmark.form.autoTune.goal.slo':
    'Otomatik Ayar, yapılandırılmış tüm Ort./P95/P99 gecikme SLO hedeflerini karşılayan en yüksek yükü arar.',
  'benchmark.form.autoTune.rangeRate': 'Arama Aralığı · İstek Hızı (req/s)',
  'benchmark.form.autoTune.rangeFrom': 'Başlangıç',
  'benchmark.form.autoTune.rateFrom': 'Başlangıç Hızı (req/s)',
  'benchmark.form.autoTune.rateTo': 'Bitiş Hızı (req/s)',
  'benchmark.form.autoTune.concFrom': 'Başlangıç Eşzamanlılığı',
  'benchmark.form.autoTune.concTo': 'Bitiş Eşzamanlılığı',
  'benchmark.form.autoTune.rangeTo': 'Bitiş',
  'benchmark.form.autoTune.rangeConcurrency': 'Arama Aralığı · Eşzamanlılık',
  'benchmark.form.autoTune.rangeMin': 'min',
  'benchmark.form.autoTune.rangeMax': 'maks',
  'benchmark.form.autoTune.range.rate.tip':
    'Uyarlanabilir ramp arama aralığı — katı bir aralık: dışındaki hiçbir yük ölçülmez. Ramp minimumdan başlar ve maksimuma kadar ikiye katlanır. Sunucu minimumda zaten doyduysa, ölçülen sürdürülebilir hızı bildirir ve aralığı düşürmenizi ister; aralığın altını taramaz.',
  'benchmark.form.autoTune.range.concurrency.tip':
    'Uyarlanabilir ramp arama aralığı — katı bir aralık: dışındaki hiçbir yük ölçülmez. Ramp minimumdan başlar ve maksimuma kadar ikiye katlanır. Sunucu minimumda zaten doyduysa, ölçülen sürdürülebilir hızı bildirir ve aralığı düşürmenizi ister; aralığın altını taramaz.',
  'benchmark.form.autoTune.maxRate': 'Maksimum İstek Hızı',
  'benchmark.form.autoTune.maxConcurrency': 'Maksimum Eşzamanlılık',
  'benchmark.form.load.managedByProfile': 'profil tarafından yönetilir',
  'benchmark.form.load.searchLimit': 'Arama Limiti',
  'benchmark.form.autoTune.maxPoints': 'Maks. Test Noktası',
  'benchmark.form.autoTune.maxTotalSeconds': 'Maks. Toplam Süre (sn)',
  'benchmark.form.rateList': 'İstek Hızları (istek/sn)',
  'benchmark.detail.overview.rate': 'Hız / Eşzamanlılık',
  'benchmark.detail.running.hint':
    'Kıyaslama çalışıyor — %{progress} tamamlandı, şu ana kadar {points} nokta ölçüldü. Her nokta bittikçe bu sayfa otomatik güncellenir.',
  'benchmark.detail.running.finalizing':
    'Kıyaslama çalışması bitti — nihai sonuçlar hesaplanıp yükleniyor. Bu sayfa otomatik güncellenir.',
  'benchmark.detail.stage.saturationProbe': 'Doygunluk Probu',
  'benchmark.detail.aux.measured': '{requests} istek / {seconds}s',
  'benchmark.detail.aux.ceiling': 'üst sınır {rate} req/s',
  'benchmark.detail.aux.cap': 'esnek üst sınır {cap}',
  'benchmark.detail.aux.capClamped': 'aşım noktasını sınırladı',
  'benchmark.detail.aux.capRelaxed': 'gevşetildi — sonda düşük okudu',
  'benchmark.detail.aux.capUnused': 'hiç bağlayıcı olmadı',
  'benchmark.form.inputTokensList': 'Giriş Token Uzunlukları (tarama)',
  'benchmark.form.inputTokensList.placeholder': 'örn. 128, 4096, 32768',
  'benchmark.form.turns': 'Tur Sayısı (çok turlu)',
  'benchmark.form.turns.unit': 'tur',
  'benchmark.form.multiTurn': 'Çok turlu',
  'benchmark.form.multiTurn.tips':
    'Her örneği çok turlu bir konuşma olarak gönderir — her tur, birikmiş sohbet geçmişini taşıyan tek bir istektir. Yalnızca Sentetik (Rastgele) veri kümesi; sohbet uç noktası gerektirir.',
  'benchmark.form.stopOnSaturation.tips':
    'Doygunluğu daha da zorlamak yerine, verim düzleştiğinde çalıştırmayı durdurur (guidellm aşırı doygunluk kısıtı).',
  'benchmark.form.warmup': 'Isınma (%)',
  'benchmark.form.cooldown': 'Soğuma (%)',
  'benchmark.form.warmup.tips':
    "Her aşamanın İSTEKLERİNİN ilk %N'lik kısmını ölçüm penceresinden çıkarır (saniyelerinin ilk %N'lik kısmını değil). Soğuk başlatma etkilerini dışarıda bırakmak için kullanın — bir çalıştırmanın ilk birkaç isteği kararlı durumdan birkaç kat yavaş olabilir. Bir yüzde girin — örneğin 10, her aşamanın isteklerinin ilk %10'unu çıkarır.",
  'benchmark.form.cooldown.tips':
    "Her aşamanın İSTEKLERİNİN son %N'lik kısmını ölçüm penceresinden çıkarır; böylece aşamanın boşaldığı son bölüm dışarıda kalır. Bir yüzde girin — örneğin 10, her aşamanın isteklerinin son %10'unu çıkarır.",
  'benchmark.form.maxErrors': 'Maksimum Hata',
  'benchmark.form.maxErrorRate': 'Maks. Hata Oranı (%)',
  'benchmark.form.maxErrorRate.tips':
    'Başarısız isteklerin oranı bu düzeye ulaştığında aşamayı durdurur — sayılar ölçmeye değer olmaktan çıkmadan önce çalışmanın ne kadarının başarısız olabileceğine dair bir üst sınır. Yüzde girin — örneğin 5, aşamayı %5 hata oranında durdurur. Herhangi bir hata oranını tolere etmek için boş bırakın.',
  'benchmark.form.stopOnSaturation': 'Doygunlukta Durdur',
  'benchmark.form.datasetSeed.tips':
    'Sentetik veri üretme tohumu. Çok aşamalı çalıştırmada bu başlangıç tohumudur; her aşama başlangıç + aşama dizini kullanır (sabitlemek için «Gelişmiş» altındaki «Aşama başına farklı tohum» anahtarını kapatın).',
  'benchmark.form.randomSeed': 'Rastgele Tohum',
  'benchmark.form.randomSeed.tips':
    'Açık (varsayılan): her kıyaslama oluşturmada yeni bir seed ve her aşama farklı seed kullanır; böylece aynı yapılandırmayı yeniden çalıştırmak ilk çalıştırmanın önek önbelleğine düşmek yerine farklı veri gönderir. Kapalı: bir çalıştırmayı yeniden üretmek için seed sabitleyin ve aşamaların farklı olup olmayacağını seçin. Yalnızca Random veri kümesini etkiler.',
  'benchmark.form.seedIncrement': 'Aşama başına farklı tohum',
  'benchmark.form.seedIncrement.tips':
    'Açık (varsayılan): aşama tohumu = başlangıç + aşama dizini, aşamalar farklılaşır ve aşamalar arası önbellek yeniden kullanımı azalır. Kapalı: tüm aşamalar aynı tohumu kullanır. Yalnızca Random veri kümesini etkiler.',
  'benchmark.form.slo.ttft': 'Ort. TTFT ≤ (ms)',
  'benchmark.form.slo.p95Ttft': 'P95 TTFT ≤ (ms)',
  'benchmark.form.slo.p99Ttft': 'P99 TTFT ≤ (ms)',
  'benchmark.form.slo.tpot': 'Ort. TPOT ≤ (ms)',
  'benchmark.form.slo.p95Tpot': 'P95 TPOT ≤ (ms)',
  'benchmark.form.slo.p99Tpot': 'P99 TPOT ≤ (ms)',
  'benchmark.form.slo.avgLatency': 'Ort. Gecikme ≤ (ms)',
  'benchmark.form.slo.p95Latency': 'P95 Gecikme ≤ (ms)',
  'benchmark.form.slo.p99Latency': 'P99 Gecikme ≤ (ms)',
  'benchmark.form.slo.metric': 'Metrik',
  'benchmark.form.slo.aggregation': 'Toplama',
  'benchmark.form.slo.threshold': 'Eşik (ms)',
  'benchmark.form.slo.add': 'SLO Hedefi Ekle',
  'benchmark.form.slo.metric.ttft': 'TTFT',
  'benchmark.form.slo.metric.tpot': 'TPOT',
  'benchmark.form.slo.metric.latency': 'Gecikme',
  'benchmark.form.slo.agg.avg': 'Ort',
  'benchmark.form.slo.agg.p95': 'P95',
  'benchmark.form.slo.agg.p99': 'P99',
  'benchmark.form.slo.col.metric': 'Metrik',
  'benchmark.form.slo.col.threshold': 'Eşik',
  'benchmark.form.preset': 'Ön Ayar',
  'benchmark.form.rate': 'İstek Hızı (req/s)',
  'benchmark.form.concurrency': 'Eşzamanlılık',
  'benchmark.form.stages': 'Aşamalar',
  'benchmark.form.load.single': 'Tek çalıştırma',
  'benchmark.form.stages.mode.manual': 'Elle',
  'benchmark.detail.stageLimits': 'Aşama Başına Limitler',
  'benchmark.form.addStage': 'Aşama Ekle',
  'benchmark.form.maxRequests': 'Maks. İstek',
  'benchmark.form.maxSeconds': 'Maks. Saniye',
  'benchmark.form.maxSecondsCap': 'Maks. Saniye (hız başına)',
  'benchmark.form.requestsOrSeconds':
    'İstek veya Maks. Saniyeden en az birini girin.',
  'benchmark.form.sweepSize': 'Tarama Sayısı',
  'benchmark.form.sweepSize.tip':
    'Verim zirvesini bulmak için otomatik taranan hız sayısı.',
  'benchmark.form.requests': 'İstek',
  'benchmark.form.requestsPerRate': 'Hız başına istek',
  'benchmark.form.requestsPerRate.tip':
    'Birden çok hızı otomatik tarar; her hızda bu kadar istek gönderilir.',
  'benchmark.form.template': 'Hızlı Doldurma Şablonu',
  'benchmark.form.group.dataset': 'İş Yükü',
  'benchmark.form.group.load': 'Yük',
  'benchmark.form.group.distribution': 'Veri Dağılımı',
  'benchmark.form.group.distribution.input': 'Girdi Uzunluğu Dağılımı',
  'benchmark.form.group.distribution.output': 'Çıktı Uzunluğu Dağılımı',
  'benchmark.form.dist.spread': 'Yayılım (±)',
  'benchmark.form.dist.spread.tip':
    'Uzunluğun ortalama etrafındaki standart sapması (±); büyüdükçe uzunluklar daha dağınık olur.',
  'benchmark.form.dist.min': 'Min',
  'benchmark.form.dist.max': 'Maks',
  'benchmark.form.distribution.intro':
    'İstek uzunluklarını yukarıdaki ortalama etrafında değiştir (sabit uzunluk yerine). Boş = varsayılan. Yayılım = uzunlukların ne kadar değiştiği (standart sapma); Min/Max aralığı sınırlar.',
  'benchmark.form.group.constraints': 'Kısıtlamalar',
  'benchmark.form.group.slo': 'Gecikme SLO',
  'benchmark.form.group.execution': 'Durdurma Koşulları',
  'benchmark.form.group.advanced': 'Gelişmiş',
  'benchmark.form.inputStdev': 'Girdi Yayılımı (±)',
  'benchmark.form.inputMin': 'Girdi Min',
  'benchmark.form.inputMax': 'Girdi Maks',
  'benchmark.form.sharegpt.tokenLengthSettings': 'Token Uzunluğu Ayarları',
  'benchmark.form.sharegpt.tokenLengthSettings.tip':
    'Giriş token uzunluğunda yalnızca alt sınırı, yalnızca üst sınırı veya ikisini birden belirleyebilirsiniz. Çıkış uzunluğu da isteğe bağlıdır; boşsa özgün yanıt uzunluğu kullanılır.',
  'benchmark.form.sharegpt.inputRangeError':
    'Girdi Maks, Girdi Min değerinden küçük olamaz',
  'benchmark.form.sharegpt.positiveInteger': 'Pozitif bir tam sayı girin',
  'benchmark.form.outputStdev': 'Çıktı Yayılımı (±)',
  'benchmark.form.outputMin': 'Çıktı Min',
  'benchmark.form.outputMax': 'Çıktı Maks',
  'benchmark.form.sharedPrefix': 'Paylaşılan Önek',
  'benchmark.form.prefix.tip':
    'İstekler arasında paylaşılan ortak istem öneki (sistem istemi / RAG bağlamı); önek önbelleğinin yeniden kullanımını test eder. Her grup için — Önek Uzunluğu: önek Token sayısı; Adet: farklı önek sayısı; Ağırlık: o öneki kullanan isteklerin göreli payı.',
  'benchmark.form.prefix.intro':
    'İstekler arasında paylaşılan ortak bir istem öneki (sistem istemi / RAG bağlamı); önek önbelleği yeniden kullanımını test eder. Birden çok kova ekleyerek farklı önek uzunluklarını ağırlığa göre karıştırın.',
  'benchmark.form.prefix.length': 'Önek Uzunluğu',
  'benchmark.form.prefix.count': 'Adet',
  'benchmark.form.prefix.weight': 'Ağırlık',
  'benchmark.form.prefix.add': 'Önek Ekle',
  'benchmark.form.concurrencyList.tips':
    'Her eşzamanlılık seviyesi için ayrı bir kıyaslama çalıştırır (örneğin 40, 60, 80). Yukarıdaki tek İstek Hızını kullanmak için boş bırakın.',
  'benchmark.form.concurrencyList.placeholder': 'örn. 40, 60, 80',
  'benchmark.form.profile.maxThroughput.tips':
    'Zirve verimi bulur. GPU ve model karşılaştırması için alışılmış temel ölçüm.',
  'benchmark.form.profile.latencySlo.tips':
    'TTFT/TPOT hedeflerinizi hâlâ karşılayan en yüksek yükü bulur. Kapasite planlaması için.',
  'benchmark.form.profile.custom': 'Özel',
  'benchmark.form.profile.custom.tips':
    'Otomatik ayar arama aralığını veya elle bir aşama listesini kendiniz belirleyin — her alan düzenlenebilir.',
  'benchmark.table.inputTokenLength': 'Giriş Token Uzunluğu',
  'benchmark.table.outputTokenLength': 'Çıkış Token Uzunluğu',
  'benchmark.detail.summary.title': 'Özet',
  'benchmark.detail.configure.title': 'Yapılandırma',
  'benchmark.detail.environment.title': 'Ortam',
  'benchmark.detail.logs.title': 'Günlükler',
  'benchmark.form.totalRequests.tips': 'Toplam İstek',
  'benchmark.table.filter.bygpu': 'GPU ara',
  'benchmark.table.filter.bymodel': 'Model ara',
  'benchmark.table.filter.bydataset': 'Veri Kümesine göre filtrele',
  'benchmark.table.filter.byLoadType': 'Yük türüne göre filtrele',
  'benchmark.table.filter.byTargetMode': 'Hedef türüne göre filtrele',
  'benchmark.table.filter.byProfile': 'Profile göre filtrele',
  'benchmark.table.best': 'En iyi @',
  'benchmark.table.best.unit.concurrency': 'eşzaman',
  'benchmark.table.best.unit.rate': 'istek/sn',
  'benchmark.table.coverage': 'Kapsam',
  'benchmark.table.coverage.insufficient': 'Yetersiz',
  'benchmark.table.avg': 'Ort.',
  'benchmark.table.tailLatency': 'Kuyruk Gecikmesi',
  'benchmark.table.columnSettings': 'Sütun Ayarları',
  'benchmark.detail.summary.results': 'Test Sonuçları',
  'benchmark.detail.summary.recommendation': 'Ana sonuç',
  'benchmark.detail.summary.supporting': 'Ayrıntılı metrikler',
  'benchmark.detail.summary.stages': 'Aşamaya göre sonuçlar',
  'benchmark.detail.summary.totalStages': 'aşama',
  'benchmark.detail.summary.totalRequests': 'istek',
  'benchmark.detail.summary.totalDuration': 'süre',
  'benchmark.detail.termination.requestsExhausted':
    'Erken durduruldu: veri kümesi tükendi — yalnızca {processed}/{requested} istek çalıştı. Bu hız için daha büyük bir veri kümesi kullanın.',
  'benchmark.detail.termination.maxSeconds':
    'Erken durduruldu: aşama süre sınırına ulaşıldı — {processed}/{requested} istek çalıştı.',
  'benchmark.detail.termination.maxErrors':
    'Erken durduruldu: çok fazla hata — {processed}/{requested} istek çalıştı.',
  'benchmark.detail.termination.default':
    'Erken durduruldu ({reason}): {processed}/{requested} istek çalıştı.',
  'benchmark.detail.summary.stageDetail': 'Aşama ayrıntısı',
  'benchmark.detail.summary.performance': 'Performans',
  'benchmark.detail.reason.requestsSucceeded':
    '{total} istekten {ok} tanesi başarılı',
  'benchmark.detail.reason.withinSlo': 'SLO içinde',
  'benchmark.detail.reason.peakExceedsSlo':
    "Verim {rate} {unit} değerinde daha yüksek zirve yapar, ancak orada çalışmak SLO'yı ihlal eder — bu yüzden öneri SLO sınırıdır.",
  'benchmark.detail.reason.matchesPeak': 'Sürdürülebilir en yüksek verim',
  'benchmark.detail.validity.title': 'Test kapsamı',
  'benchmark.detail.validity.ok': 'OK',
  'benchmark.detail.validity.overload':
    'Throughput denemesi istekleri hız sınırı olmadan olabildiğince hızlı gönderir ve sunucuyu aşırı yükledi (yalnızca %{rate} başarılı) — pik verim güvenilir değil ve sunucunun doygunluk sınırını yansıtır.',
  'benchmark.detail.validity.underRange':
    'En iyi çalışma noktası en yüksek örneklenen noktadır — gerçek optimum daha yüksek olabilir. Aralığı genişletin (daha yüksek eşzamanlılık/hız) ve yeniden çalıştırın.',
  'benchmark.detail.validity.fewPoints':
    'Eğriye güvenmek için çok az ölçülen nokta var — sınırları / bütçeyi kontrol edin.',
  'benchmark.detail.validity.sloNeverMet':
    'Gecikme hedeflerini karşılayan hiçbir ölçüm noktası yok — sunucu bu SLO için çok yavaş; hedefleri düşürün veya dağıtımı değiştirin.',
  'benchmark.detail.validity.sloRateNotSustained':
    'Hedef istek hızı {offered} req/s, ortalama tamamlanma hızı {achieved} req/s idi. Bu nokta gecikme ve başarı hedeflerini karşıladı, ancak hedef hız sürdürülemediği için SLO kapasitesi hesabına katılmadı.',
  'benchmark.detail.validity.sloNotBinding':
    'SLO sınırı bulunamadı. En yüksek ölçülen yük gecikme hedeflerini karşılarken arama {rate} yakınındaki verim platosunda durdu. Uygun aralık ve bütçe içinde SLO aramasını sürdürün.',
  'benchmark.detail.validity.notSaturated':
    'En iyi çalışma noktası en yüksek ölçülen noktadır ve hiçbir ölçüm noktasında istek başarı oranı %95’in altına düşmedi — gerçek optimum daha yüksek olabilir. Arama aralığının üst sınırını artırıp yeniden çalıştırın.',
  'benchmark.detail.validity.budgetExhausted':
    'Sonuç araması tamamlanmadan ölçüm bütçesi tükendi. {which, select, seconds{Maksimum Toplam Süre} other{Maksimum Test Noktası}} değerini artırıp yeniden ölçün.',
  'benchmark.detail.validity.saturatedAtLowerBound':
    'Arama aralığının alt sınırı bu dağıtımın taşıyabileceğinin (~{ceiling} istek/s) üzerinde; aralık içindeki hiçbir yük optimum olamaz. Arama aralığını düşürüp yeniden çalıştırın.',
  'benchmark.detail.validity.peakAtFloor':
    'En iyi çalışma noktası ölçülen EN DÜŞÜK noktadır — gerçek optimum arama aralığının altında olabilir. Arama aralığının alt sınırını düşürüp yeniden çalıştırın.',
  'benchmark.detail.validity.pointHighError':
    'Bir ölçüm noktasının başarı oranı düşük (%{rate} başarılı) — sunucuyu aşırı yükledi ve güvenilir değil.',
  'benchmark.detail.reason.confidence': 'Güven',
  'benchmark.detail.confidence.high': 'Yüksek',
  'benchmark.detail.confidence.medium': 'Orta',
  'benchmark.detail.summary.metadata': 'Meta Veriler',
  'benchmark.detail.summary.metrics': 'Test Metrikleri',
  'benchmark.detail.summary.latency': 'Gecikme',
  'benchmark.detail.summary.throughput': 'Verim',
  'benchmark.detail.summary.request': 'İstekler',
  'benchmark.detail.avg.reqLatency': 'İstek Gecikme Ort.',
  'benchmark.detail.avg.ttft': 'TTFT Ort.',
  'benchmark.detail.avg.tpot': 'TPOT Ort.',
  'benchmark.detail.avg.itl': 'ITL Ort.',
  'benchmark.detail.throughput.totalToken': 'Toplam Verim',
  'benchmark.detail.throughput.inputToken': 'Giriş Verimi',
  'benchmark.detail.throughput.outputToken': 'Çıkış Verimi',
  'benchmark.detail.requests.total': 'Toplam İstek',
  'benchmark.detail.requests.success': 'Başarılı İstekler',
  'benchmark.detail.requests.failed': 'Başarısız İstekler',
  'benchmark.detail.requests.samplingCancelled': 'Örnekleme iptalleri',
  'benchmark.detail.requests.samplingCancelledTip':
    'Örnekleme hedefine ulaşıldığında {count} istek iptal edildi ve başarı oranından çıkarıldı. Ölçülen istek sayısı: {total}.',
  'benchmark.detail.requests.incomplete': 'Tamamlanmamış İstekler',
  'benchmark.detail.requests.concurrency': 'Gerçekleşen eşzamanlılık Ort.',
  'benchmark.detail.requests.concurrency.max': 'Gerçekleşen eşzamanlılık Maks.',
  'benchmark.detail.percentile.latency': 'Gecikme',
  'benchmark.detail.percentile.inputTokens': 'Giriş Tokenları',
  'benchmark.detail.percentile.outputTokens': 'Çıkış Tokenları',
  'benchmark.detail.percentile.input': 'Giriş',
  'benchmark.detail.percentile.output': 'Çıkış',
  'benchmark.detail.percentile.total': 'Toplam',
  'benchmark.detail.configure.tokenLength': 'Token Uzunluğu (Giriş/Çıkış)',
  'benchmark.detail.percentile.title': 'Yüzdelik Dilim',
  'benchmark.detail.modelName': 'Model Adı',
  'benchmark.detail.instanceName': 'Örnek Adı',
  'benchmark.detail.members.title': 'Üyeler',
  'benchmark.detail.members.role': 'Rol',
  'benchmark.detail.members.autoInjected': 'Otomatik eklenen',
  'benchmark.detail.members.endpoint': 'Uç nokta',
  'benchmark.detail.configure': 'Yapılandırma',
  'benchmark.detail.config.deployment': 'Dağıtım',
  'benchmark.detail.config.benchmark': 'Kıyaslama',
  'benchmark.detail.best.peak': 'Pik Verim',
  'benchmark.detail.best.slo': 'SLO içinde Maks.',
  'benchmark.detail.slo.target': 'SLO Hedefi',
  'benchmark.detail.slo.capacity': 'SLO kapasitesi',
  'benchmark.detail.slo.capacity.locatedHint':
    'Bunun üzerindeki bir yükte SLO ihlali ölçüldü; dolayısıyla gerçek sınır burasıdır.',
  'benchmark.detail.slo.capacity.floorHint':
    'Bunun üzerinde hiçbir ölçüm yapılmadı — arama daha önce sona erdi — bu yüzden "en az bu kadar" olarak okuyun. Gerçek kırılma noktası daha yukarıdadır ve ölçülmedi.',
  'benchmark.detail.tpot.tip':
    "TPOT: yalnızca çözme aşamasında token başına süre = (son token − ilk token) / (çıktı token sayısı − 1), ilk token gecikmesi hariç. guidellm'de inter_token_latency_ms alanına karşılık gelir ve vLLM gibi araçların bildirdiği TPOT ile aynıdır. Sunucu artımlı akış yapmıyorsa (tüm çıktı tek parçada, düşük yükte yaygın) ölçülecek bir aralık yoktur ve burada ilk token dahil token başına süreye geri düşülür.",
  'benchmark.detail.itl.tip':
    "ITL (Inter-Token Latency): ardışık akış çıktıları arasındaki ölçülen aralık — aralık başına tek örnek, istekler arasında birleştirilir, ilk token gecikmesi hariç. TPOT'tan farkı örnek ayrıntı düzeyidir: TPOT istek başına tek ortalamadır, bu yüzden tek bir takılma aynı isteğin diğer aralıklarıyla ortalanıp kaybolur; ITL her aralığı koruduğu için takılma kuyruğa ulaşır. vLLM ve SGLang ile aynı tanım. Birden çok token taşıyan bir yığın (spekülatif çözme) yine tek aralık sayılır.",
  'benchmark.detail.chart.sloBreached': 'SLO ihlali',
  'benchmark.detail.chart.success': 'Başarı oranı',
  'benchmark.detail.reason.peakTradeoff':
    'Zirve {rate} {unit} düzeyinde: toplam verim %{gain}, TTFT p99 {cost}',
  'benchmark.detail.unit.avg': 'ort.',
  'benchmark.detail.p99.ttft': 'TTFT p99',
  'benchmark.detail.p99.tpot': 'TPOT p99',
  'benchmark.detail.p99.itl': 'ITL p99',
  'benchmark.detail.max.itl': 'ITL Maks.',
  'benchmark.detail.lowSample':
    'Bu aşamada {count} örnek var, p99 üzerinde yalnızca {tail} tanesi bulunuyor — kuyruk bir avuç isteğe bağlı. Gösterge olarak okuyun, SLO sonucu olarak değil (p99 tahmin gibi davranması için ~1000 örnek gerekir).',
  'benchmark.detail.successPill': '%{pct} başarılı · {ok} / {total} istek',
  'benchmark.detail.summary.stagesHint':
    'Ayrıntı için herhangi bir satıra tıklayın',
  'benchmark.detail.chart.loadSweep': 'Yük taraması',
  'benchmark.detail.chart.loadSweep.note':
    'Yük arttıkça toplam verim ve {metric}',
  'benchmark.detail.chart.dualAxisHint':
    'Sol eksen (toplam verim) doğrusaldır — her kılavuz çizgisi aynı miktarı ekler. Sağ eksen, gösterilen gecikme metriği için logaritmiktir — her çizgi altındakinin 10 katıdır. Metriğin adını sağ eksen başlığından okuyabilirsiniz.',
  'benchmark.detail.chart.logHint':
    'Bu eksende her kılavuz çizgisi altındakinin 10 katıdır; eşit oranlar eşit uzaklık olarak okunur. Doğrusal ölçek düşük yüklü aşamaları sıfıra bastırır.',
  'benchmark.detail.chart.ttftDist': 'TTFT dağılımı',
  'benchmark.detail.chart.ttftDist.note':
    'p25–p75 bandı + p50 çizgisi + p99 kesikli · genişleyen bant dağılımın açıldığını gösterir',
  'benchmark.detail.chart.rateShortfall':
    'İstek hızı: yapılandırılan vs ulaşılan',
  'benchmark.detail.chart.rateShortfall.note':
    'İki çizginin ayrıldığı ilk aşama gerçek üst sınırdır',
  'benchmark.detail.chart.latencyComposition': 'Gecikme bileşimi',
  'benchmark.detail.chart.latencyComposition.note':
    'Çizgiler arası = ilk token sonrasının tamamı (kod çözme, zamanlama kesintisi, toplu iş beklemesi)',
  'benchmark.detail.chart.frontier': 'Gecikme–verim sınırı',
  'benchmark.detail.chart.frontier.note':
    "Her ek tok/s'nin kuyruk gecikmesi olarak bedeli · her nokta bir aşama",
  'benchmark.detail.chart.throughputSplit': 'Verim dağılımı',
  'benchmark.detail.chart.throughputSplit.note':
    'Girdi/çıktı payı — prefill mi decode mu ağırlıklı',
  'benchmark.detail.chart.concShortfall':
    'Eşzamanlılık: yapılandırılan vs gerçek',
  'benchmark.detail.chart.concShortfall.note':
    'Eksik = max(hedef eşzamanlılık − ölçülen ortalama eşzamanlılık, 0). Her ölçüm noktasında ayrı hesaplanır, birikimli değildir. Ortalama ve fark kesirli olabilir; kırmızı çizgi sıfırdan başlayan bağımsız sağ eksenden okunur.',
  'benchmark.detail.chart.efficiency': 'Verimlilik eğrisi',
  'benchmark.detail.chart.efficiency.note':
    'Uçuştaki istek başına tok/s · getirinin azalmaya başladığı nokta',
  'benchmark.detail.chart.latencyDist': 'İstek gecikmesi dağılımı',
  'benchmark.detail.chart.latencyDist.note':
    'İstek başına uçtan uca: bekleme, ilk token ve üretimin tamamı',
  'benchmark.detail.chart.tpotPercentiles': 'TPOT yüzdelikleri',
  'benchmark.detail.chart.tpotPercentiles.note':
    'Token başına çözme süresi, ilk token hariç · istek başına tek değer, yani yük altında çözmenin yavaşlamasını gösterir, tek tek takılmaları değil',
  'benchmark.detail.chart.itlPercentiles': 'ITL yüzdelikleri',
  'benchmark.detail.chart.itlPercentiles.note':
    'Ardışık akış çıktıları arasındaki ölçülen aralık · aralık başına tek örnek, bu yüzden kuyrukta tek tek takılmalar görünür',
  'benchmark.detail.chart.success.note':
    'Bazı istekler başarısız olduğu için gösteriliyor',
  'benchmark.detail.chart.legend.shortfall': 'Eksik',
  'benchmark.detail.chart.legend.attainment': 'Korunan',
  'benchmark.detail.chart.legend.configured': 'Hedef',
  'benchmark.detail.chart.legend.achieved': 'Gerçekleşen Ort.',
  'benchmark.detail.chart.legend.actual': 'Gerçekleşen Ort.',
  'benchmark.detail.chart.legend.generation': 'Üretim',
  'benchmark.detail.chart.legend.perRequest': 'İstek başına tok/s',
  'benchmark.detail.chart.axis.latency': 'Gecikme',
  'benchmark.detail.chart.axis.latencySec': 'İstek gecikmesi (s)',
  'benchmark.detail.chart.axis.inFlight': 'Uçuştaki istekler',
  'benchmark.detail.chart.axis.shortfall': 'Eksik (istek)',
  'benchmark.detail.chart.axis.successRate': 'Başarı oranı (%)',
  'benchmark.detail.chart.axis.load.rate': 'Hedef istek hızı (req/s)',
  'benchmark.detail.chart.axis.load.concurrency': 'Hedef eşzamanlılık (istek)',
  'benchmark.detail.chart.axis.throughput': 'Toplam verim (tok/s)',
  'benchmark.detail.chart.axis.concurrencyAvg':
    'Gerçekleşen eşzamanlılık Ort. (istek)',
  'benchmark.detail.reason.peakTradeoffPlain':
    'Zirve {rate} {unit} düzeyinde: toplam verim %{gain}',
  'benchmark.detail.summary.showMore': '{n} tane daha göster',
  'benchmark.detail.summary.showLess': 'Daha az göster',
  'benchmark.detail.selectedStage': 'Seçili Aşama',
  'benchmark.detail.showPercentiles': 'Yüzdelikleri göster',
  'benchmark.detail.hidePercentiles': 'Yüzdelikleri gizle',
  'benchmark.detail.status': 'Durum',
  'benchmark.detail.status.recommended': 'SLO Kapasitesi',
  'benchmark.detail.status.peak': 'Tepe Verim',
  'benchmark.detail.status.overloaded': 'Aşırı Yük',
  'benchmark.detail.status.declining': 'Verim düşüşü',
  'benchmark.detail.status.healthy': 'Sağlıklı',
  'benchmark.state.stoppedAt': '%{percent} seviyesinde durduruldu',
  'benchmark.detail.stopReason.label': 'Arama şurada bitti',
  'benchmark.detail.stopReason.capacityPlateau': 'verim platosu',
  'benchmark.detail.stopReason.upperBound': 'aralık üst sınırı',
  'benchmark.detail.stopReason.budgetPoints': 'nokta bütçesi',
  'benchmark.detail.stopReason.budgetSeconds': 'süre bütçesi',
  'benchmark.detail.stopReason.sloFailed': 'bir gecikme eşiği',
  'benchmark.detail.stopReason.converged': 'yakınsama',
  'benchmark.detail.stopReason.overloaded': 'sunucu aşırı yüklenmesi',
  'benchmark.detail.stopReason.pointFailed': 'sonuç vermeyen bir nokta',
  'benchmark.detail.stopReason.probeBound': 'doygunluk sondasının sınırı',
  'benchmark.detail.recommend.text':
    'En İyi: eşzamanlılık {rate} — pik verimin %{pct} ({tps} tok/s), TTFT {ttft} ms{slo, select, yes{, SLO içinde} other{}}.',
  'benchmark.detail.analysis.text':
    'Eşzamanlılık {rate}, {tps} tok/s sağlar{prev, select, yes{ — {prevRate} değerine göre %{prevUp} daha fazla verim} other{}}{next, select, yes{; {nextRate} değerine çıkmak verime yalnızca %{nextUp} eklerken TTFT %{nextTtftUp} artar} other{}}. Bu nedenle {rate} en iyi çalışma noktasıdır{slo, select, yes{, SLO içinde} other{}}.',
  'benchmark.detail.specDigest': 'Yapılandırma Sürümü',
  'benchmark.detail.modelFile': 'Model Dosyası',
  'benchmark.detail.kvCache': 'Genişletilmiş KV Önbellek',
  'benchmark.detail.cacheService': 'Önbellek Hizmeti',
  'benchmark.detail.speculativeDecoding': 'Spekülatif Çözümleme',
  'benchmark.detail.inputOutputTokenLength': 'Token Uzunluğu (Giriş/Çıkış)',
  'benchmark.env.gpuName': 'GPU Adı',
  'benchmark.env.workerName': 'İşçi Düğüm Adı',
  'benchmark.env.hostedMembers': 'Üyeler',
  'benchmark.env.index': 'İndeks',
  'benchmark.env.system': 'Sistem',
  'benchmark.env.runtimeVersion': 'Çalışma Zamanı Sürümü',
  'benchmark.env.driverVersion': 'Sürücü Sürümü',
  'benchmark.env.cpuCounts': 'CPU Çekirdekleri',
  'benchmark.table.export.config': 'Yapılandırmayı Dışa Aktar',
  'benchmark.button.import': 'Yapılandırmayı İçe Aktar',
  'benchmark.import.select': 'Yapılandırma seçin',
  'benchmark.import.invalid':
    'GPUStack üzerinden dışa aktarılan karşılaştırma yapılandırmasının JSON dosyasını seçin.',
  'benchmark.import.review':
    'Çalıştırmadan önce yük ayarlarını ve ortam değişkenlerini inceleyin. Bu sunucudan bir hedef seçin.',
  'benchmark.table.export.results': 'Sonuçları Dışa Aktar',
  'benchmark.form.nonLlmModel.tips':
    'Kıyaslama şu anda yalnızca LLM modellerini destekliyor',
  'benchmark.detail.result.duration': 'Süre',
  'benchmark.form.pdGroup.tips':
    'Ayrıştırılmış bir grup bütün olarak ölçülür: her istek router üzerinden girer, bu yüzden seçilecek bir üye yoktur. Sunucu yükü routera gönderir ve yük üretecini ağırlıkları tutan bir worker üzerinde çalıştırır.',
  'benchmark.detail.monitoring': 'İzleme',
  'benchmark.detail.monitoring.tips':
    'Bu çalışmanın zaman aralığı için panoyu açar. Ayrıştırılmış bir grup, prefill kuyruğunun, decode kuyruğunun ve KV aktarımının ayrı ayrı gösterildiği PD panosuna gider.',
  'benchmark.form.targetMode': 'Kıyaslama hedefi türü',
  'benchmark.form.targetMode.instance': 'Örnek (motoru ölçer)',
  'benchmark.form.targetMode.route': 'Rota (dağıtımı ölçer)',
  'benchmark.form.targetMode.tips.instance':
    'Yük doğrudan tek bir motora gider — ayrıştırılmış bir grubun routerı ya da düz bir modelin tek bir kopyası — ve yolda motordan başka bir şey yoktur.',
  'benchmark.form.targetMode.tips.route':
    'Yük, istemcilerin çağırdığı girişten geçer, böylece düz bir modelin tüm kopyaları işin içine girer; ayrıştırılmış ve toplu dağıtımları aynı kart sayısında karşılaştırmak için bunu kullanın.',
  'benchmark.form.targetMode.tips.results.title': 'Rota sonuçlarını yorumlama',
  'benchmark.form.targetMode.tips.results':
    "Rota, sunucunun proxy'sini yola dahil eder. Yüksek eşzamanlılıkta proxy dağıtımdan önce doyuma ulaşıp istekleri düşürebilir; düşürülen istekler gecikme sayılarına girmediği için TTFT / TPOT olduğundan daha iyi görünebilir. Rota modu sonuçlarını hata ve tamamlanmamış istek sayılarıyla birlikte okuyun.",
  'benchmark.detail.targetMode.route': 'Rota (dağıtım) · {route}',
  'benchmark.detail.targetMode.router': 'Örnek (Router)',
  'benchmark.form.target.route': 'Rota',
  'benchmark.form.target.route.empty':
    "Bu kümede hizmet verebilen bir LLM'e yönelen rota yok. Bir rota dağıtın ya da bunun yerine bir örnek ölçün.",
  'benchmark.detail.result.basic': 'Temel',
  'benchmark.monitoring.awaitingStages': 'Ölçülen yük aşamaları bekleniyor',
  'benchmark.monitoring.recordedRuntime':
    'Kaydedilen üyelerin motor gözlemleri diğer istekleri içerebilir. İstemci aşama sonuçları ve kaynak istatistikleri kendi ölçüm sınırlarını korur.',
  'benchmark.monitoring.rollingContext':
    'Eğilimler {seconds}s kayan pencere kullanır; test öncesi veya aşamalar arasındaki gözlemleri içerebilir.',
  'benchmark.monitoring.measurement': 'Ölçüm',
  'benchmark.monitoring.measurements': 'ölçüm',
  'benchmark.monitoring.pointView': 'Ölçüm görünümü',
  'benchmark.monitoring.loadComparison': 'Yük karşılaştırması',
  'benchmark.monitoring.explorationProcess': 'Arama süreci',
  'benchmark.monitoring.loadComparisonHelp':
    'Aynı girdi uzunluğundaki ölçümleri hedef yüke göre artan sırada karşılaştırın. Her ölçümün özgün izleme örnekleri korunur.',
  'benchmark.monitoring.explorationProcessHelp':
    'Ölçümleri kayıtlı yürütme sırası ve arama gruplarıyla izleyin. İzleme gerçek zaman eksenini kullanır; tüm çalıştırma ve aşama yakınlaştırması yalnızca görüntülenen aralığı değiştirir.',
  'benchmark.monitoring.timeLegendHelp':
    'Gösterge, görüntülenen aralıktaki son geçerli örneği gösterir; üzerine gelindiğinde veya imleç sabitlendiğinde incelenen örneği gösterir.',
  'benchmark.monitoring.highestMeasuredPass':
    'Ölçülen en yüksek SLO uyumlu yük',
  'benchmark.monitoring.adjacentBreach': 'En yakın yüksek SLO ihlali',
  'benchmark.monitoring.measuredPeak': 'Ölçülen aktarım zirvesi',
  'benchmark.monitoring.designation.capacity': 'SLO sınırı',
  'benchmark.monitoring.designation.breach': 'Sınır üstü',
  'benchmark.monitoring.search.expand': 'Aralığı genişlet',
  'benchmark.monitoring.search.refineSlo': 'SLO sınırını daralt',
  'benchmark.monitoring.search.refinePeak': 'Aktarım aralığını daralt',
  'benchmark.monitoring.search.manual': 'Manuel ölçümler',
  'benchmark.monitoring.search.single': 'Tek ölçüm',
  'benchmark.monitoring.search.probe': 'Doygunluk yoklaması',
  'benchmark.monitoring.searchHistoryHelp':
    'Gruplar kayıtlı ölçüm sırasına ve yüklere dayanır: yeni en yüksek yükler aralığı genişletir, bilinen aralıktaki noktalar onu daraltır. Sıralama, ölçüm numaralarını ve izleme zamanlarını değiştirmez.',
  'benchmark.monitoring.executionHelp':
    'Ölçümler kayıtlı yürütme sırasıyla gösterilir. Sıralama, numaralarını veya izleme zamanlarını değiştirmez.',
  'benchmark.monitoring.adjacentLoad': 'Bitişik düşük yük',
  'benchmark.monitoring.previousPoint': 'Önceki nokta',
  'benchmark.monitoring.nextPoint': 'Sonraki nokta',
  'benchmark.monitoring.previousMeasurement': 'Önceki ölçüm',
  'benchmark.monitoring.nextMeasurement': 'Sonraki ölçüm',
  'benchmark.monitoring.compareAdjacentLoad': 'Bitişik yükü karşılaştır',
  'benchmark.monitoring.comparePreviousMeasurement':
    'Önceki ölçümü karşılaştır',
  'benchmark.monitoring.inputLength': 'Girdi uzunluğu',
  'benchmark.monitoring.title': 'Aşamalar ve izleme',
  'benchmark.monitoring.stageResults': 'Aşama sonuçları',
  'benchmark.monitoring.stageDetails': 'Aşama ayrıntıları',
  'benchmark.monitoring.concurrencyUnit': 'eşzamanlılık',
  'benchmark.monitoring.stage': 'Aşama',
  'benchmark.monitoring.selectedStage': 'Seçili aşama',
  'benchmark.monitoring.resourceObservations': 'Kaynak gözlemleri',
  'benchmark.monitoring.statistics': 'Test istatistikleri',
  'benchmark.monitoring.stageComparison': 'Aşamaları karşılaştır',
  'benchmark.monitoring.backResults': 'Sonuçlara dön',
  'benchmark.monitoring.previous': 'Önceki aşama',
  'benchmark.monitoring.next': 'Sonraki aşama',
  'benchmark.monitoring.designation.recommended': 'Önerilen',
  'benchmark.monitoring.designation.peak': 'Zirve',
  'benchmark.monitoring.designation.declining': 'Düşüş',
  'benchmark.monitoring.baseline': 'Karşılaştırma temeli',
  'benchmark.monitoring.custom': 'Temel aşamayı seç',
  'benchmark.monitoring.comparePrevious': 'Önceki aşamayla karşılaştır',
  'benchmark.monitoring.compareCharts': 'Grafiklerde karşılaştır',
  'benchmark.monitoring.endComparison': 'Karşılaştırmayı bitir',
  'benchmark.monitoring.comparisonDefinition':
    'İstemci yüzdelikleri ayrı aşama gözlemleridir. Kaynak yüzdeleri yüzde puanıyla karşılaştırılır. Eksik değerler ve sıfır temel — gösterir.',
  'benchmark.monitoring.metric': 'Metrik',
  'benchmark.monitoring.change': 'Değişim',
  'benchmark.monitoring.percentagePoints': 'yüzde puanı',
  'benchmark.monitoring.fullRun': 'Tüm test',
  'benchmark.monitoring.zoomStage': 'Aşamayı yakınlaştır',
  'benchmark.monitoring.curveRange': 'Grafik zamanı',
  'benchmark.monitoring.successfulRequests': 'başarılı istek',
  'benchmark.monitoring.samplingDefinition':
    'GPU ortalama ve tepe değerleri ilişkili cihaz örneklerindendir. KV ve CPU örnek tepesini, bellek aşama içindeki son örneği gösterir. Paylaşılan kaynaklarda başka yükler olabilir; eksik örnekler sıfırla doldurulmaz.',
  'benchmark.monitoring.instanceResources': 'Örnek / kaynaklar',
  'benchmark.monitoring.inference': 'Çıkarım',
  'benchmark.monitoring.gpuAveragePeak': 'GPU ortalama / tepe',
  'benchmark.monitoring.gpuPeak': 'GPU örnek tepe değeri',
  'benchmark.monitoring.kvPeak': 'KV örnek tepe değeri',
  'benchmark.monitoring.cpuPeak': 'CPU örnek tepe değeri',
  'benchmark.monitoring.waitingPeak': 'Bekleyen istek tepe değeri',
  'benchmark.monitoring.memoryEnd': 'Bellek · aşama sonu / toplam',
  'benchmark.monitoring.peakAt': 'Tepe zamanı',
  'benchmark.monitoring.highSamples': '≥%90 örnekler',
  'benchmark.monitoring.samples': 'Örnek sayısı',
  'benchmark.monitoring.sampling': 'Örnekleme durumu',
  'benchmark.monitoring.sampled': 'Örnekler mevcut',
  'benchmark.monitoring.restricted': 'Kaynak gözlemlerine erişim kısıtlı',
  'benchmark.monitoring.queryFailed': 'İzleme sorgusu başarısız',
  'benchmark.monitoring.historyNotRecorded':
    'Bu çalıştırma için izleme ilişkileri kaydedilmemiş. Özgün kıyaslama sonuçları görüntülenebilir.',
  'benchmark.monitoring.historyAssociationNotVisible':
    'Kaydedilen model veya örnekler kullanılamıyor ya da görünür değil. Kıyaslama sonuçları kullanılabilir.',
  'benchmark.monitoring.historyAssociationChanged':
    'Kaydedilen çalışma ilişkileri değiştiğinden izleme geçmişi güvenilir biçimde gösterilemiyor. Kıyaslama sonuçları kullanılabilir.',
  'benchmark.monitoring.noSamples': 'Seçilen aralıkta kayıtlı örnek yok',
  'benchmark.monitoring.noHistory': 'Bu aralıkta izleme geçmişi yok',
  'benchmark.monitoring.partial': 'Bazı izleme örnekleri eksik',
  'benchmark.monitoring.timingUnavailable': 'Kesin aşama zamanı yok',
  'benchmark.monitoring.sloUnset': 'SLO yapılandırılmadı',
  'benchmark.monitoring.insufficient': 'Yetersiz veri',
  'benchmark.monitoring.sloPass': '✓ SLO karşılandı',
  'benchmark.monitoring.sloFail': '✕ SLO aşıldı',
  'benchmark.monitoring.timeline': 'Aşama zaman çizelgesi',
  'benchmark.monitoring.totalThroughput': 'Toplam verim',
  'benchmark.monitoring.instances': 'Örnekler',
  'benchmark.monitoring.focus': 'Örneğe odaklan',
  'benchmark.monitoring.allInstances': 'Tüm örnekler',
  'benchmark.monitoring.instanceOutput': 'Örneğe göre çıktı verimi',
  'benchmark.monitoring.instanceLoad':
    'Örneğe göre çalışan ve bekleyen istekler',
  'benchmark.monitoring.associatedResources': 'İlişkili kaynaklar',
  'benchmark.monitoring.participation': 'Test katılım aralığı',
  'benchmark.monitoring.noVisibleResources': 'Yetkili kaynak ilişkisi yok',
  'benchmark.monitoring.expandAll': 'Tümünü genişlet',
  'benchmark.monitoring.collapseAll': 'Tümünü daralt',
  'benchmark.monitoring.viewData': 'Verileri göster',
  'benchmark.monitoring.backChart': 'Grafiğe dön',
  'benchmark.monitoring.segmentedHistory':
    'Uzun test geçmişi sınırlı aralıklarla gösterilir',
  'benchmark.monitoring.samplingCoverage': 'Sorgu değerlendirme kapsamı',
  'benchmark.monitoring.peakDevice': 'Tepe cihazı',
  'benchmark.monitoring.associationCaptured': 'Test ilişkileri kaydedildi',
  'benchmark.monitoring.resourceChanged': 'Örnek nesli veya kaynaklar değişti',
  'benchmark.monitoring.loading': 'Gözlemler yükleniyor…',
  'benchmark.monitoring.notLoaded': 'Henüz sorgulanmadı',
  'benchmark.monitoring.lowerBound': 'Alt sınır',
  'benchmark.monitoring.upperBound': 'Üst sınır',
  'benchmark.monitoring.viewPhaseLatency': 'İstek ve aşama gecikmesini göster',
  'benchmark.monitoring.refreshMonitoring': 'Gözlemleri yenile',
  'benchmark.monitoring.allMeasurements': 'Tüm ölçümler',
  'benchmark.monitoring.zoomMeasurement': 'Ölçümü yakınlaştır',
  'benchmark.monitoring.segmentCount': '{count} ölçüm',
  'benchmark.monitoring.rawByLoad': 'Orijinal izleme · yüke göre bölümler',
  'benchmark.monitoring.rawByTime': 'Orijinal izleme · gerçek zaman',
  'benchmark.monitoring.segmentProgress':
    'Artan yük · aşama ilerlemesi %0–100 · ölçümler arasında boşluk',
  'benchmark.monitoring.segmentHelp':
    'Ölçümler eşit genişlikte gösterilir. Her bölümde örneklerin sırası, değerleri ve kayan istatistik penceresi korunur. Süreler farklı olabilir; bölümler arasındaki eğim geçen zamanı göstermez. Üzerine gelerek tüm grafiklerde aynı orijinal zamanı inceleyin, sabitlemek için tıklayın. Ölçümü yakınlaştırmak gerçek zaman eksenini gösterir.',
  'benchmark.monitoring.segmentLegendHelp':
    'Gösterge: seçili ölçümün son geçerli örneği; üzerine gelindiğinde incelenen örnek.',
  'benchmark.monitoring.untimedSegments':
    '{count} ölçümün kayıtlı zaman sınırları yok',
  'benchmark.monitoring.originalTime': 'Orijinal zaman',
  'benchmark.monitoring.pinnedSample': 'Sabitlendi',
  'benchmark.monitoring.segmentLegendReadout':
    'Gösterge: son geçerli örnek · {measurement}',
  'benchmark.monitoring.directRouterObservation':
    'Bu çalışma GPUStack ağ geçidini atlayarak doğrudan PD Router bileşenine bağlanır. Bağımsız giriş TTFT ve istek süresi sunulmaz; istemci sonuçları ve Router/P/D gözlemleri kullanılabilir.',
  'benchmark.monitoring.directInstanceObservation':
    'Bu çalışma GPUStack ağ geçidini atlayarak doğrudan örneğe bağlanır. İstemci sonuçları ve örnek gözlemleri kullanılabilir.',
  'benchmark.form.env.error.invalidKey':
    'Geçersiz ortam değişkeni adı "{key}". Yalnızca harf, rakam ve alt çizgi kullanın ve rakamla başlamayın.',
  'benchmark.form.env.error.reservedKey':
    '"{key}" ortam değişkeni GPUStack tarafından ayrılmıştır ve kıyaslamalarda ayarlanamaz.',
  'benchmark.form.env.error.nulValue':
    '"{key}" ortam değişkeni değeri NUL baytı içeremez.'
};
