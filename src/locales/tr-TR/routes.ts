export default {
  'routes.lb.preview.and': 've',
  'routes.lb.preview.count': 'Kural sayısı · {count}',
  'routes.lb.preview.allTargets':
    'Tüm istekler tüm birincil hedefleri kullanır',
  'routes.lb.preview.subset':
    'Tüm istekler için birincil hedef sayısı · {count}',
  'routes.lb.preview.others': 'Diğer istekler',
  'routes.lb.preview.all': 'Tüm istekler',
  'routes.lb.preview.intro':
    'Birincil hedefleri görsele, giriş uzunluğuna veya başlıklara göre seçin.',
  'routes.lb.preview.weightHint':
    'İlk eşleşme kullanılır. Yüzdeler kural içindeki tahmini dağılımdır.',
  'routes.lb.preview.policyHint': 'İlk eşleşmeden sonra {policy} uygulanır.',
  'routes.lb.preview.undo': 'Geri al',
  'routes.lb.preview.add': 'Kural ekle',
  'routes.lb.preview.up': 'Yukarı taşı',
  'routes.lb.preview.down': 'Aşağı taşı',
  'routes.lb.preview.unused': 'İstek almayan birincil hedefler · {names}',
  'routes.lb.preview.duplicate':
    'Kural {n} önceki koşulları yineliyor ve eşleşmeyecek.',
  'routes.lb.preview.title': 'Yönlendirmeyi dene',
  'routes.lb.preview.scope':
    'Taslak üzerinden hesaplanır, istek gönderilmez. Anlık yük, oturumlar ve karar hizmeti yanıtları dikkate alınmaz.',
  'routes.lb.preview.text': 'Metin',
  'routes.lb.preview.image': 'Görsel',
  'routes.lb.preview.long': 'Uzun metin',
  'routes.lb.preview.both': 'Uzun metin + görsel',
  'routes.lb.preview.custom': 'Özel',
  'routes.lb.preview.unknown': 'Ölçülmedi',
  'routes.lb.preview.unavailable':
    'Eşleşen birincil hedeflerin tümünü kullanılamaz say',
  'routes.lb.preview.noBackup': 'Yedek hedef yok',
  'routes.lb.preview.toBackup':
    'Kullanılabilir birincil hedef yok · Yedek {target}',
  'routes.lb.preview.noRetry': 'Eşleşmeden sonra diğer kurallara geçilmez.',
  'routes.lb.preview.hit': 'Kural {n} eşleşti',
  'routes.lb.preview.errors': 'Birincil hedef {codes} döndürürse · {target}',
  'routes.lb.preview.confirm': 'Yönlendirme değişikliğini onayla',
  'routes.lb.preview.toPolicy':
    'Tüm ağırlıklar sıfırlanır ve seçilen ilkeler uygulanır. Kurallar korunur.',
  'routes.lb.preview.toWeight':
    'Yapılandırılmış ilkeler silinir ve hedef ağırlıkları uygulanır. Kurallar korunur.',
  'routes.lb.preview.loadError':
    'Yapılandırma yüklenemedi. Düzenleyiciyi yeniden açın.',
  'routes.observe.primary': 'Birincil',
  'routes.observe.backup': 'Yedek',
  'routes.observe.local': 'Yerel {ready}/{total} hazır',
  'routes.observe.external': 'Harici {enabled}/{total} etkin',
  'routes.observe.none': 'Yapılandırılmadı',
  'routes.observe.ready': 'Hazır',
  'routes.observe.enabled': 'Etkin',
  'routes.observe.unready': 'Hazır değil',
  'routes.observe.external_unverified':
    'Harici hedef etkin. Bağlantı gerçek isteklerle doğrulanır.',
  'routes.observe.externalWarning':
    'Yedek devreye girdiğinde istekler harici sağlayıcıya gönderilebilir.',
  'routes.observe.invalid': 'Yapılandırmayı kontrol edin',
  'routes.observe.empty': 'Hedef yok',
  'routes.observe.no_primary': 'Birincil hedef yok',
  'routes.observe.no_ready_target': 'Hazır hedef yok',
  'routes.observe.primary_unready': 'Birincil hazır değil',
  'routes.observe.primary_partial': 'Bazı birincil hedefler hazır değil',
  'routes.observe.backup_unready': 'Yedek hazır değil',
  'routes.observe.status': 'Hedef durumu',
  'routes.observe.externalEnabled': 'Harici hedef içeriyor',
  'routes.observe.notice': 'Hedef sorunu olan rotalar · {count}',
  'routes.observe.noBackup': 'Yedek yapılandırılmadı',
  'routes.observe.noReports': 'Bildirilen istek yok',
  'routes.observe.backupObserved': 'Yedek kullanıldı',
  'routes.observe.noBackupObserved': 'Yedek çağrısı gözlenmedi',
  'routes.observe.latest': 'Son çağrı {time}',
  'routes.observe.limited': 'Sorgu sınırına ulaşıldı',
  'routes.observe.insufficient': 'Yetersiz veri',
  'routes.observe.hint.limited':
    'İstatistikler şu anda kullanılamıyor. Daha sonra tekrar deneyin.',
  'routes.observe.hint.insufficient':
    'Çağrı rolleri belirlenemedi. Hedef eşlemesini ve son yapılandırma değişikliklerini kontrol edin.',
  'routes.observe.hint.attempts':
    'Aynı isteğe ait bildirimler birleştirilebilir. Bazı yeniden denemeler veya yedek çağrıları kayıtlarda eksik olabilir.',
  'routes.observe.hint.partial':
    'Bazı hedefler veya istekler dahil edilemedi. Yalnızca doğrulanmış sayılar gösteriliyor.',
  'routes.observe.requests': 'Bildirilen istekler',
  'routes.observe.backup_requests': 'Yedek kullanıldı',
  'routes.observe.backup_success': 'Yedek başarı bildirimi',
  'routes.observe.primary_success': 'Birincil başarı bildirimi',
  'routes.observe.no_success': 'Başarı bildirimi yok',
  'routes.observe.latestPrimary': 'Son birincil çağrı {time}',
  'routes.observe.latestBackup': 'Son yedek çağrısı {time}',
  'routes.observe.trend': 'Dakikadaki istekler',
  'routes.observe.targetCounts':
    'İstekler {requests} · Başarı bildirimleri {success}',
  'routes.observe.excluded': 'Tanımlanamayan {count} kayıt hariç tutuldu',
  'routes.observe.scope':
    'Kullanım bildirimleri istek kimliğine göre gruplanır. Bir istek birden çok hedefe gidebilir. Geciken veya eksik bildirimler olabilir. Bildirimler istemcinin nihai sonucunu doğrulamaz.',
  'routes.observe.audit': 'İstek denetimini görüntüle',
  'routes.observe.auditScope':
    'Tarihe ve rotaya göre filtrelenir. Yalnızca erişebildiğiniz tüketim kayıtları gösterilir.',
  'routes.observe.trace': 'Dağıtım izleri',
  'routes.observe.window': 'Zaman aralığı',
  'routes.observe.minutes': 'Son {count} dk',
  'routes.observe.viewMinutes': 'Son {count} dk göster',
  'routes.observe.statistics': 'İstek istatistikleri',
  'routes.observe.outcomes': 'İstek sonuçları',
  'routes.observe.hint.volume':
    'Bu zaman aralığında tam istatistik gösterilemeyecek kadar çok kullanım kaydı var.',
  'routes.observe.hint.timeout':
    'Sorgu zaman aşımına uğradı. Yenileyerek tekrar deneyin.',
  'routes.observe.traffic': 'Son 15 dakika',
  'routes.observe.details': 'Rota etkinliği',
  'routes.observe.unavailable': 'Rota verileri kullanılamıyor',
  'routes.observe.partial': 'Eksik veri',
  'routes.observe.asOf': '{time} itibarıyla',
  'routes.observe.filter': 'Tüm rotalar',
  'routes.observe.filter.control': 'Hedef sorunları',
  'routes.observe.allRoutes': 'Rotaları görüntüle',
  'routes.observe.linkedRoutes': 'Bağlı rotaları görüntüle',
  'routes.observe.clear': 'Bağlı filtreleri temizle',
  'routes.observe.model': 'Dağıtım',
  'routes.observe.provider': 'Sağlayıcı',
  'routes.observe.failover': 'Yedeğe geçiş',
  'routes.observe.fallbackHint':
    'Birincil hedef {codes} döndürdüğünde istek varsayılan olarak kullanılabilir bir yedek hedefe yönlendirilir. Grup içi yeniden seçim ayarlanmışsa önce aynı gruptaki diğer hedefler denenir.',
  'routes.observe.refresh': 'Yenile',
  'routes.observe.byTarget': 'Hedefe göre',
  'routes.observe.primary_ready': 'Birincil hazır',
  'routes.observe.replicas': 'Replika {count}',
  'routes.observe.replicasHint':
    'Hazır / istenen replika. Bir dağıtım ve LoRA hedeflerinin ortak replikaları her rol için bir kez sayılır.',
  'routes.perf.title': 'Dağıtım performansı',
  'routes.perf.window': 'Son 15 dakika',
  'routes.perf.throughput': 'Ortalama çıktı hızı',
  'routes.perf.running': 'Şu anda çalışan',
  'routes.perf.waiting': 'Şu anda bekleyen',
  'routes.perf.empty': 'Bu dağıtım için performans verisi yok.',
  'routes.title': 'Yönlendirmeler',
  'routes.button.add': 'Yönlendirme Ekle',
  'routes.table.routeTargets': 'Yönlendirme Hedefleri',
  'routes.table.traffic': 'Trafik Payı',
  'routes.table.setAsFallback': 'Yedek Olarak Ayarla',
  'routes.form.target.title': 'Yönlendirme Hedefleri',
  'routes.form.target.add': 'Yönlendirme Hedefi Ekle',
  'routes.form.target.fallback': 'Yedek',
  'routes.form.target.addPrimary': 'Birincil hedef ekle',
  'routes.form.target.addBackup': 'Yedek hedef ekle',
  'routes.form.target.unlimited': 'Sınırsız',
  'routes.form.target.lastPrimary': 'En az bir birincil hedef bırakın.',
  'routes.form.target.swap': 'Yedek hedefle değiştir',
  'routes.form.target.changeRoles': 'Hedef rollerini değiştir',
  'routes.form.target.confirmSwitch': 'Değişiklikleri uygula',
  'routes.form.target.removeTitle': 'Rota hedefini kaldır',
  'routes.form.target.swapWeighted':
    '{backup}, {name} hedefinin kurallarını ve ağırlığını devralacak. {name} yedek olacak.',
  'routes.form.target.swapPolicy':
    '{backup}, {name} hedefinin kurallarını devralacak. {name} yedek olacak.',
  'routes.form.target.switchHint':
    '{name} normal trafik almayı bırakacak ve rotanın tamamı için yedek olacak.',
  'routes.form.target.removePrimary':
    '{name} bu rotadan kaldırılacak. Dağıtım veya sağlayıcı etkilenmeyecek.',
  'routes.form.target.removeBackup':
    '{name} kaldırıldığında bu rota yedeksiz kalacak.',
  'routes.form.target.allRequests': 'Tüm istekler',
  'routes.form.target.otherRequests': 'Diğer istekler',
  'routes.form.target.affected': 'Etkilenen istekler',
  'routes.form.target.needsPrimary':
    'Önce bu isteklere başka bir birincil hedef atayın.',
  'routes.form.target.noBackup': 'Yedek hedef yapılandırılmadı.',
  'routes.form.target.backupHint':
    'Birincil hedef yoksa veya {codes} dönerse varsayılan olarak yedek denenir.',
  'routes.form.target.backupRetry':
    'Birincil hedef yoksa doğrudan yedek denenir. {codes} durumunda önce uygun diğer birincil örnekler denenir.',
  'routes.form.target.reselectionHint':
    'Her rolün sınırı ayrıdır. 0 ek denemeyi kapatır. Yalnızca henüz denenmemiş kullanılabilir örnekler seçilebilir.',
  'routes.form.target.weight': 'Ağırlık',
  'routes.form.target.remove': 'Kaldır',
  'routes.form.target.searchModel': 'Model arayın veya seçin',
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
    'Yedek hedef değişikliği bir dakika sonra geçerli olur.',
  'routes.form.weight.tips':
    'Pozitif tam sayı kullanın. Ağırlık yalnızca aynı istek için uygun birincil hedeflerle karşılaştırılır.',
  'routes.lb.routeBy': 'Yönlendirme Şekli',
  'routes.lb.showWeight': 'İlke etkisini göster',
  'routes.lb.influence': 'Etki',
  'routes.lb.sessionAffinity.summary':
    'Aynı oturumdaki istekler için aynı hedefi tercih eder.',
  'routes.lb.leastLoad.summary':
    'İşlediği istek sayısı daha az olan örnekleri tercih eder.',
  'routes.lb.systemone.summary':
    'Karar hizmeti, görev gereksinimlerine ve model yeteneklerine göre puan verir.',
  'routes.lb.sessionKeys.first': 'Önce {source} kontrol edilir',
  'routes.lb.sessionKeys.count': 'Anahtarlar ({count})',
  'routes.lb.sessionKeys.source': '{index}. anahtarın kaynağı',
  'routes.lb.sessionKeys.key': '{index}. oturum anahtarı',
  'routes.lb.sessionKeys.up': '{index}. oturum anahtarını yukarı taşı',
  'routes.lb.sessionKeys.down': '{index}. oturum anahtarını aşağı taşı',
  'routes.lb.systemone.criteria.count': 'Model ölçütleri ({count})',
  'routes.lb.enablePolicy': 'İlkeyi etkinleştir',
  'routes.lb.enablePolicy.tips':
    'Kapalı: trafik her hedefte ayarlanan ağırlıklara göre bölünür. Açık: hedefleri aşağıdaki ilke eklentileri seçer, hiçbiri etkin değilse sırayla seçilir.',
  'routes.lb.showWeight.tips':
    'Etki puanlamada kullanılır, trafik oranını belirlemez.',
  'routes.lb.routeBy.weight': 'Hedef Ağırlığı',
  'routes.lb.routeBy.rr': 'Round Robin',
  'routes.lb.routeBy.rr.tips':
    'Etkin ilke yok. Uygun örnekler sırayla seçilir.',
  'routes.table.lbMode': 'Yönlendirme Şekli',
  'routes.lb.mode.weighted': 'Hedef Ağırlığı',
  'routes.lb.mode.policy': 'Politika',
  'routes.lb.form.mode.weighted': 'Hedef Ağırlığı',
  'routes.lb.form.mode.policy': 'Politika',
  'routes.lb.form.mode.weighted.tips':
    'İstekler eşleşen birincil hedeflere ağırlıklarına göre dağıtılır.',
  'routes.lb.form.mode.policy.tips':
    'Uygun örnekleri puanlamak için birden fazla ilkeyi birleştirebilirsiniz.',
  'routes.lb.mode.invalid': 'Geçersiz',
  'routes.lb.mode.invalid.tooltip':
    'Karışık ağırlıklar algılandı: bu rota kullanılamaz — ağ geçidi ona hizmet vermeyi reddediyor. Tüm hedef ağırlıklarını >0 ya da tümünü 0 yapın.',
  'routes.lb.sessionAffinity': 'Oturum Benzeşimi',
  'routes.lb.sessionAffinity.tips':
    'Oturum için aynı örneği tercih etmek üzere başlık veya gövdedeki ilk kullanılabilir anahtarı kullanır. Yük, erişilebilirlik veya diğer politikalar seçimi değiştirebilir.',
  'routes.lb.sessionKeys': 'Oturum anahtarları (sıralı, ilk eşleşme)',
  'routes.lb.sessionKeys.source.header': 'Header',
  'routes.lb.sessionKeys.source.bodyKey': 'Body anahtarı',
  'routes.lb.sessionKeys.keyPlaceholder': 'Anahtar adı, örn. session-id',
  'routes.lb.sessionKeys.add': 'Oturum anahtarı ekle',
  'routes.lb.sessionKeys.required':
    'Oturum benzeşimi etkinleştirildiğinde en az bir anahtar gerekli',
  'routes.lb.sessionKeys.keyRequired': 'Anahtar adı girin',
  'routes.lb.leastLoad': 'En Az Bekleyen İstek',
  'routes.lb.leastLoad.tips':
    'Devam eden isteği daha az olan örnekleri tercih eder. Sayaçlar paylaşılıyorsa toplam yük, aksi durumda bu ağ geçidinin yükü kullanılır.',
  'routes.lb.weight.mixed':
    'Ağırlıklı modda her hedefin ağırlığı 0 dan büyük olmalıdır. Politika yönlendirme için LB modunu değiştirin.',
  'routes.form.target.maxRunningRequests': 'Maks. devam eden istek',
  'routes.form.target.maxRunningRequests.tips':
    'Bu hedefte örnek başına eşzamanlı istek sınırı. Sınırsız olması için boş bırakın. Sayaçlar paylaşılmadığında her ağ geçidi ayrı sayar.',
  'routes.form.target.setFallback': 'Yedek olarak ayarla',
  'routes.form.target.advanced': 'Gelişmiş',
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
  'routes.lb.systemone.criteria.descPlaceholder': 'Yetenek, ör. akıl yürütme',
  'routes.lb.systemone.criteria.required':
    'Akıllı yönlendirme etkinleştirildiğinde en az bir model kriteri gereklidir',
  'routes.lb.systemone.criteria.empty': 'Henüz ölçüt yok',
  'routes.lb.systemone.criteria.nameRequired':
    'Her kriter için model adını girin',
  'routes.lb.systemone.criteria.valueRequired':
    'Her model kriteri için açıklamayı doldurun',
  'routes.lb.systemone.criteria.duplicate':
    'Kriterlerdeki model adları benzersiz olmalıdır',
  'routes.lb.groups.title': 'İstek yönlendirme',
  'routes.lb.groups.tips':
    'Tüm koşulları sağlayan ilk kural kullanılır. Eşleşmeyen istekler diğer isteklerin birincil hedeflerine gider.',
  'routes.lb.groups.add': 'Grup ekle',
  'routes.lb.groups.remove': 'Grubu kaldır',
  'routes.lb.groups.moveToEnd': 'Sona taşı',
  'routes.lb.groups.unnamed': '(adsız)',
  'routes.lb.groups.default.tips':
    'default grubunun koşulu yoktur: başka hiçbir grupla eşleşmeyen tüm istekleri alır. Düzenlenemez, yalnızca kaldırılabilir; hangi hedeflerin ait olduğunu her hedefin "Gruplar" sütununda seçin.',
  'routes.lb.groups.catchAllNotLast':
    'Yalnızca son kural tüm isteklerle eşleşebilir. Önceki kurallara koşul ekleyin.',
  'routes.lb.groups.noMembersRequired': '“{name}” için birincil hedef seçin.',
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
  'routes.lb.groups.nameRequired':
    'Kural kimliği eksik. Rota yapılandırmasını kontrol edin.',
  'routes.lb.groups.nameInvalid':
    'Kural kimliği geçersiz. Rota yapılandırmasını kontrol edin.',
  'routes.lb.groups.duplicate':
    'Kural kimlikleri yineleniyor. Rota yapılandırmasını kontrol edin.',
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
  'routes.lb.groups.members': 'Hedefler',
  'routes.lb.groups.none': 'Grup yok',
  'routes.lb.groups.noMembers': 'Hedef yok',
  'routes.lb.groups.name': 'Ad',
  'routes.lb.ruleEditor.addTitle': 'Yönlendirme kuralı ekle',
  'routes.lb.ruleEditor.editTitle': 'Yönlendirme kuralını düzenle',
  'routes.lb.ruleEditor.otherTitle': 'Diğer isteklerin hedeflerini düzenle',
  'routes.lb.ruleEditor.otherHint':
    'Hiçbir kuralla eşleşmeyen istekler bu birincil hedeflere gönderilir.',
  'routes.lb.ruleEditor.delete': 'Kuralı sil',
  'routes.lb.ruleEditor.conditions': 'İstek koşulları',
  'routes.lb.ruleEditor.all': 'Tüm koşullar sağlanmalı',
  'routes.lb.ruleEditor.addCondition': 'Koşul ekle',
  'routes.lb.ruleEditor.remove': '{index}. koşulu kaldır',
  'routes.lb.ruleEditor.if': 'Eğer',
  'routes.lb.ruleEditor.and': 'Ve',
  'routes.lb.ruleEditor.content': 'İstek içeriği',
  'routes.lb.ruleEditor.tokens': 'Tahmini girdi token sayısı',
  'routes.lb.ruleEditor.bytes': 'İstek gövdesi boyutu',
  'routes.lb.ruleEditor.headerKey': 'Ad, ör. X-Plan',
  'routes.lb.ruleEditor.compare': 'Karşılaştırma',
  'routes.lb.ruleEditor.minimum': 'En az',
  'routes.lb.ruleEditor.maximum': 'En fazla',
  'routes.lb.ruleEditor.range': 'Aralık (dahil)',
  'routes.lb.ruleEditor.targets': 'Birincil hedefler',
  'routes.lb.ruleEditor.multi':
    'Birden fazla seçebilirsiniz. Yönlendirme yöntemi birini belirler.',
  'routes.lb.ruleEditor.split': 'Beklenen dağılım',
  'routes.lb.ruleEditor.policy': 'Etkin politika',
  'routes.lb.ruleEditor.share': 'Diğer istekler için de {target} kullan',
  'routes.lb.ruleEditor.remaining':
    'Diğer istekler {targets} hedefine gidebilir.',
  'routes.lb.ruleEditor.invalidBound':
    'Sıfır veya daha büyük bir tam sayı girin.',
  'routes.lb.ruleEditor.needCondition': 'En az bir koşul ekleyin.',
  'routes.lb.ruleEditor.needTarget': 'En az bir birincil hedef seçin.',
  'routes.lb.ruleEditor.emptyDefault':
    'Diğer istekler için en az bir birincil hedef bırakın.',
  'routes.lb.ruleEditor.noTargets':
    'Önce bu rota için bir birincil hedef ekleyin.',
  'routes.lb.groups.editTitle': 'Grubu düzenle',
  'routes.lb.groups.addTitle': 'Grup ekle',
  'routes.lb.failoverRetries': 'Ek birincil seçim sayısı',
  'routes.lb.failoverRetries.tips':
    'Hatadan sonra uygun birincil örnekler arasından en fazla kaç kez yeniden seçim yapılacağını belirler. İlk deneme sayılmaz.',
  'routes.lb.fallbackFailoverRetries': 'Ek yedek seçim sayısı',
  'routes.lb.fallbackFailoverRetries.tips':
    'İlk yedek denemesinden sonra denenebilecek diğer yedek örneklerin üst sınırıdır.'
};
