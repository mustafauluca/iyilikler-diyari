# Elif-Ba Öğreniyorum — v2 (modüler)

3–6 yaş için sesli, tam ekran, mobil/tablet/masaüstü uyumlu Elif-Ba eğitim sistemi.

## Kurulum
PHP 7.4+ destekli sunucuya (XAMPP, hosting) kopyalayın → `index.php` açın.
`dersler/*/skor.csv` dosyalarına PHP'nin yazabilmesi gerekir (klasör izni 775/777).
Nginx kullanıyorsanız `.csv` dosyalarına erişimi `location ~ \.csv$ { deny all; }` ile kapatın.

## Yapı
```
index.php            Ana kabuk (tek sayfa → tam ekran bozulmaz) + menü API'si
rapor.php            Tüm derslerin skor.csv'lerinden rapor (?ad=Ali)
ayarlar.json         kilit (açık/kapalı), geçme oranı, ortak anons metinleri
motor/               Ortak motor: motor.js, motor.css, kutuphane.php
ortak/konusmalar/    Ortak anons sesleri (basla, ovgu1-3, yanlis, devam, bitis)
araclar/uret_veri.py Ders verisi + efekt + kapak üretici (ilk kurulum)
dersler/
  ders1_harfler/     1. Ders: Harfler  (4 aşama: 7 → 14 → 21 → 28 harf)
  ders2_harekeler/   2. Ders: Harekeler (üstün, esre, ötre, karışık)
  ders3_uc_harfli/   3. Ders: 3 harfli (heceleme, ayrık, bitişik)
     ders.php        Bu dersin kendi PHP'si (veri + skor kaydı)
     ders.json       Aşamalar, sorular, metinler, efekt listesi
     info.txt        Ders açıklaması (menüdeki ℹ️ düğmesi)
     skor.csv        Test sonuçları
     cover.svg       Kapak resmi
     ses/            Harf/hece/anons sesleri (mp3) — yoksa TTS okur
     efekt/          Doğru / yanlış / geçiş / aşama / ders bitti efektleri
```
Yeni ders eklemek: bir `dersler/dersN_xxx/` klasörü açıp `ders.json` + `ders.php` koymak yeterli; menüde kendiliğinden görünür (`sira` alanına göre).

## Kurallar (ders.json / ayarlar.json'dan değişir)
- Her test 15 soru, geçmek için %80 (12/15) → `ayarlar.json: gecme_orani`
- Aşama başına test sayısı → her aşamada `test_sayisi` (Ders 3 / Aşama 3 için 5)
- Aşama açılması: önceki aşamadaki tüm testler geçilmiş olmalı; ders açılması: önceki dersin tüm aşamaları bitmiş olmalı. `kilit:false` hepsini açar.
- Ses çakışmaz: tek ses kanalı; efekt → anons → harf sesi sırayla, her biri bitmeden sıradakine geçilmez. Seçenekler ve "Başla" düğmesi konuşma bitene kadar kapalıdır.

## Sesler
- Efektler (`efekt/`): kanun, ud, ney ve ilahi korosu tınısında **sentezlenmiş yer tutucu** sesler. Aynı dosya adlarıyla kendi kayıtlarınızı koyarsanız onlar çalar. Dosya yoksa basit yedek melodi çalar.
- Harf sesleri: `dersler/ders1_harfler/ses/01.mp3 … 28.mp3` (adlar `ses/OKUBENI.txt` içinde). Harekeler ve kelimeler için öğeye `"ses_dosya": "ses/xxx.mp3"` eklemeniz yeterli.
- TTS (yedek) tarayıcıya bağlıdır; ح/ه ve ز/ذ gibi benzer harfler için gerçek kayıt şiddetle önerilir.

## Notlar
- iOS Safari'de tam ekran API'si kısıtlıdır; "Ana Ekrana Ekle" ile uygulama gibi tam ekran çalışır (manifest dahil).
- İlerleme çocuğun adına göre tutulur (aynı ad = aynı profil).
