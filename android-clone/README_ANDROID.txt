İYİLİKLER DİYARI — ANDROID 3-APK & KİOSK SÜRÜM KILAVUZU
=======================================================

1. OTOMATİK DERLENEN 3 APK (GITHUB ACTIONS)
Proje GitHub'a push edildiğinde `.github/workflows/build-apps.yml` otomatik olarak
aşağıdaki 3 imzalı APK dosyasını üretir ve GitHub Releases'e ekler:

- `iyilikler-diyari-android-5-9.apk`   (Android 5.0–9.0,  minSdk 21, targetSdk 28)
- `iyilikler-diyari-android-9-13.apk`  (Android 9.0–13.0, minSdk 28, targetSdk 33)
- `iyilikler-diyari-android-13-plus.apk` (Android 13–15+, minSdk 33, targetSdk 35)

2. EBEVEYN PAROLALI KİOSK MODU & İZİNLER
- İlk açılışta ebeveyn kendi 4–8 haneli parolasını oluşturur.
- Tam ekran immersive mod açılır; geri tuşu ve çıkış ebeveyn parolası ister.
- Cihaz açılışında otomatik başlatma (`BootReceiver` / `RECEIVE_BOOT_COMPLETED`).
- Başka uygulamaya geçişi engellemek için:
  * "İzinleri İste" → Üstte gösterme (`SYSTEM_ALERT_WINDOW`)
  * "Varsayılan Ana Ekran Yap" → İyilikler Diyarı'nı Launcher seçin.
  * Ekran sabitleme (`startLockTask`) ebeveyn onayıyla devreye girer.

3. TELEFON ARAMALARI HER ZAMAN SERBEST
- Üstteki yeşil Telefon butonu ve Kiosk ekranındaki `Acil Ara (112)` / `Telefon Çevirici`
  butonları Android'in yerleşik Telefon uygulamasını (`ACTION_DIAL`) açar.
- Gelen veya giden telefon çağrısı sırasında kiosk geri çağırması otomatik duraklar.

4. DERSLER VE OYUNLAR ÇEVRİMDIŞI
- Tüm Elif-Ba dersleri ve 26 oyun `assets/www/` içinde çevrimdışı çalışır.
- Online Videolar (YouTube/Vimeo/URL), Canlı TV ve Tuval (uluca.net/art) internet gerektirir.
