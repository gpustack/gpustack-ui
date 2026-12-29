export default {
  'providers.title': 'Sağlayıcılar',
  'providers.button.add': 'Sağlayıcı Ekle',
  'providers.button.clone': 'Sağlayıcıyı Klonla',
  'providers.row.renderError': 'Bu öğe görüntülenemedi.',
  'providers.form.tokens.savedTokenlessWarning':
    'Bu sağlayıcı için bir API anahtarı kaydedilmedi. Model çekme ve test etme şu anda anahtar gerektiriyor; modelleri el ile ekleyebilirsiniz.',
  'providers.form.tokens.reenterRequired':
    "Sağlayıcı veya proxy URL'si değişti. Kaydetmeden önce API anahtarını yeniden girin (kimlik doğrulama gerekmiyorsa boş bırakabilirsiniz).",
  'providers.form.tokens.reenterPrimaryAndFallback':
    "Sağlayıcı veya proxy URL'si değişti. Kaydetmeden önce API anahtarını yeniden girin (kimlik doğrulama gerekmiyorsa boş bırakabilirsiniz). Gelişmiş altındaki {count} kayıtlı yedek API anahtarı da yeniden girilmezse kaydederken kaldırılacaktır.",
  'providers.form.tokens.fallbackWillBeRemoved':
    "Sağlayıcı veya proxy URL'si değişti. Gelişmiş altındaki {count} kayıtlı yedek API anahtarı yeniden girilmezse kaydederken kaldırılacaktır.",
  'providers.form.tokens.reenterToTestOrPull':
    "Sağlayıcı veya proxy URL'si değişti. Modelleri çekmek veya test etmek için API anahtarını yeniden girin.",
  'providers.form.tokens.reenterFallbackRequired':
    "Sağlayıcı veya proxy URL'si değişti; kayıtlı yedek API anahtarları yeniden kullanılamaz. Kaydetmeden önce yeniden girin veya kaldırın.",
  'providers.table.providerName': 'Sağlayıcı',
  'providers.table.models': 'Modeller',
  'providers.table.proxy': 'Proxy',
  'providers.form.tokens.title': ' API Anahtarı',
  'providers.form.tokens.add': 'API Anahtarı Ekle',
  'providers.form.models.add': 'Model Ekle',
  'providers.form.proxy.enable': 'Proxy Etkinleştir',
  'providers.form.proxy.url': "Proxy URL'si",
  'providers.form.proxy.timeout': 'Proxy Zaman Aşımı (saniye)',
  'providers.form.customConfig': 'Özel Yapılandırma',
  'providers.form.model.test': 'Test',
  'providers.form.model.test.tips': 'Bağlantıyı Test Et (Yalnızca LLM)',
  'providers.form.target.placeholder': 'sağlayıcı/modeller',
  'providers.form.fallback.token': 'Yedek API Anahtarları',
  'providers.form.custombeckendUrl': 'Özel Temel URL',
  'providers.form.claudeCustomUrl': "Özel API URL'si",
  'providers.form.claudeCustomUrl.tips':
    'Ayarlandığında bu sağlayıcı yalnızca Anthropic protokolünü (/v1/messages) sunar ve OpenAI biçimindeki istekler dönüştürülmez. Boş bırakılırsa api.anthropic.com adresi OpenAI protokolü üzerinden kullanılır.',
  'providers.form.qwenDomain': 'Özel Alan Adı',
  'providers.form.qwenDomain.tips':
    "İsteğe bağlı. Alan adını Alibaba Cloud konsolundaki DashScope (Bailian) çalışma alanında görebilirsiniz (örn. maas.aliyuncs.com). Uyumlu mod görsel üretim API'si varsayılan dashscope.aliyuncs.com alan adında sunulmaz — görsel modeller için çalışma alanı alan adı gerekir.",
  'providers.form.qwenDomain.imageNotice':
    "Bir görsel modeli seçildi: uyumlu mod görsel üretim API'si varsayılan dashscope.aliyuncs.com alan adında sunulmaz. Yukarıdaki «Özel Alan Adı» alanını DashScope çalışma alanı alan adına ayarlayın, aksi halde görsel istekleri 404 ile başarısız olur.",
  'providers.form.more': '+{count} daha fazla',
  'providers.form.addAll': 'Tümünü Ekle',
  'providers.form.rules.models': 'Lütfen en az bir model seçin',
  'providers.form.rules.tokens': 'Lütfen geçerli bir API Anahtarı girin',
  'providers.form.rules.model': 'Lütfen bir model seçin',
  'providers.form.rules.absoluteHttpUrl':
    'Lütfen şema içeren tam bir http(s) adresi girin (varsa portu da ekleyin), örneğin https://gateway.example.com:8080',
  'providers.form.rules.openaiCustomUrl':
    'Lütfen şema ve yol içeren tam bir http(s) adresi girin, örneğin https://gateway.example.com:8080/v1',
  'providers.form.rules.claudeCustomUrl.credentials':
    'Adreste kimlik bilgileri (kullanıcı adı/şifre) bulunmamalıdır: bunlar her isteğin Host başlığı olarak gönderilir. Erişim anahtarını bunun yerine sağlayıcının API Anahtarı olarak yapılandırın.',
  'providers.form.rules.claudeCustomUrl.query':
    'Adres yalnızca bir kaynak ve isteğe bağlı bir yol öneki kabul eder; sorgu veya parça kısmı atılır.',
  'providers.form.rules.qwenDomain':
    'Yalnızca alan adı girin (443 değilse portu da dahil edin), örneğin maas.aliyuncs.com veya my-gateway.example.com:8443',
  'providers.form.model.duplicate': 'Yinelenen model mevcut',
  'providers.table.registerRoute': 'Yönlendirme Kaydet',
  'providers.form.azureServiceUrl': "Azure OpenAI Hizmet URL'si",
  'providers.form.ollamaServerHost': 'Ollama Sunucu Ana Bilgisayarı',
  'providers.form.ollamaServerPort': 'Ollama Sunucu Portu',
  'providers.form.hunyuanAuthId': "Hunyuan Kimlik Doğrulama ID'si",
  'providers.form.hunyuanAuthKey': 'Hunyuan Kimlik Doğrulama Anahtarı',
  'providers.form.cloudflareAccountId': "Cloudflare Hesap ID'si",
  'providers.form.targetLang': 'Hedef Dil',
  'providers.form.modelVersion': 'Model Sürümü',
  'providers.form.tritonDomain': 'Triton Sunucu Alan Adı',
  'providers.form.modelVersion.tips':
    "Triton Server'da kullanılan model sürümünü belirtir.",
  'providers.form.tritonDomain.tips':
    'Triton Server dağıtımına istek göndermek için kullanılan alan adı.',
  'providers.form.awsRegion': 'AWS Bölgesi',
  'providers.form.systemoneEndpoint': 'Özel Temel URL',
  'providers.form.systemoneEndpoint.tips':
    'İsteğe bağlı. Jev uyumlu karar servisinizin özel temel URL\u2019si, yol eki olmadan (örn. http://jev.example.com:8010). Boş bırakılırsa TypeSafe yönetilen servisi https://api.typesafe.ai kullanılır.',
  'providers.form.decision': 'Karar',
  'providers.form.decisionTest.tips':
    'Servise bir karar çağrısı gönderir (adres, token ve karar yolunu aynı anda doğrular).'
};
