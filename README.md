# Emsal — Yargıtay kararlarında içtihat arama (Android)

Emsal, Yargıtay Başkanlığının herkese açık Karar Arama servisini (karararama.yargitay.gov.tr) kullanan, kendine özgü
arayüzü olan bağımsız bir Android uygulamasıdır.

**Neler yapabiliyor?**
- Karar metninde serbest arama; "En alakalı" / "En yeni" sıralama
- Filtreler: daire/kurul, karar sonucu (bozma, onama…), dava/suç türü, ilk derece mahkemesi, il, esas ve karar no, karar tarihi aralığı
- Sonsuz kaydırmalı sonuç listesi, arama kelimeleri vurgulu özetler
- Karar okuma ekranı: vurgulu tam metin, yazı boyutu ayarı, metni seçip kopyalama
- Tek dokunuşla künye kopyalama: `Yargıtay 6. HD, E. 2013/13464, K. 2014/4513, T. 08.04.2014`
- Kararı kaydetme (internetsiz okuma), paylaşma, resmi kaynakta açma
- Son aramalar; hesap gerekmez
- Ücretsiz sürüm: sınırsız arama, günde 3 karar okuma, 10 kayıt; alt banner (Google AdMob); günlük hak dolunca isteğe bağlı ödüllü reklamla +3 karar; kişiselleştirilmiş reklam için KVKK açık rıza ekranı
- **Emsal Pro** (Google Play aboneliği, aylık/yıllık): reklamsız, sınırsız okuma ve kayıt, klasörler ve notlar, künyeli PDF çıktısı

---

## Yazılım bilmeden yayına alma: adım adım

Bilgisayarınıza hiçbir program kurmanız gerekmez. Derleme işini GitHub'ın ücretsiz sunucuları yapar.

### 1. Adım — GitHub deposu (≈10 dk)
1. https://github.com adresinde ücretsiz hesap açın.
2. Sağ üstteki **+** → **New repository**. Ad: `emsal`. **Public** seçin (gizlilik politikası sayfasını ücretsiz yayınlayabilmek için). Başka hiçbir kutuyu işaretlemeden **Create repository**.
3. Proje dosyalarını yüklemek için iki yol var:
   - **Kolay yol:** Depo adresini Claude'a yazın; dosyaları depoya Claude yüklesin ve ilk derlemeyi Claude başlatsın.
   - **Kendiniz:** `emsal-proje.zip` dosyasını bilgisayarınızda açın. Depo sayfasında **uploading an existing file** bağlantısına tıklayın, klasörün **içindeki her şeyi** (gizli `.github` klasörü dâhil) sürükleyip bırakın, **Commit changes**. (`.github` klasörü görünmüyorsa Windows'ta Görünüm → Gizli öğeler, Mac'te Cmd+Shift+. ile görünür hâle getirin.)

### 2. Adım — İmza anahtarını GitHub'a tanıtın (≈3 dk)
Google Play, uygulamanın her sürümünün aynı "yükleme anahtarıyla" imzalanmasını ister. Anahtar hazırlandı:
`emsal-upload-key.jks` (anahtarın kendisi) ve `github-secrets.txt` (iki gizli değer).

1. Depoda **Settings → Secrets and variables → Actions → New repository secret**.
2. Ad: `EMSAL_KEYSTORE_PASSWORD` · Değer: `github-secrets.txt` içindeki ilk değer → **Add secret**.
3. Ad: `EMSAL_KEYSTORE_BASE64` · Değer: dosyadaki ikinci (uzun) değer, tek satır hâlinde → **Add secret**.

> ⚠️ `emsal-upload-key.jks` ve `github-secrets.txt` dosyalarını güvenli bir yerde (ör. şifreli bir bulut klasörü + USB) **yedekleyin** ve kimseyle paylaşmayın. Depoya yüklemeyin.

