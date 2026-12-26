-- =============================================================================
-- İYİLİKLER DİYARI — ANA VERİTABANI MIGRATION DOSYASI (migration.sql)
-- Hedef: MySQL 5.7+ / MariaDB 10.3+ (phpMyAdmin / MySQL CLI uyumlu)
-- Sürüm: 2.6.0-schema-004
--
-- ÖNEMLİ:
-- 1. Çalıştırmadan önce mevcut veritabanınızın tam yedeğini (.sql dump) alın.
-- 2. Bu dosya veri silmez (DROP/TRUNCATE/DELETE içermez), tekrar çalıştırılabilir.
-- 3. Otomatik checksum doğrulaması ve legacy CSV/ayarlar.json aktarımı için
--    aynı klasördeki migrate.php aracını tercih edebilirsiniz.
-- =============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- [002] Tablo yapılarının güvenceye alınması
CREATE TABLE IF NOT EXISTS `schema_migrations` (
  `version` VARCHAR(64) PRIMARY KEY,
  `description` VARCHAR(255) NOT NULL,
  `checksum` VARCHAR(64) NOT NULL,
  `applied_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `migration_audit_log` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `version` VARCHAR(64) NOT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'applied',
  `details` TEXT DEFAULT NULL,
  `executed_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- [001] Yeni sütunların güvenli eklenmesi
SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'admins' AND COLUMN_NAME = 'email');
SET @q := IF(@c = 0, 'ALTER TABLE `admins` ADD COLUMN `email` VARCHAR(100) DEFAULT NULL AFTER `password_hash`', 'SELECT 1');
PREPARE p1 FROM @q; EXECUTE p1; DEALLOCATE PREPARE p1;

SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'settings' AND COLUMN_NAME = 'description');
SET @q := IF(@c = 0, 'ALTER TABLE `settings` ADD COLUMN `description` VARCHAR(255) DEFAULT NULL AFTER `key_value`', 'SELECT 1');
PREPARE p2 FROM @q; EXECUTE p2; DEALLOCATE PREPARE p2;
ALTER TABLE `settings` MODIFY COLUMN `key_name` VARCHAR(64) NOT NULL;
ALTER TABLE `settings` MODIFY COLUMN `key_value` LONGTEXT NOT NULL;

SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'profiles' AND COLUMN_NAME = 'allowed_games');
SET @q := IF(@c = 0, 'ALTER TABLE `profiles` ADD COLUMN `allowed_games` TEXT DEFAULT NULL', 'SELECT 1');
PREPARE p3 FROM @q; EXECUTE p3; DEALLOCATE PREPARE p3;

SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'students' AND COLUMN_NAME = 'completed_lessons');
SET @q := IF(@c = 0, 'ALTER TABLE `students` ADD COLUMN `completed_lessons` LONGTEXT DEFAULT NULL AFTER `total_stars`', 'SELECT 1');
PREPARE p4 FROM @q; EXECUTE p4; DEALLOCATE PREPARE p4;

SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'students' AND COLUMN_NAME = 'last_active');
SET @q := IF(@c = 0, 'ALTER TABLE `students` ADD COLUMN `last_active` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP', 'SELECT 1');
PREPARE p5 FROM @q; EXECUTE p5; DEALLOCATE PREPARE p5;

SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'scores' AND COLUMN_NAME = 'duration_sec');
SET @q := IF(@c = 0, 'ALTER TABLE `scores` ADD COLUMN `duration_sec` INT NOT NULL DEFAULT 0 AFTER `passed`', 'SELECT 1');
PREPARE p6 FROM @q; EXECUTE p6; DEALLOCATE PREPARE p6;

SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'scores' AND COLUMN_NAME = 'mistakes_json');
SET @q := IF(@c = 0, 'ALTER TABLE `scores` ADD COLUMN `mistakes_json` LONGTEXT DEFAULT NULL AFTER `duration_sec`', 'SELECT 1');
PREPARE p7 FROM @q; EXECUTE p7; DEALLOCATE PREPARE p7;

