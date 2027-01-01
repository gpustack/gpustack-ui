export default {
  'settings.enterValue': '{name} girin',
  'settings.general.description':
    'Dağıtım varsayılanlarını, Server günlük düzeyini, kıyaslama arşivlerini ve içerik kaynaklarını yönetin.',
  'settings.authentication.description':
    'Tek oturum açmayı ve kullanıcı öznitelik eşlemelerini yapılandırın.',
  'settings.observability.description':
    'İzler ve günlükler için dışa aktarma hedeflerini ve günlük sorguları için Loki adresini ayarlayın.',
  'settings.priorityClasses.description':
    'İstek öncelik sınıflarını yönetin. Daha yüksek değerler daha yüksek öncelik sağlar.',
  'settings.general': 'Genel ve sorun giderme',
  'settings.server_external_url': 'Harici sunucu URL’si',
  'settings.server_external_url.description':
    'Oturum açma geri çağrıları ve küme erişimi için kullanılır. Boş bırakırsanız CAS geri çağırma URL’sini ayrıca yapılandırın. Değişiklikten sonra tüm sunucuları yeniden başlatın.',
  'settings.system_default_container_registry': 'Varsayılan imaj kayıt defteri',
  'settings.system_default_container_registry.description':
    'Adresi protokolsüz girin veya varsayılan için boş bırakın. Küme ayarları önceliklidir. Sonraki dağıtımlarda yeni kayıt defterini kullanmak için mevcut Worker süreçlerini yeniden başlatın.',
  'settings.general.basic': 'Genel ayarlar',
  'settings.troubleshooting': 'Sorun giderme',
  'settings.debug': 'Hata ayıklama modu',
  'settings.log_level': 'Sunucu günlük düzeyi',
  'settings.server_logging.description':
    'Hata ayıklama modunda DEBUG veya TRACE kullanılır. Kapatıldığında INFO düzeyine dönülür. Değişiklikler saniyeler içinde tüm sunuculara uygulanır ve Worker düğümlerini etkilemez.',
  'settings.invalidExternalUrl':
    'Kimlik bilgileri, sorgu veya parça içermeyen bir HTTPS temel URL’si girin.',
  'settings.invalidRegistry':
    'Bir alan adı, IP, localhost veya bağlantı noktalı ana makine adı girin. Proje yolu ekleyebilirsiniz. Protokol ve kimlik bilgisi eklemeyin.',
  'settings.provider_test_egress_allowlist.section':
    'Sağlayıcı çıkış izin listesi',
  'settings.provider_test_egress_allowlist':
    'İzin verilen CIDR, IP veya ana makine adları',
  'settings.provider_test_egress_allowlist.description':
    'Sunucu tarafı model sağlayıcı testleri ve Assistant bağlantıları için özel, loopback ve iç ağ adresleri varsayılan olarak engellenir. İzin vermek istediğiniz iç CIDR, IP veya alan adlarını ekleyin (Enter veya virgül ile ayırın). Bulut meta veri adresleri her zaman engellenir.',
  'settings.provider_test_egress_allowlist.strict': 'Katı izin listesi modu',
  'settings.provider_test_egress_allowlist.strict.description':
    'Etkinleştirildiğinde yalnızca listelenen hedeflere ve yerleşik varsayılanlara izin verilir; listede olmayan özel genel uç noktalar da engellenir.',
  'settings.provider_test_egress_allowlist.strictSummary': 'Katı',
  'settings.provider_test_egress_allowlist.strictWarning':
    'Katı mod, yukarıda listelenmeyen Azure OpenAI veya AWS Bedrock gibi özel genel uç noktaları da engeller. Kullanıyorsanız alan adlarını ekleyin.',
  'settings.invalidEgressAllowlist':
    'Geçerli IP, CIDR veya yalın ana makine adları girin (en fazla 256). Protokol, bağlantı noktası, yol, joker karakter, bulut meta veri aralığı ve 0.0.0.0/0 kullanılamaz.',
  'settings.partialSave':
    'Bazı ayarlar kaydedildi. Kalan değişiklikleri kontrol edip yeniden deneyin.',
  'settings.generalReview':
    'Dağıtım ayarları artık bu değeri geçersiz kılmıyor. Yeniden uygulamak için değeri inceleyip kaydedin.',
  'settings.reviewSave': 'Onayla ve kaydet',
  'settings.restart_required':
    'Yeni URL’yi uygulamak için tüm sunucuları yeniden başlatın.',
  'settings.authentication': 'Kimlik doğrulama ve SSO',
  'settings.observability': 'Gözlemlenebilirlik',
  'settings.trace_export': 'İz dışa aktarımı',
  'settings.log_export': 'Günlük dışa aktarımı',
  'settings.log_query': 'Loki sorgusu',
  'settings.basic': 'Temel bilgiler',
  'settings.identity': 'Kimlik sağlayıcısı',
  'settings.mapping': 'Kullanıcı öznitelik eşlemesi',
  'settings.mappingHint':
    'Sağlayıcının döndürdüğü öznitelik adlarını girin. Protokol varsayılanları için boş bırakın.',
  'settings.enableSSO': 'Tek oturum açmayı etkinleştir',
  'settings.localLogin':
    'Yerel oturum açma kullanılabilir durumda kalır. SSO’yu etkinleştirmeden veya sağlayıcıyı değiştirmeden önce başka bir tarayıcı penceresinde yerel yönetici olarak oturum açabildiğinizi doğrulayın.',
  'settings.provider': 'Protokol',
  'settings.external_auth_provider_name': 'Oturum açma düğmesi adı',
  'settings.external_auth_default_inactive':
    'Yeni kullanıcıları varsayılan olarak devre dışı bırak',
  'settings.inactiveHint':
    'İlk oturum açmadan sonra yönetici hesabı etkinleştirmelidir.',
  'settings.oidc_issuer': 'Issuer URL',
  'settings.oidc_client_id': 'Client ID',
  'settings.oidc_client_secret': 'Client Secret',
  'settings.oidc_redirect_uri': 'Yönlendirme URI’si',
  'settings.oidc_pkce': 'PKCE’yi etkinleştir',
  'settings.pkceHint': 'Yetkilendirme kodlarını S256 ile doğrulayın.',
  'settings.oidc_skip_userinfo': 'UserInfo adımını atla',
  'settings.skipHint': 'Kullanıcı özniteliklerini ID belirtecinden alın.',
  'settings.saml_idp_entity_id': 'IdP Entity ID',
  'settings.saml_idp_server_url': 'IdP SSO URL',
  'settings.saml_idp_logout_url': 'IdP çıkış URL’si',
  'settings.saml_idp_x509_cert': 'IdP imzalama sertifikası',
  'settings.saml_sp_entity_id': 'SP Entity ID',
  'settings.saml_sp_acs_url': 'SP ACS URL',
  'settings.saml_sp_slo_url': 'SP SLO URL',
  'settings.saml_sp_x509_cert': 'SP sertifikası',
  'settings.saml_sp_private_key': 'SP özel anahtarı',
  'settings.saml_sp_attribute_prefix': 'Öznitelik ön eki',
  'settings.signing': 'Tek oturum kapatma ve SP imzası (isteğe bağlı)',
  'settings.cas_server_url': 'CAS Server URL',
  'settings.cas_callback_url': 'CAS geri çağırma URL’si',
  'settings.cas_validate_endpoint': 'Bilet doğrulama yolu',
  'settings.callbackRequired':
    'Kimlik sağlayıcınızda kayıtlı HTTPS geri çağırma URL’sini girin. Geri döngü adresi yerine sitenin alan adını kullanın.',
  'settings.registerCallback': 'Bu URL’yi kimlik sağlayıcınıza kaydedin.',
  'settings.casCallback':
    'Bu geri çağırma URL’sini kaydedin ve dinamik gpustack_cas_state parametresine izin verin. CAS girişini aynı ana bilgisayarda HTTPS üzerinden başlatın.',
  'settings.username': 'Kullanıcı adı',
  'settings.fullName': 'Tam ad',
  'settings.avatar': 'Avatar URL’si',
  'settings.preview': 'Girişi önizle',
  'settings.previewHint': 'Yalnızca önizlemedir. Oturum açılmaz.',
  'settings.configured': 'Ayarlı',
  'settings.replace': 'Değiştir',
  'settings.keep': 'Mevcut kimlik bilgisini koru',
  'settings.willClear': 'Kaydedince silinecek',
  'settings.newCredential':
    'Hedef değişti. Yeni kimlik bilgisi girin veya isteğe bağlıysa temizleyin.',
  'settings.enableExport': 'Harici dışa aktarımı etkinleştir',
  'settings.enableQuery': 'Günlük sorgularını etkinleştir',
  'settings.experimental': 'Deneysel',
  'settings.trace_export.direct':
    'Dağıtım izleri doğrudan harici bir Collector’a gönderir. Yerleşik Tempo devre dışıdır.',
  'settings.trace_export.description':
    'Çıkarım izleri yerleşik Tempo’da tutulur ve bir kopyası harici Collector’a gönderilir.',
  'settings.log_export.description':
    'Filtrelenmiş ve hassas verileri gizlenmiş günlükler harici Collector’a gönderilir. Tanılama araçlarında günlükleri aramak için Loki sorgusunu da yapılandırın.',
  'settings.log_query.description':
    'Tanılama ve yapay zekâ asistanı mevcut günlükleri sorgular. Dışa aktarımdan bağımsızdır.',
  'settings.trace_export.endpoint': 'Collector adresi (OTLP/gRPC)',
  'settings.log_export.endpoint': 'Collector URL’si (OTLP/HTTP)',
  'settings.url': 'Loki temel URL’si',
  'settings.tls': 'TLS’yi etkinleştir',
  'settings.tlsHint': 'Collector’ı güvenilir sertifikayla doğrulayın.',
  'settings.authorization': 'Authorization',
  'settings.externalWarning':
    'Tüm kuruluşların verileri bu hedefe gönderilir. Hedefin güvenilir olduğunu doğrulayın.',
  'settings.managed':
    'Bu grup dağıtım tarafından yönetildiği için salt okunur. Değişiklikleri dağıtım ayarlarında yapın.',
  'settings.upgradeReadOnly':
    'Bu Server üzerindeki sistem ayarları salt okunur. Yükseltme sürüyorsa tamamlanmasını ve yazma izninin yeniden verilmesini bekleyin.',
  'settings.keyRequired':
    'Bu Server üzerinde geçerli bir şifreleme anahtarı yok. Taslakları test edebilir ve kimlik bilgisi içermeyen ayarları kaydedebilirsiniz. Kimlik bilgilerini kaydetmek için tüm Server örneklerinde aynı GPUSTACK_SYSTEM_SETTINGS_KEY değerini veya Helm’de server.settingsKeySecretName ayarını kullanın.',
  'settings.keyUnavailable':
    'Ayarların şifreleme anahtarı kullanılamıyor veya kayıtlı kimlik bilgilerinin şifresini çözemiyor. Tüm Server örneklerinde ilk anahtarı geri yükleyip yeniden deneyin. Yeni bir anahtar mevcut kimlik bilgilerini kurtaramaz.',
  'settings.readOnly': 'Salt okunur',
  'settings.unsaved': 'Kaydedilmedi',
  'settings.discard': 'Değişiklikleri at',
  'settings.continue': 'Düzenlemeye devam et',
  'settings.authentication.test': 'Bağlantıyı denetle',
  'settings.validate': 'Ayarları doğrula',
  'settings.trace_export.test': 'Test span’i gönder',
  'settings.log_export.test': 'Test günlüğü gönder',
  'settings.log_query.test': 'Sorguyu dene',
  'settings.saved': 'Yapılandırma kaydedildi.',
  'settings.stop': '{name} devre dışı bırakılsın mı?',
  'settings.authentication.stop':
    'Tek oturum açma gizlenecek. Yerel oturum açma kullanılabilir.',
  'settings.trace_export.stop':
    'Harici iz aktarımı duracak. Günlük aktarımı etkilenmez.',
  'settings.log_export.stop':
    'Harici günlük aktarımı duracak. İz aktarımı etkilenmez.',
  'settings.log_query.stop': 'Tanılama araçları Loki’yi sorgulayamayacak.',
  'settings.changeTarget': 'Harici hedefi onaylayın',
  'settings.changeIdentity':
    'Kimlik sağlayıcısı veya kullanıcı eşlemesi değiştirilsin mi?',
  'settings.identityWarning':
    'Yeniden oturum açmak gerekebilir. Mevcut hesap bağlantıları değişikliği engelleyebilir.',
  'settings.identityConflict':
    'Mevcut hesaplar bu protokole bağlı. İlk kimlik sağlayıcısını ve kullanıcı adı eşlemesini koruyun veya ilk dağıtım yapılandırmasını kullanmaya devam edin.',
  'settings.conflict':
    'Yapılandırma, yönetim kaynağı veya sürüm çakıştı. Yenileyip tekrar deneyin.',
  'settings.loadFailed': 'Yapılandırma yüklenemedi.',
  'settings.catalogFailed':
    'Sistem ayarları kullanılamıyor. Sayfayı yenileyin.',
  'settings.saveFailed':
    'Kaydedilemedi. Girdiyi ve sunucu ayarlarını denetleyin.',
  'settings.checkFields': 'İşaretli alanları kontrol edin.',
  'settings.invalidUrl':
    'Kimlik bilgisi, sorgu veya parça içermeyen bir HTTP(S) URL’si girin.',
  'settings.requiresHttps': 'Tek oturum açma için HTTPS gerekir.',
  'settings.requiresTls': 'Yetkilendirme için TLS veya HTTPS gerekir.',
  'settings.pem': 'PEM sertifikası girin.',
  'settings.hostPort':
    'Ana makine ve bağlantı noktası girin, örneğin collector.example.com:4317.',
  'settings.logPath': 'Tam günlük alma yolunu ekleyin, örneğin /v1/logs.',
  'settings.useAuth': 'Authorization kullan',
  'settings.authTestHint':
    'Taslağı kaydetmeden denetleyin. Oturum açmayı ve eşlemeyi doğrulamak için gerçekten oturum açın.',
  'settings.testHint': 'Taslağı kaydetmeden sunucudan test edin.',
  'settings.review_required':
    'Dağıtım yönetimi sona erdi. Önceki ayarlar duraklatıldı. Devam etmek için ayarları gözden geçirin, etkinleştirin ve kaydedin.',
  'settings.trace_export.setup_required':
    'Dışa aktarmadan önce yönetilen izlemeyi etkinleştirin. Docker için GPUSTACK_MANAGED_TRACE_EXPORT=true ayarını yapıp Server kapsayıcısını yeniden oluşturun. Helm için Server sürümünü tracing.managedExport=true ile yükseltin.',
  'settings.log_export.setup_required':
    'Yönetilen günlük toplamayı etkinleştirin ve günlük kaynaklarına erişim izni verin. Docker için GPUSTACK_MANAGED_LOG_EXPORT=true ayarını yapıp Server kapsayıcısını yeniden oluşturun. Helm için Server sürümünü logging.managedExport=true ile yükseltin.',
  'settings.trace_export.forwarder_unavailable':
    'Yönetilen izleme etkin ancak yerel iz ileticisi kullanılamıyor. Server başlangıç günlüklerini ve iz iletme ayarlarını kontrol edin.',
  'settings.log_export.forwarder_unavailable':
    'Yönetilen günlük toplama etkin ancak yerel günlük ileticisi kullanılamıyor. Server başlangıç günlüklerini ve günlük iletme ayarlarını kontrol edin.',
  'settings.exportSaved':
    'Yapılandırma kaydedildi. Yeni ayarlar birkaç saniye içinde yüklenecek.',
  'settings.test.oidc.success':
    'OIDC keşif bilgileri doğrulandı. Kimlik bilgilerini, geri çağırmayı ve kullanıcı eşlemesini kontrol etmek için ayrıca oturum açın.',
  'settings.test.oidc.failure':
    'OIDC kontrolü başarısız. Issuer URL’sini, keşif uç noktalarını ve Server’ın sağlayıcıya HTTPS erişimini kontrol edin.',
  'settings.test.saml.success':
    'SAML yapılandırması ve sertifikaları doğrulandı. Bildirimleri ve kullanıcı eşlemesini kontrol etmek için ayrıca oturum açın.',
  'settings.test.saml.failure':
    'SAML doğrulaması başarısız. IdP ve SP ayarlarını, sertifika geçerliliğini ve SP özel anahtarının sertifikayla eşleştiğini kontrol edin.',
  'settings.test.cas.success':
    'CAS giriş uç noktasına erişilebiliyor. Biletleri ve kullanıcı eşlemesini doğrulamak için ayrıca oturum açın.',
  'settings.test.cas.failure':
    'CAS kontrolü başarısız. CAS sunucusu URL’sini ve Server’dan giriş uç noktasına HTTPS erişimini kontrol edin.',
  'settings.test.trace_export.success':
    'Collector, Server tarafından gönderilen test span’ini kabul etti. Sonraki depolama adımı kontrol edilmedi.',
  'settings.test.trace_export.failure':
    'Test span’i gönderilemedi. OTLP/gRPC adresini, TLS ayarlarını, yetkilendirmeyi ve Server ağ erişimini kontrol edin.',
  'settings.test.log_export.success':
    'Collector, Server tarafından gönderilen test günlüğünü kabul etti. Sonraki depolama adımı kontrol edilmedi.',
  'settings.test.log_export.failure':
    'Test günlüğü gönderilemedi. Tam OTLP/HTTP URL’sini, yetkilendirmeyi ve Server ağ erişimini kontrol edin.',
  'settings.test.log_query.success':
    'Loki sorgusu başarılı. Boş sonuç geçerlidir.',
  'settings.test.log_query.failure':
    'Loki sorgusu başarısız. Temel URL’yi, sorgu izinlerini ve Server ağ erişimini kontrol edin.'
};
