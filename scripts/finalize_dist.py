#!/usr/bin/env python3
"""
Production Release & FTP Packager for İyilikler Diyarı.
- Generates standalone modular game routes in dist/oyunlar/ and public/oyunlar/
- Sanitizes dist/ (removes dev scripts, stale SQLite/locks, test CSVs, legacy zip artifacts)
- Populates clean, FTP-ready /release/ root directory with ONLY production files
- Generates RELEASE_VERSION.txt, RELEASE_NOTES.txt, INSTALL.txt inside /release/
"""

import json
import os
import re
import shutil
import zipfile
from datetime import datetime, timezone

APP_VERSION = "2.7.0"

GAMES_META = [
    # BÖLÜM A: İSLAM TARİHİ VE PEYGAMBER KISSALARI SERİSİ
    ("ebabil", "Ebabil: Kabe Muhafızları", "Ebabil kuşuyla Kabe yolunu siccil taşlarıyla savun.", "🕊️", "canvas-2d"),
    ("sahi-topu", "Şahi Topu: İstanbul’un Fethi", "Açı ve barut gücünü ayarlayarak sur barikatlarını aş.", "💣", "canvas-2d"),
    ("bedir", "Bedir: Kum Fırtınası ve Kalkan", "Kum fırtınasında su kuyularını kalkanla koru.", "🛡️", "canvas-2d"),
    ("uhud", "Uhud: Okçular Tepesi Muhafızı", "Ayneyn Tepesi'nden kalkan hedeflerini isabetle vur.", "🏹", "canvas-2d"),
    ("mekke-fethi", "Mekke’nin Fethi: Barış Yürüyüşü 3D", "4 bölgeden geçip Genel Af Sancağı ile Kâbe avlusuna ulaş.", "🕊️", "threejs-3d"),
    ("tavaf-yardimcisi", "Kâbe ve Çevresi 3D Gezgin", "Harem-i Şerif noktalarını gez, dualar ve hediyeler topla.", "🕋", "threejs-3d"),
    ("kabe-gezgin", "Kâbe ve Çevresi 3D Gezgin", "Kâbe çevresindeki mukaddes noktaları 3D keşfet.", "🕋", "threejs-3d"),
    ("kizildeniz", "Kızıldeniz Yolculuğu: Asa Mucizesi", "İkiye yarılan deniz geçidinde kayalardan sıyrıl.", "🌊", "canvas-2d"),
    ("yunus", "Yunus’un Deniz Yolculuğu", "Mercan tünellerinde yüzerek incileri topla.", "🐋", "canvas-2d"),
    ("medine-postacisi", "Medine Postacısı: Zeyd", "Platformlardan zıplayarak Medine evlerine emanetleri ulaştır.", "📜", "canvas-2d"),
    # BÖLÜM B: KÜLTÜR, BİLİM & COĞRAFYA SERİSİ
    ("endulus", "Endülüs Kaşifleri: Simya Atölyesi", "4 temel elementten 56 İslam medeniyeti icadını keşfet.", "⚗️", "interactive-alchemy"),
    ("beytulhikme", "Beytülhikme Muhafızı", "Bağdat kütüphanesinde el yazması sayfaları topla.", "📚", "canvas-2d"),
    ("vaha", "Elif-Ba Hafıza Vahası", "Büyük Arapça harf kartlarını sesleriyle eşleştir.", "🌴", "canvas-2d"),
    ("hezarfen", "Hezarfen’in Kanatları", "İstanbul çatılarından süzülerek gül yapraklarını topla.", "🪽", "canvas-2d"),
    ("cini-cezeri", "Çini Ustası & El-Cezeri Atölyesi", "Selçuklu yıldız çinilerini ve su çarkı dişlilerini tamamla.", "⚙️", "canvas-2d"),
    ("kedi-sudoku", "Müezzâ Kedi Sudoku", "Sevimli kedi Müezzâ eşliğinde klasik 9x9 Sudoku bulmacası çöz.", "🐱", "interactive-puzzle"),
    ("harf-bublet", "Harf Bublet: Elif-Ba Baloncuk", "Arapça harf baloncuklarını 3'lü eşleştirerek patlat.", "🫧", "canvas-2d"),
    ("kelime-avcisi", "İyilik Kelime Bulmaca", "Harf panosundan güzel ahlak ve tarih kelimelerini keşfet.", "🔤", "interactive-puzzle"),
    ("blok-mozaik", "Yıldız Blok Bulmaca", "Çini blokları 10x10 panoya yerleştirerek satır ve sütunları temizle.", "🧩", "interactive-puzzle"),
    # BÖLÜM C: 3D MEDRESE & ELİF-BA DÜNYASI
    ("01_hicret", "Hicret: İyilik Kervanı 3D", "4 Aşamalı Low-Poly Çöl Macerası: Toplanma, Sevr Mağarası, İyilik ve Medine'ye Varış.", "🐪", "babylonjs-lowpoly-3d"),
    ("02_muezza", "Müezzâ ile 3D Elif-Ba Avlusu", "Konuşan kedi Müezzâ ile 3D avluda Arapça harf anıtlarını keşfet.", "🐱", "babylonjs-lowpoly-3d"),
    ("03_kitmir", "Kıtmir ile 3D Dua Vahası", "Sadık dostun Kıtmir ile palmiye vahasında günlük duaları sırayla topla.", "🐶", "babylonjs-lowpoly-3d"),
    ("04_abdest", "3D Şadırvan Abdest Macerası", "Sekizgen şadırvanda 9 adımlı abdest temizliğini 3D olarak uygula.", "💧", "babylonjs-lowpoly-3d"),
    ("05_zeka", "3D Zekâ ve İslami Hafıza Avlusu", "Dönen 3D taş tabletlerle Arapça harf ve sembol çiftlerini eşleştir.", "🧠", "babylonjs-lowpoly-3d"),
    ("06_sartlar", "3D İslam & İman Şartları Bahçesi", "Altın kubbe bahçesindeki tüm şart sütunlarını ziyaret edip kristalleri aydınlat.", "🕌", "babylonjs-lowpoly-3d"),
    ("tavaf-macerasi", "Tavaf Macerası 3D: İlim Halkası", "Kâbe çevresinde sorularla büyüyen 3D tavaf simülasyonu.", "🕋", "threejs-3d"),
    ("saglikli-kosu", "Sağlıklı Koşu: İyilik ve Şifa 3D", "Sağlıklı besinler toplayıp Şifa Meydanı'na koş.", "🥗", "threejs-3d"),
    # DERS & ALT VARYANT ROTLARI
    ("elifba", "Müezzâ ile Elif-Ba 3D", "3D avluda Müezzâ eşliğinde Elif-Ba harflerini tanı ve dinle.", "🐱", "babylonjs-lowpoly-3d"),
    ("harf-tanima", "3D Harf Tanıma Avlusu", "Arapça harfleri 3D taş anıtlar üzerinde bularak telaffuzlarını dinle.", "🎈", "babylonjs-lowpoly-3d"),
    ("hece-oyunlari", "3D Harekeli Hece Avlusu", "Üstün, esre ve ötreli heceleri 3D avluda keşfet.", "🚂", "babylonjs-lowpoly-3d"),
    ("kelime-oyunlari", "3D Kelime Yapbozu Avlusu", "Kur'an kelimelerini 3D anıtlarda bularak okunuşları öğren.", "🧩", "babylonjs-lowpoly-3d"),
    ("namaz", "3D Şadırvan & 5 Vakit Namaz", "Sabah, Öğle, İkindi, Akşam ve Yatsı namazlarını 3D avluda sırayla öğren.", "🕌", "babylonjs-lowpoly-3d"),
    ("abdest", "3D Adım Adım Abdest", "Niyetten ayaklara kadar 9 abdest adımını şadırvan avlusunda tamamla.", "💧", "babylonjs-lowpoly-3d"),
    ("oruc", "3D Ramazan Avlusu: Sahur & İftar", "Sahur, niyet, sabır, iftar ve teravih duraklarını 3D avluda yaşa.", "🌙", "babylonjs-lowpoly-3d"),
    ("islamin-sartlari", "3D İslam'ın 5 Temel Şartı", "Kelime-i Şehadet, Namaz, Zekât, Oruç ve Hac sütunlarını aydınlat.", "⭐", "babylonjs-lowpoly-3d"),
    ("imanin-sartlari", "3D İmanın 6 Şartı Yıldızları", "İman esaslarını 3D altın kubbe bahçesinde keşfet.", "✨", "babylonjs-lowpoly-3d"),
    ("hac-macerasi", "3D Kervan & Hicret Macerası", "Develeri bağla, çölde gözcülerden saklan ve Medine kapısına ulaş.", "🐪", "babylonjs-lowpoly-3d"),
]