ALTER TABLE `games` MODIFY COLUMN `title` VARCHAR(120) NOT NULL;

-- [003] Eski verilerin taşınması ve yeni varsayılanların eklenmesi
INSERT IGNORE INTO `settings` (`key_name`, `key_value`, `description`)
SELECT 'gecme_orani', `key_value`, 'Eski pass_rate ayarından taşındı'
FROM `settings` WHERE `key_name` = 'pass_rate';

INSERT IGNORE INTO `settings` (`key_name`, `key_value`, `description`) VALUES
('site_title', 'İyilikler Diyarı - Elif-Ba ve İslami Macera Platformu', 'Platform başlığı'),
('gecme_orani', '0.8', 'Test geçme oranı'),
('hafta_ici_oyun_suresi_dk', '30', 'Hafta içi oyun süresi'),
('hafta_sonu_oyun_suresi_dk', '60', 'Hafta sonu oyun süresi'),
('mola_suresi_dk', '10', 'Zorunlu mola süresi'),
('bayram_tatil_modu', 'false', 'Bayram/Tatil serbest oyun modu'),
('active_profile', 'normal', 'Aktif kullanım profili'),
('sound_mode', 'mp3_first_then_tts', 'Ses çalma önceliği'),
('grafik_fizik_kalitesi', '4', '3D ve fizik motoru kalite seviyesi (1-5)'),
('tema_modu', 'acik', 'Portal tema modu (acik, koyu, mushaf)'),
('oyun_sesleri', '{}', 'Oyun bazlı arka plan ses ayarları'),
('ses_ayarlari', '{"voiceVolume":1,"sfxVolume":0.22,"celebrationVolume":0.48}', 'Ses mikseri seviyeleri'),
('video_katalogu', '{"playlists":[],"videos":[]}', 'Videolar, playlistler, yaş ve saat listelemesi'),
('tv_yayini', '{"enabled":false,"channelTitle":"İyilikler Diyarı Canlı TV","description":"","streamUrl":"","backupUrl":"","posterUrl":"","streamType":"auto","scheduleNote":""}', 'Canlı TV yayın ayarları'),
('ebeveyn_kiosk', '{"enabled":false,"pinSet":false,"pinSalt":"","pinHash":"","requirePinOnStartup":true,"lockFullscreen":true,"blockOtherApps":true,"autoStartOnBoot":true,"allowPhoneCalls":true,"emergencyPhone":"112"}', 'Ebeveyn parolalı tam ekran kiosk ayarları');

UPDATE `students` SET `completed_lessons` = '[]' WHERE `completed_lessons` IS NULL OR TRIM(`completed_lessons`) = '';
UPDATE `scores` SET `mistakes_json` = '[]' WHERE `mistakes_json` IS NULL OR TRIM(`mistakes_json`) = '';

