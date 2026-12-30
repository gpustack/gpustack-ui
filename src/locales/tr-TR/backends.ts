export default {
  'backends.title': 'Altyapılar',
  'backend.button.add': 'Altyapı Ekle',
  'backend.button.marketplace': 'Pazaryeri',
  'backend.button.browseMarketplace': 'Pazaryerini Keşfet',
  'backend.button.edit': 'Altyapıyı Düzenle',
  'backend.versions': 'Sürüm Listesi',
  'backend.defaultVersion': 'Varsayılan Sürüm',
  'backend.version': 'Sürüm',
  'backend.imageName': 'İmaj Adı',
  'backend.runCommand': 'Çalıştırma Komutu',
  'backend.framework': 'Çatı',
  'backend.builtin': 'Yerleşik',
  'backend.custom': 'Özel',
  'backend.community': 'Topluluk',
  'backend.isDefault': 'Varsayılan',
  'backend.availableFrameworks': 'Desteklenen Çatılar',
  'backend.addVersion': 'Sürüm Ekle',
  'backend.filter.framework': 'Çatıya göre filtrele',
  'backend.export.yaml': 'YAML Dışa Aktar',
  'backend.mode.form': 'Form Modu',
  'backend.mode.yaml': 'YAML Modu',
  'backend.form.family': 'Uyumlu Motor',
  'backend.form.family.tips':
    'Yalnızca bu arka uç motorun başlatma parametrelerini ve dağıtık çıkarımı destekliyorsa bir motor seçin.',
  'backend.form.healthCheckPath': 'Sağlık Kontrolü Yolu',
  'backend.form.defaultEntrypoint': 'Varsayılan İmaj Giriş Noktası',
  'backend.form.defaultExecuteCommand': 'Varsayılan Çalıştırma Komutu',
  'backend.form.defaultExecuteCommand.tips': `'{{'model_path'}}', '{{'port'}}', '{{'worker_ip'}}' ve '{{'model_name'}}' dağıtım sırasında gerçek değerlerle değiştirilecek yer tutuculardır.`,
  'backend.form.defaultBackendParameters': 'Varsayılan Altyapı Parametreleri',
  'backend.form.flagFormat': 'Bayrak Biçimi',
  'backend.form.flagFormat.tips':
    'Bir seçenek ile değerinin birleştirilme biçimi. Boş bırakılırsa her parametre girildiği biçimde korunur, biçim birleştirilmez.',
  'backend.form.flagFormat.space': 'Boşlukla Ayır (--key value)',
  'backend.form.flagFormat.equal': 'Eşittir İşareti (--key=value)',
  'backend.form.commonParameters': 'Ortak Altyapı Parametreleri',
  'backend.form.commonParameters.tips':
    'Dağıtım sırasında altyapı parametreleri girişinde öneri olarak gösterilir.',
  'backend.form.versionConfig': 'Sürüm Yapılandırması',
  'backend.form.addParameter': 'Parametre Ekle',
  'backend.form.noVersion': 'Sürüm eklenmedi',
  'backend.noVersion': 'Sürüm bulunamadı',
  'backend.versionInfo.autoImage': 'Çalışma zamanında otomatik seçilir',
  'backend.version.rules.builtin': '"-custom" ile bitmelidir',
  'backend.version.no.tips':
    'Yerleşik altyapının özel sürüm adı "-custom" ile bitmelidir.',
  'backend.backend.rules.custom': 'Özel altyapı adı "-custom" ile bitmelidir.',
  'backend.quickConfig': 'Hızlı Yapılandırma',
  'backend.version.default.not.exists':
    'Varsayılan sürüm {versions} içinde mevcut değil.',
  'backend.replaceEntrypoint': 'İmaj Giriş Noktasını Geçersiz Kıl',
  'backend.entrypoint': 'İmaj Giriş Noktası',
  'backend.entrypoint.tips':
    'Belirtildiğinde, imajda tanımlanan ENTRYPOINT yoksayılır ve aşağıdaki komut konteyner başlangıç giriş noktası olarak kullanılır.',
  'backend.form.defaultEnvironment': 'Varsayılan Ortam Değişkenleri',
  'backend.recommendModels': 'Önerilen Modeller',
  'backend.filter.source': 'Kaynağa göre filtrele',
  'backend.community.title': 'Topluluk Altyapı Pazaryeri',
  'backend.form.add.hint':
    'Yerleşik bir altyapının (örn., vLLM, SGLang, MindIE) farklı sürümünü kullanmak için özel altyapı eklemek yerine mevcut altyapıya yeni sürüm ekleyin.',
  // Backend source configuration (built-in backend versions + community library + built-in routers)
  'backend.source.title': 'Altyapı Kaynağı',
  'backend.source.builtin.title': 'Yerleşik Altyapı',
  'backend.source.builtin.official':
    "GPUStack'in yerleşik altyapılar (vLLM, SGLang, MindIE, VoxBox) için yayınladığı imaj sürümlerini izler.",
  'backend.source.community.title': 'Topluluk Altyapısı',
  'backend.source.community.official':
    "Bu sürümle paketlenenin yanı sıra GPUStack'in yayınladığı topluluk altyapı listesini izler.",
  'backend.source.router.title': 'Yerleşik Router',
  'backend.source.router.official':
    "GPUStack'in PD dağıtımları için yayınladığı resmi vLLM Router, SGLang Router ve MindIE-Motor imaj sürümlerini izler. Özel URL'yi yalnızca router sürüm kataloğunun kendisini özelleştirirken yapılandırın; yalnızca özel bir imaj kayıt defteri yansısı kullanırken gerekli değildir.",
  'backend.source.router.empty.hint':
    'Kendi URL adresiniz resmi router sürüm kataloğunu tamamen değiştirir. Yalnızca özel bir kayıt defteri yansısından imaj çekmek için bunun yerine kayıt defteri veya ad alanı geçersiz kılmalarını kullanın.',
  'backend.source.router.siblingHint':
    'Yerleşik Altyapı özel bir runner.py.json URL adresi kullanıyor. Aynı dizindeki kardeş router kataloğu URL adresini doldurabilirsiniz: {url}',
  'backend.source.router.siblingHint.fill': 'Doldur',
  'backend.yaml.error.unquotedDate':
    'Tırnak içine alınmamış tarih değerleri Form moduna dönüştürülemez. Metin olarak saklanmaları gerekiyorsa tırnak içine alın.',
  'backend.yaml.error.numericVersionName':
    'Sayısal sürüm adları tırnak içine alınmalıdır (örneğin, "24.10").'
};
