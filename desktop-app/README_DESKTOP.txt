İYİLİKLER DİYARI — WINDOWS MASAÜSTÜ KİOSK UYGULAMASI (.EXE)
===========================================================

1. OTOMATİK DERLEME (GITHUB ACTIONS)
Bu proje GitHub'a gönderildiğinde `.github/workflows/build-apps.yml` otomatik çalışır:
- `IyiliklerDiyari-Setup-2.7.0.exe` (Windows kurulum sihirbazı)
- `IyiliklerDiyari-Portable-2.7.0.exe` (kurulumsuz tek dosya)
Hiçbir manuel işlem gerekmeden GitHub Releases sayfasında indirilebilir olur.

2. EBEVEYN KİOSK MODU & AÇILIŞ AYARI
- İlk açılışta ebeveyn 4–8 haneli kendi parolasını oluşturur.
- Uygulama tam ekran kiosk olarak çalışır (`Alt+F4`, `Ctrl+W`, `Ctrl+Q`, `F11`,
  `Ctrl+Shift+I` tuşları kilitliyken ebeveyn parolası ekranını açar).
- Windows başlangıcında otomatik açılma (`setLoginItemSettings`) etkinleştirilir.
- Telefon / `tel:` bağlantıları Windows varsayılan telefon uygulamasına izin verilir.
- Çıkmak veya ayarları değiştirmek için Ebeveyn Parolası gerekir.

3. İSTEĞE BAĞLI: WINDOWS SEVİYESİNDE CTRL+ALT+DEL KİLİDİ
Standart bir masaüstü uygulaması işletim sistemi çekirdeğine ait `Ctrl+Alt+Del`
tuşunu engelleyemez. Tam Windows kilidi isterseniz:
Windows 10/11 Pro/Enterprise → Ayarlar → Hesaplar → Aile ve diğer kullanıcılar →
Atanmış Erişim (Kiosk Kur) bölümünden bu uygulamayı seçebilirsiniz.