INSERT IGNORE INTO `games` (`slug`, `title`, `category`, `is_enabled`) VALUES
('ebabil', 'Ebabil: Kabe Muhafızları', 'tarih', 1),
('sahi-topu', 'Şahi Topu: İstanbul’un Fethi', 'tarih', 1),
('bedir', 'Bedir: Kum Fırtınası ve Kalkan', 'tarih', 1),
('uhud', 'Uhud: Okçular Tepesi Muhafızı', 'tarih', 1),
('mekke-fethi', 'Mekke’nin Fethi: Barış Yürüyüşü 3D', 'tarih', 1),
('tavaf-yardimcisi', 'Kâbe ve Çevresi 3D Gezgin', 'tarih', 1),
('kizildeniz', 'Kızıldeniz Yolculuğu: Asa Mucizesi', 'tarih', 1),
('yunus', 'Yunus’un Deniz Yolculuğu', 'tarih', 1),
('medine-postacisi', 'Medine Postacısı: Zeyd', 'kultur', 1),
('endulus', 'Endülüs Kaşifleri: Simya Atölyesi', 'kultur', 1),
('beytulhikme', 'Beytülhikme Muhafızı', 'kultur', 1),
('vaha', 'Elif-Ba Hafıza Vahası', 'kultur', 1),
('hezarfen', 'Hezarfen’in Kanatları', 'kultur', 1),
('cini-cezeri', 'Çini Ustası & El-Cezeri Atölyesi', 'kultur', 1),
('kedi-sudoku', 'Müezzâ Kedi Sudoku', 'kultur', 1),
('harf-bublet', 'Harf Bublet: Elif-Ba Baloncuk', 'kultur', 1),
('kelime-avcisi', 'İyilik Kelime Bulmaca', 'kultur', 1),
('blok-mozaik', 'Yıldız Blok Bulmaca', 'kultur', 1),
('01_hicret', 'Hicret: İyilik Kervanı 3D', '3d', 1),
('02_muezza', 'Müezzâ ile Elif-Ba Avlusu 3D', '3d', 1),
('03_kitmir', 'Kıtmir ile Dua Vahası 3D', '3d', 1),
('04_abdest', 'Şadırvan Abdest Macerası 3D', '3d', 1),
('05_zeka', 'İslami Hafıza Avlusu 3D', '3d', 1),
('06_sartlar', 'İslam & İman Bahçesi 3D', '3d', 1),
('tavaf-macerasi', 'Tavaf Macerası 3D: İlim Halkası', '3d', 1),
('saglikli-kosu', 'Sağlıklı Koşu: İyilik ve Şifa 3D', '3d', 1);

-- [004] Performans indekslerinin güvenli eklenmesi
SET @i1 := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'scores' AND INDEX_NAME = 'idx_scores_student');
SET @q1 := IF(@i1 = 0, 'CREATE INDEX `idx_scores_student` ON `scores` (`student_name`)', 'SELECT 1');
PREPARE s1 FROM @q1; EXECUTE s1; DEALLOCATE PREPARE s1;

SET @i2 := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'scores' AND INDEX_NAME = 'idx_scores_lesson');
SET @q2 := IF(@i2 = 0, 'CREATE INDEX `idx_scores_lesson` ON `scores` (`lesson_slug`)', 'SELECT 1');
PREPARE s2 FROM @q2; EXECUTE s2; DEALLOCATE PREPARE s2;

SET @i3 := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'calendar_rules' AND INDEX_NAME = 'idx_calendar_dates');
SET @q3 := IF(@i3 = 0, 'CREATE INDEX `idx_calendar_dates` ON `calendar_rules` (`is_active`, `start_date`, `end_date`)', 'SELECT 1');
PREPARE s3 FROM @q3; EXECUTE s3; DEALLOCATE PREPARE s3;

SET @i4 := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'announcements' AND INDEX_NAME = 'idx_announcements_active');
SET @q4 := IF(@i4 = 0, 'CREATE INDEX `idx_announcements_active` ON `announcements` (`is_active`, `start_date`, `end_date`)', 'SELECT 1');
PREPARE s4 FROM @q4; EXECUTE s4; DEALLOCATE PREPARE s4;

-- Sürüm kayıtları
INSERT IGNORE INTO `schema_migrations` (`version`, `description`, `checksum`) VALUES
('001_add_new_columns', 'Yeni sütunların güvenli eklenmesi', 'manual-sql-001'),
('002_create_new_tables', 'Yeni tabloların oluşturulması', 'manual-sql-002'),
('003_migrate_legacy_data', 'Eski ayar ve oyun verilerinin taşınması', 'manual-sql-003'),
('004_add_indexes', 'Sorgu performans indekslerinin eklenmesi', 'manual-sql-004');

INSERT INTO `migration_audit_log` (`version`, `status`, `details`) VALUES
('2.6.0-schema-004', 'applied', 'Master migration.sql tamamlandı');

SET FOREIGN_KEY_CHECKS = 1;
