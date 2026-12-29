export default {
  'mcp.tools.sync.title': 'Araçları Eşitle',
  'mcp.tools.sync.button': 'Eşitle',
  'mcp.tools.sync.apply': 'Değişiklikleri Uygula',
  'mcp.tools.sync.unreachable': 'Upstream MCP sunucusuna ulaşılamıyor',
  'mcp.tools.sync.previewFailed':
    'Eşitleme önizlemesi yüklenemedi. Yukarı akışa erişilebildiğinden emin olup tekrar deneyin.',
  'mcp.tools.sync.hint':
    'Yeni araçlar varsayılan olarak etkin gelir; erişim sağlayıcı politikasına göre belirlenir. Upstream’in kaldırdığı araçlar silinmez, devre dışı işaretlenir.',
  'mcp.tools.sync.noChange': 'Upstream ile aynı; değişiklik yok.',
  'mcp.tools.sync.added': 'Eklendi',
  'mcp.tools.sync.schemaChanged': 'Şema değişti',
  'mcp.tools.sync.removed': 'Kaldırıldı',
  'mcp.tools.column.enabled': 'Etkin',
  'mcp.tools.policy.inherit': 'Devral ({policy})',
  'mcp.tools.policy.follow': 'Sağlayıcı politikasını izle',
  'mcp.tools.policy.follow.tips':
    'Geçersiz kılma yok; MCP sağlayıcısının erişim politikası kullanılır',
  'mcp.tools.policy.override': 'Provider politikasını geçersiz kılar',
  'mcp.tools.policy.inherited': 'Provider politikasını devralır',
  'mcp.tools.empty.hint':
    'Henüz yönetilen araç yok. Upstream’den çekmek için Eşitle’ye tıklayın.',
  'mcp.tools.manage': 'Yönet',
  'mcp.builtin.tag': 'Yerleşik',
  'mcp.builtin.cannotDelete': 'Yerleşik MCP sunucusu silinemez.',
  'mcp.button.add': 'MCP Sunucusu Ekle',
  'mcp.table.slug': 'Slug',
  'mcp.table.endpoint': 'Uç nokta',
  'mcp.table.transport': 'Protokol',
  'mcp.table.accessPolicy': 'Erişim Politikası',
  'mcp.form.slug.tips':
    '/mcp/default/ altındaki URL segmenti. Küçük harfler, rakamlar ve tireler; bir harfle başlar.',
  'mcp.form.slug.immutable':
    'Slug herkese açık yoldur ve oluşturulduktan sonra değiştirilemez.',
  'mcp.form.slug.invalid':
    'Slug küçük bir harfle başlamalı ve yalnızca küçük harfler, rakamlar veya tireler içermelidir (en fazla 63 karakter).',
  'mcp.form.endpoint.invalid':
    'Uç nokta http:// veya https:// ile başlamalıdır',
  'mcp.form.authType': 'Yukarı Akış Kimlik Doğrulaması',
  'mcp.form.auth.token': 'Token',
  'mcp.form.auth.username': 'Kullanıcı adı',
  'mcp.form.auth.password': 'Şifre',
  'mcp.form.auth.headerName': 'Başlık Adı',
  'mcp.form.auth.headerValue': 'Başlık Değeri',
  'mcp.form.auth.addHeader': 'Başlık Ekle',
  'mcp.form.secret.placeholder':
    'Kayıtlı değeri değiştirmemek için boş bırakın',
  'mcp.form.state': 'Entegrasyon',
  'mcp.form.state.enabled.tips':
    'Sunucu kendi yolundan sunulur ve araçları toplu hub’da (/mcp-hub) birleştirilir. Varsayılan seçim.',
  'mcp.form.state.direct.tips':
    'Toplu hub’a dahil edilmez; istemciler /mcp/default/{slug} üzerinden doğrudan bağlanır.',
  'mcp.form.state.direct.tooltip':
    'Araçlar yalnızca sunucunun kendi yolundan sunulur: istemciler /mcp/default/{slug} üzerinden doğrudan bağlanır ve toplu hub’a (/mcp-hub) hiçbir şey birleştirilmez. Durumsuz toplu hub’ın taşıyamayacağı oturum tabanlı yukarı akışlar veya toplu hub üzerinden yayımlanmasını istemediğiniz sunucular için uygundur.',
  'mcp.form.state.disabled.tips':
    'Yapılandırması korunur ancak ağ geçidinde de toplu hub’da da yayımlanmaz.',
  'mcp.form.probe': 'Bağlantıyı Test Et',
  'mcp.form.probe.success': 'Bağlandı. {count} araç bulundu.',
  'mcp.form.probe.failed': 'Bağlantı testi başarısız oldu.',
  'mcp.form.probe.sessionRequired':
    'Bu yukarı akış MCP oturumu gerektiriyor; toplu hub bunu taşıyamaz. Doğrudan entegrasyonunu seçin ya da istemcileri sunucunun kendi yoluna bağlayın.',
  'mcp.transport.streamable': 'Streamable HTTP',
  'mcp.transport.sse': 'SSE',
  'mcp.auth.none': 'Yok',
  'mcp.auth.bearer': 'Bearer Token',
  'mcp.auth.basic': 'Temel Kimlik Doğrulama',
  'mcp.auth.headers': 'Özel Başlıklar',
  'mcp.table.state': 'Entegrasyon',
  'mcp.serverState.enabled': 'Toplu',
  'mcp.serverState.direct': 'Doğrudan',
  'mcp.serverState.disabled': 'Devre dışı',
  'mcp.status.disabled': 'Devre dışı',
  'mcp.status.notSynced': 'Senkronize edilmedi',
  'mcp.status.progressing': 'İşleniyor',
  'mcp.status.ready': 'Hazır',
  'mcp.status.error': 'Hata',
  'mcp.status.notReady': 'Hazır değil',
  'mcp.statusReason.syncing': 'Araçlar senkronize ediliyor',
  'mcp.statusReason.routePending': 'Ağ geçidi rotası bekleniyor',
  'mcp.statusReason.syncFailed': 'Araç senkronizasyonu başarısız',
  'mcp.statusReason.gatewayReconcileFailed': 'Ağ geçidi uzlaştırması başarısız',
  'mcp.statusReason.sessionRequired': 'Yukarı akış oturum gerektiriyor',
  'mcp.policy.public': 'Herkese Açık',
  'mcp.policy.authed': 'Kimlik Doğrulamalı',
  'mcp.policy.allowedPrincipals': 'İzin Verilen Taraflar',
  'mcp.policy.owner': 'Yalnızca kuruluş sahipleri',
  'mcp.policy.admin': 'Yalnızca platform yöneticileri',
  'mcp.detail.path': 'Herkese Açık Yol',
  'mcp.detail.lastSynced': 'Son senkronizasyon',
  'mcp.detail.healthStatus': 'Sağlık durumu',
  'mcp.detail.statusReason': 'Neden',
  'mcp.detail.session': 'Oturum',
  'mcp.detail.session.required': 'Gerekli',
  'mcp.detail.session.notRequired': 'Gerekli değil',
  'mcp.detail.session.hubExcluded':
    'Bu sunucu toplu hub’a dahil ama oturum gerektiriyor; durum bilgisiz toplu hub (/mcp-hub) bunu taşıyamaz. Entegrasyonunu Doğrudan olarak değiştirin veya istemcileri doğrudan {path} adresine bağlayın.',
  'mcp.detail.protocolVersion': 'Protokol sürümü',
  'mcp.detail.authz': 'Yetkilendirme',
  'mcp.detail.authz.delegated':
    'Araçlar çağıran kullanıcı olarak çalışır: GPUStack her çağrıyı çağıranın rolüne göre yetkilendirir. Erişim sunucu tarafından uygulanır ve burada düzenlenemez.',
  'mcp.detail.info.title': 'Ayrıntılar',
  'mcp.detail.tools.name': 'Ad',
  'mcp.detail.tools.description': 'Açıklama',
  'mcp.detail.tools.search': 'Araç ara',
  'mcp.detail.tools.schema': 'Giriş şeması',
  'mcp.detail.tools.title': 'Araçlar',
  'mcp.detail.tools.failed': 'Araç listesi yüklenemedi.',
  'mcp.detail.tools.empty': 'Bu sunucu hiçbir araç döndürmedi.',
  'mcp.detail.clientConfig.path': 'Sunucu URL’si',
  'mcp.access.public.confirm.title':
    'Bu MCP sunucusu herkese açık yapılsın mı?',
  'mcp.access.public.confirm.content':
    'Ağ geçidine erişimi olan herkes, kimlik doğrulaması olmadan bu sunucuyu ve araçlarını çağırabilir.',
  'mcp.tools.access.public.confirm.title': 'Bu araç herkese açık yapılsın mı?',
  'mcp.tools.access.public.confirm.content':
    'Ağ geçidine erişimi olan herkes, sağlayıcı politikasına bakılmaksızın bu aracı kimlik doğrulaması olmadan çağırabilir.',
  'noresult.mcp.title': 'MCP sunucusu yok',
  'noresult.mcp.subTitle':
    'Bir dış MCP sunucusu kaydedin; ağ geçidi üzerinden GPUStack kimlik doğrulamasıyla sunulur.',
  'noresult.mcp.nofound': 'Eşleşen MCP sunucusu bulunamadı',
  'mcp.user.table.description': 'Açıklama',
  'mcp.user.button.viewTools': 'Araçları Görüntüle',
  'mcp.user.button.clientConfig': 'İstemci Yapılandırması',
  'mcp.user.empty.title': 'Kullanılabilir MCP sunucusu yok',
  'mcp.user.empty.nofound': 'Eşleşen MCP sunucusu bulunamadı',
  'mcp.user.filter.nameOrSlug': 'Ad veya slug ara',
  'mcp.detail.clientConfig.failed': 'İstemci yapılandırması yüklenemedi.',
  'mcp.detail.notFound': 'MCP sunucusu bulunamadı',
  'mcp.detail.loadFailed': 'MCP sunucusu yüklenemedi.',
  'mcp.clientConfig.modal.title': 'İstemci Yapılandırması',
  'mcp.clientConfig.modal.info':
    'Aşağıdaki yapılandırmayı MCP istemcinize ekleyin ve yer tutucuyu kendi GPUStack API anahtarınızla değiştirin.',
  'mcp.clientConfig.modal.publicInfo':
    'Bu sunucuya bağlanmak için API anahtarı gerekmez.',
  'mcp.clientConfig.modal.upstreamNote':
    'Yukarı akış kimlik bilgileri ağ geçidi tarafından eklenir ve burada gösterilmez.',
  'mcp.clientConfig.modal.intro.claude':
    'Bu MCP sunucusunu Claude Desktop / Claude Code içinde kullanın.',
  'mcp.clientConfig.modal.steps.claude.1':
    'Claude yapılandırmasını açın (Desktop: Ayarlar → Geliştirici → Yapılandırmayı Düzenle; Claude Code: ~/.claude.json)',
  'mcp.clientConfig.modal.steps.claude.2':
    "Aşağıdaki yapılandırmayı mcpServers içine birleştirin, kaydedin ve Claude'u yeniden başlatın",
  'mcp.clientConfig.modal.intro.codex':
    'Bu MCP sunucusunu Codex CLI içinde kullanın.',
  'mcp.clientConfig.modal.steps.codex.1':
    'Aşağıdaki yapılandırmayı ~/.codex/config.toml dosyasına ekleyin',
  'mcp.clientConfig.modal.intro.cursor':
    'Araçları düzenleyiciden çıkmadan Cursor IDE içinde çağırın.',
  'mcp.clientConfig.modal.steps.cursor.1':
    'Cursor Settings açın (⇧+⌘+J / Ctrl+Shift+J)',
  'mcp.clientConfig.modal.steps.cursor.2':
    '"MCP Tools" sekmesine gidin ve "New MCP Server" tıklayın',
  'mcp.clientConfig.modal.steps.cursor.3':
    'Aşağıdaki yapılandırmayı yapıştırın ve kaydedin (Cmd+S / Ctrl+S)',
  'mcp.clientConfig.modal.intro.curl':
    'Streamable HTTP üzerinden bağlanın; bu taşımayı destekleyen her MCP istemcisiyle çalışır.',
  'mcp.clientConfig.modal.steps.curl.1':
    "Sunucu URL'sini ve Authorization başlığını istemcinizde kullanın; aşağıda örnek initialize isteği vardır",
  'mcp.toolTest.title': 'Aracı test et',
  'mcp.toolTest.run': 'Çalıştır',
  'mcp.toolTest.result': 'Sonuç',
  'mcp.toolTest.success': 'Başarılı',
  'mcp.toolTest.failed': 'Başarısız',
  'mcp.toolTest.jsonInvalid': '{name} geçerli bir JSON değil',
  'mcp.toolTest.noArguments': 'Bu araç argüman almaz.',
  'mcp.toolTest.errorReported':
    'Araç bir hata bildirdi; ayrıntılar aşağıdaki sonuçta.',
  'mcp.playground.enter': 'Aç',
  'mcp.playground.selectTool': 'Bir araç seçin',
  'mcp.playground.tool': 'Araç',
  'mcp.playground.parameters': 'Parametreler',
  'mcp.playground.partialFailed':
    'Bazı servislerin araçları yüklenemedi: {names}',
  'mcp.playground.sessionRequired.hint':
    'Bu toplu sunucular oturum gerektirdiği için araçları toplu hub’da listelenmez. Aşağıdaki doğrudan yollardan çağırın veya entegrasyonlarını Doğrudan olarak değiştirin:',
  'mcp.playground.tab.hub': 'Toplu Hub',
  'mcp.playground.tab.direct': 'Doğrudan Servisler',
  'mcp.playground.direct.provider': 'Sağlayıcı',
  'mcp.playground.direct.selectProvider': 'Bir sağlayıcı seçin',
  'mcp.playground.direct.selectProvider.title':
    'Test etmek için bir servis seçin',
  'mcp.playground.direct.selectProvider.subTitle':
    'Sağdan bir sağlayıcı seçin; araçları doğrudan yolu üzerinden yüklenir. Parametreleri doldurup bir araç çağırın.',
  'mcp.playground.direct.badge.aggregated': 'Hub’da',
  'mcp.playground.direct.badge.directOnly': 'Yalnızca doğrudan',
  'mcp.playground.direct.empty.title': 'Kullanılabilir servis yok',
  'mcp.playground.direct.empty.subTitle':
    'Çağırabileceğiniz MCP servisleri burada görünür. Bir servis ekleyin veya erişim alın; ardından kodunu görüntüleyin ve araçlarını doğrudan yolu üzerinden test edin.',
  'mcp.toolTest.resultPending':
    'Aracı çalıştırdıktan sonra sonuçlar burada görünür.',
  'mcp.toolTest.rawJson': 'Ham JSON',
  'mcp.toolTest.rendered': 'Görünüm',
  'mcp.toolTest.block.image': 'Görsel',
  'mcp.toolTest.block.audio': 'Ses',
  'mcp.toolTest.block.resource': 'Kaynak',
  'mcp.toolTest.block.text': 'Metin',
  'mcp.clientConfig.modal.mode.connect': 'İstemci bağla',
  'mcp.clientConfig.modal.mode.call': 'Koddan çağır',
  'mcp.clientConfig.modal.call.intro':
    'Yukarıdaki uç noktayı ve API anahtarınızı kullanarak araçları doğrudan MCP protokolü (JSON-RPC tools/call) üzerinden çağırın.',
  'mcp.clientConfig.modal.call.step1':
    'Oturumu başlatın ve yanıt başlıklarından Mcp-Session-Id değerini alın',
  'mcp.clientConfig.modal.call.step2': 'Oturum kimliğiyle aracı çağırın',
  'mcp.clientConfig.modal.call.tip':
    'Bir LLM bu araçları otomatik kullansın mı istiyorsunuz? Yukarıdaki uç noktayı Claude veya Cursor gibi bir istemciye bağlayın.',
  'mcp.clientConfig.modal.hubInfo':
    'Toplu uç nokta: tek adres, hub için etkinleştirilmiş her sunucunun araçlarını sağlayıcı önekiyle keşfeder ve çağırır. API anahtarının mcp kapsamı gerekir.',
  'mcp.clientConfig.modal.curl': 'cURL',
  'mcp.tools.drawer.title': 'Araçları Görüntüle'
};
