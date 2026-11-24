export default {
  'models.recipe.title': 'Tarif',
  'models.recipe.identifying': 'Tarif belirleniyor...',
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
  'models.recipe.features': 'Özellikler',
  'models.recipe.notes': 'Notlar',
  'models.recipe.apply': 'Uygula',
  'models.recipe.from': 'Kaynak: {source}',
  'models.recipe.evaluating': 'Kümeye göre değerlendiriliyor...',
  'models.recipe.gpus': '{label} × {count}',
  'models.recipe.verification.custom-provided': 'Özel katalogdan',
  'models.recipe.anyHardware': 'Herhangi bir donanım',
  'models.recipe.hardware': 'Donanım',
  'models.recipe.checkpoint': 'Varyant',
  'models.recipe.strategy': 'Strateji',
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
  'models.recipe.none.manual':
    'Bu model için tarif yok. Dağıtımı aşağıda yapılandırın.',
  'models.recipe.anyCard': 'Herhangi bir GPU',
  'models.recipe.needsVendor': '{vendor} GPU gerekiyor; bu kümede yok.',
  'models.recipe.none.fit': 'Bu kümeye uyan tarif yok',
  'models.recipe.needsModelScope':
    '{repos} indirir; ModelScope’ta kopyası yok.',
  'models.recipe.needsMemory':
    'Yaklaşık {required} GB GPU belleği gerekiyor; en büyük worker {available} GB.',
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
    "Yaklaşık {required} GB GPU belleği gerekir; en büyük {workers} worker'ın toplamı {available} GB.",
  'models.recipe.offHardwareWorkers':
    '{hardware} bulunan worker sayısı gerekenden ({workers}) az; bu kümede doğrulanmadı.'
};