### 3. Adım — Uygulamayı derleyin (≈15 dk bekleme)
1. Depoda **Actions** sekmesi → solda **Android derle** → sağda **Run workflow** → sürüm kodu `1`, sürüm `1.0.0` → **Run workflow**.
2. Yeşil tik çıkınca çalışmaya tıklayın; en altta **Artifacts** bölümünde:
   - `emsal-apk` → telefonunuza kurup deneyeceğiniz dosya (zip içinden çıkar; telefonda "bilinmeyen kaynaklardan yüklemeye izin ver" gerekir)
   - `emsal-aab` → Google Play'e yükleyeceğiniz dosya
3. Kırmızı çarpı çıkarsa çalışmanın bağlantısını Claude'a gönderin.

### 4. Adım — Gizlilik politikası sayfası (≈2 dk)
1. `docs/index.html` içindeki `ORNEK@EPOSTA.COM` yerine kendi e-postanızı yazın (GitHub'da dosyayı açıp kalem simgesiyle düzenleyebilirsiniz).
2. **Settings → Pages** → Source: *Deploy from a branch* → Branch: `main`, klasör: `/docs` → **Save**.
3. Birkaç dakika sonra adresiniz şu olur: `https://KULLANICI-ADINIZ.github.io/emsal/` — Play Console bu adresi isteyecek.

### 5. Adım — Google Play Console
1. https://play.google.com/console → geliştirici hesabı açın (tek seferlik 25 ABD doları; kimlik doğrulaması istenir). "Kişisel" hesap yeterlidir.
2. **Create app** → Ad: *Emsal – İçtihat Arama*, dil Türkçe, Uygulama, Ücretsiz.
3. **App content (Uygulama içeriği)** bölümündeki formlar:
   - **Privacy policy:** 4. adımdaki adres
   - **Ads:** **Evet, reklam içeriyor**
   - **App access:** Tüm işlevler kısıtlamasız
   - **Content rating:** Anketi doldurun (şiddet, cinsellik vb. yok; "kullanıcılar arası etkileşim yok")
   - **Target audience:** 18 yaş ve üzeri
   - **Advertising ID:** Evet, reklam amacıyla kullanılıyor
   - **Finansal bilgi:** Satın almalar Google Play üzerinden; uygulama ödeme bilgisi toplamaz (Data safety'de "Satın alma geçmişi"ni işaretlemeniz gerekmez, çünkü uygulama bu bilgiyi sunucuya göndermez).
   - **Data safety:** Reklam SDK'sı (Google AdMob) nedeniyle **"Evet, veri toplanıyor/paylaşılıyor"**. Google'ın kendi rehberine göre işaretlenecekler: *Konum → Yaklaşık konum*, *Uygulama etkinliği → Uygulama etkileşimleri*, *Uygulama bilgileri ve performans → Kilitlenme günlükleri, Teşhis*, *Cihaz veya diğer kimlikler*. Amaç: Reklam veya pazarlama, Analiz, Sahtecilik önleme. Veriler aktarım sırasında şifreleniyor: Evet. Güncel liste için: https://developers.google.com/admob/android/privacy/play-data-disclosure
   - **Government apps:** Uygulama bir devlet kurumu tarafından/adına geliştirilmedi → **Hayır**
   - **News apps:** Hayır
4. **Store listing (Mağaza kaydı):** `store/` klasöründeki simge (512×512) ve öne çıkan görsel (1024×500); metinler aşağıda. Telefon ekran görüntülerini (en az 2) kendi telefonunuzdan alın.
5. **Ülkeler/bölgeler:** Hem kapalı testte hem üretimde (Production → Countries/regions) **yalnızca Türkiye**'yi seçin. Yargıtay Karar Arama servisi yurt dışından gelen bağlantıları yanıtlamıyor; uygulama bu durumda kullanıcıya açıklama ve 3 gömülü örnek karar gösterir (Google incelemesi de böylece boş ekranla karşılaşmaz).
6. **Testing → Closed testing:** Yeni hesaplarda üretime çıkmadan önce **en az 12 test kullanıcısının 14 gün kesintisiz** kapalı testte kalması zorunludur. Bir test listesi oluşturup 12+ kişinin Gmail adresini ekleyin, `emsal-aab` içindeki `.aab` dosyasını yükleyin, test bağlantısını paylaşın. İlk yüklemede **Play App Signing**'i kabul edin.
7. 14 gün dolunca **Production → Apply for production access**, ardından üretim sürümünü oluşturun.

### 6. Adım — Reklam geliri (Google AdMob)
1. https://admob.google.com → Google hesabınızla kaydolun; ödeme ve vergi bilgilerinizi girin.
2. **Uygulamalar → Uygulama ekle → Android**. Uygulama henüz Play'de değilse "Hayır" deyip adını yazın (Play'e çıkınca bağlarsınız).
3. Bu uygulama için iki **reklam birimi** oluşturun: **Banner** ve **Ödüllü (Rewarded)**. Ödüllü birimde ödül olarak "1 adet / karar hakkı" yazmanız yeterli; uygulama kendi +3 hakkını verir.
4. Üç kimliği Claude'a verin (ya da kendiniz yazın):
   - Uygulama kimliği (`ca-app-pub-…~…`) → `app.json` içindeki `androidAppId`
   - Banner birimi (`ca-app-pub-…/…`) → `src/config.ts` içindeki `androidBanner`
   - Ödüllü birim → `src/config.ts` içindeki `androidRewarded`
5. **app-ads.txt:** AdMob, Play'deki "web sitesi" adresinizin kökünde bir `app-ads.txt` dosyası ister. GitHub'da `KULLANICI-ADINIZ.github.io` adlı ikinci bir herkese açık depo açıp içine AdMob'un verdiği tek satırlık `app-ads.txt` dosyasını koyun; Play Console'daki geliştirici web sitesine `https://KULLANICI-ADINIZ.github.io` yazın.
6. **Gizlilik ve mesajlar** (AdMob menüsü) → **GDPR** mesajını oluşturup yayınlayın (AB'deki kullanıcılar için zorunlu; uygulama bu formu kendiliğinden gösterir).

> ⚠️ **Kendi reklamlarınıza asla tıklamayın** ve yakınlarınızdan tıklamalarını istemeyin; AdMob bunu "geçersiz trafik" sayar ve hesabı kalıcı kapatabilir. Kimlikleri girmeden önce yapılan derlemeler Google'ın **test** reklamlarını gösterir; bunlar para kazandırmaz ama güvenlidir.
> Uygulamada kendiliğinden açılan tam ekran reklam yoktur. Tam ekran reklam yalnızca günlük hakkı dolan kullanıcı "Reklam izle, 3 karar hakkı kazan" seçeneğine dokunursa gösterilir.

### 7. Adım — Emsal Pro aboneliği (Google Play)
Uygulama sunucu kullanmaz; abonelik durumu doğrudan Google Play'den okunur.
1. Play Console → **Kurulum → Ödeme profili**: Bir ödeme (satıcı) profili oluşturun ve Türk banka hesabınızı ekleyin (20/B istisnası için açtığınız hesap).
2. Uygulamanın en az bir sürümü (kapalı test yeterli) Play'e yüklenmiş olmalı; abonelik sayfası ancak o zaman açılır.
3. **Para kazanma → Ürünler → Abonelikler → Abonelik oluştur**
   - Ürün kimliği: **`emsal_pro`** (birebir böyle; sonradan değiştirilemez)
   - Ad: Emsal Pro
4. Bu aboneliğe iki **temel plan** ekleyin:
   - Kimlik **`aylik`** → Faturalandırma dönemi: 1 ay, otomatik yenilenen
   - Kimlik **`yillik`** → Faturalandırma dönemi: 1 yıl, otomatik yenilenen
   - Fiyatları TL olarak girin ve planları **Etkinleştir**.
5. (İsteğe bağlı) Yıllık plana **ücretsiz deneme teklifi** ekleyin (ör. 7 gün). Uygulama varsa denemeyi kendiliğinden gösterir.
6. **Ayarlar → Lisans testi**: Kendi Gmail adresinizi ekleyin; böylece satın almayı gerçek para ödemeden deneyebilirsiniz.
7. Uygulamada test: Hakkında → Pro'ya geç → plan seç → satın al. Pro etkinleşince reklamlar kalkar, sınır kalkar, Klasör/not ve PDF açılır.

Ücretsiz sürüm sınırları ve reklam ayarları `src/config.ts` içindeki `FREE` ve `ADS` bölümlerinden değiştirilebilir (günde 3 karar, ödüllü reklamla +3 karar, 10 kayıt).

### Güncelleme yayınlamak
Claude'dan değişikliği isteyin → dosyalar depoya gelsin → **Run workflow**'u **bir artırılmış sürüm koduyla** (2, 3, …) çalıştırın → yeni `.aab`'yi Play Console'a yükleyin.

---

## Mağaza metinleri (kopyala-yapıştır)

**Uygulama adı (30 karakter):** Emsal – İçtihat Arama

**Kısa açıklama (80 karakter):** Yargıtay kararlarında hızlı içtihat araması. Bağımsız ve ücretsiz.

**Tam açıklama:**

Emsal, Yargıtay kararlarını telefonunuzdan hızlı ve rahat aramanız için tasarlanmış bağımsız bir uygulamadır.

• Karar metinlerinde serbest arama; en alakalı ya da en yeni kararlar önce
• Daire/kurul, karar sonucu, dava türü, ilk derece mahkemesi, il, esas-karar numarası ve tarih filtreleri
• Arama kelimeleri vurgulanmış özetler ve tam metin
• Tek dokunuşla künye kopyalama: "Yargıtay 6. HD, E. 2013/13464, K. 2014/4513, T. 08.04.2014"
• Kararları kaydedip internetsiz okuma, paylaşma, metni kopyalama
• Ayarlanabilir yazı boyutu, sade ve göz yormayan okuma ekranı
• Hesap gerekmez; ücretsiz sürüm reklamlarla desteklenir
• Emsal Pro aboneliği: reklamsız, sınırsız okuma ve kayıt, klasörler, notlar ve künyeli PDF

ÖNEMLİ: Emsal resmi bir uygulama değildir; Yargıtay Başkanlığı veya başka bir kamu kurumuyla bağlantısı yoktur. Karar metinleri, Yargıtay Başkanlığının herkese açık Karar Arama hizmetinden anlık olarak alınır. Resmi kaynak: https://karararama.yargitay.gov.tr — Yargıtay'ın arama servisi yurt dışından gelen bağlantıları yanıtlamayabilir; uygulamayı Türkiye'deki bir internet bağlantısıyla kullanın. Uygulamadaki metinler resmi nitelik taşımaz; hukuki işlemlerde kararın resmi kaynaktaki metni esas alınmalıdır.

**Kategori:** Kitaplar ve Referans (alternatif: Verimlilik)

---

## Teknik notlar (geliştirici için)
- Expo SDK 58 / React Native 0.88, TypeScript. Giriş noktası `App.tsx`, ekranlar `src/screens/`.
- Veri: `https://karararama-services.yargitay.gov.tr/api/…` (`/kararlar`, `/kararlar/karar/{id}`, `/daireler/all` vb.). Resmî olarak belgelenmiş bir API değildir; Yargıtay değiştirirse `src/api.ts` güncellenmelidir. Servis bir arama için en fazla ilk 1.000 sonucu sayfalar.
- Release imzası `plugins/withReleaseSigning.js` ile ortam değişkenlerinden yapılır; anahtar yoksa deneme anahtarı kullanılır.
- Derleme: `.github/workflows/android.yml` (Node 22, JDK 17, `expo prebuild` + `gradlew bundleRelease assembleRelease`).
