export default {
  'models.recipe.contribute.action': 'Tarif öner',
  'models.recipe.contribute.title': 'GPUStack topluluğuna tarif öner',
  'models.recipe.contribute.export':
    'Paylaşmak istediğiniz yapılandırmaları seçin ve YAML Dışa Aktar düğmesine tıklayın.',
  'models.recipe.contribute.review':
    'Dosyayı kontrol edin. Kimlik bilgilerini, özel model adlarını, yerel yolları ve dahili adresleri kaldırın.',
  'models.recipe.contribute.paste':
    'YAML içeriğinin tamamını GitHub Issue formuna yapıştırın. Varsa donanım bilgilerini ve test sonuçlarını ekleyin.',
  'models.recipe.contribute.notice':
    'Issue herkese açık olacaktır. Doğrulamadan sonra proje yöneticilerinin incelemesi için otomatik olarak bir taslak PR açılır.',
  'models.recipe.contribute.create': 'GitHub Issue oluştur',
  'models.recipe.title': 'Tarif',
  'models.recipe.identifying': 'Tarif belirleniyor...',
  'models.recipe.waiting.model': 'Tarifini bulmak için bir model seçin',
  'models.recipe.waiting.path': 'Tarifini bulmak için model yolunu girin',
  'models.recipe.none': 'Bu model için tarif bulunamadı',
  'models.recipe.search': 'Tarif ara',
  'models.recipe.backend': 'Çıkarım Arka Ucu',
  'models.recipe.noVariants':
    'Bu modelin kontrol noktası için yazılmış yapılandırma yok.',
  'models.recipe.fit.matched': 'Kümeyle eşleşiyor',
  'models.recipe.fit.matched.tips':
    'Dağıtılabilir ve küme bu yapılandırmanın belirttiği donanıma sahip.',
  'models.recipe.fit.compatible': 'Dağıtılabilir',
  'models.recipe.fit.compatible.tips':
    'Dağıtılabilir, ancak bu yapılandırmanın belirtmediği donanımda.',
  'models.recipe.fit.incompatible': 'Dağıtılamaz',
  'models.recipe.fit.incompatible.tips': 'Bu kümeye dağıtılamaz.',
  'models.recipe.verification.upstream-verified': 'Üst kaynakta doğrulandı',
  'models.recipe.verification.upstream-supported': 'Üst kaynakta destekleniyor',
  'models.recipe.verification.upstream-provided':
    'Üst kaynak tarafından sağlandı',
  'models.recipe.verification.gpustack-verified':
    'GPUStack tarafından doğrulandı',
  'models.recipe.verification.upstream-verified.by':
    '{upstream} tarafından doğrulandı',
  'models.recipe.verification.upstream-supported.by':
    '{upstream} tarafından destekleniyor',
  'models.recipe.verification.upstream-provided.by':
    '{upstream} tarafından sağlandı',
  'models.recipe.features': 'Özellikler',
  'models.recipe.notes': 'Notlar',
  'models.recipe.apply': 'Uygula',
  'models.recipe.from': 'Kaynak: {source}',
  'models.recipe.evaluating': 'Kümeye göre değerlendiriliyor...',
  'models.recipe.gpus': '{label} × {count}',
  'models.recipe.verification.custom-provided': 'Özel sağlanan',
  'models.recipe.anyHardware': 'Herhangi bir donanım',
  'models.recipe.hardware': 'Donanım',
  'models.recipe.checkpoint': 'Varyant',
  'models.recipe.strategy': 'Strateji',
  'models.recipe.parallel.single': 'Tek GPU',
  'models.recipe.parallel.multiStage': 'Çok aşamalı',
  'models.recipe.parallel.tensor': 'Tensör paralelliği',
  'models.recipe.parallel.pipeline': 'Ardışık düzen paralelliği',
  'models.recipe.parallel.data': 'Veri paralelliği',
  'models.recipe.parallel.prefillContext': 'Ön dolum bağlam paralelliği',
  'models.recipe.parallel.dataAttention': 'Dikkat katmanında veri paralelliği',
  'models.recipe.parallel.expert': 'Uzman paralelliği',
  'models.recipe.advanced': 'Gelişmiş',
  'models.recipe.advanced.tips': 'Performans ayarı',
  'models.recipe.advanced.batchedTokens':
    'Toplu iş token bütçesi; 8192 yaygın bir denge noktasıdır',
  'models.recipe.advanced.numSeqs':
    'Toplu iş başına en fazla eşzamanlı dizi; düşük değer gecikme, yüksek değer verim içindir',
  'models.recipe.advanced.memoryUtilization':
    'KV önbelleğine daha fazla bellek; paylaşılan GPU’larda dikkatli kullanın',
  'models.recipe.advanced.modelLen':
    'Bağlam uzunluğunu KV önbelleğinin sığdırabildiğine göre otomatik ayarlar',
  'models.recipe.preview.empty': 'Ek parametre yok',
  'models.recipe.preview.router': 'GPUStack tarafından yönetilir',
  'models.recipe.orientation.latency': 'Gecikme odaklı',
  'models.recipe.orientation.throughput': 'Verim odaklı',
  'models.recipe.orientation.balanced': 'Dengeli',
  'models.recipe.orientation.production': 'Üretim odaklı',
  'models.recipe.orientation.balanced.tips':
    'Emin değilseniz buradan başlayın. Yanıt süresi ile aynı anda işlenebilen istek sayısını dengeler.',
  'models.recipe.orientation.latency.tips':
    'Sohbet veya kod tamamlama gibi az sayıda kullanıcının hızlı yanıt beklediği durumlar için uygundur.',
  'models.recipe.orientation.throughput.tips':
    'Toplu işler veya çok sayıda eş zamanlı kullanıcı için uygundur. Saniyede daha fazla iş yapılır ancak tek bir yanıt daha uzun sürebilir.',
  'models.recipe.orientation.production.tips':
    'Sürekli yoğun trafik alan hizmetler içindir. Girdileri işlemek ve yanıt üretmek için ayrı GPU grupları gerekir.',
  'models.recipe.orientation.standard.tips':
    'Belirli bir performans hedefi olmadan model kataloğunun varsayılan ayarlarını kullanır.',
  'models.recipe.none.manual':
    'Bu model için tarif yok. Dağıtımı aşağıda yapılandırın.',
  'models.recipe.anyCard': 'Herhangi bir GPU',
  'models.recipe.needsVendor': '{vendor} GPU gerekiyor; bu kümede yok.',
  'models.recipe.none.fit': 'Bu kümeye uyan tarif yok',
  'models.recipe.needsModelScope':
    '{repos} indirir; ModelScope’ta kopyası yok.',
  'models.recipe.needsMemory':
    'Bu yapılandırma yaklaşık {required} GiB GPU belleği gerektirir. Tek bir worker en fazla {available} GiB sağlayabilir.',
  'models.recipe.needsVersion':
    '{backend} {version} gerekiyor; bu kümede uygun sürüm yok.',
  'models.recipe.needsAnyVersion':
    'Bu kümede kullanılabilir {backend} sürümü yok.',
  'models.recipe.offHardware':
    '{hardware} içeren worker yok; bu kümede doğrulanmadı.',
  'models.recipe.gpusOnWorkers': '{workers} worker × {label} × {count}',
  'models.recipe.needsWorkers':
    "{required} worker'a yayılır; bu kümede bu GPU'lara sahip {available} worker var.",
  'models.recipe.needsGpusOnWorker':
    "Tek bir worker'da bu GPU'lardan {gpus} tane gerekir; bu kümede böyle bir worker yok.",
  'models.recipe.needsGpusOnWorkers':
    "{required} worker'ın her birinde bu GPU'lardan {gpus} tane gerekir; bu kümede böyle {available} worker var.",
  'models.recipe.needsMemoryWorkers':
    'Bu yapılandırma yaklaşık {required} GiB GPU belleği gerektirir. {workers} worker toplamda en fazla {available} GiB sağlayabilir.',
  'models.recipe.needsMemoryForGpus':
    'Bu yapılandırma yaklaşık {required} GiB GPU belleği gerektirir. Tek bir worker üzerinde {gpus} GPU kullanıldığında küme en fazla {available} GiB sağlayabilir.',
  'models.recipe.needsMemoryForGpusOnWorkers':
    'Bu yapılandırma yaklaşık {required} GiB GPU belleği gerektirir. {workers} worker üzerinde her biri için {gpus} GPU kullanıldığında küme toplamda en fazla {available} GiB sağlayabilir.',
  'models.recipe.offHardwareWorkers':
    '{hardware} bulunan worker sayısı gerekenden ({workers}) az; bu kümede doğrulanmadı.',
  'models.catalog.view.models': 'Modeller',
  'models.catalog.view.recipes': 'Tarifler',
  'models.recipe.manage.model': 'Model',
  'models.recipe.manage.modelName': 'Model Adı',
  'models.recipe.manage.modelNameTips':
    'Yapılandırmayı eklemek için mevcut bir modelin adını, yeni bir model için yeni bir ad girin. Yeni model yalnızca Tariflerde listelenir; Model Kataloğunda göstermek için onu bir Katalog Kaynağı üzerinden ekleyin. Bu varyantı zaten içeren model otomatik doldurulur; ince ayarın yapıldığı model gibi aynı yapıdaki modeller önerilir.',
  'models.recipe.manage.alike': 'Aynı yapıda',
  'models.recipe.manage.localPathTips':
    'Modelin sunucu veya worker üzerindeki dizini. Kaydederken modeli tanımak için config.json hub yerine buradan okunur; böylece internet erişimi olmayan bir kümede yerel yoldan yapılan dağıtımlar bu model olarak tanınır.',
  'models.recipe.manage.nameTaken':
    'Tarifte bu adda bir yapılandırma zaten var',
  'models.recipe.manage.displayName': 'Görünen ad',
  'models.recipe.manage.nameTips':
    'Baş kısım aşağıda seçilen model varyantı, donanım ve arka uçtan oluşur; sonuna yazdığınız ad onu ayırt eder.',
  'models.recipe.manage.namePlaceholder': 'Ad, ör. long-context',
  'models.recipe.manage.version': 'Sürüm gereksinimi',
  'models.recipe.manage.version.any': 'Herhangi bir sürüm',
  'models.recipe.manage.version.atLeast': 'En az',
  'models.recipe.manage.version.exactly': 'Tam olarak',
  'models.recipe.manage.card': 'Belirli GPU',
  'models.recipe.manage.vendor': 'GPU Üreticisi',
  'models.recipe.manage.gpuModel': 'GPU modeli',
  'models.recipe.manage.gpuModelPlaceholder': 'GPU modelini seçin veya girin',
  'models.recipe.manage.gpuModelTips':
    'GPU adındaki model, üretici adı olmadan. H200, H200 NVL ve H200-SXM ile de eşleşir, ancak H20 ile eşleşmez.',
  'models.recipe.manage.gpuCount': 'Worker başına GPU',
  'models.recipe.manage.workerCount': 'Worker sayısı',
  'models.recipe.manage.features': 'Varsayılan olarak açık özellikler',
  'models.recipe.manage.pdFailed': 'Ayrıştırma seçenekleri yüklenemedi.',
  'models.recipe.manage.pdMode': 'Aktarım',
  'models.recipe.manage.disaggregation': 'P/D ve E/P/D ayrıştırma',
  'models.recipe.manage.readyAll': 'Tüm replikaların hazır olmasını bekle',
  'models.recipe.manage.recompute': 'KV yüklenemezse yeniden hesapla',
  'models.recipe.manage.pdTips':
    'Motor rolleri yukarıdaki ortak ayarlarla birlikte kendi ayarlarını kullanır. Spekülatif kod çözme yalnızca Prefill ve Decode için geçerlidir. Router ve KV Conductor ayrı yapılandırılır.',
  'models.recipe.manage.new': 'Tarif Ekle',
  'models.recipe.manage.add': '{name} için yapılandırma ekle',
  'models.recipe.manage.copy': 'Yapılandırmayı klonla',
  'models.recipe.manage.edit': 'Yapılandırmayı düzenle',
  'models.recipe.manage.delete': 'Yapılandırmayı sil',
  'models.recipe.manage.delete.confirm': '{name} yapılandırması silinsin mi?',
  'models.recipe.manage.addAction': 'Yapılandırma ekle',
  'models.recipe.manage.verification': 'Doğrulama',
  'models.recipe.manage.sourceColumn': 'Kaynak',
  'models.recipe.manage.filter.all': 'Tüm kaynaklar',
  'models.recipe.manage.community': 'Topluluk',
  'models.recipe.manage.source.custom': 'Özel',
  'models.recipe.manage.source.gpustack-catalog': 'GPUStack Kataloğu',
  'models.recipe.manage.source.custom-catalog': 'Özel Katalog',
  'models.recipe.manage.noCard':
    'Bu tarifin modeli katalogda yok, bu yüzden buradan dağıtılamaz.',
  'models.recipe.manage.includeEnv': 'Dağıtım ortam değişkenlerini ekle',
  'models.recipe.manage.loadFailed': 'Dağıtım tarifleri yüklenemedi.',
  'models.recipe.manage.changed':
    'Yapılandırma değişti. Yenilenen listeyi kontrol edin.',
  'models.recipe.manage.platform': 'Tüm kuruluşlar',
  'models.recipe.manage.visibility':
    'Görünürlük alanı {scope}. Kaydetmeden önce parametreleri ve ortam değişkenlerini gizli bilgiler için kontrol edin.',
  'models.recipe.manage.omittedRoleSettings':
    'Özel imajlar, komutlar, bağlamalar, yerleşim kuralları ve paylaşılan önbellek hizmetleri dahil edilmez. Kaydetmeden önce rol ayarlarını kontrol edin.',
  'models.recipe.manage.saveFromDeployment': 'Tarif Olarak Kaydet',
  'models.recipe.manage.exportTips': 'Dışa aktarılacak yapılandırmaları seçin',
  'models.recipe.manage.import.tips':
    'YAML Dışa Aktar ile yazılan biçimde bir tarif belgesi. Her yapılandırma, modelinin özel tarifine eklenir; modelde aynı adlı bir yapılandırma varsa onun yerini alır.',
  'models.recipe.manage.import.empty':
    'Bir tarif belgesi yükleyin veya yapıştırın',
  'models.recipe.manage.import.done': '{count} yapılandırma içe aktarıldı',
  'models.recipe.generic': 'Genel tarifler',
  'models.recipe.generic.tips':
    'Herhangi bir model için yazılmış yapılandırmalar: yalnızca arka ucu, sürümü ve parametreleri ayarlar, model dağıtımda seçilen olarak kalır.',
  'models.recipe.manage.search': 'Model veya tarif ara',
  'models.recipe.manage.verified': 'Doğrulandı',
  'models.recipe.manage.verifiedOnly': 'Yalnızca doğrulananlar',
  'models.recipe.manage.anyModel': 'Herhangi bir model',
  'models.recipe.manage.anyModelDeployTips':
    'Bu tarif tüm modellerle çalışır. Dağıtım için önce bir model seçin.',
  'models.recipe.manage.scope.model': 'Belirli bir model',
  'models.recipe.manage.any': 'Herhangi',
  'models.recipe.manage.recipe': 'Tarif',
  'models.recipe.title.nodes': '×{count} düğüm',
  'models.recipe.builder': 'Tarif Oluşturucu',
  'models.recipe.group.matched': 'Bu kümeye uygun',
  'models.recipe.group.others': 'Diğer donanımlar',
  'models.recipe.group.showOthers':
    'Diğer donanımlar için tarifleri göster ({count})',
  'models.recipe.group.hideOthers': 'Diğer donanımlar için tarifleri gizle',
  'models.recipe.adjusted': '{title} (ayarlandı)',
  'models.recipe.select.placeholder': 'Bir tarif seçin'
};
