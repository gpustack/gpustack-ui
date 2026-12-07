export default {
  'dashboard.overview.tokensHelp':
    'Giriş (önbellek dahil) + çıkış tokenları. Önbellek tokenları bir kez sayılır.',
  'dashboard.overview.requestsHelp':
    'Kullanım raporlarındaki istek sayısıdır; tüm ağ geçidi trafiği veya benzersiz istek kimliği sayısı değildir.',
  'dashboard.overview.todayHelp':
    'Geçerli filtreler kapsamında yerel gece yarısından istatistik kesim anına kadar kullanım.',
  'dashboard.overview.uncachedHelp':
    'Toplam giriş tokenlarından önbellek giriş tokenları çıkarılır.',
  'dashboard.overview.cachedHelp':
    'Girişin önbellek kısmı, giriş ve genel token toplamlarına zaten dahildir.',
  'dashboard.overview.outputHelp': 'Modelin ürettiği çıkış tokenları.',
  'dashboard.overview.averageQpsHelp':
    'Seçilen dönemdeki istekler geçen saniyelere bölünür; bugünün kalan zamanı dahil edilmez.',
  'dashboard.overview.averageActivityHelp':
    'Boş ve tamamlanmamış dilimler dahil, dilim başına benzersiz kullanıcı sayısının ortalaması.',
  'dashboard.overview.bucketActivityHelp':
    'Bu dilimde kullanımı olan benzersiz kullanıcı kimlikleri; giriş veya kayıt sayısı değildir.',
  'dashboard.overview.modelHelp':
    'Kullanım sayfasıyla aynı şekilde rotaya göre ilk 10 ve kalan kullanım. Rotası olmayan geçmiş kullanım Untracked olarak gösterilir.',
  'dashboard.overview.rankingHelp':
    'Geçerli dönemde seçilen ölçüte göre sıralama. Paylar dönem toplamını kullanır.',
  'dashboard.overview.deploymentsHelp':
    'Dönem token kullanımına, ardından toplam kullanıma göre sıralı en fazla 10 aktif dağıtım. Kaynaklar ve replikalar tüm dağıtıma aittir.',
  'dashboard.overview.resourceHelp':
    'Model örneklerinin bildirilen kaynak tahsisleri toplamıdır; anlık kullanım oranı değildir.',
  'dashboard.overview.replicasHelp':
    'Model örneği sayısıdır, hazır replika sayısı değildir. Harici modellerde N/A gösterilir.',
  'dashboard.overview.deploymentPeriodTokensHelp':
    'Seçili dönemde bu dağıtıma atfedilen giriş + çıkış tokenları. Yerel dağıtımlar yalnızca dağıtım kimliğine göre eşleştirilir.',
  'dashboard.overview.deploymentTokensHelp':
    'Geçerli filtreler kapsamında tüm giriş ve çıkış tokenları; zaman filtresinden bağımsızdır.',
  'dashboard.overview.unchanged': 'Değişmedi',
  'dashboard.overview.period.24h': 'Son 24 saat',
  'dashboard.overview.period.7d': 'Son 7 gün',
  'dashboard.overview.period.30d': 'Son 30 gün',
  'dashboard.overview.comparedWith.24h': 'önceki 24 saate göre',
  'dashboard.overview.comparedWith.7d': 'önceki 7 güne göre',
  'dashboard.overview.comparedWith.30d': 'önceki 30 güne göre',
  'dashboard.overview.tokens': 'Token kullanımı',
  'dashboard.overview.requests': 'İstekler',
  'dashboard.overview.activeUsers': 'Aktif kullanıcılar',
  'dashboard.overview.cacheShare': 'Önbellek girdi oranı',
  'dashboard.overview.today': 'Bugün',
  'dashboard.overview.lifetime': 'Tüm zamanlar',
  'dashboard.overview.lifetimeHelp':
    'Bugün ve seçili dönem dahil, geçerli filtreler kapsamında kaydedilen tüm kullanım.',
  'dashboard.overview.activeHelp': 'Seçili dönemdeki benzersiz kullanıcılar',
  'dashboard.overview.cacheHelp': 'Önbellek girdisi / tüm girdi tokenları',
  'dashboard.overview.comparisonHelp':
    'Seçili dönem kadar geriye kaydırılmış aynı zaman aralığıyla karşılaştırılır.',
  'dashboard.overview.cacheComparisonHelp':
    'Seçili dönem kadar geriye kaydırılmış aynı zaman aralığıyla karşılaştırılır. Önbellek oranı değişimi yüzde puanıdır.',
  'dashboard.overview.percentagePoints': 'puan',
  'dashboard.overview.new': 'Yeni',
  'dashboard.overview.input': 'Girdi',
  'dashboard.overview.uncachedInput': 'Önbelleksiz girdi',
  'dashboard.overview.cachedInput': 'Önbellek girdisi',
  'dashboard.overview.output': 'Çıktı',
  'dashboard.overview.requestTrend': 'İstek eğilimi',
  'dashboard.overview.averageQps': 'Ortalama QPS',
  'dashboard.overview.latestHour': 'Son saat',
  'dashboard.overview.todayActive': 'Bugün aktif',
  'dashboard.overview.hourlyAverage': 'Saatlik ortalama',
  'dashboard.overview.dailyAverage': 'Günlük ortalama',
  'dashboard.overview.periodUnique': 'Dönemdeki benzersiz kullanıcılar',
  'dashboard.overview.hourlyActivity': 'Saatlik aktif kullanıcılar',
  'dashboard.overview.dailyActivity': 'Günlük aktif kullanıcılar',
  'dashboard.overview.hourly': 'Saatlik',
  'dashboard.overview.daily': 'Günlük',
  'dashboard.overview.modelDistribution': 'Model kullanım dağılımı',
  'dashboard.overview.viewMode': 'Grafik görünümü',
  'dashboard.overview.distributionView': 'Dağılım',
  'dashboard.overview.trendView': 'Eğilim',
  'dashboard.overview.inputOutputLabel': 'Dağılım',
  'dashboard.overview.inputOutputSummary': 'Girdi {input} · Çıktı {output}',
  'dashboard.overview.inputOutputCachedSummary':
    'Girdi {input} (Önbellek {cached}%) · Çıktı {output}',
  'dashboard.overview.otherModels': 'Diğer ({count} rota)',
  'dashboard.overview.empty': 'Bu dönemde kullanım yok',
  'dashboard.overview.user': 'Kullanıcı',
  'dashboard.overview.userTop10': 'İlk 10 kullanıcı',
  'dashboard.overview.apiKeyTop10': 'İlk 10 API Anahtarı',
  'dashboard.overview.apiKeyOwner': 'Sahip: {user}',
  'dashboard.overview.userCount': '{count} aktif kullanıcı',
  'dashboard.overview.viewUser': 'Kullanıcı kullanımını görüntüle',
  'dashboard.overview.collapse': 'Daralt',
  'dashboard.overview.rankingShowAll': 'Tümünü göster ({count})',
  'dashboard.overview.rankingShowTop5': 'İlk 5’i göster',
  'dashboard.overview.periodTokens': '{period} token kullanımı',
  'dashboard.overview.cumulativeTokens': 'Toplam token kullanımı',
  'dashboard.overview.name': 'Ad',
  'dashboard.overview.items': '{count} öğe',
  'dashboard.overview.cluster': 'Küme',
  'dashboard.overview.allClusters': 'Tüm kümeler',
  'dashboard.overview.refresh': 'Yenile',
  'dashboard.overview.modelNotListed':
    'Bu model geçerli dağıtım listesinde bulunmuyor.',
  'dashboard.overview.loadError': 'Gösterge paneli yüklenemedi',
  'dashboard.overview.retry': 'Tekrar dene',
  'dashboard.overview.todayIncomplete': 'Bugünün verileri henüz tamamlanmadı',
  'dashboard.overview.clusterCoverage':
    'Bazı geçmiş kullanım kayıtlarında küme bilgisi yoktur. Bu görünüm yalnızca kümeye atanabilen kayıtları içerir.',
  'dashboard.overview.updated': 'Güncelleme',
  'dashboard.overview.resources.title': 'Kaynak durumu özeti',
  'dashboard.overview.resources.none': 'Kaynak yok',
  'dashboard.overview.resources.allReady': 'Tümü hazır',
  'dashboard.overview.resources.allOnline': 'Tümü çevrimiçi',
  'dashboard.overview.resources.allRunning': 'Tümü çalışıyor',
  'dashboard.overview.resources.gpusAllOfflineReason': 'Sorunlu çalışanlarda',
  'dashboard.overview.resources.gpuUtilizationSummary':
    'GPU {gpu} · VRAM {vram}',
  'dashboard.overview.resources.gpuVramAllocation':
    'VRAM {allocated} / {total}',
  'dashboard.overview.resources.gpuVramAllocationUnavailable': 'VRAM —',
  'dashboard.overview.resources.gpuVramAllocationDetail':
    'Ayrılan VRAM: {allocated} / {total} ({percent})',
  'dashboard.overview.resources.gpuVramAllocationHelp':
    'Ayrılan / toplam VRAM yalnızca Hazır (Ready) durumundaki çalışanları kapsar (hata, erişilemez, hazır değil ve bakım durumundakiler hariçtir).',
  'dashboard.overview.resources.unhealthyBadge': '{count} sorunlu',
  'dashboard.overview.resources.offlineBadge': '{count} çevrimdışı',
  'dashboard.overview.resources.notReadyBadge': '{count} hazır değil',
  'dashboard.overview.resources.clustersNotReadyTitle':
    '{count} küme hazır değil',
  'dashboard.overview.resources.workersUnhealthyTitle':
    '{count} sorunlu çalışan',
  'dashboard.overview.resources.gpusOfflineTitle': '{count} GPU çevrimdışı',
  'dashboard.overview.resources.gpusOfflineHelp':
    'Hata, erişilemez veya hazır değil durumundaki çalışanlara göre hesaplanır.',
  'dashboard.overview.resources.deploymentsUnhealthyTitle':
    '{count} sorunlu dağıtım',
  'dashboard.overview.resources.replicasUnhealthyTitle':
    '{count} sorunlu kopya',
  'dashboard.overview.resources.moreItems': '+{count} daha',
  'dashboard.overview.resources.viewList': 'Listeyi görüntüle',
  'dashboard.overview.resourceState.ready': 'Hazır',
  'dashboard.overview.resourceState.running': 'Çalışıyor',
  'dashboard.overview.resourceState.online': 'Çevrimiçi',
  'dashboard.overview.resourceState.offline': 'Çevrimdışı',
  'dashboard.overview.resourceState.error': 'Hata',
  'dashboard.overview.resourceState.unreachable': 'Erişilemez',
  'dashboard.overview.resourceState.not_ready': 'Hazır değil',
  'dashboard.overview.resourceState.partial': 'Kısmi',
  'dashboard.overview.resourceState.pending': 'Beklemede',
  'dashboard.overview.resourceState.provisioning': 'Hazırlanıyor',
  'dashboard.overview.resourceState.provisioned': 'Hazırlandı',
  'dashboard.overview.resourceState.initializing': 'Başlatılıyor',
  'dashboard.overview.resourceState.analyzing': 'Analiz ediliyor',
  'dashboard.overview.resourceState.scheduled': 'Zamanlandı',
  'dashboard.overview.resourceState.downloading': 'İndiriliyor',
  'dashboard.overview.resourceState.starting': 'Başlıyor',
  'dashboard.overview.resourceState.maintenance': 'Bakımda',
  'dashboard.overview.resourceState.stopped': 'Durduruldu',
  'dashboard.overview.resourceState.deleting': 'Siliniyor'
};
