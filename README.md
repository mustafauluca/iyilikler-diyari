# İyilikler Diyarı — GitHub & Otomatik APK / EXE Derleme Rehberi

Bu paket **GitHub'a doğrudan yüklenmek (upload/import)** için temizlenmiştir. İçinde `node_modules/`, büyük derleme çıktıları (`dist/`, `release/`), veritabanı/kilit dosyaları veya gizli anahtarlar yoktur.

## GitHub'a Yükleme ve Otomatik APK + EXE Üretimi

1. GitHub'da yeni (veya mevcut) deponuzu açın.
2. Bu ZIP dosyasını bilgisayarınızda bir klasöre çıkartın ve **tüm dosya ve klasörleri** GitHub deponuza yükleyin (GitHub Desktop, `git push` veya tarayıcıdan **Add file → Upload files**).
3. **Önemli Kontrol:** Tarayıcıdan sürükle-bırak yükleme bazen gizli `.github/` klasörünü atlayabilir. Depo sayfasında `.github/workflows/build-apps.yml` görünmüyorsa:
   - **Add file → Create new file** tıklayın.
   - Dosya adına `.github/workflows/build-apps.yml` yazın.
   - Paketteki **`github-workflow/build-apps.yml`** dosyasının içeriğini yapıştırıp **Commit changes** yapın.
4. Dosya eklendiği anda **GitHub Actions** otomatik çalışır (hiçbir ek ayar gerekmez) ve **Releases → latest** bölümünde şu dosyaları hazırlar:
   - `iyilikler-diyari-android-5-9.apk` (Android 5.0–9.0, Kiosk + Telefon aramaları serbest)
   - `iyilikler-diyari-android-9-13.apk` (Android 9.0–13.0, Kiosk + Telefon aramaları serbest)
   - `iyilikler-diyari-android-13-plus.apk` (Android 13–15+, Kiosk + Telefon aramaları serbest)
   - `IyiliklerDiyari-Setup-2.7.0.exe` (Windows Kurulumlu Tam Ekran Kiosk)
   - `IyiliklerDiyari-Portable-2.7.0.exe` (Windows Taşınabilir Tam Ekran Kiosk)
   - `iyilikler_diyari_release.zip` (PHP + MySQL/SQLite FTP Web Paketi)

## Yerel Geliştirme / Manuel Build

```bash
npm install
npm run build
python3 scripts/sync_desktop_app.py
```

## Git ile Hızlı Gönderim (İsteğe Bağlı)

```bash
git init
git add .
git commit -m "Iyilikler Diyari v2.7.0"
git branch -M main
git remote add origin https://github.com/KULLANICI_ADINIZ/DEPO_ADINIZ.git
git push -u origin main
```
