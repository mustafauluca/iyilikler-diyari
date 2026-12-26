-- =============================================================================
-- İYİLİKLER DİYARI — KUR'AN & ELİF-BA EĞİTİM VE İSLAMİ MACERA PLATFORMU
-- TAM VERİTABANI KURULUM DOSYASI (MySQL 5.7+ / MariaDB 10.3+ UYUMLU)
-- Sürüm: 2.6.0
-- =============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. YÖNETİCİLER TABLOSU
CREATE TABLE IF NOT EXISTS `admins` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `email` VARCHAR(100) DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. SİSTEM AYARLARI TABLOSU
CREATE TABLE IF NOT EXISTS `settings` (
  `key_name` VARCHAR(64) PRIMARY KEY,
  `key_value` LONGTEXT NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. KULLANIM PROFİLLERİ TABLOSU
CREATE TABLE IF NOT EXISTS `profiles` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `slug` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(100) NOT NULL,
  `weekday_play_min` INT NOT NULL DEFAULT 30,
  `weekend_play_min` INT NOT NULL DEFAULT 60,
  `break_min` INT NOT NULL DEFAULT 10,
  `is_free_play` TINYINT(1) NOT NULL DEFAULT 0,
  `allowed_games` TEXT DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. OYUN ERİŞİM TAKVİM KURALLARI TABLOSU
CREATE TABLE IF NOT EXISTS `calendar_rules` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(100) NOT NULL,
  `rule_type` VARCHAR(40) NOT NULL DEFAULT 'custom_range',
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `profile_slug` VARCHAR(50) NOT NULL DEFAULT 'bayram',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `description` TEXT DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_calendar_dates` (`is_active`, `start_date`, `end_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. ÖĞRENCİ DUYURU VE BİLGİLENDİRME TABLOSU
CREATE TABLE IF NOT EXISTS `announcements` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(150) NOT NULL,
  `content` TEXT NOT NULL,
  `audience` VARCHAR(32) NOT NULL DEFAULT 'all',
  `is_important` TINYINT(1) NOT NULL DEFAULT 0,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_announcements_active` (`is_active`, `start_date`, `end_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. ÖĞRENCİLER VE KARNE VERİLERİ TABLOSU
CREATE TABLE IF NOT EXISTS `students` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL UNIQUE,
  `total_stars` INT NOT NULL DEFAULT 0,
  `completed_lessons` LONGTEXT DEFAULT NULL,
  `last_active` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. TEST VE SINAV SKOR GEÇMİŞİ TABLOSU
CREATE TABLE IF NOT EXISTS `scores` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `student_name` VARCHAR(100) NOT NULL,
  `lesson_slug` VARCHAR(100) NOT NULL,
  `stage_id` VARCHAR(50) NOT NULL,
  `test_no` INT NOT NULL DEFAULT 1,
  `correct_count` INT NOT NULL,
  `total_count` INT NOT NULL,
  `percentage` INT NOT NULL,
  `passed` TINYINT(1) NOT NULL DEFAULT 1,
  `duration_sec` INT NOT NULL DEFAULT 0,
  `mistakes_json` LONGTEXT DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_scores_student` (`student_name`),
  KEY `idx_scores_lesson` (`lesson_slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. OYUN LİSTESİ VE DURUM TABLOSU
CREATE TABLE IF NOT EXISTS `games` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `slug` VARCHAR(50) NOT NULL UNIQUE,
  `title` VARCHAR(120) NOT NULL,
  `category` VARCHAR(50) NOT NULL,
  `is_enabled` TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. VERİTABANI SÜRÜM TAKİP TABLOSU
CREATE TABLE IF NOT EXISTS `schema_migrations` (
  `version` VARCHAR(64) PRIMARY KEY,
  `description` VARCHAR(255) NOT NULL,
  `checksum` VARCHAR(64) NOT NULL,
  `applied_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- BAŞLANGIÇ VERİLERİ (SEED DATA — IDEMPOTENT)
-- =============================================================================

INSERT IGNORE INTO `settings` (`key_name`, `key_value`, `description`) VALUES
('site_title', 'İyilikler Diyarı - Elif-Ba ve İslami Macera Platformu', 'Platform başlığı'),
('gecme_orani', '0.8', 'Bir testi başarıyla geçmek için gereken minimum doğru oranı'),
('hafta_ici_oyun_suresi_dk', '30', 'Hafta içi oyun süresi'),
('hafta_sonu_oyun_suresi_dk', '60', 'Hafta sonu oyun süresi'),
('mola_suresi_dk', '10', 'Zorunlu mola süresi'),
('bayram_tatil_modu', 'false', 'Bayram/Tatil serbest oyun modu'),
('active_profile', 'normal', 'Aktif kullanım profili'),
('sound_mode', 'mp3_first_then_tts', 'Ses çalma önceliği'),
('grafik_fizik_kalitesi', '4', '3D ve fizik motoru kalite seviyesi (1-5)'),
('tema_modu', 'acik', 'Portal tema modu (acik, koyu, mushaf)'),
('oyun_sesleri', '{}', 'Oyun bazlı arka plan ses ayarları');

INSERT INTO `profiles` (`slug`, `name`, `weekday_play_min`, `weekend_play_min`, `break_min`, `is_free_play`, `is_active`) VALUES
('normal', 'Normal Eğitim Profili', 30, 60, 10, 0, 1),
('hafta_sonu', 'Hafta Sonu Profili', 45, 90, 10, 0, 1),
('bayram', 'Bayram Profili (Serbest Oyun)', 120, 120, 5, 1, 1),
('tatil', 'Yarıyıl & Yaz Tatili Profili', 60, 90, 10, 1, 1),
('serbest', 'Sınırsız Serbest Mod', 180, 180, 0, 1, 1)
ON DUPLICATE KEY UPDATE `name`=VALUES(`name`);

INSERT INTO `games` (`slug`, `title`, `category`, `is_enabled`) VALUES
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
('saglikli-kosu', 'Sağlıklı Koşu: İyilik ve Şifa 3D', '3d', 1)
ON DUPLICATE KEY UPDATE `title`=VALUES(`title`), `category`=VALUES(`category`);

SET FOREIGN_KEY_CHECKS = 1;
