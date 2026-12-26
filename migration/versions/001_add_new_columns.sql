-- =============================================================================
-- Migration 001: Yeni Sütunların Güvenli ve Tekrarlanabilir Eklenmesi
-- Hedef: MySQL 5.7+ / MariaDB 10.3+ (UTF8MB4)
-- Prensip: Eski sütunları ve mevcut verileri ASLA silmez.
-- =============================================================================

SET NAMES utf8mb4;

-- Takip tablosunun ön hazırlığı
CREATE TABLE IF NOT EXISTS `schema_migrations` (
  `version` VARCHAR(64) PRIMARY KEY,
  `description` VARCHAR(255) NOT NULL,
  `checksum` VARCHAR(64) NOT NULL,
  `applied_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 1. admins tablosu eksik sütun kontrolleri
SET @col_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'admins' AND COLUMN_NAME = 'email'
);
SET @sql_stmt := IF(@col_exists = 0,
  'ALTER TABLE `admins` ADD COLUMN `email` VARCHAR(100) DEFAULT NULL AFTER `password_hash`',
  'SELECT "admins.email zaten mevcut" AS info');
PREPARE s1 FROM @sql_stmt; EXECUTE s1; DEALLOCATE PREPARE s1;

-- 2. settings.description ve key_value genişletme (büyük oyun_sesleri JSON'u için LONGTEXT)
SET @col_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'settings' AND COLUMN_NAME = 'description'
);
SET @sql_stmt := IF(@col_exists = 0,
  'ALTER TABLE `settings` ADD COLUMN `description` VARCHAR(255) DEFAULT NULL AFTER `key_value`',
  'SELECT "settings.description zaten mevcut" AS info');
PREPARE s2 FROM @sql_stmt; EXECUTE s2; DEALLOCATE PREPARE s2;

ALTER TABLE `settings` MODIFY COLUMN `key_name` VARCHAR(64) NOT NULL;
ALTER TABLE `settings` MODIFY COLUMN `key_value` LONGTEXT NOT NULL;

-- 3. profiles tablosu eksik sütun kontrolleri
SET @col_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'profiles' AND COLUMN_NAME = 'allowed_games'
);
SET @sql_stmt := IF(@col_exists = 0,
  'ALTER TABLE `profiles` ADD COLUMN `allowed_games` TEXT DEFAULT NULL',
  'SELECT "profiles.allowed_games zaten mevcut" AS info');
PREPARE s3 FROM @sql_stmt; EXECUTE s3; DEALLOCATE PREPARE s3;

-- 4. students.completed_lessons & last_active kontrolleri
SET @col_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'students' AND COLUMN_NAME = 'completed_lessons'
);
SET @sql_stmt := IF(@col_exists = 0,
  'ALTER TABLE `students` ADD COLUMN `completed_lessons` LONGTEXT DEFAULT NULL AFTER `total_stars`',
  'SELECT "students.completed_lessons zaten mevcut" AS info');
PREPARE s4 FROM @sql_stmt; EXECUTE s4; DEALLOCATE PREPARE s4;

SET @col_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'students' AND COLUMN_NAME = 'last_active'
);
SET @sql_stmt := IF(@col_exists = 0,
  'ALTER TABLE `students` ADD COLUMN `last_active` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
  'SELECT "students.last_active zaten mevcut" AS info');
PREPARE s5 FROM @sql_stmt; EXECUTE s5; DEALLOCATE PREPARE s5;

-- 5. scores.duration_sec & mistakes_json kontrolleri
SET @col_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'scores' AND COLUMN_NAME = 'duration_sec'
);
SET @sql_stmt := IF(@col_exists = 0,
  'ALTER TABLE `scores` ADD COLUMN `duration_sec` INT NOT NULL DEFAULT 0 AFTER `passed`',
  'SELECT "scores.duration_sec zaten mevcut" AS info');
PREPARE s6 FROM @sql_stmt; EXECUTE s6; DEALLOCATE PREPARE s6;

SET @col_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'scores' AND COLUMN_NAME = 'mistakes_json'
);
SET @sql_stmt := IF(@col_exists = 0,
  'ALTER TABLE `scores` ADD COLUMN `mistakes_json` LONGTEXT DEFAULT NULL AFTER `duration_sec`',
  'SELECT "scores.mistakes_json zaten mevcut" AS info');
PREPARE s7 FROM @sql_stmt; EXECUTE s7; DEALLOCATE PREPARE s7;

-- 6. games.title uzunluk genişletmesi (Türkçe başlıklar kesilmesin)
ALTER TABLE `games` MODIFY COLUMN `title` VARCHAR(120) NOT NULL;