def find_built_assets(dist_dir: str):
    index_path = os.path.join(dist_dir, "index.html")
    js_file = None
    css_file = None
    if os.path.exists(index_path):
        with open(index_path, "r", encoding="utf-8") as f:
            html = f.read()
        js_match = re.search(r'src=["\'](?:\./)?(assets/[^"\']+\.js)["\']', html)
        css_match = re.search(r'href=["\'](?:\./)?(assets/[^"\']+\.css)["\']', html)
        if js_match:
            js_file = js_match.group(1)
        if css_match:
            css_file = css_match.group(1)
    return js_file, css_file


def write_standalone_games(base_oyunlar: str, js_file: str | None, css_file: str | None):
    os.makedirs(base_oyunlar, exist_ok=True)
    css_tag = f'  <link rel="stylesheet" crossorigin href="{css_file}" />\n' if css_file else ""
    script_tag = (
        f'  <script type="module" crossorigin src="{js_file}"></script>\n'
        if js_file
        else '  <script>window.location.href = "index.php?oyun=" + encodeURIComponent(window.__STANDALONE_GAME_ID__);</script>\n'
    )

    for slug, title, desc, icon, engine in GAMES_META:
        g_dir = os.path.join(base_oyunlar, slug)
        os.makedirs(g_dir, exist_ok=True)
        os.makedirs(os.path.join(g_dir, "sesler"), exist_ok=True)
        os.makedirs(os.path.join(g_dir, "modeller"), exist_ok=True)

        for stale in ("game.js", "style.css"):
            stale_path = os.path.join(g_dir, stale)
            if os.path.exists(stale_path):
                os.remove(stale_path)

        meta = {
            "id": slug,
            "title": title,
            "desc": desc,
            "icon": icon,
            "engine": engine,
            "ses_klasoru": "sesler/",
            "model_klasoru": "modeller/",
        }
        with open(os.path.join(g_dir, "oyun.json"), "w", encoding="utf-8") as f:
            json.dump(meta, f, ensure_ascii=False, indent=2)

        html = f"""<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <base href="../../" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>{title} | İyilikler Diyarı</title>
  <script>
    window.__STANDALONE_GAME_ID__ = {json.dumps(slug)};
  </script>
{css_tag}</head>
<body class="bg-[#121316] text-[#FAF7F0] m-0 p-0 overflow-hidden">
  <div id="root"></div>
{script_tag}</body>
</html>
"""
        with open(os.path.join(g_dir, "index.html"), "w", encoding="utf-8") as f:
            f.write(html)

        php = f"""<?php
/**
 * Modüler Oyun Girişi: {title}
 */
header('Content-Type: text/html; charset=UTF-8');
require_once __DIR__ . '/index.html';
"""
        with open(os.path.join(g_dir, "index.php"), "w", encoding="utf-8") as f:
            f.write(php)


