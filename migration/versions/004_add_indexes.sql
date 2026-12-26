-- =============================================================================
-- Migration 004: Performans İndekslerinin Güvenli Eklenmesi
-- Hedef: MySQL 5.7+ / MariaDB 10.3+
-- Not: İndeks mevcutsa hata vermez (INFORMATION_SCHEMA.STATISTICS kontrolü).
-- =============================================================================

-- 1. scores(student_name) indeksi
SET @idx_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'scores' AND INDEX_NAME = 'idx_scores_student'
);
SET @sql_stmt := IF(@idx_exists = 0,
  'CREATE INDEX `idx_scores_student` ON `scores` (`student_name`)',
  'SELECT "idx_scores_student zaten mevcut" AS info');
PREPARE s1 FROM @sql_stmt; EXECUTE s1; DEALLOCATE PREPARE s1;

-- 2. scores(lesson_slug) indeksi
SET @idx_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'scores' AND INDEX_NAME = 'idx_scores_lesson'
);
SET @sql_stmt := IF(@idx_exists = 0,
  'CREATE INDEX `idx_scores_lesson` ON `scores` (`lesson_slug`)',
  'SELECT "idx_scores_lesson zaten mevcut" AS info');
PREPARE s2 FROM @sql_stmt; EXECUTE s2; DEALLOCATE PREPARE s2;

-- 3. calendar_rules(is_active, start_date, end_date) indeksi
SET @idx_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'calendar_rules' AND INDEX_NAME = 'idx_calendar_dates'
);
SET @sql_stmt := IF(@idx_exists = 0,
  'CREATE INDEX `idx_calendar_dates` ON `calendar_rules` (`is_active`, `start_date`, `end_date`)',
  'SELECT "idx_calendar_dates zaten mevcut" AS info');
PREPARE s3 FROM @sql_stmt; EXECUTE s3; DEALLOCATE PREPARE s3;

-- 4. announcements(is_active, start_date, end_date) indeksi
SET @idx_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'announcements' AND INDEX_NAME = 'idx_announcements_active'
);
SET @sql_stmt := IF(@idx_exists = 0,
  'CREATE INDEX `idx_announcements_active` ON `announcements` (`is_active`, `start_date`, `end_date`)',
  'SELECT "idx_announcements_active zaten mevcut" AS info');
PREPARE s4 FROM @sql_stmt; EXECUTE s4; DEALLOCATE PREPARE s4;

-- 5. students(name) indeksi (mükerrer adlar varsa veri kaybetmemek için normal indeks veya uniq kararı)
SET @idx_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'students' AND INDEX_NAME = 'idx_students_name'
);
SET @sql_stmt := IF(@idx_exists = 0,
  'CREATE INDEX `idx_students_name` ON `students` (`name`)',
  'SELECT "idx_students_name zaten mevcut" AS info');
PREPARE s5 FROM @sql_stmt; EXECUTE s5; DEALLOCATE PREPARE s5;
