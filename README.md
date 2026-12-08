# Alex — Kişisel Android & PWA Asistanı

Alex; Türkçe sohbet edebilen, görev ve alarm kurabilen, hava durumunu takip edebilen, e-Okul gibi siteler için güvenli hızlı erişim/dahili tarayıcı sunan, hastalık dönemlerinde evde bakım tarifleri ve zor zamanlarda moral/nefes rehberliği veren kişisel bir asistandır.

## Klasör Yapısı

- `web/` — PWA destekli mobil arayüz (`index.html`, `styles.css`, `app.js`, `data.js`, `manifest.json`, `sw.js`, `icons/`)
- `android/` — Gerçek Android `.apk` projesi (Kotlin `MainActivity`, `BrowserActivity` WebView tarayıcı ve Android sistem alarmı köprüsü)
- `.github/workflows/build-apk.yml` — Bilgisayarınızda Android Studio / Flutter olmadan GitHub üzerinde otomatik `.apk` üreten iş akışı
- `scripts/generate_icons.py` — Alex uygulama ikonlarını PWA ve Android boyutlarında üreten Python betiği

## 1. Hemen Deneme (PWA / Tarayıcı)

Bilgisayarınızda `web/` klasörünü yerel bir HTTP sunucusuyla başlatabilirsiniz:

```powershell
cd web
python -m http.server 8080
```

Ardından tarayıcıdan `http://localhost:8080` adresini açın. Aynı ağdaki Android telefonunuzdan bilgisayarınızın yerel IP adresiyle (veya HTTPS üzerinden yayınlayarak) açıp Chrome menüsünden **Ana Ekrana Ekle / Uygulamayı Yükle** seçeneğini kullanabilirsiniz.

## 2. GitHub Üzerinden Gerçek Android `.apk` Alma

1. GitHub'da yeni bir depo (repository) oluşturun (ör. `alex-assistant`).
2. Bu klasördeki tüm dosyaları deponuza yükleyin (veya `git push` yapın).
3. GitHub deponuzda **Actions** sekmesine girin; `Build Alex Android APK` iş akışı otomatik olarak çalışacaktır.
4. İşlem tamamlandığında sayfanın altındaki **Artifacts** bölümünden `alex-assistant-debug-apk` dosyasını indirip içindeki `app-debug.apk` dosyasını Android telefonunuza kurabilirsiniz.

## 3. İsteğe Bağlı Gemini Yapay Zekâ Ayarı

Uygulama içi sağ üstteki **⚙️ Ayarlar** simgesinden ücretsiz bir Gemini API anahtarı girerseniz Alex tam yapay zekâ ile sohbet eder; anahtar girmezseniz bile alarm, görev, hava durumu, tarifler ve moral tavsiyeleri yerleşik akıllı motorla çalışmaya devam eder.
