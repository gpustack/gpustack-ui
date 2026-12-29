export default {
  'gateway.comingSoon.title': 'Yakında',
  'gateway.comingSoon.subtitle':
    '{name} geliştiriliyor. Hazır olduğunda bu sayfa burada görünecek.',

  // --- Gateway > Audit: the per-request audit list ---
  'gateway.audit.filter.caller': 'Kullanıcı / API Anahtarı',
  'gateway.audit.filter.route': 'Rota',
  'gateway.audit.filter.model': 'Model',
  'gateway.audit.filter.provider': 'Sağlayıcı',
  'gateway.audit.filter.cluster': 'Küme',
  'gateway.audit.filter.method': 'Yöntem',
  'gateway.audit.filter.uri': 'URI; * ve ? joker karakterlerdir',
  'gateway.audit.filter.tagValue': 'Değer; * ve ? joker karakterlerdir',
  'gateway.audit.filter.tag': 'Etikete göre filtrele',
  'gateway.audit.filter.tagTruncated':
    'Aralıktaki etiketlerin yalnızca bir kısmı listelendi. Filtrelemek için yine de herhangi bir değer yazılabilir.',
  'gateway.audit.requestId': 'İstek ID',
  'gateway.audit.col.tags': 'Etiketler',
  'gateway.audit.col.request': 'İstek',
  'gateway.audit.col.uri': 'URI',
  'gateway.audit.col.status': 'Durum',
  'gateway.audit.apiKey': 'API Anahtarı: {name}',
  'gateway.audit.apiKeyDeleted': 'Silindi · API Anahtarı: {name}',
  'gateway.audit.col.caller': 'Çağıran',
  'gateway.audit.col.route': 'Rota',
  'gateway.audit.col.modelProvider': 'Model / Sağlayıcı',
  'gateway.audit.col.tokens': 'Kullanım',
  'gateway.audit.col.tokens.shares':
    'Giriş (önbellek dışı) {input} · Önbellek isabeti {cached} · Çıkış {output}',
  'gateway.audit.col.tokens.tip':
    'Giriş (parantez içinde önbellek isabetleri) / çıkış tokenları; bar paylarını gösterir. Medya isteklerinde yerel birimler (görsel/piksel, video/süre, TTS karakteri veya STT süresi) gösterilir.',
  'gateway.audit.col.images.tip': '{images} görsel / {pixels} piksel',
  'gateway.audit.col.videos.tip': '{videos} video / {seconds} sn',
  'gateway.audit.col.videosWithSize.tip':
    '{videos} video / {seconds} sn · {width}×{height}',
  'gateway.audit.col.audioSpeech.tip': 'TTS: {characters} karakter',
  'gateway.audit.col.audioTranscription.tip': 'STT: {seconds} sn',
  'gateway.audit.col.duration': 'Süre',
  'gateway.audit.col.duration.tip':
    'İstek süresi / {ttft} (ilk yanıt chunkına kadar süre); ikinci satırda {tps} (kod çözme hızı, ilk token sonrası saniye başına token). Yalnızca akış istekleri için.',
  'gateway.audit.col.tps': 'tokens/s',
  'gateway.audit.col.ttft.tip':
    '{ttft}: isteğin ulaşmasından ilk yanıt chunkına kadar geçen süre. Yalnızca akış istekleri.',
  'gateway.audit.col.ttft': 'TTFT',
  'gateway.audit.upstreamResponseId': 'Yanıt ID: {id}',
  'gateway.audit.provider': 'Sağlayıcı: {name}',
  'gateway.audit.cluster': 'Küme: {name}',
  'gateway.audit.status.allOf': 'Tümü: {status}',
  'gateway.audit.status.ok': 'Başarılı',
  'gateway.audit.status.failed': 'Başarısız',
  'gateway.audit.archived': 'Arşivlendi',
  'gateway.audit.link': 'Denetimi görüntüle',

  // --- Gateway > Priority Classes: what a request priority is granted as ---
  'gateway.priorityClasses.add': 'Sınıf ekle',
  'gateway.priorityClasses.edit': 'Sınıfı düzenle',
  'gateway.priorityClasses.delete.tips':
    'Hâlâ bir kullanıcıya veya API anahtarına atanmış bir sınıf silinemez; önce onları yeniden atayın.',
  'gateway.priorityClasses.filter.name': 'Ada göre ara',
  'gateway.priorityClasses.builtin': 'Yerleşik',
  'gateway.priorityClasses.table.name': 'Sınıf',
  'gateway.priorityClasses.table.value': 'Değer',
  'gateway.priorityClasses.form.rule.name':
    'Küçük harfle başlayın; yalnızca a-z, 0-9, - veya _ kullanın, en fazla 32 karakter.',
  'gateway.priorityClasses.form.name.placeholder':
    'küçük harfle, örn. realtime',
  'gateway.priorityClasses.form.value.description':
    '-100 ile 100 arası; büyük değer daha acildir, 0 temel düzeydir. Her değer yalnızca bir sınıfa aittir.',
  'gateway.priorityClasses.default': 'Varsayılan',
  'gateway.priorityClasses.setDefault': 'Varsayılan yap',
  'gateway.priorityClasses.builtin.urgent':
    'Kuyruğun başı: her şeyden önce işlenmesi gereken etkileşimli istekler. Yalnızca gerçekten gerekliyorsa verin.',
  'gateway.priorityClasses.builtin.elevated':
    'Taban çizgisinin üstü: gecikmeye duyarlı çevrimiçi hizmetler.',
  'gateway.priorityClasses.builtin.baseline':
    'Taban çizgisi: önceliği olmayan istekler burada çalışır ve yeni kullanıcıya verilen sınıftır.',
  'gateway.priorityClasses.builtin.deferred':
    'Taban çizgisinin altı: sırasını bekleyebilecek istekler.'
};