def sanitize_dist(dist_dir: str):
    for sub in ["uploads/duyurular", "uploads/dersler", "uploads/sesler", "uploads/videolar", "vendor/babylon", "database"]:
        os.makedirs(os.path.join(dist_dir, sub), exist_ok=True)

    # Remove development/builder/stateful artifacts from production dist
    remove_dirs = ["araclar", "assets/aistudio"]
    for rel_dir in remove_dirs:
        p = os.path.join(dist_dir, rel_dir)
        if os.path.isdir(p):
            shutil.rmtree(p)

    remove_files = [
        "admin.txt",
        "README.md",
        "iyilikler_diyari_dist.zip",
        "api/config.local.php",
        "database/installed.lock",
        "database/db_config.json",
        "database/iyilikler_diyari.sqlite",
        "database/iyilikler_diyari.sqlite-wal",
        "database/iyilikler_diyari.sqlite-shm",
    ]
    for rel_file in remove_files:
        p = os.path.join(dist_dir, rel_file)
        if os.path.exists(p):
            os.remove(p)

    # Remove any test/local CSV scores inside dersler/
    dersler_dir = os.path.join(dist_dir, "dersler")
    if os.path.isdir(dersler_dir):
        for root, _, files in os.walk(dersler_dir):
            for fn in files:
                if fn.endswith(".csv") or fn.endswith(".bak"):
                    os.remove(os.path.join(root, fn))

    vendor_readme = os.path.join(dist_dir, "vendor/babylon/README.txt")
    with open(vendor_readme, "w", encoding="utf-8") as f:
        f.write(
            "Yerel Babylon.js varlık çözücü (Draco / Meshopt / KTX2) klasörü.\n"
            "Tüm 3D sahneler harici CDN olmadan prosedürel low-poly geometri ile çalışır.\n"
            "İsteğe bağlı olarak özel .glb modellerinizi ilgili oyunlar/<oyun>/modeller/ klasörüne ekleyebilirsiniz.\n"
        )


