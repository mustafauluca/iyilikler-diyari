-- =============================================================================
-- İYİLİKLER DİYARI — YEREL SQLITE VERİTABANI ŞEMASI (schema_sqlite.sql)
-- PHP 7.4+ PDO_SQLITE & Node.js node:sqlite Uyumlu
-- Sürüm: 2.6.0
-- =============================================================================

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  email TEXT DEFAULT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS settings (
  key_name TEXT PRIMARY KEY,
  key_value TEXT NOT NULL,
  description TEXT DEFAULT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  weekday_play_min INTEGER NOT NULL DEFAULT 30,
  weekend_play_min INTEGER NOT NULL DEFAULT 60,
  break_min INTEGER NOT NULL DEFAULT 10,
  is_free_play INTEGER NOT NULL DEFAULT 0,
  allowed_games TEXT DEFAULT NULL,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS calendar_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  rule_type TEXT NOT NULL DEFAULT 'custom_range',
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  profile_slug TEXT NOT NULL DEFAULT 'bayram',
  is_active INTEGER NOT NULL DEFAULT 1,
  description TEXT DEFAULT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  audience TEXT NOT NULL DEFAULT 'all',
  is_important INTEGER NOT NULL DEFAULT 0,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  total_stars INTEGER NOT NULL DEFAULT 0,
  completed_lessons TEXT NOT NULL DEFAULT '[]',
  last_active TEXT DEFAULT (datetime('now')),
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_name TEXT NOT NULL,
  lesson_slug TEXT NOT NULL,
  stage_id TEXT NOT NULL,
  test_no INTEGER NOT NULL DEFAULT 1,
  correct_count INTEGER NOT NULL,
  total_count INTEGER NOT NULL,
  percentage INTEGER NOT NULL,
  passed INTEGER NOT NULL DEFAULT 1,
  duration_sec INTEGER NOT NULL DEFAULT 0,
  mistakes_json TEXT DEFAULT '[]',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS games (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  is_enabled INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  description TEXT NOT NULL,
  checksum TEXT NOT NULL,
  applied_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_scores_student ON scores(student_name);
CREATE INDEX IF NOT EXISTS idx_scores_lesson ON scores(lesson_slug);
CREATE INDEX IF NOT EXISTS idx_calendar_dates ON calendar_rules(is_active, start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_announcements_active ON announcements(is_active, start_date, end_date);
