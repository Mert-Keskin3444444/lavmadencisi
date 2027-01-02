# Android uygulaması

Oyunun kendisi uygulamanın içindedir: derlerken `oyun/`, `en/oyun/` ve `pt/oyun/` klasörleri kopyalanır. Oyun internetsiz açılır, dil telefonun dilinden seçilir.

- Oyun dosyaları uygulamaya `https://lavaminer.com.tr` adresinden geliyormuş gibi verilir (`MainActivity`), o yüzden sıralama, sayaç ve anlık güncelleme sitedeki gibi çalışır. Kayıt uygulamanın içindedir, tarayıcıdaki kayıttan ayrıdır; Ayarlar > Kaydı taşı ile aktarılır.
- Site yayınlanınca uygulama da kendini günceller: 5 dakikada bir sitedeki `surum.json`'a bakar, değişen dosyaları indirir, hepsinin özeti tutarsa yeni sürüme geçer (`Paket`). Mağazaya yeniden göndermek yalnız `android/` içinde bir şey değişince gerekir.
- Oyunu değiştirip uygulamayı derleyeceksen önce siteyi yayınla. Yoksa uygulama sitedeki eski sürüme döner.

## Derleme

Gereken: JDK 17 ya da üstü, Gradle 8.13+, Android SDK 36 (`ANDROID_HOME`).

    cd android
    gradle :app:testDebugUnitTest :app:assembleDebug            # deneme
    LM_IMZA=<imza.properties> gradle :app:lintRelease :app:bundleRelease :app:assembleRelease

Mağazaya giden dosya: `app/build/outputs/bundle/release/app-release.aab`. Her gönderişte `app/build.gradle` içindeki `versionCode` bir artar.

İmza anahtarı ve şifresi depoda durmaz, `.gitignore` bunları dışarıda tutar.

## Deneme

`android/` değişen her PR'da GitHub uygulamayı üç sanal telefonda dener (`.github/workflows/android.yml`): internetsiz açılış, geri tuşu, kayıt, paylaşma, siteden güncelleme, dil ve yan tutuş. Resimler işin çıktılarındadır. Bağlı bir telefonda: `node android/deneme/telefon.mjs <apk> <klasör>`. Güncelleme denemesi, apk'nın sitedekinden farklı bir sürümle derlenmiş olmasını ister.
