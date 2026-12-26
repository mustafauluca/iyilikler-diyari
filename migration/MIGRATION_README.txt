=============================================================================
İYİLİKLER DİYARI — VERİTABANI MIGRATION KILAVUZU (Sürüm: 2.6.0-schema-004)
=============================================================================

1. GENEL BAKIŞ VE TEMEL PRENSİPLER
-----------------------------------------------------------------------------
Bu klasör, mevcut üretim veritabanını (MySQL 5.7+ / MariaDB 10.3+ veya SQLite 3)
sıfırlamadan, hiçbir mevcut veriyi, eski ID'yi, şifre hash'ini veya tarih bilgisini
kaybetmeden v2.6.0 sürümüne yükseltmek için hazırlanmıştır.

Garanti Edilen Güvenlik Kuralları:
- DROP DATABASE / DROP TABLE / TRUNCATE / veri silen DELETE komutu İÇERMEZ.
- Mevcut `students`, `scores`, `admins`, `announcements`, `calendar_rules` kayıtları
  olduğu gibi korunur.
- Eski sütunlardaki veriler silinmez; yeni alanlar yalnızca `NULL` veya eksikse
  doldurulur.
- Tüm tablolar ve metin kolonları `utf8mb4` / `utf8mb4_unicode_ci` ile Türkçe
  karakterleri (`ğ, ü, ş, ı, ö, ç, İ`) tam destekler.
- Tekrar çalıştırılabilir (idempotent) ve `schema_migrations` tablosu ile izlenir.


2. ESKİ YAPI <-> YENİ YAPI KARŞILAŞTIRMASI VE VERİ EŞLEŞTİRME
-----------------------------------------------------------------------------
Eski Kaynak                        -> Yeni Tablo / Sütun            -> Davranış
-----------------------------------------------------------------------------
ayarlar.json / settings.pass_rate  -> settings.gecme_orani           -> Yoksa kopyalar (eskisi kalır)
settings.bayram_tatil_modu ('0'/'1') -> settings.bayram_tatil_modu   -> Mevcut değer korunur
(yeni ayar)                        -> settings.grafik_fizik_kalitesi -> Yoksa '4' ekler
(yeni ayar)                        -> settings.tema_modu             -> Yoksa 'acik' ekler
(yeni ayar)                        -> settings.oyun_sesleri          -> Yoksa '{}' ekler
(yeni ayar)                        -> settings.ses_ayarlari          -> Yoksa varsayılan mikser
admins (legacy)                    -> admins.email                   -> Yoksa NULL eklenir
profiles (legacy)                  -> profiles.allowed_games         -> Yoksa NULL eklenir
students (legacy)                  -> students.completed_lessons     -> NULL/boş ise '[]' yapılır
students (legacy)                  -> students.last_active           -> Eksikse eklenir
scores (legacy)                    -> scores.duration_sec            -> Eksikse 0 eklenir
scores (legacy)                    -> scores.mistakes_json           -> NULL ise '[]' yapılır
dersler/*/skor.csv (legacy CSV)    -> scores tablosu                 -> migrate.php ile mükerrer kontrolüyle eklenir
games (10 eski oyun)               -> games (26 güncel oyun)         -> INSERT IGNORE ile eksikler eklenir
(yeni takip tabloları)             -> schema_migrations, migration_audit_log -> Sürüm & checksum takibi


3. DOSYA AÇIKLAMALARI
-----------------------------------------------------------------------------
- versions/001_add_new_columns.sql    : INFORMATION_SCHEMA kontrolüyle eksik sütunları ekler.
- versions/002_create_new_tables.sql  : Eksik çekirdek tabloları ve `schema_migrations` /
                                        `migration_audit_log` tablolarını oluşturur.
- versions/003_migrate_legacy_data.sql: `pass_rate -> gecme_orani` ve yeni ayar/oyun
                                        kayıtlarını mevcut verilere zarar vermeden ekler.
- versions/004_add_indexes.sql        : Sorgu hızını artıran güvenli indeksleri ekler.
- migration.sql                       : phpMyAdmin veya MySQL CLI üzerinden tek seferde
                                        uygulanabilen birleşik MySQL/MariaDB SQL betiği.
- migrate.php                         : Hem MySQL/MariaDB hem SQLite destekli, SHA-256
                                        checksum doğrulamalı CLI/Web migration aracı.
                                        Legacy `ayarlar.json` ve `dersler/*/skor.csv`
                                        kayıtlarını da veritabanına güvenli aktarır.


4. ADIM ADIM MIGRATION UYGULAMA TALİMATI
-----------------------------------------------------------------------------
ADIM A — YEDEK ALIN (ZORUNLU):
- MySQL/MariaDB için: phpMyAdmin "Dışa Aktar" veya:
  mysqldump -u KULLANICI -p --single-transaction --routines --triggers VERITABANI > yedek_oncesi.sql
- SQLite için: `database/*.sqlite` dosyasını güvenli bir yedek klasörüne kopyalayın.

ADIM B — SEÇENEK 1 (phpMyAdmin / MySQL CLI ile):
1. phpMyAdmin'den ilgili veritabanını seçin -> "İçe Aktar (Import)" sekmesine girin.
2. `/migration/migration.sql` dosyasını yükleyip çalıştırın (veya CLI'da):
   mysql -u KULLANICI -p VERITABANI < migration/migration.sql

ADIM B — SEÇENEK 2 (migrate.php ile CLI üzerinden — Önerilen):
1. Önce kuru test (dry-run):
   php migration/migrate.php --dry-run
2. Uygulama:
   php migration/migrate.php --apply
3. Çıktıdaki `errors` dizisinin boş olduğunu, `counts_before` / `counts_after`
   değerlerinin beklendiği gibi arttığını ve veri kaybı olmadığını doğrulayın.
(Not: Web üzerinden çalıştırırsanız yalnızca Admin girişi + CSRF gerekir ve işlem
sonunda `migration.lock` oluşturur; işiniz bitince web sunucusundan `migrate.php`yi
kaldırmanız önerilir.)


5. DİKKAT EDİLMESİ GEREKENLER VE GERİ ALMA (ROLLBACK)
-----------------------------------------------------------------------------
- MySQL'de DDL komutları (`ALTER TABLE`, `CREATE TABLE`, `CREATE INDEX`) örtülü
  commit tetikler ve transaction içinde geri alınamaz. Bu nedenle Adım A'daki
  veritabanı yedeği en güvenilir geri dönüş yoludur.
- Sorun yaşanırsa Adım A'da aldığınız `yedek_oncesi.sql` dosyasını geri yükleyin:
  mysql -u KULLANICI -p VERITABANI < yedek_oncesi.sql
- SQLite kullanıyorsanız yedeklediğiniz `.sqlite` dosyasını yerine kopyalamanız
  yeterlidir.