def write_release_docs(release_dir: str):
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    with open(os.path.join(release_dir, "RELEASE_VERSION.txt"), "w", encoding="utf-8") as f:
        f.write(f"Iyilikler Diyari v{APP_VERSION}\nBuild: {now_str}\nTarget: PHP 7.4+ (MySQL/MariaDB & SQLite 3)\n")

    with open(os.path.join(release_dir, "RELEASE_NOTES.txt"), "w", encoding="utf-8") as f:
        f.write(
            f"""İYİLİKLER DİYARI — ÜRETİM SÜRÜM NOTLARI (v{APP_VERSION})
=============================================================================
Tarih: {now_str}

1. ÖNE ÇIKAN YENİLİKLER VE İYİLEŞTİRMELER:
- Vite + React + Three.js + Babylon.js ön yüzü derlenip assets/ altında optimize edildi.
- PHP arka ucu hem sıfır kurulum SQLite 3 (PDO_SQLITE) hem standart MySQL 5.7+ /
  MariaDB 10.3+ (PDO_MYSQL) motorlarını destekleyecek şekilde güncellendi.
- Tüm 26 güncel oyun (Müezzâ Kedi Sudoku, Harf Bublet, İyilik Kelime Bulmaca,
  Yıldız Blok Bulmaca dahil) ve 37 modüler oyun rotası (oyunlar/*) dahil edildi.
- Eğitim modülü temaları (Açık, Koyu, Kur'an Sayfaları / Mushaf) ve 1-5 arası
  Grafik & Fizik kalite ayarı PHP Admin + React Admin arasında senkronize edildi.
- Güvenlik sertleştirmesi: .htaccess, uploads/.htaccess, robots.txt, sitemap.xml,
  config.example.php, ayarlar.example.json eklendi; test CSV'leri, .sqlite, .lock,
  araclar/ ve geliştirme artıkları paketten çıkarıldı.
- Üst menüye Dersler, Oyunlar, Videolar (sunucu, YouTube, Vimeo, doğrudan URL +
  yaş/saat/playlist yönetimi), Canlı TV ve Tuval (uluca.net/art) bölümleri eklendi.
- Ebeveyn parolalı tam ekran Kiosk Modu (telefon aramaları serbest) Android 5–9,
  9–13, 13+ APK ve Windows masaüstü (.exe) hedefleriyle hazırlandı.

2. ÖNEMLİ NOT (ORTAM KISITI):
- Bu paket statik + Node/Python araçlarıyla derlenmiştir. Derleme ortamında yerel
  `php` veya `composer` ikili dosyası bulunmadığından canlı PHP çalışma testi FTP
  sunucunuzda /install.php açılışı ile doğrulanmalıdır.
"""
        )

    with open(os.path.join(release_dir, "INSTALL.txt"), "w", encoding="utf-8") as f:
        f.write(
            f"""İYİLİKLER DİYARI — FTP İLE KURULUM VE GÜNCELLEME KILAVUZU (v{APP_VERSION})
=============================================================================

1. SUNUCU GEREKSİNİMLERİ
- Web Sunucusu: Apache (mod_rewrite, mod_headers önerilir) veya Nginx
- PHP Sürümü: PHP 7.4+ (PHP 8.1 / 8.2 / 8.3 uyumlu)
- Gerekli PHP Eklentileri:
  * pdo, pdo_mysql (MySQL/MariaDB için) ve/veya pdo_sqlite (SQLite 3 için)
  * json, mbstring, session, fileinfo, openssl
- Veritabanı: MySQL 5.7+ / MariaDB 10.3+ (utf8mb4) veya SQLite 3

2. FTP İLE HANGİ KLASÖR NEREYE YÜKLENMELİ?
- `/release` klasörünün İÇİNDEKİ tüm dosya ve klasörleri doğrudan sitenizin
  web kök dizinine yükleyin (örneğin `public_html/`, `www/` veya `htdocs/`).
- `/release` klasörünün kendisini değil, İÇERİĞİNİ web köküne kopyalayın.
- Web root dizininde şu dosyalar görünmelidir:
  `index.php`, `index.html`, `install.php`, `admin.php`, `.htaccess`, `api/`,
  `admin/`, `assets/`, `covers/`, `dersler/`, `oyunlar/`, `motor/`, `ortak/`,
  `uploads/`, `database/`, `vendor/`

3. MEVCUT SİTEYİ GÜNCELLERKEN KORUNACAK DOSYALAR (ÇOK ÖNEMLİ!)
Eğer sunucuda zaten çalışan eski bir sürüm varsa FTP yüklemesi sırasında ASLA
üzerine yazmayın / silmeyin:
- `api/config.local.php` (mevcut MySQL bağlantı bilgileriniz)
- `database/db_config.json`, `database/installed.lock`, `database/*.sqlite`
- `ayarlar.json` (canlı ayarlarınızı korumak istiyorsanız önce yedekleyin)
- `uploads/` içindeki özel yüklenmiş ses ve duyuru dosyaları
- `dersler/*/skor.csv` (eski öğrenci skor CSV kayıtları)

4. DOSYA VE KLASÖR İZİNLERİ (CHMOD)
- Klasörler genel olarak: `755`
- Dosyalar genel olarak: `644`
- Yazılabilir olması gereken klasörler (`755` veya sunucu izin vermiyorsa `775`):
  * `database/`
  * `uploads/` (ve alt klasörleri `duyurular/`, `dersler/`, `sesler/`)
  * `ayarlar.json` (yazılabilir `644` veya `664`)

5. SIFIRDAN İLK KURULUM ADIMLARI
1) FTP ile `/release/*` içeriğini `public_html/` dizinine yükleyin.
2) Seçenek A (Otomatik Sihirbaz - Önerilen):
   Tarayıcıdan `https://siteadresiniz.com/install.php` adresine girin.
   - Veritabanı motorunu seçin (`SQLite 3` veya `MySQL / MariaDB`).
   - MySQL kullanıyorsanız host, veritabanı adı, kullanıcı ve şifreyi girin.
   - Yönetici kullanıcı adı ve güçlü şifre belirleyip kurulumu tamamlayın.
3) Seçenek B (Manuel Yapılandırma):
   - `api/config.example.php` dosyasını `api/config.local.php` olarak kopyalayıp
     gerçek MySQL bilgilerinizi girin.
   - `database/tables.sql` dosyasını phpMyAdmin üzerinden içe aktarın ve ardından
     `install.php` ile yönetici hesabını oluşturun.

6. MEVCUT VERİTABANINI GÜNCELLEME (MIGRATION)
- Güncelleme yapıyorsanız FTP yüklemesinden ÖNCE veritabanınızı yedekleyin.
- Proje kökündeki `/migration/MIGRATION_README.txt` adımlarını izleyin ve
  `migration/migration.sql` (phpMyAdmin) veya `migration/migrate.php` dosyasını
  çalıştırın.

7. .HTACCESS VE NGINX NOTU
- Apache sunucular için `.htaccess`, `database/.htaccess` ve `uploads/.htaccess`
  pakete dahildir. `.sqlite`, `.sql`, `.csv`, `.lock`, `config.local.php`
  dosyalarına HTTP erişimi engellenir.
- Nginx kullanıyorsanız `database/`, `config.local.php`, `*.sqlite`, `*.sql`,
  `*.csv`, `*.lock` ve `uploads/*.php` yollarını `deny all;` ile kapatın.
- Cron job gerekmez (tüm zamanlanmış takvim ve oyun kuralları istek anında
  sunucu saatine göre otomatik değerlendirilir).
"""
        )


