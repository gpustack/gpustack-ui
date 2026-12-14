export default {
  'routes.title': 'Yönlendirmeler',
  'routes.button.add': 'Yönlendirme Ekle',
  'routes.table.routeTargets': 'Yönlendirme Hedefleri',
  'routes.table.traffic': 'Trafik Payı',
  'routes.table.setAsFallback': 'Yedek Olarak Ayarla',
  'routes.form.target.title': 'Yönlendirme Hedefleri',
  'routes.form.target.add': 'Yönlendirme Hedefi Ekle',
  'routes.form.target.fallback': 'Fallback',
  'routes.form.target.weight': 'Ağırlık',
  'routes.form.target.remove': 'Kaldır',
  'routes.form.target.model': 'Model',
  'routes.form.metadata.title': 'Meta Veriler',
  'routes.form.metadata.add': 'Meta Veri Ekle',
  'routes.table.label.fallback': 'Yedek',
  'routes.form.metadata.size': 'Boyut',
  'routes.form.metadata.activeSize': 'Aktif Boyut',
  'routes.form.metadata.tags': 'Etiketler',
  'routes.form.metadata.maxTokens': 'Maks. Token',
  'routes.form.metadata.dimension': 'Boyutlar',
  'routes.form.metadata.license': 'Lisanslar',
  'routes.form.metadata.releaseDate': 'Yayınlanma Tarihi',
  'routes.form.metadata.languages': 'Diller',
  'routes.form.metadata.icons': 'Simge',
  'routes.form.metadata.uploadIcon': 'Simge Yükle',
  'routes.form.fallback.warning':
    'Yedek yönlendirme hedefi değişiklikleri bir dakika sonra geçerli olur.',
  'routes.form.weight.tips': 'Hedef trafik ağırlığı.',
  'routes.lb.routeBy': 'Yönlendirme Şekli',
  'routes.lb.enablePolicy': 'İlkeyi etkinleştir',
  'routes.lb.enablePolicy.tips':
    'Kapalı: trafik her hedefte ayarlanan ağırlıklara göre bölünür. Açık: hedefleri aşağıdaki ilke eklentileri seçer, hiçbiri etkin değilse sırayla seçilir.',
  'routes.lb.showWeight': 'İlke ağırlığını göster',
  'routes.lb.showWeight.tips':
    'Açıldığında her ilke kartı ağırlığını gösterir. Ağırlık, yönlendirici hedefi seçerken ilkenin ne kadar güçlü hesaba katılacağını belirler: yüksek olan daha sık kazanır. Ayarlanmamışsa sunucu varsayılanı kullanılır.',
  'routes.lb.routeBy.weight': 'Hedef Ağırlığı',
  'routes.lb.routeBy.rr': 'Round Robin',
  'routes.lb.routeBy.rr.tips':
    'Etkin ilke yok: istekler hedefler arasında round robin dağıtılır',
  'routes.table.lbMode': 'Yönlendirme Şekli',
  'routes.lb.mode.weighted': 'Hedef Ağırlığı',
  'routes.lb.mode.policy': 'Politika',
  'routes.lb.form.mode.weighted': 'Hedef Ağırlığı',
  'routes.lb.form.mode.policy': 'Politika',
  'routes.lb.form.mode.weighted.tips':
    'Trafiği ağırlıklara göre hedefler arasında bölün; her hedefin ağırlığı 0 dan büyük olmalıdır.',
  'routes.lb.form.mode.policy.tips':
    'Hedefleri etkin politika eklentileri seçer (Politika); hiçbir eklenti etkin değilse round robin kullanılır.',
  'routes.lb.mode.invalid': 'Geçersiz',
  'routes.lb.mode.invalid.tooltip':
    'Karışık ağırlıklar algılandı: bu rota kullanılamaz — ağ geçidi ona hizmet vermeyi reddediyor. Tüm hedef ağırlıklarını >0 ya da tümünü 0 yapın.',
  'routes.lb.sessionAffinity': 'Oturum Benzeşimi',
  'routes.lb.sessionAffinity.tips':
    'Aynı oturumun isteklerini aynı hedefe yönlendirir; oturumlar sıralı bir anahtar zinciri (header veya body anahtarı) ile tanımlanır.',
  'routes.lb.sessionKeys': 'Oturum anahtarları (sıralı, ilk eşleşme)',
  'routes.lb.sessionKeys.source.header': 'Header',
  'routes.lb.sessionKeys.source.bodyKey': 'Body anahtarı',
  'routes.lb.sessionKeys.keyPlaceholder': 'Anahtar adı, örn. session-id',
  'routes.lb.sessionKeys.add': 'Oturum anahtarı ekle',
  'routes.lb.sessionKeys.required':
    'Oturum benzeşimi etkinleştirildiğinde en az bir anahtar gerekli',
  'routes.lb.sessionKeys.empty': 'Henüz oturum anahtarı yok',
  'routes.lb.sessionKeys.keyRequired': 'Anahtar adı girin',
  'routes.lb.leastLoad': 'En Az Bekleyen İstek',
  'routes.lb.leastLoad.tips':
    'Hedefleri uçuştaki istek sayısına göre puanlar ve en az bekleyen isteğe sahip olanı tercih eder.',
  'routes.lb.influence': 'Ağırlık',
  'routes.lb.weight.mixed':
    'Ağırlıklı modda her hedefin ağırlığı 0 dan büyük olmalıdır. Politika yönlendirme için LB modunu değiştirin.',
  'routes.form.target.maxRunningRequests': 'Max Inflight',
  'routes.form.target.maxRunningRequests.tips':
    'Bu hedefin bir örneğinin aynı anda işlediği en fazla istek; boş = sınırsız.',
  'routes.form.target.setFallback': 'Ayarla',
  'routes.form.target.setFallback.tips':
    'Bu hedefi yedek yap: listenin en altına taşınır.',
  'routes.form.target.advanced': 'Gelişmiş',
  'routes.form.target.setFallback.pending':
    'Önce bu hedef için bir model veya sağlayıcı seçin',
  'routes.lb.systemone': 'Karar Servisi Yönlendirmesi',
  'routes.lb.systemone.tips':
    'Hedefleri görev zorluğuna göre puanlar: her istek (kısaltılmış) model seçim sorusuyla birlikte Jev uyumlu bir karar servisine gönderilir ve yanıt ağırlıklı bir oya dönüşür. Karar hatası, zaman aşımı veya 2xx olmayan yanıt durumunda diğer eklentilere sessizce geri dönülür.',
  'routes.lb.systemone.provider': 'Karar Servisi',
  'routes.lb.systemone.provider.tips':
    'Bir karar servisi seçin: harici bir TypeSafe sağlayıcısı veya yerel olarak dağıtılmış bir decision modeli (karar kategorisinde çalışan dağıtımlar).',
  'routes.lb.systemone.provider.group.local': 'Yerel dağıtımlar',
  'routes.lb.systemone.provider.required': 'Lütfen bir karar servisi seçin',
  'routes.lb.systemone.provider.unset': 'Yapılandırılmadı',
  'routes.lb.systemone.instructions': 'Talimatlar',
  'routes.lb.systemone.instructions.tips':
    'Karar servisine gönderilen model seçim sorusu için ek yönlendirmedir.',
  'routes.lb.systemone.instructions.required': 'Lütfen talimatları girin',
  'routes.lb.systemone.criteria': 'Model Kriterleri',
  'routes.lb.systemone.criteria.add': 'Kriter ekle',
  'routes.lb.systemone.criteria.tips':
    'Model adı → yetenek açıklaması: karar servisinin her istek için model seçme dayanağıdır.',
  'routes.lb.systemone.criteria.generate': 'Hedeflerden oluştur',
  'routes.lb.systemone.criteria.modelPlaceholder': 'Model adı',
  'routes.lb.systemone.criteria.descPlaceholder':
    'Yetenek açıklaması, örn. en güçlü akıl yürütme / ucuz ve hızlı',
  'routes.lb.systemone.criteria.required':
    'Akıllı yönlendirme etkinleştirildiğinde en az bir model kriteri gereklidir',
  'routes.lb.systemone.criteria.empty': 'Henüz ölçüt yok',
  'routes.lb.systemone.criteria.nameRequired':
    'Her kriter için model adını girin',
  'routes.lb.systemone.criteria.valueRequired':
    'Her model kriteri için açıklamayı doldurun',
  'routes.lb.systemone.criteria.duplicate':
    'Kriterlerdeki model adları benzersiz olmalıdır',
  'routes.lb.groups.title': 'Hedef Grupları',
  'routes.lb.groups.tips':
    'İlke eklentileri uygulanmadan önce her istek için aday hedefleri daraltır. Tüm koşulları sağlayan ilk grup kazanır ve yalnızca adını listeleyen hedefler kalır. Etkinleştirildiğinde bir `default` grubu oluşturulur; en sonda tutulur ve başka hiçbir grupla eşleşmeyen istekleri yakalar.',
  'routes.lb.groups.add': 'Grup ekle',
  'routes.lb.groups.edit': 'Düzenle',
  'routes.lb.groups.remove': 'Grubu kaldır',
  'routes.lb.groups.unnamed': '(adsız)',
  'routes.lb.groups.default.tips':
    'default grubunun koşulu yoktur: başka hiçbir grupla eşleşmeyen tüm istekleri alır. Düzenlenemez, yalnızca kaldırılabilir; hangi hedeflerin ait olduğunu her hedefin "Hedef Grupları" alanında seçin.',
  'routes.lb.groups.default.reserved':
    '"default" adı, bölümün başladığı yakalama-hepsi grubu için ayrılmıştır; başka bir ad seçin.',
  'routes.lb.groups.catchAllNotLast':
    'Koşulsuz bir grup her istekle eşleşir ve kendisinden sonraki grupları gölgeler. Koşulsuz olabilecek yalnızca son gruptur; bu gruba bir koşul ekleyin.',
  'routes.lb.groups.noMembersRequired':
    '"{name}" grubunun hedefi yok. Ait olduğu hedefleri her hedefin "Hedef Grupları" alanından seçin ya da grubu kaldırın: hiçbir hedefin ait olmadığı grup korunmaz.',
  'routes.lb.groups.byModel': 'Model adına göre grupla',
  'routes.lb.groups.length': 'Uzunluk',
  'routes.lb.groups.context': 'Bağlam Uzunluğu',
  'routes.lb.groups.context.tips':
    'İsteğin boyutu bu sınırlar içinde olmalıdır; ölçü, istek gövdesinin bayt cinsinden uzunluğu veya tahmini prompt token sayısı olabilir (bayttan oranla değil, ağ geçidinin belirteç sayacıyla ölçtüğü değer). Ağ geçidinin ölçmediği istekler hiçbir zaman eşleşmez. Boş bırakılan sınır denetlenmez.',
  'routes.lb.groups.context.add': 'Bağlam koşulu ekle',
  'routes.lb.groups.context.remove': 'Bağlam koşulunu kaldır',
  'routes.lb.groups.context.required':
    'Bağlam koşulu için Min veya Maks değerlerinden en az birini girin ya da koşulu kaldırın',
  'routes.lb.groups.context.type.bytes': 'Bayt',
  'routes.lb.groups.context.type.tokens': 'Token (tahmini)',
  'routes.lb.groups.nameRequired': 'Lütfen her grup için bir ad girin',
  'routes.lb.groups.nameInvalid':
    'Grup adları bir harfle başlamalı ve yalnızca küçük harf, rakam ve tire içermelidir (en fazla 63 karakter)',
  'routes.lb.groups.duplicate': 'Grup adları benzersiz olmalıdır',
  'routes.lb.groups.header': 'Başlık',
  'routes.lb.groups.header.tips':
    'İstek başlığı koşulları; tümünün sağlanması gerekir. Koşulu olmayan bir grup her istekle eşleşir.',
  'routes.lb.groups.header.add': 'Başlık koşulu ekle',
  'routes.lb.groups.header.remove': 'Başlık koşulunu kaldır',
  'routes.lb.groups.header.namePlaceholder': 'Başlık adı, örn. x-tenant',
  'routes.lb.groups.header.valuePlaceholder': 'Değer',
  'routes.lb.groups.header.nameRequired':
    'Lütfen her koşul için başlık adını girin',
  'routes.lb.groups.header.valueRequired':
    'Lütfen her başlık koşulu için değeri girin',
  'routes.lb.groups.match.exact': 'Tam',
  'routes.lb.groups.match.prefix': 'Önek',
  'routes.lb.groups.contextMin': 'Min',
  'routes.lb.groups.contextMax': 'Maks',
  'routes.lb.groups.context.range':
    'Minimum bağlam uzunluğu maksimumdan büyük olamaz',
  'routes.lb.groups.tokens.range':
    'Minimum token sayısı maksimumdan büyük olamaz',
  'routes.lb.groups.image': 'Görüntü İçeriği',
  'routes.lb.groups.image.tips':
    'İstek görüntü parçaları içeriyor mu. “Görüntü yok” da bir koşuldur (yalnızca metin havuzu); kontrol etmemek için koşulu kaldırın.',
  'routes.lb.groups.image.add': 'Görüntü koşulu ekle',
  'routes.lb.groups.image.remove': 'Görüntü koşulunu kaldır',
  'routes.lb.groups.image.yes': 'Görüntü içerir',
  'routes.lb.groups.image.no': 'Görüntü yok',
  'routes.lb.groups.imageShort': 'Görsel içerir',
  // Listeedeki durum etiketi: kısa evet / hayır; yukarıdaki koşul
  // etiketlerinden (düzenleyicinin seçim kutusunun gösterdiği) ayrı.
  'routes.lb.groups.image.statusYes': 'Evet',
  'routes.lb.groups.image.statusNo': 'Hayır',
  'routes.lb.groups.lengthUnit.tokens': 'Token',
  'routes.lb.groups.lengthUnit.bytes': 'Bytes',
  'routes.lb.groups.match': 'Eşleşme',
  'routes.lb.groups.members': 'Hedefler',
  'routes.lb.groups.none': 'Grup yok',
  'routes.lb.groups.noMembers': 'Hedef yok',
  'routes.lb.groups.name': 'Ad',
  'routes.lb.groups.namePlaceholder':
    'Küçük harfler, rakamlar ve tireler, örn. premium',
  'routes.lb.groups.editTitle': 'Grubu düzenle',
  'routes.lb.groups.addTitle': 'Grup ekle',
  'routes.lb.failoverRetries': 'Grup İçi Yedek Hedef Yeniden Seçimleri',
  'routes.lb.failoverRetries.tips':
    'Başarısız bir isteğin, aynı gruptaki başka bir hedefe taşınabileceği sayı. Varsayılan 0: ilk denemeden sonra yanıtlar ve yedek hedefe geçer. Aynı hedef iki kez denenmez, bu nedenle sınır grubun boyutuyla da sınırlıdır.',
  'routes.lb.fallbackFailoverRetries': 'Yedek Hedef Yeniden Seçimleri',
  'routes.lb.fallbackFailoverRetries.tips':
    'Yedek hedef için aynı sınır; istek ona ulaştıktan sonra ayrı sayılır, grup içinde harcanandan bağımsız olarak. 0 (varsayılan) yedek hedefi bir kez dener.',
  'routes.form.target.inGroups': 'Gruplar',
  'routes.form.target.inGroups.tips':
    'Bu hedefin ait olduğu grupları seçmek için tıklayın',
  'routes.form.target.inGroups.add': 'Gruba ekle',
  'routes.form.target.inGroups.allJoined': 'Tüm gruplara katıldı',
  'routes.form.target.inGroups.ungrouped':
    'Hiçbir grupta değil: gruplar tanımlıyken hiç seçilmez',
  'routes.form.target.inGroups.fallback':
    'Yedek hedef gruplar üzerinden yönlendirilmez: diğer hedefler başarısız olduğunda denenir',
  'routes.form.target.fallbackShort': 'Fallback'
};