def sync_release_folder(dist_dir: str, release_dir: str):
    if os.path.exists(release_dir):
        shutil.rmtree(release_dir)
    os.makedirs(release_dir, exist_ok=True)

    shutil.copytree(dist_dir, release_dir, dirs_exist_ok=True)
    write_release_docs(release_dir)
    print(f"Populated clean FTP-ready directory: {release_dir}/")


def build_optional_archive(release_dir: str):
    archive_dir = "dist_archive"
    os.makedirs(archive_dir, exist_ok=True)
    zip_path = os.path.join(archive_dir, "iyilikler_diyari_release.zip")
    if os.path.exists(zip_path):
        os.remove(zip_path)

    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for root, dirs, files in os.walk(release_dir):
            rel_root = os.path.relpath(root, release_dir)
            if rel_root != "." and not files and not dirs:
                zf.write(root, rel_root + "/")
            for fn in files:
                full_path = os.path.join(root, fn)
                rel_path = os.path.relpath(full_path, release_dir)
                zf.write(full_path, rel_path)

    print(f"Created backup zip outside /release/: {zip_path} ({os.path.getsize(zip_path):,} bytes)")


def main():
    dist_dir = "dist"
    public_dir = "public"
    release_dir = "release"
    js_file, css_file = find_built_assets(dist_dir)
    print(f"Detected Vite assets -> JS: {js_file}, CSS: {css_file}")

    write_standalone_games(os.path.join(dist_dir, "oyunlar"), js_file, css_file)
    write_standalone_games(os.path.join(public_dir, "oyunlar"), js_file, css_file)
    sanitize_dist(dist_dir)
    sync_release_folder(dist_dir, release_dir)
    build_optional_archive(release_dir)


if __name__ == "__main__":
    main()
